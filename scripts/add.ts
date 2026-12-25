import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { defaultCategory, slugify } from "../lib/categories";
import { importLink } from "../lib/import";
import { categories, entries, validateEntry } from "../lib/store";

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      date: { type: "string" },
      application: { type: "string", multiple: true },
      publish: { type: "boolean" },
      "from-draft": { type: "string" },
      slug: { type: "string" },
    },
  });
  const draft = values["from-draft"];
  if (
    draft !== undefined
      ? !draft ||
        slugify(draft) !== draft ||
        !values.publish ||
        positionals.length
      : positionals.length !== 1
  ) {
    throw Error(
      "Provide one public HTTPS URL or use --from-draft=<slug> --publish.",
    );
  }
  const category = categories().find((c) => c.slug === defaultCategory)!;
  const drafts = join("data", "drafts");
  const source = draft
    ? JSON.parse(readFileSync(join(drafts, draft + ".json"), "utf8"))
    : await importLink(positionals[0]);
  const now = Date.now();
  const entry = validateEntry(
    {
      ...source,
      slug: values.slug ?? (draft || slugify(source.title)),
      applications: values.application ?? source.applications,
      publishedAt: values.date ?? source.publishedAt,
      added: now,
      updated: now,
      published: !!values.publish,
    },
    category,
  );
  if (entry.kind === "original")
    throw Error("Write original articles in Markdown.");
  if (entries().some((e) => e.url === entry.url))
    throw Error("This link is already published.");
  if ([...categories(), ...entries()].some((e) => e.slug === entry.slug))
    throw Error("This slug is taken. Specify a unique --slug.");
  const folder = entry.published
    ? join("content", category.slug, "references")
    : drafts;
  const file = join(folder, entry.slug + ".json");
  mkdirSync(folder, { recursive: true });
  writeFileSync(file, JSON.stringify(entry, null, 2) + "\n", { flag: "wx" });
  console.log("Created " + file);
  if (!entry.published)
    console.log(
      "After reviewing the draft, run npm run add -- --from-draft=" +
        entry.slug +
        " --publish",
    );
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
