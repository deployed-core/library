import { z } from "zod";
import { lookup } from "node:dns/promises";
import { get } from "node:https";
import { isIP } from "node:net";
import type { IncomingHttpHeaders } from "node:http";
import ipaddr from "ipaddr.js";
import { parse, type DefaultTreeAdapterMap } from "parse5";
import { blank, isWebUrl, socialLink, type Entry } from "./model";
import { libraryOrigin } from "./origin";

export function publicAddress(address: string) {
  const ip = ipaddr.process(address);
  return (
    ip.range() === "unicast" &&
    (ip.kind() === "ipv4" || (ip.toByteArray()[0] & 224) === 32)
  );
}

// Validate every hop and connect to the exact address checked, preserving TLS host checks.
async function request(url: URL, signal: AbortSignal) {
  if (!isWebUrl(url.href) || url.protocol !== "https:")
    throw Error("Use a public HTTPS URL.");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (isIP(host) || !host.includes("."))
    throw Error("Use a public domain name.");
  const addresses = await lookup(host, { all: true, order: "ipv4first" });
  if (!addresses.length || addresses.some((a) => !publicAddress(a.address)))
    throw Error("Only public sites can be imported.");
  const { address, family } = addresses[0];
  return new Promise<{
    headers: IncomingHttpHeaders;
    body: string;
    status: number;
  }>((resolve, reject) => {
    get(
      url,
      {
        family,
        lookup: (_host, _options, cb) => cb(null, address, family),
        signal,
        agent: false,
        headers: {
          "User-Agent":
            "DeployedLibraryBot/1.0 (+" + libraryOrigin.origin + ")",
          Accept: "text/html, application/json, application/xhtml+xml",
        },
      },
      (res) => {
        const status = res.statusCode || 0;
        if (status !== 200) {
          resolve({ headers: res.headers, status, body: "" });
          res.destroy();
          return;
        }
        const chunks: Buffer[] = [];
        let total = 0;
        res.on("data", (data: Buffer) => {
          total += data.length;
          if (total > 2_000_000) {
            resolve({
              headers: res.headers,
              body: Buffer.concat(chunks).toString(),
              status,
            });
            res.destroy();
          } else chunks.push(data);
        });
        res.on("end", () =>
          resolve({
            headers: res.headers,
            body: Buffer.concat(chunks).toString(),
            status,
          }),
        );
        res.on("error", reject);
      },
    ).on("error", reject);
  });
}
async function fetchPage(input: string) {
  const signal = AbortSignal.timeout(9000);
  let url = new URL(input);
  for (let i = 0; i < 5; i++) {
    const page = await request(url, signal);
    if (page.status === 200) return { ...page, url };
    if (page.status < 300 || page.status >= 400 || !page.headers.location)
      break;
    url = new URL(page.headers.location, url);
  }
  throw Error("The publisher did not provide a preview.");
}

type Node = DefaultTreeAdapterMap["node"];
const publicationDate = z.union([
  z.iso.date(),
  z.iso.datetime({ offset: true }),
]);

export function socialDate(url: string) {
  const link = socialLink(url);
  if (!link || link.id.length < 15 || link.id.length > 20) return null;
  // Both post IDs encode milliseconds in the high bits, with different epochs.
  const ms =
    Number(BigInt(link.id) >> 22n) + (link.kind === "x" ? 1288834974657 : 0);
  return ms >= Date.UTC(2006, 0, 1) && ms <= Date.now()
    ? new Date(ms).toISOString()
    : null;
}

