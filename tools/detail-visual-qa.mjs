/**
 * اسکرین‌شات‌های هدفمند برای بازبینی بصری اصلاحات.
 */
import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";

const BASE = process.env.BASE ?? "http://127.0.0.1:3073";
const OUT = process.env.OUT ?? "/home/user/shots-fixes";
const SLUG = process.env.SLUG ?? "release-father-workshop-debt";
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch();
const shot = async (page, name, options = {}) =>
  page.screenshot({ path: `${OUT}/${name}.png`, ...options });

async function makeContext(options) {
  const ctx = await browser.newContext({ deviceScaleFactor: 2, ...options });
  ctx.setDefaultTimeout(45000);
  return ctx;
}

const scrollToSection = (page, id, offset = 140) =>
  page.evaluate(
    ([sectionId, extra]) => {
      const el = document.getElementById(sectionId);
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - extra);
    },
    [id, offset],
  );

for (const [width, height, tag] of [
  [360, 780, "m360"],
  [390, 844, "m390"],
  [820, 1180, "t820"],
  [1440, 950, "d1440"],
]) {
  const ctx = await makeContext({ viewport: { width, height } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/campaigns/${SLUG}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1100);

  // نوار بخش‌ها در حالت چسبیده + دفتر سهم‌ها
  await scrollToSection(page, "story", 150);
  await page.waitForTimeout(500);
  await shot(page, `20-${tag}-nav-and-ledger`);

  // کارت خیریه و پایان صفحه
  await scrollToSection(page, "charity", 150);
  await page.waitForTimeout(500);
  await shot(page, `21-${tag}-charity`);

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(600);
  await shot(page, `22-${tag}-bottom`);
  await ctx.close();
}

// نوار بخش‌ها در تاریکی، چسبیده، روی موبایل
{
  const ctx = await makeContext({ viewport: { width: 360, height: 780 }, colorScheme: "dark" });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/campaigns/${SLUG}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(900);
  await scrollToSection(page, "supporters", 150);
  await page.waitForTimeout(600);
  await shot(page, "23-dark-m360-nav", { clip: { x: 0, y: 60, width: 360, height: 120 } });
  await shot(page, "24-dark-m360-full");
  await ctx.close();
}

// پنجرهٔ پرداخت: چیپ‌ها + خطای گام + بازگشت
{
  const ctx = await makeContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/campaigns/${SLUG}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(900);
  await page.getByTestId("checkout-cta-mobile").click();
  await page.waitForTimeout(400);
  await shot(page, "25-dialog-chips");
  const dlg = page.locator("dialog[open]");
  await dlg.getByRole("button", { name: /ادامه —/ }).click();
  await page.waitForTimeout(300);
  await dlg.getByRole("textbox", { name: "شمارهٔ موبایل" }).fill("09121234567");
  await dlg.getByRole("button", { name: /ارسال کد تأیید/ }).click();
  await page.waitForTimeout(900);
  await shot(page, "26-dialog-otp");
  await ctx.close();
}

console.log("ok", OUT);
await browser.close();
