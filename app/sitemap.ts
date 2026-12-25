import { guides, guidePath } from "../lib/guides";
import type { MetadataRoute } from "next";
import { categories, entries } from "../lib/store";
import { libraryOrigin } from "../lib/origin";

export const dynamic = "force-static";
export default function sitemap(): MetadataRoute.Sitemap {
  return categories().flatMap(({ slug }) => [
    { url: new URL("/" + slug, libraryOrigin).href },
    ...(slug === "healthcare"
      ? guides.map((g) => ({
          url: new URL(guidePath(g.slug), libraryOrigin).href,
        }))
      : []),
    ...entries(slug).map((item) => ({
      url: new URL("/" + slug + "/" + item.slug, libraryOrigin).href,
      lastModified: new Date(item.updated),
    })),
  ]);
}