export function metadata(html: string) {
  let structuredDate: string | undefined;
  const meta: Record<string, string> = Object.create(null);
  const nodes: Node[] = [parse(html)];
  let avatar = "";
  let title = "",
    paragraph = "";
  while (nodes.length) {
    const node = nodes.pop()!;
    if ("tagName" in node) {
      if (!avatar && node.tagName === "img") {
        const candidate = node.attrs.find(
          (a) => a.name === "data-delayed-url" || a.name === "src",
        )?.value;
        if (
          candidate?.startsWith("https://media.licdn.com/") &&
          candidate.includes("profile-displayphoto") &&
          candidate.length <= 3000
        )
          avatar = candidate;
      }
      if (
        node.tagName === "script" &&
        node.attrs.some(
          (a) => a.name === "type" && a.value === "application/ld+json",
        )
      ) {
        const text = node.childNodes[0];
        if (text && "value" in text) {
          try {
            const json = JSON.parse(text.value);
            for (const record of [json]
              .flat()
              .flatMap((obj) => obj?.["@graph"] ?? obj)) {
              if (
                [record?.["@type"]]
                  .flat()
                  .some((type) => /Article$|^BlogPosting$|^Report$/.test(type))
              )
                structuredDate ??= publicationDate.safeParse(
                  record.datePublished,
                ).data;
            }
          } catch {
            /* Ignore malformed publisher metadata. */
          }
        }
      }
      if (node.tagName === "meta") {
        const attrs = Object.fromEntries(
          node.attrs.map((attr) => [attr.name, attr.value]),
        );
        const key = attrs.property || attrs.name || attrs.itemprop;
        if (key && attrs.content)
          meta[key.toLowerCase()] ||= attrs.content.trim();
      }
      if (node.tagName === "title" || node.tagName === "p") {
        const text = node.childNodes
          .map((child) => ("value" in child ? child.value : ""))
          .join("")
          .trim();
        if (node.tagName === "title") title ||= text;
        else paragraph ||= text;
      }
    }
    if ("childNodes" in node)
      for (let i = node.childNodes.length - 1; i >= 0; i--)
        nodes.push(node.childNodes[i]);
  }
  return {
    publishedAt:
      publicationDate.safeParse(
        meta["article:published_time"] || meta.datepublished || meta.pubdate,
      ).data ??
      structuredDate ??
      null,
    title: meta["og:title"] || meta["twitter:title"] || title,
    summary:
      meta["og:description"] ||
      meta["twitter:description"] ||
      meta.description ||
      paragraph,
    image:
      meta["og:image:secure_url"] ||
      meta["og:image"] ||
      meta["twitter:image"] ||
      "",
    source: meta["og:site_name"] || "",
    author: meta.author || "",
    avatar,
  };
}
export function allowsFrame(headers: IncomingHttpHeaders) {
  const rules = String(headers["content-security-policy"]).match(
    /frame-ancestors\s+([^;]+)/i,
  );
  if (rules)
    return rules[1]
      .split(/\s+/)
      .some((x) => x === "*" || x === "https:" || x === libraryOrigin.origin);
  return !/deny|sameorigin/i.test(String(headers["x-frame-options"]));
}
export async function importLink(value: string) {
  if (!isWebUrl(value) || !value.startsWith("https://"))
    throw Error("Use a public HTTPS link.");
  const url = new URL(value);
  const social = socialLink(value);
  const entry: Entry = {
    ...blank(),
    url: url.href,
    publishedAt: socialDate(value),
    kind: social?.kind || "article",
    source: url.hostname.replace(/^www\./, ""),
  };
  if (social?.kind === "x") {
    entry.source = "@" + social.handle;
    entry.detail = entry.source;
    const link =
      "https://twitter.com/" + social.handle + "/status/" + social.id;
    const page = await fetchPage(
      "https://publish.twitter.com/oembed?omit_script=true&url=" +
        encodeURIComponent(link),
    );
    const data = JSON.parse(page.body);
    entry.source = String(data.author_name || entry.source).slice(0, 100);
    entry.summary = metadata(data.html).summary.slice(0, 1000);
    entry.title = entry.source + " on X";
  } else {
    const page = await fetchPage(social?.embed || url.href);
    const info = metadata(page.body);
    entry.publishedAt ??= info.publishedAt;
    entry.title = info.title.slice(0, 180);
    entry.summary = info.summary.trim().slice(0, 1000);
    entry.embeddable = allowsFrame(page.headers);
    if (social) {
      entry.source = (
        info.author ||
        info.title.split("|")[1]?.trim() ||
        "LinkedIn"
      ).slice(0, 100);
      entry.detail = "LinkedIn";
      entry.avatar = info.avatar;
      if (!entry.title) entry.title = entry.source + " post";
    } else entry.source = (info.source || entry.source).slice(0, 100);
    if (info.image) {
      const image = new URL(info.image, page.url);
      if (
        image.protocol === "https:" &&
        isWebUrl(image.href) &&
        image.href.length <= 3000
      )
        entry.cover = image.href;
    }
  }
  if (
    !entry.title ||
    /just a moment|attention required|access denied/i.test(entry.title)
  )
    throw Error("Add the title and summary manually.");
  return entry;
}
