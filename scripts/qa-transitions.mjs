import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const SHOTS = join(ROOT, ".shots");
const BASE = process.env.QA_BASE ?? "http://127.0.0.1:3000";
const VIEWPORT = { width: 1440, height: 900 };

const report = { base: BASE, scenarios: [], consoleErrors: [], pageErrors: [], httpErrors: [] };
let browser;

async function shot(page, file) {
  try {
    await page.screenshot({ path: join(SHOTS, file), animations: "allow" });
  } catch (error) {
    report.consoleErrors.push(`screenshot ${file}: ${error.message}`);
  }
}

async function frames(entry, page, prefix, times, start, probe, probeArg) {
  entry.frames = [];
  for (const t of times) {
    const wait = Math.max(0, start + t - Date.now());
    if (wait) await page.waitForTimeout(wait);
    if (probe) {
      try {
        entry.frames.push({ t, ...(await page.evaluate(probe, probeArg)) });
      } catch (error) {
        entry.frames.push({ t, probeError: error.message });
      }
    }
    await shot(page, `${prefix}-${String(t).padStart(4, "0")}.png`);
  }
}

const cloneProbe = () => {
  const clone = document.querySelector("body > img");
  const rect = clone?.getBoundingClientRect();
  return {
    clone: rect
      ? { w: Math.round(rect.width), h: Math.round(rect.height), top: Math.round(rect.top) }
      : null,
    scrollY: Math.round(window.scrollY),
    path: location.pathname,
  };
};

const curtainProbe = (selector) => {
  const root = document.querySelector(selector);
  const top = root?.querySelector('[data-curtain-panel="top"]');
  const bottom = root?.querySelector('[data-curtain-panel="bottom"]');
  const letter = root?.querySelector("[data-curtain-letter]");
  const words = Array.from(document.querySelectorAll("[data-hero-word]"));
  const offsets = words.map((word) =>
    Math.round(
      word.getBoundingClientRect().top - (word.parentElement?.getBoundingClientRect().top ?? 0)
    )
  );
  return {
    visibility: root ? getComputedStyle(root).visibility : "missing",
    display: root ? getComputedStyle(root).display : "missing",
    topY: top ? Math.round(top.getBoundingClientRect().top) : null,
    bottomY: bottom ? Math.round(bottom.getBoundingClientRect().bottom) : null,
    letterY: letter ? Math.round(letter.getBoundingClientRect().top) : null,
    textOffset: offsets.length ? Math.max(...offsets) : null,
    textVisible: words.length ? getComputedStyle(words[0]).visibility === "visible" : null,
    path: location.pathname,
  };
};

async function contactSheet(prefix, times, columns = 3) {
  const files = times.map((t) => `${prefix}-${String(t).padStart(4, "0")}.png`);
  const cells = files
    .map(
      (file) =>
        `<figure><img src="${file}"><figcaption>${file.replace(".png", "")}</figcaption></figure>`
    )
    .join("");
  const html = `<!doctype html><meta charset="utf-8"><style>
    body{margin:0;background:#111;color:#eee;font:12px monospace}
    main{display:grid;grid-template-columns:repeat(${columns},1fr);gap:8px;padding:8px}
    figure{margin:0}img{display:block;width:100%;height:auto}figcaption{padding:4px}
  </style><main>${cells}</main>`;
  await writeFile(join(SHOTS, `${prefix}-sheet.html`), html);

  const page = await browser.newPage({ viewport: { width: columns * 480, height: 900 } });
  await page.goto(pathToFileURL(join(SHOTS, `${prefix}-sheet.html`)).href);
  await page.waitForLoadState("load");
  await page.screenshot({ path: join(SHOTS, `${prefix}-sheet.png`), fullPage: true });
  await page.close();
}

async function newPage(options = {}) {
  const context = await browser.newContext({ viewport: VIEWPORT, ...options });
  const page = await context.newPage();
  page.on("console", (msg) => {
    if (msg.type() === "error") report.consoleErrors.push(msg.text());
  });
  page.on("pageerror", (error) => report.pageErrors.push(error.message));
  page.on("response", (res) => {
    if (res.status() >= 400) report.httpErrors.push(`${res.status()} ${res.url()}`);
  });
  return { context, page };
}

async function waitForCurtainIdle(page, selector = "[data-entry-curtain]") {
  await page.waitForFunction(
    (sel) => {
      const el = document.querySelector(sel);
      if (!el) return true;
      const style = getComputedStyle(el);
      return style.display === "none" || style.visibility === "hidden";
    },
    selector,
    { timeout: 8000 }
  );
}

