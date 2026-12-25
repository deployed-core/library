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
  const phone = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
  });
  const requests = [];
  await phone.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    requests.push(url.pathname);
    return route.continue();
  });
  await phone.goto(origin + "/healthcare");
  await phone.waitForSelector(".arranged");
  const lead = phone.locator(".card").first().locator("img.cover");
  if (await lead.count()) {
    assert.equal(await lead.getAttribute("loading"), "eager");
    assert.equal(await lead.getAttribute("fetchpriority"), "high");
  }
  assert.ok(!requests.some((path) => path.includes("/hospital.webp")));
  assert.ok(!requests.includes("/assets/logo.png"));
  const localCover = phone.locator(
    '.card:has(.hit[href="/healthcare/ambient-ai-scribes-pajama-time"]) img.cover',
  );
  if (await localCover.count()) {
    await localCover.scrollIntoViewIfNeeded();
    await localCover.evaluate((img) => img.decode());
    const source = await localCover.evaluate((img) => img.currentSrc);
    assert.ok(source.endsWith("-768.webp"));
    assert.ok((await (await phone.request.get(source)).body()).length < 150000);
  }
  await phone.close();
  const page = await browser.newPage();
  await page.addInitScript(() => {
    window.initialShift = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) window.initialShift += entry.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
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
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(resolve)),
    );
  });
  const shift = await page.evaluate(() => window.initialShift);
  assert.ok(shift <= 0.1, "Desktop layout shifted by " + shift);
  assert.equal(
    await page.locator(".card:visible").count(),
    await page.locator(".card").count(),
  );
  const sitemap = await page.request.get(origin + "/sitemap.xml");
  const paths = [...(await sitemap.text()).matchAll(/<loc>(.*?)<\/loc>/g)].map(
    (match) => new URL(match[1]),
  );
  const posts = paths.filter((url) =>
    /^\/healthcare\/[^/]+$/.test(url.pathname),
  );
  const feedCount = posts.length;
  const links = () =>
    page
      .locator(".card .hit")
      .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("href")));
  assert.equal((await links()).length, Math.min(feedCount, 24));
  for (let size = 24; size < feedCount; size += 24) {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const expected = Math.min(size + 24, feedCount);
    await page.waitForFunction(
      (count) => document.querySelectorAll(".card").length >= count,
      expected,
    );
    assert.equal((await links()).length, expected);
  }
  const allLinks = await links();
  assert.deepEqual(
    allLinks,
    posts.map((url) => url.pathname),
  );
  if (feedCount > 24) {
    await page.locator(".card .hit").last().click();
    await page.waitForSelector("dialog[open]");
    await page.keyboard.press("Escape");
    await page.waitForURL(origin + "/healthcare");
    assert.deepEqual(await links(), allLinks);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.reload();
    await page.waitForSelector(".arranged");
    const lastTitle = await page.request
      .get(origin + allLinks.at(-1))
      .then((r) => r.text())
      .then((html) =>
        page.evaluate(
          (html) =>
            new DOMParser()
              .parseFromString(html, "text/html")
              .querySelector("#reader-title").textContent,
          html,
        ),
      );
    await page.getByLabel("Search library").fill(lastTitle);
    await page.locator('.hit[href="' + allLinks.at(-1) + '"]').waitFor();
    await page.getByTitle("Clear search").click();
    await page.waitForFunction(
      () => document.querySelectorAll(".card").length === 24,
    );
  }
  const exported = [];
  for (let i = 1; i <= Math.ceil(feedCount / 24); i++) {
    const response = await page.request.get(
      origin + "/feeds/healthcare/" + i + ".json",
    );
    const batch = await response.json();
    assert.equal(batch.length, Math.min(24, feedCount - (i - 1) * 24));
    exported.push(...batch);
  }
  const dated = exported.filter((entry) => entry.publishedAt);
  const dates = dated.map((entry) => Date.parse(entry.publishedAt));
  assert.deepEqual(
    dates,
    [...dates].sort((a, b) => b - a),
  );
  assert.deepEqual(exported.slice(0, dated.length), dated);
  const oldest = dated.sort(
    (a, b) =>
      Date.parse(a.publishedAt) - Date.parse(b.publishedAt) ||
      a.slug.localeCompare(b.slug),
  )[0];
  await page.getByLabel("Sort", { exact: true }).click();
  await page.getByRole("button", { name: "Oldest" }).click();
  await page.waitForFunction(
    (slug) =>
      document.querySelector(".card .hit")?.getAttribute("href") ===
      "/healthcare/" + slug,
    oldest.slug,
  );
  await page.getByLabel("Sort", { exact: true }).click();
  await page.getByRole("button", { name: "Latest" }).click();
  assert.deepEqual(await links(), allLinks.slice(0, 24));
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
  const crawler = await browser.newPage({
    javaScriptEnabled: false,
    viewport: { width: 375, height: 800 },
  });
  await crawler.route("**/*", (route) =>
    route.request().url().startsWith(origin) ? route.continue() : route.abort(),
  );
  await crawler.goto(origin + "/healthcare");
  const guideLinks = await crawler
    .locator(".reading-links a[href*='/guides/']")
    .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("href")));
  assert.equal(guideLinks.length, 4);
  for (const href of guideLinks) {
    await crawler.goto(origin + href);
    assert.ok(await crawler.locator("h1").isVisible());
    assert.ok(
      await crawler.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    const links = await crawler
      .locator(".guide li a")
      .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("href")));
    assert.ok(links.length > 0);
    if (href.endsWith("/archive")) assert.deepEqual(links, allLinks);
  }
  await crawler.goto(origin + "/healthcare/ambient-clinical-notes");
  assert.ok(
    await crawler.locator("article.page .prose h2").first().isVisible(),
  );
  assert.ok(
    await crawler
      .locator('article.page a[href="/healthcare/guides/doctors"]')
      .isVisible(),
  );
  await crawler.close();
  const rss = await page.request.get(origin + "/healthcare.xml");
  assert.equal(rss.status(), 200);
  assert.deepEqual(
    await page.evaluate(
      (xml) =>
        Array.from(
          new DOMParser()
            .parseFromString(xml, "text/xml")
            .querySelectorAll("item guid"),
          (g) => g.textContent,
        ),
      await rss.text(),
    ),
    posts.slice(0, 50).map((p) => p.href),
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
    const schema = await page.evaluate((text) => {
      const doc = new DOMParser().parseFromString(text, "text/html");
      return JSON.parse(
        doc.querySelector('script[type="application/ld+json"]').textContent,
      );
    }, html);
    assert.equal(schema.url, url.href);
    if (url.pathname.endsWith("/ambient-clinical-notes"))
      assert.equal(schema["@type"], "Article");
    if (url.pathname.endsWith("/chatgpt-health"))
      assert.equal(schema["@type"], "WebPage");
    const preview =
      "/preview/" +
      (url.pathname.includes("/guides/") ? "guide-" : "") +
      url.pathname.split("/").pop() +
      ".png";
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
  await page
    .context()
    .grantPermissions(["clipboard-read", "clipboard-write"], { origin });
  const copyLink = page.getByRole("button", { name: "Copy link" });
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 820 });
    await copyLink.hover();
    await page
      .locator("dialog[open]")
      .evaluate((dialog) =>
        Promise.all(
          dialog.getAnimations().map((animation) => animation.finished),
        ),
      );
    const before = await copyLink.boundingBox();
    await copyLink.click();
    await copyLink.locator(".lucide-check").waitFor();
    assert.equal(
      await page.evaluate(() => navigator.clipboard.readText()),
      page.url(),
    );
    assert.deepEqual(await copyLink.boundingBox(), before);
    assert.equal(
      await copyLink.evaluate((el) => getComputedStyle(el).backgroundColor),
      "rgba(0, 0, 0, 0)",
    );
    await copyLink.locator(".lucide-check").waitFor({ state: "detached" });
  }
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
