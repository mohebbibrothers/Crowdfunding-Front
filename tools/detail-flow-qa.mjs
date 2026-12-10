/**
 * QA رفتاریِ کامل صفحهٔ حرکت: گام‌های پرداخت، خطاها، حالت‌های لبه.
 * اجرا: LD_LIBRARY_PATH=… node tools/detail-flow-qa.mjs
 */
import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";

const BASE = process.env.BASE ?? "http://127.0.0.1:3072";
const OUT = process.env.OUT ?? "/home/user/shots-flow";
const SLUG = process.env.SLUG ?? "release-father-workshop-debt";
await mkdir(OUT, { recursive: true });

const log = [];
const flush = () => {
  console.log(log.join("\n"));
  console.log(
    "\nconsole errors:",
    errors.length ? JSON.stringify([...new Set(errors)], null, 1) : "none",
  );
};
process.on("uncaughtException", (e) => {
  flush();
  console.error("\nFAILED:", e.message.split("\n")[0]);
  process.exit(1);
});
const shot = async (page, name) => {
  try {
    await page.screenshot({ path: `${OUT}/${name}.png`, animations: "disabled", timeout: 12000 });
  } catch (cause) {
    log.push(`full-page shot failed (${cause.message.split("\n")[0]}) → element shot`);
    await page
      .locator("dialog[open]")
      .screenshot({ path: `${OUT}/${name}.png`, animations: "disabled" });
  }
  log.push(`shot ${name}`);
};
const step = (t) => log.push(`→ ${t}`);

