/**
 * عکس‌های QA صفحهٔ حرکت در اندازه‌ها و حالت‌های کلیدی.
 * اجرا: BASE=http://127.0.0.1:3071 SLUG=heart-surgery-little-zahra node tools/detail-shots.mjs
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://127.0.0.1:3071";
const SLUG = process.env.SLUG ?? "heart-surgery-little-zahra";
const OUT = process.env.OUT ?? "/home/user/shots-detail";
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const errors = [];

async function run(name, viewport, action) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.on("pageerror", (error) => errors.push(`[${name}] ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error" && !message.text().includes("Failed to load resource")) {
      errors.push(`[${name}] ${message.text()}`);
    }
  });
  await page.goto(`${BASE}/campaigns/${SLUG}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1800);
  if (action) await action(page);
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/${name}.png` });
  const overflow = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    cw: document.documentElement.clientWidth,
  }));
  if (overflow.sw > overflow.cw + 1)
    errors.push(`[${name}] سرریز افقی ${overflow.sw}>${overflow.cw}`);
  await ctx.close();
}

await run("desktop-1440", { width: 1440, height: 900 });
await run("desktop-full", { width: 1440, height: 2400 });
await run("laptop-1180", { width: 1180, height: 820 });
await run("tablet-820", { width: 820, height: 1000 });
await run("mobile-390", { width: 390, height: 844 });
await run("mobile-360", { width: 360, height: 740 });
await run("mobile-scrolled", { width: 390, height: 844 }, async (page) => {
  await page.evaluate(() => window.scrollTo(0, 1200));
});
await run("checkout-open", { width: 390, height: 844 }, async (page) => {
  await page.locator('button:has-text("سهیم")').last().click();
  await page.waitForTimeout(700);
});
await run("checkout-desktop", { width: 1440, height: 900 }, async (page) => {
  await page.locator('button:has-text("سهیم")').first().click();
  await page.waitForTimeout(700);
});
await run("dark-desktop", { width: 1440, height: 900 }, async (page) => {
  await page.evaluate(() => document.documentElement.classList.add("dark"));
});

await browser.close();
console.log(
  errors.length ? `⚠️ ${errors.length} مشکل:\n${errors.join("\n")}` : "✅ بدون خطا و سرریز",
);
console.log(`عکس‌ها: ${OUT}`);