async function landingReady(page, seen = true) {
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  if (seen) await page.evaluate(() => sessionStorage.setItem("kbp-entry", "1"));
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("a[data-shared-image] img");
}

async function scenario(name, fn) {
  const entry = { name, result: {} };
  try {
    entry.result = await fn(entry);
    entry.status = "PASS";
  } catch (error) {
    entry.status = "FAIL";
    entry.error = error.message;
  }
  report.scenarios.push(entry);
  console.log(`${entry.status} ${name}`);
}

await mkdir(SHOTS, { recursive: true });
browser = await chromium.launch({ headless: true });

await scenario("entry-curtain-reveal", async (entry) => {
  const { context, page } = await newPage();
  const times = [0, 200, 450, 650, 850, 1100, 1400, 1700, 2100, 2600];
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  // useGSAP writes this on hydration, so the clock starts with the animation.
  await page.waitForFunction(() => sessionStorage.getItem("kbp-entry") === "1", null, {
    timeout: 8000,
  });
  const start = Date.now();
  await frames(entry, page, "entry", times, start, curtainProbe, "[data-entry-curtain]");
  await waitForCurtainIdle(page);
  const hidden = await page.locator("[data-entry-curtain]").evaluate(
    (el) => getComputedStyle(el).display === "none" || getComputedStyle(el).visibility === "hidden"
  );
  await context.close();
  const held = entry.frames.find((f) => f.t === 450);
  const last = entry.frames.at(-1);
  if (!hidden) throw new Error("entry curtain still visible");
  if (held && held.topY > 1) throw new Error("entry curtain lifted before the hold ended");
  if (!(last.topY < -100)) throw new Error("entry panels did not lift");
  if (!(held.textOffset > 4)) throw new Error("hero text revealed before the curtain cleared");
  if (!(last.textOffset <= 4)) throw new Error("hero text did not finish its entrance");
  return { curtainHidden: hidden, textOffset: last.textOffset };
});

await scenario("refresh-text-entrance", async (entry) => {
  const { context, page } = await newPage();
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  await page.evaluate(() => sessionStorage.setItem("kbp-entry", "1"));
  const start = Date.now();
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  const times = [0, 200, 600, 1000, 1400, 1800];
  await frames(entry, page, "refresh-text", times, start, curtainProbe, "[data-entry-curtain]");
  await context.close();
  const first = entry.frames[0];
  const last = entry.frames.at(-1);
  if (first.display !== "none") throw new Error("entry curtain shown after refresh");
  if (first.textVisible && !(first.textOffset > 4)) {
    throw new Error("hero text visible before refresh entrance");
  }
  if (!(last.textVisible && last.textOffset <= 4)) {
    throw new Error("hero text did not finish after refresh");
  }
  return { entryDisplay: first.display, textOffset: last.textOffset };
});

await scenario("section-to-home-text", async (entry) => {
  const { context, page } = await newPage();
  await landingReady(page);
  await page.evaluate(() => document.querySelector('a[href="/sejarah"]').click());
  await page.waitForURL((url) => url.pathname === "/sejarah", { timeout: 10000 });
  await waitForCurtainIdle(page, ".kbp-curtain--route");

  const times = [0, 150, 300, 500, 700, 900, 1100, 1400, 1700, 2100, 2600, 3200];
  const start = Date.now();
  await page.evaluate(() => document.querySelector('a[href="/"]').click());
  await frames(entry, page, "section-home-text", times, start, curtainProbe, ".kbp-curtain--route");
  await page.waitForURL((url) => url.pathname === "/", { timeout: 10000 });
  await page.waitForTimeout(1200);
  await context.close();
  const covered = entry.frames.find((f) => f.t === 700);
  const last = entry.frames.at(-1);
  if (covered?.visibility !== "visible") throw new Error("route curtain not visible at 700ms");
  if (!(covered.textOffset === null || covered.textOffset > 4)) {
    throw new Error("hero text entered before the route curtain cleared");
  }
  if (!(last.textOffset <= 4)) throw new Error("hero text did not finish after section-to-home");
  return { path: last.path, textOffset: last.textOffset };
});