const browser = await chromium.launch();
const ctxDefaults = { timeout: 60000 };
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 950 },
  deviceScaleFactor: 2,
});
ctx.setDefaultTimeout(60000);
ctx.setDefaultNavigationTimeout(60000);
const page = await ctx.newPage();
const errors = [];
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text().slice(0, 3000));
});
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message.slice(0, 200)}`));

step("open detail with ambassador ref");
await page.goto(`${BASE}/campaigns/${SLUG}?ref=amb402`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(1200);
await shot(page, "01-hero-with-ref");

step("ledger bar + desk card");
await page.screenshot({
  path: `${OUT}/02-ledger.png`,
  clip: { x: 0, y: 520, width: 1440, height: 260 },
});

const dlg = page.locator("dialog[open]");

step("open checkout from desktop card");
await page.getByTestId("checkout-cta-desktop").click();
await page.waitForTimeout(400);
await shot(page, "03-dialog-amount");

step("bump shares to 5 and check matching line");
for (let i = 0; i < 3; i += 1) await dlg.getByRole("button", { name: "یک سهم بیشتر" }).click();
await page.waitForTimeout(200);
await shot(page, "04-dialog-5-shares");

step("extras open (dedication + note + anonymous)");
await dlg.getByRole("button", { name: /افزودن نیت‌نامه/ }).click();
await page.waitForTimeout(300);
await dlg.getByPlaceholder("مثلاً مرحوم حاج‌آقا رضا").fill("مرحوم حاج‌آقا رضا");
await dlg.getByPlaceholder("یک جمله برای همراهان این حرکت…").fill("برای آزادی این پدر دعا کنید.");
await shot(page, "05-dialog-extras");

step("go to phone step");
await dlg.getByRole("button", { name: /ادامه —/ }).click();
await page.waitForTimeout(300);
await shot(page, "06-step-phone");

step("invalid phone error");
await dlg.getByRole("textbox", { name: "شمارهٔ موبایل" }).fill("0912");
await dlg.getByRole("button", { name: /ارسال کد تأیید/ }).click();
await page.waitForTimeout(300);
await shot(page, "07-phone-invalid");

step("valid phone → OTP step");
await dlg.getByRole("textbox", { name: "شمارهٔ موبایل" }).fill("09121234567");
await dlg.getByRole("button", { name: /ارسال کد تأیید/ }).click();
await page.waitForTimeout(1200);
await shot(page, "08-step-otp");

step("wrong OTP → error");
await dlg.locator('input[aria-label="رقم 1"]').click();
await page.keyboard.type("00000");
await page.waitForTimeout(1200);
await shot(page, "09-otp-invalid");

step("wrong-then-correct OTP → redirect to gateway");
let gatewayHits = 0;
// پاسخ تأیید را به یک درگاهِ مجاز (https) بازنویسی می‌کنیم تا مسیر امنِ تولید هم آزموده شود
await page.route("**/contributions/express/confirm", async (route) => {
  const response = await route.fetch();
  const body = await response.json();
  body.gateway_redirect_url = "https://sandbox.zarinpal.com/pg/StartPay/QA0001";
  await route.fulfill({ response, json: body });
});
await page.route("https://sandbox.zarinpal.com/**", async (route) => {
  gatewayHits += 1;
  await new Promise((resolve) => setTimeout(resolve, 2500));
  await route.fulfill({
    contentType: "text/html; charset=utf-8",
    body: "<h1>درگاه پرداخت آزمایشی زرین‌پال</h1>",
  });
});
for (const [i, d] of [..."12345"].entries())
  await dlg.locator(`input[aria-label="رقم ${i + 1}"]`).fill(d);
await page.waitForTimeout(500);
await shot(page, "10-redirect-state");
await page
  .waitForURL(/zarinpal/, { timeout: 15000 })
  .catch(() => log.push("gateway navigation did not happen"));
log.push(`url after confirm: ${page.url()} (gateway hits: ${gatewayHits})`);
await page.waitForTimeout(2600);
await shot(page, "10b-gateway");

step("reload, reopen, close with Escape");
await page.goto(`${BASE}/campaigns/${SLUG}`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(900);
await page.getByTestId("checkout-cta-desktop").click();
await page.waitForTimeout(300);
await page.keyboard.press("Escape");
await page.waitForTimeout(400);
log.push(`dialog open after Esc: ${await page.locator("dialog[open]").count()}`);

step("404 scenario");
const p404 = await ctx.newPage();
const r404 = await p404.goto(`${BASE}/campaigns/does-not-exist`, { waitUntil: "domcontentloaded" });
log.push(`404 status: ${r404.status()}`);
await p404.waitForTimeout(600);
await p404.screenshot({ path: `${OUT}/11-not-found.png` });

step("mobile: sticky bar + dialog + sections");
const m = await browser.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2 });
m.setDefaultTimeout(60000);
m.setDefaultNavigationTimeout(60000);
const mp = await m.newPage();
mp.on("console", (msg) => {
  if (msg.type() === "error") errors.push(`mobile: ${msg.text().slice(0, 160)}`);
});
await mp.goto(`${BASE}/campaigns/${SLUG}?ref=amb402`, { waitUntil: "domcontentloaded" });
await mp.addStyleTag({ content: "nextjs-portal{display:none!important}" });
await mp.waitForTimeout(1000);
await mp.screenshot({ path: `${OUT}/12-mobile-hero.png` });
const overflow = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
log.push(`mobile 360 horizontal overflow: ${overflow}px`);
await mp.evaluate(() => window.scrollTo(0, 1700));
await mp.waitForTimeout(700);
await mp.screenshot({ path: `${OUT}/13-mobile-scrolled.png` });
await mp.getByTestId("checkout-cta-mobile").click();
await mp.waitForTimeout(400);
await mp.screenshot({ path: `${OUT}/14-mobile-dialog.png` });
await mp.getByRole("button", { name: /افزودن نیت‌نامه/ }).click();
await mp.waitForTimeout(400);
await mp.screenshot({ path: `${OUT}/15-mobile-extras.png` });

step("tablet 820 + laptop 1180");
for (const [w, h, name] of [
  [820, 1100, "16-tablet"],
  [1180, 900, "17-laptop"],
]) {
  const c = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  const pp = await c.newPage();
  await pp.goto(`${BASE}/campaigns/${SLUG}`, { waitUntil: "domcontentloaded" });
  await pp.waitForTimeout(900);
  await pp.screenshot({ path: `${OUT}/${name}.png` });
  await c.close();
}

step("dark mode full page");
const d = await browser.newContext({
  viewport: { width: 1440, height: 950 },
  colorScheme: "dark",
  deviceScaleFactor: 2,
});
const dp = await d.newPage();
await dp.goto(`${BASE}/campaigns/${SLUG}`, { waitUntil: "domcontentloaded" });
await dp.waitForTimeout(1000);
await dp.screenshot({ path: `${OUT}/18-dark-full.png`, fullPage: true });

flush();
await browser.close();
