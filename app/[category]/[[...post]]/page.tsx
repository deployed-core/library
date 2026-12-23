import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { categories, entries, findEntry } from "../../../lib/store";
import Library from "../../Library";

type Props = {
  params: Promise<{ category: string; post?: string[] }>;
};
export const dynamicParams = false;
export function generateStaticParams() {
  return categories().flatMap(({ slug: category }) => [
    { category, post: [] },
    ...entries(category).map(({ slug }) => ({ category, post: [slug] })),
  ]);
}

async function resolvePage(params: Props["params"]) {
  const { category, post = [] } = await params;
  const directory = categories();
  const selected = directory.find((c) => c.slug === category);
  if (!selected || post.length > 1) notFound();
  const item = post.length ? findEntry(post[0]) : undefined;
  if (post.length && item?.category !== category) notFound();
  return { selected, item, directory };
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { selected, item } = await resolvePage(params);
  const title = (item?.title ?? selected.title) + " — Deployed Library";
  const description = (item?.summary ?? selected.description).slice(0, 250);
  const path = "/" + selected.slug + (item ? "/" + item.slug : "");
  const images = [
    {
      url:
        "/preview/" +
        (item?.slug ?? selected.slug) +
        ".png?v=" +
        (item?.updated ?? selected.updated),
      width: 1200,
      height: 630,
      alt: item?.title ?? selected.title,
    },
  ];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      type: item ? "article" : "website",
      url: path,
      siteName: "Deployed Library",
      images,
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
export default async function Page({ params }: Props) {
  const { selected, item, directory } = await resolvePage(params);
  return (
    <Library
      key={selected.slug}
      category={selected}
      directory={directory}
      items={entries(selected.slug)}
      initial={item?.slug}
    />
  );
}