for (const [label, index] of [["left", 0], ["middle", 1], ["right", 2]]) {
  await scenario(`shared-image-${label}`, async (entry) => {
    const { context, page } = await newPage();
    await landingReady(page);
    const cards = page.locator("a[data-shared-image]");
    const count = await cards.count();
    const times = [0, 120, 260, 420, 600, 800, 1050, 1300];
    await cards.nth(index).scrollIntoViewIfNeeded();
    const start = Date.now();
    await page.evaluate((i) => document.querySelectorAll("a[data-shared-image]")[i].click(), index);
    await frames(entry, page, `shared-${label}`, times, start, cloneProbe);
    await page.waitForURL(/\/paket\//, { timeout: 10000 });
    await page.waitForTimeout(1500);
    const state = await page.evaluate(() => ({
      path: location.pathname,
      scrollY: window.scrollY,
      leftoverClones: document.querySelectorAll("body > img").length,
    }));
    await context.close();
    const atStart = entry.frames.find((f) => f.t === 120)?.clone;
    const maxW = Math.max(...entry.frames.map((f) => f.clone?.w ?? 0));
    if (!atStart || !maxW) throw new Error("clone missing during expand");
    if (count !== 3) throw new Error(`expected 3 featured cards, got ${count}`);
    if (!(maxW > atStart.w)) throw new Error("clone did not expand");
    if (maxW < VIEWPORT.width - 5) throw new Error("clone did not fill viewport");
    if (state.leftoverClones !== 0) throw new Error("clone left in DOM");
    if (state.scrollY !== 0) throw new Error(`detail scrolled to ${state.scrollY}`);
    return { cards: count, ...state };
  });
}

await scenario("detail-to-home-curtain", async (entry) => {
  const { context, page } = await newPage();
  await page.goto(`${BASE}/paket/paket-edukasi`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('a[href="/"]');
  const times = [0, 150, 300, 500, 700, 900, 1100, 1400, 1700, 2100, 2600, 3200];
  const start = Date.now();
  await page.evaluate(() => document.querySelector('a[href="/"]').click());
  await frames(entry, page, "home-curtain", times, start, curtainProbe, ".kbp-curtain--route");
  await page.waitForURL((url) => url.pathname === "/", { timeout: 10000 });
  await page.waitForTimeout(1200);
  const state = await page.evaluate(() => {
    const el = document.querySelector(".kbp-curtain--route");
    return {
      path: location.pathname,
      visibility: el ? getComputedStyle(el).visibility : "missing",
    };
  });
  await context.close();
  const covered = entry.frames.find((f) => f.t === 700);
  const last = entry.frames.at(-1);
  if (covered?.visibility !== "visible") throw new Error("curtain not visible at 700ms");
  if (!(covered.topY <= 1 && covered.bottomY >= VIEWPORT.height - 1)) {
    throw new Error("curtain panels did not cover the viewport");
  }
  if (!(covered.textOffset === null || covered.textOffset > 4)) {
    throw new Error("hero text entered before the curtain cleared");
  }
  if (!(last.textOffset <= 4)) throw new Error("hero text did not finish after detail-to-home");
  if (state.visibility !== "hidden") throw new Error("curtain left visible after reveal");
  return state;
});

await scenario("detail-to-catalog-curtain", async (entry) => {
  const { context, page } = await newPage();
  await page.goto(`${BASE}/paket/paket-sambang-kampung`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector('a[href="/paket"]');
  const times = [0, 150, 300, 500, 700, 900, 1100, 1400, 1700];
  const start = Date.now();
  await page.evaluate(() => document.querySelector('a[href="/paket"]').click());
  await frames(entry, page, "catalog-curtain", times, start, curtainProbe, ".kbp-curtain--route");
  await page.waitForURL((url) => url.pathname === "/paket", { timeout: 10000 });
  await page.waitForTimeout(1200);
  const state = await page.evaluate(() => ({
    path: location.pathname,
    cards: document.querySelectorAll("a[data-shared-image]").length,
    curtain: getComputedStyle(document.querySelector(".kbp-curtain--route")).visibility,
  }));
  await context.close();
  const covered = entry.frames.find((f) => f.t === 700);
  if (covered?.visibility !== "visible") throw new Error("catalog curtain not visible at 700ms");
  if (!(covered.topY <= 1 && covered.bottomY >= VIEWPORT.height - 1)) {
    throw new Error("catalog curtain did not cover the viewport");
  }
  if (state.path !== "/paket") throw new Error("catalog route not reached");
  if (state.cards !== 7) throw new Error(`catalog has ${state.cards} cards, expected 7`);
  if (state.curtain !== "hidden") throw new Error("curtain left visible after reveal");
  return state;
});

await scenario("section-curtains", async () => {
  const { context, page } = await newPage();
  await landingReady(page);
  const paths = ["/sejarah", "/paket", "/stories", "/pelestarian", "/galeri", "/reservasi"];
  const covered = {};

  for (const path of paths) {
    await page.waitForSelector(`a[href="${path}"]`);
    await page.evaluate((href) => document.querySelector(`a[href="${href}"]`).click(), path);
    await page.waitForFunction(
      () => {
        const root = document.querySelector(".kbp-curtain--route");
        if (!root || getComputedStyle(root).visibility !== "visible") return false;
        const top = root.querySelector('[data-curtain-panel="top"]');
        const bottom = root.querySelector('[data-curtain-panel="bottom"]');
        return (
          top.getBoundingClientRect().top <= 1 &&
          bottom.getBoundingClientRect().bottom >= window.innerHeight - 1
        );
      },
      null,
      { timeout: 4000 }
    );
    covered[path] = true;
    await page.waitForURL((url) => url.pathname === path, { timeout: 10000 });
    await waitForCurtainIdle(page, ".kbp-curtain--route");
  }

  await context.close();
  return covered;
});

await scenario("public-routes", async () => {
  const paths = ["/sejarah", "/paket", "/stories", "/pelestarian", "/galeri", "/reservasi"];
  const statuses = {};
  for (const path of paths) {
    const res = await fetch(`${BASE}${path}`);
    statuses[path] = res.status;
    if (res.status !== 200) throw new Error(`${path} returned ${res.status}`);
  }
  return statuses;
});

await scenario("reduced-motion", async () => {
  const { context, page } = await newPage({ reducedMotion: "reduce" });
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(300);
  const entryDisplay = await page
    .locator("[data-entry-curtain]")
    .evaluate((el) => getComputedStyle(el).display);
  const cards = page.locator("a[data-shared-image]");
  await cards.nth(1).click({ force: true, noWaitAfter: true });
  await page.waitForURL(/\/paket\//, { timeout: 10000 });
  const clones = await page.evaluate(() => document.querySelectorAll("body > img").length);
  await page.locator('a[href="/"]').first().click({ force: true, noWaitAfter: true });
  await page.waitForURL((url) => url.pathname === "/", { timeout: 10000 });
  const routeVisibility = await page
    .locator(".kbp-curtain--route")
    .evaluate((el) => getComputedStyle(el).visibility);
  const textOffset = await page.locator("[data-hero-word]").first().evaluate((el) =>
    Math.round(el.getBoundingClientRect().top - el.parentElement.getBoundingClientRect().top)
  );
  await context.close();
  if (textOffset > 4) throw new Error("hero text hidden under reduced motion");
  return { entryDisplay, clones, routeVisibility, textOffset };
});

for (const [prefix, times, columns] of [
  ["entry", [0, 200, 450, 650, 850, 1100, 1400, 1700, 2100, 2600], 3],
  ["refresh-text", [0, 200, 600, 1000, 1400, 1800], 3],
  ["shared-left", [0, 120, 260, 420, 600, 800, 1050, 1300], 2],
  ["shared-middle", [0, 120, 260, 420, 600, 800, 1050, 1300], 2],
  ["shared-right", [0, 120, 260, 420, 600, 800, 1050, 1300], 2],
  ["home-curtain", [0, 150, 300, 500, 700, 900, 1100, 1400, 1700, 2100, 2600, 3200], 3],
  ["section-home-text", [0, 150, 300, 500, 700, 900, 1100, 1400, 1700, 2100, 2600, 3200], 3],
  ["catalog-curtain", [0, 150, 300, 500, 700, 900, 1100, 1400, 1700], 3],
]) {
  await contactSheet(prefix, times, columns);
}

await writeFile(join(SHOTS, "report.json"), JSON.stringify(report, null, 2));
console.log(
  JSON.stringify(
    report.scenarios.map((s) => ({ name: s.name, status: s.status, result: s.result, error: s.error })),
    null,
    2
  )
);
console.log(`consoleErrors=${report.consoleErrors.length} httpErrors=${report.httpErrors.length} pageErrors=${report.pageErrors.length}`);

await browser.close();
process.exit(
  report.scenarios.every((s) => s.status === "PASS") &&
    report.consoleErrors.length === 0 &&
    report.httpErrors.length === 0 &&
    report.pageErrors.length === 0
    ? 0
    : 1
);
