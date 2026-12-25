import { entries } from "../../lib/store";
import { libraryOrigin } from "../../lib/origin";
import { healthcareTitle } from "../../lib/guides";

export const dynamic = "force-static";
function escapeXml(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
export function GET() {
  const base = new URL("/healthcare", libraryOrigin).href;
  const items = entries("healthcare")
    .slice(0, 50)
    .map((post) => {
      const url = base + "/" + post.slug;
      return `<item><title>${escapeXml(post.title)}</title>
      <link>${url}</link><guid>${url}</guid>
      <description>${escapeXml(post.summary)}</description>
      ${post.publishedAt ? "<pubDate>" + new Date(post.publishedAt).toUTCString() + "</pubDate>" : ""}
    </item>`;
    });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
  <rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
    <title>${escapeXml(healthcareTitle)} | Deployed Library</title>
    <link>${base}</link>
    <atom:link href="${base}.xml" rel="self" type="application/rss+xml"/>
    <description>Healthcare AI research, clinical use cases and practice updates from Deployed Labs.</description>
    <language>en</language>
    ${items.join("\n")}
  </channel></rss>`,
    { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } },
  );
}
