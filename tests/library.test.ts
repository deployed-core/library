import { spawnSync } from "node:child_process";
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  publicAddress,
  metadata,
  allowsFrame,
  importLink,
} from "../lib/import";
import { socialLink, blank } from "../lib/model";
import { entries, findEntry, loadLibrary, categories } from "../lib/store";

test("social post URLs use only supported hosts and post IDs", () => {
  assert.equal(
    socialLink("https://twitter.com/user/status/12345?s=1")?.id,
    "12345",
  );
  assert.equal(socialLink("https://x.com/i/web/status/12345")?.kind, "x");
  assert.equal(
    socialLink("https://x.com.evil.invalid/user/status/12345"),
    undefined,
  );
  assert.equal(
    socialLink(
      "https://www.linkedin.com/posts/a-title-activity-7257157359641255936-x",
    )?.embed,
    "https://www.linkedin.com/embed/feed/update/urn:li:activity:7257157359641255936",
  );
  assert.equal(
    socialLink(
      "https://www.linkedin.com/feed/update/urn:li:share:7257157359641255936/",
    )?.kind,
    "linkedin",
  );
});
test("preview parsing uses social tags first and handles HTML entities", () => {
  const meta = metadata(
    '<title>Fallback</title><meta content="Test &amp; Company" property="og:title"><meta name="description" content="Summary"><meta property="og:image" content="/image.jpg">',
  );
  assert.equal(meta.title, "Test & Company");
  assert.equal(meta.summary, "Summary");
  assert.equal(meta.image, "/image.jpg");
  assert.equal(
    metadata("<blockquote><p>A post</p></blockquote>").summary,
    "A post",
  );
});
test("the importer checks public addresses and framing permissions", async () => {
  for (const addr of [
    "127.0.0.1",
    "169.254.169.254",
    "::1",
    "::ffff:127.0.0.1",
    "10.1.2.3",
    "fd00::1",
  ])
    assert.equal(publicAddress(addr), false);
  assert.equal(publicAddress("8.8.8.8"), true);
  assert.equal(allowsFrame({ "x-frame-options": "SAMEORIGIN" }), false);
  assert.equal(
    allowsFrame({ "content-security-policy": "frame-ancestors 'self'" }),
    false,
  );
  assert.equal(allowsFrame({}), true);
  await assert.rejects(importLink("https://127.0.0.1/"));
  await assert.rejects(importLink("file:///tmp/abc"));
});
test("the published library contains Healthcare articles and references", () => {
  assert.deepEqual(
    categories().map((c) => c.slug),
    ["healthcare"],
  );
  assert.match(
    findEntry("ambient-clinical-notes")!.body,
    /## Follow one sentence/,
  );
  assert.equal(findEntry("chatgpt-health")?.kind, "x");
  assert.equal(findEntry("ambient-listening-at-kaiser")?.kind, "linkedin");
  assert.ok(
    entries("healthcare").every(
      (e) => e.published && e.summary && e.applications.length,
    ),
  );
  assert.deepEqual(entries("unknown"), []);
});

test("drafts and hidden categories are excluded and invalid links fail validation", (t) => {
  const root = mkdtempSync(join(tmpdir(), "library-test-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const base = join(root, "healthcare");
  const hidden = join(root, "hidden");
  mkdirSync(join(base, "references"), { recursive: true });
  mkdirSync(hidden);
  const category = categories()[0];
  writeFileSync(join(base, "category.json"), JSON.stringify(category));
  writeFileSync(
    join(hidden, "category.json"),
    JSON.stringify({ ...category, slug: "hidden", visible: false }),
  );
  const file = join(base, "references", "fixture.json");
  const entry = {
    ...blank(),
    slug: "fixture",
    title: "Fixture",
    kind: "article",
    url: "https://example.org",
    applications: ["claims"],
    summary: "Testing",
  };
  writeFileSync(file, JSON.stringify(entry));
  assert.deepEqual(loadLibrary(root), { directory: [category], items: [] });
  writeFileSync(file, JSON.stringify({ ...entry, published: true }));
  assert.equal(loadLibrary(root).items.length, 1);
  for (const changes of [
    { applications: ["unlisted"] },
    { url: "javascript:alert(1)" },
    { cover: "/assets/absent.jpg" },
    { slug: "other" },
    { kind: "x" },
    { category: "hidden" },
  ]) {
    writeFileSync(
      file,
      JSON.stringify({ ...entry, published: true, ...changes }),
    );
    assert.throws(() => loadLibrary(root), /fixture.json/);
  }
});

test("reviewed drafts produce a local reference and refuse to overwrite it", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "library-import-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const content = join(cwd, "content", "healthcare");
  mkdirSync(content, { recursive: true });
  mkdirSync(join(cwd, "data", "drafts"), { recursive: true });
  writeFileSync(
    join(content, "category.json"),
    JSON.stringify({ ...categories()[0], illustration: "" }),
  );
  const draft = {
    ...blank(),
    slug: "fixture",
    title: "Fixture",
    kind: "article",
    url: "https://example.org",
    applications: ["claims"],
    summary: "Testing",
  };
  writeFileSync(
    join(cwd, "data", "drafts", "fixture.json"),
    JSON.stringify(draft),
  );
  const run = () =>
    spawnSync(
      process.execPath,
      [
        "--import",
        require.resolve("tsx"),
        join(process.cwd(), "scripts", "add.ts"),
        "--from-draft=fixture",
        "--publish",
      ],
      { cwd, encoding: "utf8" },
    );
  const first = run();
  assert.equal(first.status, 0, first.stderr);
  const result = loadLibrary(join(cwd, "content")).items;
  assert.equal(result[0].url, draft.url);
  assert.equal(result[0].published, true);
  assert.match(run().stderr, /already published/);
});
