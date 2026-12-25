import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { categories, entries, findEntry } from "../../../lib/store";
import { batchSize } from "../../../lib/model";
import {
  guideEntries,
  guides,
  guidePath,
  healthcareTitle,
} from "../../../lib/guides";
import { libraryOrigin } from "../../../lib/origin";
import Library from "../../Library";
import { GuidePage } from "../../GuidePage";

type Props = { params: Promise<{ category: string; post?: string[] }> };
export const dynamicParams = false;

export function generateStaticParams() {
  return categories().flatMap(({ slug: category }) => [
    { category, post: [] },
    ...entries(category).map(({ slug }) => ({ category, post: [slug] })),
    ...(category === "healthcare"
      ? guides.map((g) => ({ category, post: ["guides", g.slug] }))
      : []),
  ]);
}

async function resolvePage(params: Props["params"]) {
  const { category, post = [] } = await params;
  const directory = categories();
  const selected = directory.find((c) => c.slug === category);
  if (!selected) notFound();
  const item = post.length === 1 ? findEntry(post[0]) : undefined;
  const guide =
    category === "healthcare" && post.length === 2 && post[0] === "guides"
      ? guides.find((g) => g.slug === post[1])
      : undefined;
  if (post.length && !guide && item?.category !== category) notFound();
  const path = guide
    ? guidePath(guide.slug)
    : "/" + category + (item ? "/" + item.slug : "");
  const headline =
    item?.title ??
    guide?.title ??
    (category === "healthcare" ? healthcareTitle : selected.title);
  const description = (
    item?.summary ??
    guide?.description ??
    selected.description
  )
    .replace(/\s+/g, " ")
    .slice(0, 250);
  const preview = guide ? "guide-" + guide.slug : (item?.slug ?? category);
  const image = new URL(
    "/preview/" + preview + ".png?v=" + (item?.updated ?? selected.updated),
    libraryOrigin,
  ).href;
  return {
    directory,
    selected,
    item,
    guide,
    headline,
    description,
    path,
    image,
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { headline, description, path, image, item } =
    await resolvePage(params);
  const title = headline + " — Deployed Library";
  const images = [{ url: image, width: 1200, height: 630, alt: headline }];
  return {
    title,
    description,
    alternates: {
      canonical: path,
      types: { "application/rss+xml": "/healthcare.xml" },
    },
    robots: { "max-image-preview": "large" },
    openGraph: {
      title,
      description,
      url: path,
      siteName: "Deployed Library",
      images,
      ...(item?.kind === "original"
        ? { type: "article", publishedTime: item.publishedAt ?? undefined }
        : { type: "website" }),
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export default async function Page({ params }: Props) {
  const {
    directory,
    selected,
    item,
    guide,
    headline,
    description,
    path,
    image,
  } = await resolvePage(params);
  const items = entries(selected.slug);
  const listed = guide ? guideEntries(guide, items) : items.slice(0, batchSize);
  const url = new URL(path, libraryOrigin).href;
  const publisher = {
    "@type": "Organization",
    name: "Deployed Labs",
    url: "https://deployed.md",
  };
  const schema = {
    "@context": "https://schema.org",
    url,
    name: headline,
    description,
    image,
    publisher,
    ...(item?.kind === "original"
      ? {
          "@type": "Article",
          headline,
          author: publisher,
          datePublished: item.publishedAt,
          mainEntityOfPage: url,
          articleSection: selected.title,
        }
      : item
        ? {
            "@type": "WebPage",
            citation: item.url,
            isPartOf: new URL("/" + selected.slug, libraryOrigin).href,
          }
        : {
            "@type": "CollectionPage",
            mainEntity: {
              "@type": "ItemList",
              itemListElement: listed.map((post, i) => ({
                "@type": "ListItem",
                position: i + 1,
                name: post.title,
                url: new URL(
                  "/" + post.category + "/" + post.slug,
                  libraryOrigin,
                ).href,
              })),
            },
          }),
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />
      {guide ? (
        <GuidePage guide={guide} items={listed} />
      ) : (
        <Library
          key={selected.slug}
          category={selected}
          directory={directory}
          firstPage={listed}
          pageHeads={items
            .filter((_, i) => i % batchSize === 0)
            .map((item) => item.slug)}
          allTopics={[...new Set(items.flatMap((item) => item.tags))].sort()}
          initial={item}
        />
      )}
    </>
  );
}
