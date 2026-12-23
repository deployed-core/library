import { createHash } from "node:crypto";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";

const origin = "http://127.0.0.1:34672";
const server = spawn(
  process.execPath,
  [
    "node_modules/wrangler/bin/wrangler.js",
    "pages",
    "dev",
    "out",
    "--ip",
    "127.0.0.1",
    "--port",
    "34672",
    "--log-level",
    "error",
  ],
  { stdio: "inherit", env: { ...process.env, WRANGLER_SEND_METRICS: "false" } },
);
let browser;
try {
  for (let i = 0; i < 50; i++) {
    if (server.exitCode !== null) throw Error("Production server exited.");
    try {
      if ((await fetch(origin)).ok) break;
    } catch {}
    await wait(200);
  }
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  });
  const page = await browser.newPage();
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/*", (route) =>
    route.request().url().startsWith(origin) ? route.continue() : route.abort(),
  );
  const landing = await page.request.get(origin + "/?application=claims", {
    maxRedirects: 0,
  });
  assert.equal(landing.status(), 307);
  assert.equal(
    new URL(landing.headers().location, origin).href,
    origin + "/healthcare?application=claims",
  );
  await page.goto(origin);
  assert.equal(page.url(), origin + "/healthcare");
  const manifestUrl = await page
    .locator('link[rel="manifest"]')
    .getAttribute("href");
  assert.equal(manifestUrl, "/manifest.webmanifest");
  const manifestResponse = await page.request.get(origin + manifestUrl);
  assert.equal(manifestResponse.status(), 200);
  const manifest = await manifestResponse.json();
  assert.equal(manifest.start_url, "/healthcare");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.scope, "/");
  const appleIcon = await page
    .locator('link[rel="apple-touch-icon"]')
    .getAttribute("href");
  for (const size of [180, 192, 512]) {
    const src =
      size === 180
        ? appleIcon
        : manifest.icons.find((icon) => icon.sizes === `${size}x${size}`)?.src;
    assert.ok(src);
    const icon = await page.request.get(origin + src);
    assert.equal(icon.headers()["content-type"], "image/png");
    const png = await icon.body();
    assert.deepEqual(
      [png.readUInt32BE(16), png.readUInt32BE(20)],
      [size, size],
    );
  }
  assert.equal(
    await page.locator(".intro h1").textContent(),
    "AI in Healthcare",
  );
  assert.equal(await page.locator(".collection-nav").count(), 0);
  assert.equal(
    await page.locator(".brand").getAttribute("href"),
    "/healthcare",
  );
  assert.equal(
    await page.locator('link[rel="canonical"]').getAttribute("href"),
    "https://library.deployed.md/healthcare",
  );
  await page.waitForSelector(".arranged");
  for (const width of [1440, 1152, 980, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 820 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(130);
    const overlaps = await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll(".card"), (card) =>
        card.getBoundingClientRect(),
      );
      return (
        document.documentElement.scrollWidth > innerWidth ||
        cards.some((rect, i) =>
          cards
            .slice(i + 1)
            .some(
              (other) =>
                rect.top < other.bottom &&
                rect.bottom > other.top &&
                rect.left < other.right &&
                rect.right > other.left,
            ),
        )
      );
    });
    assert.equal(overlaps, false, "Layout at " + width);
  }
  await page.getByLabel("Filter by application").click();
  await page.getByRole("button", { name: "Clinical documentation" }).click();
  const filtered = origin + "/healthcare?application=documentation";
  await page.waitForURL(filtered);
  await page.waitForSelector(".arranged");
  assert.ok((await page.locator(".card").count()) >= 2);
  await page.getByLabel("Search library").fill("consultation");
  await page.locator('.hit[href="/healthcare/ambient-clinical-notes"]').click();
  await page.waitForSelector("dialog[open]");
  await page.waitForURL(origin + "/healthcare/ambient-clinical-notes");
  await page.keyboard.press("Escape");
  await page.waitForURL(filtered);
  assert.equal(
    await page.getByLabel("Search library").inputValue(),
    "consultation",
  );
  await page.getByTitle("Clear search").click();
  await page.getByLabel("Filter by application").click();
  await page.getByRole("button", { name: "Insurance & claims" }).click();
  await page.waitForURL(origin + "/healthcare?application=claims");
  assert.ok((await page.locator(".card").count()) >= 1);
  await page.locator(".card .save").first().click();
  await page.getByText("Saved", { exact: true }).click();
  assert.equal(await page.locator(".card").count(), 1);
  await page.locator(".hit").first().click();
  await page.waitForSelector("dialog[open]");
  await page.getByTitle("Close", { exact: true }).click();
  await page.waitForURL(origin + "/healthcare?saved=1");
  await page.reload();
  await page.waitForSelector(".arranged .card");
  assert.equal(await page.locator(".card").count(), 1);
  for (const path of [
    "/admin",
    "/api/manage",
    "/data/library.sqlite",
    "/healthcare/unknown-entry",
    "/preview/hidden-fixture.png",
    "/healthcare/ambient-clinical-notes/extra",
  ]) {
    assert.equal(
      (
        await page.request.get(origin + path, {
          headers: { "User-Agent": "Twitterbot" },
        })
      ).status(),
      404,
      path,
    );
  }
  const sitemap = await page.request.get(origin + "/sitemap.xml");
  const paths = [...(await sitemap.text()).matchAll(/<loc>(.*?)<\/loc>/g)].map(
    (match) => new URL(match[1]),
  );
  assert.equal(
    paths.length,
    1 +
      (await page.evaluate(async () => {
        const feed = await fetch("/healthcare");
        return new DOMParser()
          .parseFromString(await feed.text(), "text/html")
          .querySelectorAll(".card").length;
      })),
  );
  const previews = new Set();
  for (const url of paths) {
    assert.equal(url.origin, "https://library.deployed.md");
    const meta = await page.request.get(origin + url.pathname, {
      headers: { "User-Agent": "Twitterbot" },
    });
    assert.equal(meta.status(), 200);
    assert.equal(meta.headers()["x-content-type-options"], "nosniff");
    const html = await meta.text();
    const preview = "/preview/" + url.pathname.split("/").pop() + ".png";
    assert.ok(html.includes('rel="canonical" href="' + url.href + '"'));
    assert.ok(
      html.includes(
        'property="og:image" content="' + url.origin + preview + "?v=",
      ),
    );
    const image = await page.request.get(origin + preview);
    assert.equal(image.status(), 200);
    assert.equal(image.headers()["content-type"], "image/png");
    const bytes = await image.body();
    assert.deepEqual(
      [bytes.readUInt32BE(16), bytes.readUInt32BE(20)],
      [1200, 630],
    );
    previews.add(createHash("sha256").update(bytes).digest("hex"));
  }
  assert.equal(previews.size, paths.length);
  await page.goto(origin + "/healthcare/ambient-clinical-notes");
  await page.waitForSelector("dialog[open] .prose h2");
  await page.getByTitle("Close", { exact: true }).click();
  await page.waitForURL(origin + "/healthcare");
  assert.equal(await page.locator(".collection-nav select").count(), 0);
  assert.deepEqual(errors, []);
  for (const [slug, host] of [
    ["chatgpt-health", "platform.twitter.com"],
    ["ambient-listening-at-kaiser", "www.linkedin.com"],
  ]) {
    await page.goto(origin + "/healthcare/" + slug);
    const frame = page.locator("dialog[open] iframe");
    assert.equal(new URL(await frame.getAttribute("src")).host, host);
    assert.ok(await page.locator("dialog .original-link a").isVisible());
  }
  assert.deepEqual(errors, []);
  console.log("Cloudflare Pages browser test passed");
} finally {
  await browser?.close();
  server.kill();
}
