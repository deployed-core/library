import { defaultCategory } from "./categories";
export const kinds = ["original", "article", "x", "linkedin"] as const;
export type Kind = (typeof kinds)[number];
export const labels = {
  original: "Deployed",
  article: "Articles",
  x: "X posts",
  linkedin: "LinkedIn",
};
export type Entry = {
  category: string;
  applications: string[];
  slug: string;
  kind: Kind;
  title: string;
  summary: string;
  source: string;
  detail: string;
  avatar: string;
  cover: string;
  url: string;
  body: string;
  tags: string[];
  published: boolean;
  added: number;
  updated: number;
  embeddable: boolean;
};
export function blank(): Entry {
  return {
    slug: "",
    category: defaultCategory,
    applications: [],
    kind: "original",
    title: "",
    summary: "",
    source: "Deployed",
    detail: "",
    avatar: "",
    cover: "",
    url: "",
    body: "",
    tags: [],
    published: false,
    added: 0,
    updated: 0,
    embeddable: true,
  };
}
export function isWebUrl(value: string) {
  try {
    const u = new URL(value);
    return (
      /^(https?):$/.test(u.protocol) && !u.username && !u.password && !u.port
    );
  } catch {
    return false;
  }
}
export function socialLink(value: string) {
  const u = new URL(value);
  const x =
    /(^|\.)(twitter|x)\.com$/.test(u.hostname) &&
    u.pathname.match(/^\/([\w]+|i\/web)\/status\/(\d+)/);
  if (x)
    return {
      kind: "x" as const,
      id: x[2],
      handle: x[1],
      embed:
        "https://platform.twitter.com/embed/Tweet.html?dnt=true&id=" + x[2],
    };
  const li =
    /(^|\.)linkedin\.com$/.test(u.hostname) &&
    decodeURI(u.pathname).match(
      /(activity|share|ugcPost)(?:-|:|%3A)(\d{12,})/i,
    );
  if (li)
    return {
      kind: "linkedin" as const,
      id: li[2],
      embed:
        "https://www.linkedin.com/embed/feed/update/urn:li:" +
        li[1] +
        ":" +
        li[2],
    };
}
export function frameFor(item: Entry) {
  if (!item.url || !item.embeddable) return "";
  return socialLink(item.url)?.embed || item.url;
}
export function readingTime(entry: Entry) {
  return (
    Math.max(1, Math.ceil(entry.body.trim().split(/\s+/).length / 210)) +
    " min read"
  );
}
