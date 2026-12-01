/**
 * آزمون و عکس‌برداری از کنسول مدیریت.
 * اجرا:  BASE=3070 node tools/admin-shots.mjs
 * نیازمند سرور تقلیدی: node tools/mock-admin-api.mjs 3111
 */

import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";

const BASE = process.env.BASE ?? "http://127.0.0.1:3067";
const OUT = process.env.OUT ?? "/home/user/shots";
const PHONE = "09121234567";
const PASSWORD = "admin12345";

const errors = [];

async function shot(page, name, opts = {}) {
  await page.screenshot({ path: `${OUT}/${name}.png`, ...opts });
  console.log(`📸 ${name}`);
}

async function pick(page, label, optionText) {
  const combo = page.getByRole("combobox", { name: label, exact: true }).first();
  await combo.scrollIntoViewIfNeeded();
  await combo.click();
  const search = page.locator('[role="listbox"] input').first();
  if (await search.count()) {
    await search.fill(optionText);
    await page.keyboard.press("Enter");
  } else {
    await page.getByRole("option", { name: optionText, exact: false }).first().click();
  }
  await page.waitForTimeout(200);
}

await fetch("http://127.0.0.1:3111/mock/reset", { method: "POST" }).catch(() => {});

const browser = await chromium.launch();
await mkdir(OUT, { recursive: true });

// ── دسکتاپ ────────────────────────────────────────────────────────────────
const desktop = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await desktop.newPage();
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});
page.on("pageerror", (error) => errors.push(String(error)));

await page.goto(`${BASE}/admin`, { waitUntil: "domcontentloaded" });
await page.waitForSelector('input[name="phone"]', { timeout: 20000 });
await shot(page, "admin-01-login");

// ورود با گذرواژه → مرحلهٔ ثبت دستگاه (یا تأیید، اگر دستگاه قبلاً ثبت شده باشد)
await page.locator('input[name="phone"]').fill(PHONE);
await page.locator('input[name="password"]').fill(PASSWORD);
await page.getByRole("button", { name: "ورود به پنل" }).click();
await page.waitForSelector('input[name="code"]', { timeout: 20000 });
await page.waitForTimeout(300);

const firstRun = (await page.locator("canvas, svg").count()) >= 0;
const setupScreen = await page.getByRole("button", { name: "فعال‌سازی و ورود" }).count();
if (setupScreen) {
  await shot(page, "admin-02-mfa-setup");
  await page.locator('input[name="code"]').fill("123456");
  await page.getByRole("button", { name: "فعال‌سازی و ورود" }).click();
  await page.waitForSelector("text=این ۱۰ کد بازیابی", { timeout: 20000 });
  await shot(page, "admin-03-recovery");
  await page.getByRole("button", { name: "ذخیره کردم، ادامه" }).click();
} else {
  await shot(page, "admin-02-mfa-verify");
  await page.locator('input[name="code"]').fill("123456");
  await page.getByRole("button", { name: "تأیید و ورود" }).click();
  await page.waitForSelector("text=مجموع مشارکت", { timeout: 20000 });
}
void firstRun;
await page.waitForSelector("text=مجموع مشارکت", { timeout: 20000 });
await page.waitForTimeout(400);
await shot(page, "admin-04-dashboard");

// ساخت حرکت تازه
await page.getByRole("button", { name: "حرکت تازه", exact: true }).first().click();
await page.waitForSelector("text=شناسنامهٔ حرکت", { timeout: 15000 });
const runId = Date.now().toString(36).slice(-4);
await page.locator('input[name="title"]').fill("ساخت مدرسه در روستای کوه‌چنار");
await page.locator('input[name="slug"]').fill(`مدرسه-کوه-چنار-${runId}`);
await pick(page, "دسته‌بندی", "ساخت مدرسه در مناطق محروم");
await pick(page, "حامی", "بنیاد علوی");
await page.locator('input[name="subtitle"]').fill("سه کلاس درس برای ۹۰ دانش‌آموز");
await page
  .locator('textarea[name="why_and_what"]')
  .fill(
    "دانش‌آموزان این روستا دو ساعت پیاده تا نزدیک‌ترین مدرسه می‌روند. با ساخت سه کلاس، ۹۰ نفر در محل تحصیل می‌کنند.",
  );
