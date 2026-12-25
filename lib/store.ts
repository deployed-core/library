import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import {
  byPublication,
  kinds,
  isWebUrl,
  socialLink,
  type Entry,
} from "./model";
import { defaultCategory, type Category } from "./categories";

const asset = z
  .string()
  .max(3000)
  .refine(
    (v) =>
      !v ||
      (/^\/assets\/[\w-]+\.(webp|jpg|jpeg|png|avif)$/.test(v) &&
        existsSync(join("public", v))) ||
      (isWebUrl(v) && v.startsWith("https://")),
    "Use an HTTPS image or a local /assets/ file.",
  );
const id = z
  .string()
  .max(68)
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Use lowercase words separated by hyphens for the address.",
  );
const categorySchema = z.object({
  slug: id,
  title: z.string().trim().min(1).max(80),
  description: z.string().trim().min(1).max(240),
  illustration: asset,
  applications: z
    .array(z.object({ id, name: z.string().trim().min(1).max(56) }))
    .max(64),
  visible: z.boolean(),
  updated: z.number().int().nonnegative(),
});
const schema = z
  .object({
    slug: id,
    category: id,
    applications: z
      .array(id)
      .max(64)
      .transform((ids) => Array.from(new Set(ids))),
    kind: z.enum(kinds),
    title: z.string().trim().min(1, "Enter a title.").max(180),
    source: z.string().trim().min(1, "Enter a publisher or author.").max(100),
    summary: z.string().trim().max(1000),
    body: z.string().max(100000),
    detail: z.string().max(130),
    cover: asset,
    avatar: asset,
    tags: z.array(z.string().trim().min(1).max(36)).max(10),
    published: z.boolean(),
    publishedAt: z
      .union([z.iso.date(), z.iso.datetime({ offset: true })])
      .nullable()
      .default(null),
    added: z.number(),
    updated: z.number(),
    embeddable: z.boolean(),
    url: z.string().trim().max(3000),
  })
  .superRefine((entry, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });
    if (entry.kind !== "original") {
      if (!entry.url.startsWith("https://") || !isWebUrl(entry.url))
        return fail("Enter a public HTTPS link.");
      const social = socialLink(entry.url);
      if (entry.kind !== (social?.kind || "article"))
        fail("The source type must match the link.");
    } else if (entry.url) fail("An original article cannot have an embed URL.");
    if (entry.published && entry.kind === "original" && !entry.body.trim())
      fail("Write the article before publishing.");
    if (entry.published && entry.kind === "original" && !entry.publishedAt)
      fail("Set the original publication date.");
    if (entry.published && !entry.summary)
      fail("Add a short summary before publishing.");
  });

function parseArticle(text: string) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(text);
  if (!match) throw Error("Expected JSON front matter between --- lines.");
  return { ...JSON.parse(match[1]), body: match[2].trimEnd() };
}

export function validateEntry(input: unknown, category: Category) {
  const entry = schema.parse(input);
  if (entry.category !== category.slug)
    throw Error("Category does not match folder.");
  for (const app of entry.applications) {
    if (!category.applications.some((a) => a.id === app))
      throw Error("Unknown application " + app);
  }
  return entry;
}

export function loadLibrary(root = join(process.cwd(), "content")) {
  const directory: Category[] = [];
  const items: Entry[] = [];
  const slugs = new Set<string>();
  function reserve(slug: string) {
    if (slugs.has(slug)) throw Error("Duplicate preview slug " + slug);
    slugs.add(slug);
  }
  for (const folder of readdirSync(root, { withFileTypes: true })) {
    if (!folder.isDirectory()) continue;
    const base = join(root, folder.name);
    const category = categorySchema.parse(
      JSON.parse(readFileSync(join(base, "category.json"), "utf8")),
    );
    if (category.slug !== folder.name)
      throw Error("Category slug must match " + base);
    if (!category.visible) continue;
    if (
      new Set(category.applications.map((a) => a.id)).size !==
      category.applications.length
    )
      throw Error("Duplicate application in " + base);
    directory.push(category);
    reserve(category.slug);
    for (const [folder, extension] of [
      ["articles", ".md"],
      ["references", ".json"],
    ]) {
      const location = join(base, folder);
      if (!existsSync(location)) continue;
      for (const name of readdirSync(location)) {
        if (!name.endsWith(extension)) continue;
        const file = join(location, name);
        try {
          const text = readFileSync(file, "utf8");
          const article = extension === ".md";
          const entry = validateEntry(
            article ? parseArticle(text) : JSON.parse(text),
            category,
          );
          if (!entry.published) continue;
          if (
            entry.slug + extension !== name ||
            (entry.kind === "original") !== article
          )
            throw Error(
              "File name or folder doesn't match the entry slug or kind.",
            );
          reserve(entry.slug);
          items.push(entry);
        } catch (error) {
          throw Error(file + "\n" + error);
        }
      }
    }
  }
  if (!directory.some((c) => c.slug === defaultCategory))
    throw Error("Missing Healthcare landing page.");
  items.sort(byPublication());
  return { directory, items };
}

let snapshot: ReturnType<typeof loadLibrary> | undefined;
function library() {
  if (process.env.NODE_ENV !== "production") return loadLibrary();
  return (snapshot ??= loadLibrary());
}
export function categories() {
  return library().directory;
}
export function entries(category?: string) {
  return library().items.filter(
    (entry) => !category || entry.category === category,
  );
}
export function findEntry(slug: string) {
  return library().items.find((entry) => entry.slug === slug);
}
