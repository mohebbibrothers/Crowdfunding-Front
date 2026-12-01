/**
 * عکس‌های کنترل کیفیت صفحهٔ حرکت‌ها در سه اندازه + حالت‌های کلیدی.
 * اجرا: BASE=http://127.0.0.1:3070 node tools/campaigns-shots.mjs
 */

import { mkdirSync } from "node:fs";

import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://127.0.0.1:3070";
const OUT = process.env.OUT ?? "/home/user/shots-campaigns";
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const errors = [];

async function shot(name, viewport, path = "/campaigns", action) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`[${name}] ${message.text()}`);
  });
  page.on("pageerror", (error) => errors.push(`[${name}] ${error.message}`));
  await page.goto(`${BASE}${path}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
  if (action) await action(page);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: viewport.height < 700 });
  // پیمایش تا انتها: بررسی خطای چیدمان
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(500);
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  if (overflow.scrollWidth > overflow.clientWidth + 1) {
    errors.push(`[${name}] سرریز افقی: ${overflow.scrollWidth} > ${overflow.clientWidth}`);
  }
  await context.close();
}

await shot("desktop-1440", { width: 1440, height: 900 });
await shot("wide-1920", { width: 1920, height: 1080 });
await shot("small-360", { width: 360, height: 740 });
await shot("laptop-1180", { width: 1180, height: 820 });
await shot("tablet-820", { width: 820, height: 1000 });
await shot("mobile-390", { width: 390, height: 844 });
await shot("mobile-390-top", { width: 390, height: 844 }, "/campaigns", async (page) => {
  await page.screenshot({ path: `${OUT}/mobile-390-hero.png` });
});
await shot("sheet-390", { width: 390, height: 844 }, "/campaigns", async (page) => {
  await page.locator('button[aria-haspopup="dialog"]:has-text("صافی")').first().click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/sheet-390-open.png` });
});
await shot("sheet-390-scrolled", { width: 390, height: 844 }, "/campaigns", async (page) => {
  await page.locator('button[aria-haspopup="dialog"]:has-text("صافی")').first().click();
  await page.waitForTimeout(600);
  await page.evaluate(() => {
    const body = document.querySelector("dialog .pretty-scroll");
    if (body) body.scrollTop = body.scrollHeight;
  });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/sheet-390-bottom.png` });
});
await shot("status-all", { width: 1440, height: 900 }, "/campaigns?status=all");
await shot("category-selected", { width: 1440, height: 900 }, "/campaigns?category=back-to-school");
await shot("mobile-footer", { width: 390, height: 844 }, "/campaigns", async (page) => {
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/mobile-390-footer.png` });
});

await browser.close();

console.log(
  errors.length ? `⚠️ ${errors.length} مشکل:\n${errors.join("\n")}` : "✅ بدون خطا و بدون سرریز",
);
console.log(`عکس‌ها: ${OUT}`);