await page
  .locator('input[name="cover_image_url"]')
  .fill("https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=1200");
await pick(page, "استان", "فارس");
await page.locator('input[name="city"]').fill("کوه‌چنار");
await page.locator('input[name="total_shares"]').fill("1500");
await page.locator('input[name="share_price_toman"]').fill("400000");
await page.waitForTimeout(300);
await shot(page, "admin-05-form", { fullPage: true });

const target = await page.locator("text=۶۰۰٬۰۰۰٬۰۰۰ تومان").count();
console.log(`هدف محاسبه‌شده در فرم: ${target > 0 ? "درست (۶۰۰٬۰۰۰٬۰۰۰ تومان)" : " پیدا نشد"}`);

await page.getByRole("button", { name: "ساخت حرکت" }).click();
await page.waitForSelector("text=حرکت ساخته شد و روی سایت منتشر شد", { timeout: 20000 });
await page.waitForTimeout(500);
await shot(page, "admin-06-after-create");
const created = await page.locator("text=ساخت مدرسه در روستای کوه‌چنار").count();
console.log(`حرکت تازه در فهرست: ${created > 0 ? "دیده می‌شود ✅" : "دیده نمی‌شود ❌"}`);

// توقف و فعال‌سازی مجدد
await page.getByRole("button", { name: "توقف" }).first().click();
await page.waitForSelector("text=حرکت از انتشار خارج شد", { timeout: 20000 });
await shot(page, "admin-07-paused");

// دسته‌بندی‌ها و حامیان و حساب
await page.getByRole("button", { name: "دسته‌بندی‌ها" }).click();
await page.waitForSelector("text=دسته‌بندی‌های موجود", { timeout: 15000 });
await shot(page, "admin-08-categories");

await page.getByRole("button", { name: "حامیان" }).click();
await page.waitForSelector("text=حامیان ثبت‌شده", { timeout: 15000 });
await shot(page, "admin-09-benefactors");

await page.getByRole("button", { name: "حساب" }).click();
await page.waitForSelector("text=حساب مدیر", { timeout: 15000 });
await shot(page, "admin-10-account");

// تم تاریک
await page.evaluate(() => {
  document.documentElement.classList.add("dark");
  localStorage.setItem("cf-theme", "dark");
});
await page.getByRole("button", { name: "حرکت‌ها" }).click();
await page.waitForTimeout(400);
await shot(page, "admin-11-dark-list");
await page.evaluate(() => {
  document.documentElement.classList.remove("dark");
  localStorage.setItem("cf-theme", "light");
});

// ── موبایل ────────────────────────────────────────────────────────────────
const mobile = await browser.newContext({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 2,
});
const phone = await mobile.newPage();
phone.on("pageerror", (error) => errors.push(String(error)));
await phone.goto(`${BASE}/admin`, { waitUntil: "domcontentloaded" });
await phone.waitForSelector('input[name="phone"]', { timeout: 20000 });
await shot(phone, "admin-12-mobile-login");
await phone.locator('input[name="phone"]').fill(PHONE);
await phone.locator('input[name="password"]').fill(PASSWORD);
await phone.getByRole("button", { name: "ورود به پنل" }).click();
await phone.waitForSelector("text=کد دومرحله‌ای", { timeout: 20000 });
await phone.waitForTimeout(300);
await shot(phone, "admin-13-mobile-verify");
await phone.locator('input[name="code"]').fill("123456");
await phone.getByRole("button", { name: "تأیید و ورود" }).click();
await phone.waitForSelector("text=مجموع مشارکت", { timeout: 20000 });
await phone.waitForTimeout(400);
await shot(phone, "admin-14-mobile-dashboard", { fullPage: true });

const overflow = await phone.evaluate(
  () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
);
console.log(`سرریز افقی موبایل: ${overflow}px`);

// خروج
await phone.getByRole("button", { name: "خروج" }).click();
await phone.waitForSelector("text=از پنل خارج شدید", { timeout: 15000 });
await shot(phone, "admin-15-mobile-logout");

await browser.close();

if (errors.length) {
  console.log(`\n⚠️ خطاهای کنسول (${errors.length}):`);
  for (const item of [...new Set(errors)].slice(0, 12)) console.log("   -", item);
} else {
  console.log("\n✅ هیچ خطای کنسولی ثبت نشد.");
}
