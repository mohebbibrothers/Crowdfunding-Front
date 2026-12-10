/**
 * QA نهاییِ صفحهٔ حرکت: ناوبری از فهرست، کارت چسبان، کپی اشتراک، ۴۰۴، تبلت.
 */
import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";

const BASE = process.env.BASE ?? "http://127.0.0.1:3073";
const OUT = process.env.OUT ?? "/home/user/shots-final";
const SLUG = "release-father-workshop-debt";
await mkdir(OUT, { recursive: true });

const log = [];
const errors = [];
const say = (value) => {
  log.push(value);
  console.log(value);
};

const browser = await chromium.launch();

async function makeContext(options) {
  const ctx = await browser.newContext({ deviceScaleFactor: 2, ...options });
  ctx.setDefaultTimeout(45000);
  ctx.setDefaultNavigationTimeout(45000);
  return ctx;
}

// ── ۱) ناوبری از فهرست به صفحهٔ حرکت ───────────────────────────────────────
{
  const ctx = await makeContext({
    viewport: { width: 1440, height: 950 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const page = await ctx.newPage();
  page.on("console", (m) => m.type() === "error" && errors.push(`list: ${m.text().slice(0, 200)}`));
  await page.goto(`${BASE}/campaigns`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);
  const cardLinks = await page.locator('a[href*="/campaigns/"]').count();
  say(`list → campaign links: ${cardLinks}`);
  if (cardLinks) {
    await page.locator('a[href*="/campaigns/"]').first().click();
    await page.waitForURL(/\/campaigns\/[^/]+$/, { timeout: 20000 });
    say(`navigated to: ${new URL(page.url()).pathname}`);
    await page.waitForTimeout(1200);
  }

  // ── کارت چسبان دسکتاپ در اسکرول ──────────────────────────────────────────
  await page.evaluate(() => window.scrollTo(0, 1500));
  await page.waitForTimeout(700);
  const cardBox = await page.getByTestId("checkout-cta-desktop").boundingBox();
  say(`sticky card CTA top after scroll(1500): ${cardBox ? Math.round(cardBox.y) : "not visible"}`);
  await page.screenshot({ path: `${OUT}/01-desktop-scrolled-sticky.png` });

  // ── نوار بخش‌ها با اسکرول همگام است؟ ─────────────────────────────────────
  // ── کارت چسبان در اسکرول ──────────────────────────────────────────────────
  const stickyTops = [];
  for (const top of [800, 1400, 2000, 2600]) {
    await page.evaluate((value) => window.scrollTo(0, value), top);
    await page.waitForTimeout(320);
    const box = await page.getByTestId("checkout-cta-desktop").boundingBox();
    stickyTops.push(`${top}→${Math.round(box.y)}`);
  }
  say(`sticky card CTA top (scroll→y): ${stickyTops.join(" ")}`);

  // ── همگامی نوار بخش‌ها ───────────────────────────────────────────────────
  const navAt = [];
  for (const top of [0, 2000, 2600, 3200]) {
    await page.evaluate((value) => window.scrollTo(0, value), top);
    await page.waitForTimeout(320);
    const active = await page.evaluate(
      () =>
        document
          .querySelector('nav[aria-label="بخش‌های این حرکت"] [aria-current="true"]')
          ?.textContent?.trim() ?? "(none)",
    );
    navAt.push(`${top}:${active}`);
  }
  say(`section nav active: ${navAt.join(" ")}`);
  await page.screenshot({ path: `${OUT}/01-desktop-scrolled-sticky.png` });

  // ── کپی پیوند ────────────────────────────────────────────────────────────
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);
  const copyButton = page.getByRole("button", { name: /کپی پیوند حرکت/ });
  await copyButton.click();
  await page.waitForTimeout(500);
  const copyLabel = await copyButton.innerText();
  say(`copy button label after click: ${copyLabel.trim()}`);

  // ── ۴۰۴ واقعی ────────────────────────────────────────────────────────────
  const response = await page.goto(`${BASE}/campaigns/ghost-campaign`, {
    waitUntil: "domcontentloaded",
  });
  say(`/campaigns/ghost-campaign status: ${response.status()}`);
  const robots = await page
    .locator('meta[name="robots"]')
    .getAttribute("content")
    .catch(() => "n/a");
  say(`noindex meta: ${robots}`);
  await ctx.close();
}

// ── ۲) تبلت و موبایل ۳۶۰ ──────────────────────────────────────────────────
for (const [width, height, name] of [
  [820, 1180, "03-tablet-820"],
  [360, 780, "04-mobile-360"],
  [1440, 950, "05-desktop-1440"],
]) {
  const ctx = await makeContext({ viewport: { width, height } });
  const page = await ctx.newPage();
  page.on(
    "console",
    (m) => m.type() === "error" && errors.push(`${width}px: ${m.text().slice(0, 200)}`),
  );
  await page.goto(`${BASE}/campaigns/${SLUG}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1100);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  say(`${width}px overflow: ${overflow}`);
  await page.screenshot({ path: `${OUT}/${name}.png` });
  await page.screenshot({ path: `${OUT}/${name}-full.png`, fullPage: true });
  await ctx.close();
}

say(`\nconsole errors: ${errors.length ? JSON.stringify([...new Set(errors)], null, 1) : "none"}`);
await browser.close();
