import { chromium } from "playwright-core";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const BASE = process.env.BASE ?? "http://127.0.0.1:3075";
const OUT = process.env.OUT ?? "/home/user/payment-shots";
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
const records = [];
const code = "VRF-ABCDEF1234567890";
try {
  for (const width of [320, 360, 390, 768, 820, 1024, 1440, 1920]) {
    const context = await browser.newContext({
      viewport: { width, height: width < 600 ? 844 : 1000 },
    });
    const page = await context.newPage();
    for (const [name, path, title] of [
      ["success", "/payment/result?authority=QA_SUCCESS", "همراهی شما ثبت شد"],
      ["receipt", `/receipts/${code}`, "رسید مشارکت شما"],
      ["dedication", "/dedications/dedication_qa_123456789", "به نیت سلامتی مادر مهربانم"],
    ]) {
      await page.goto(BASE + path, { waitUntil: "domcontentloaded" });
      await page
        .getByRole("heading", { level: 1, name: title, exact: true })
        .waitFor({ timeout: 90000 });
      await page.waitForTimeout(200);
      await page
        .locator("[data-site-footer]")
        .evaluate((el) => el.scrollIntoView({ block: "start" }));
      await page.waitForTimeout(700);
      await page.evaluate(() => scrollTo(0, 0));
      const overflow = await page.evaluate(() =>
        Math.max(0, document.documentElement.scrollWidth - innerWidth),
      );
      assert.equal(overflow, 0, `${name} overflow at ${width}`);
      if ([320, 390, 820, 1440].includes(width))
        await page.screenshot({ path: `${OUT}/${name}-${width}.png`, fullPage: true });
      records.push({ name, width, overflow });
    }
    await context.close();
  }
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const page = await ctx.newPage();
  for (const [authority, title] of [
    ["QA_PENDING", "هنوز منتظر تأیید نهایی هستیم"],
    ["QA_FAILED", "پرداخت تکمیل نشد"],
    ["QA_REFUND", "وضعیت بازپرداخت مشارکت"],
    ["QA_NETWORK", "فعلاً به نتیجه دسترسی نداریم"],
    ["QA_MALFORMED", "فعلاً به نتیجه دسترسی نداریم"],
    ["QA_MISSING", "این پیوند پرداخت معتبر نیست"],
  ]) {
    await page.goto(`${BASE}/payment/result?authority=${authority}`, {
      waitUntil: "domcontentloaded",
    });
    await page
      .getByRole("heading", { level: 1, name: title, exact: true })
      .waitFor({ timeout: 30000 });
    await page.screenshot({ path: `${OUT}/${authority}.png`, fullPage: true });
    records.push({ authority, title, ok: true });
  }
  let apiCalls = 0;
  page.on("request", (request) => {
    if (request.url().includes("/api/payments/result")) apiCalls++;
  });
  await page.goto(BASE + "/payment/result?authority=invalid!", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "این پیوند پرداخت معتبر نیست", exact: true }).waitFor();
  assert.equal(apiCalls, 0);
  records.push({ invalidAuthorityNoRequest: true });
  await page.goto(`${BASE}/receipts/${code}`, { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "اشتراک‌گذاری رسید", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.waitFor();
  assert((await dialog.innerText()).includes("از جمله مبلغ"));
  await dialog.getByRole("button", { name: "کپی پیوند", exact: true }).click();
  await dialog.getByRole("button", { name: "پیوند کپی شد", exact: true }).waitFor();
  assert((await page.evaluate(() => navigator.clipboard.readText())).endsWith("/receipts/" + code));
  await page.screenshot({ path: `OUT/share-dialog.png`.replace("OUT", OUT), fullPage: true });
  await page.keyboard.press("Escape");
  assert.equal(await page.getByRole("dialog").count(), 0);
  records.push({ shareConsentCopyAndEscape: true });
  await page.emulateMedia({ media: "print" });
  assert.equal(
    await page.getByRole("button", { name: "چاپ / ذخیرهٔ PDF", exact: true }).isVisible(),
    false,
  );
  await page.screenshot({ path: `${OUT}/receipt-print.png`, fullPage: true });
  await page.emulateMedia({ media: "screen" });
  records.push({ printControlsHidden: true });
  await page.goto(BASE + "/receipts", { waitUntil: "domcontentloaded" });
  await page.getByLabel("کد اصالت رسید", { exact: true }).fill("bad");
  await page.getByRole("button", { name: "بررسی اصالت رسید", exact: true }).click();
  assert.equal(
    await page.getByLabel("کد اصالت رسید", { exact: true }).getAttribute("aria-invalid"),
    "true",
  );
  await page.getByLabel("کد اصالت رسید", { exact: true }).fill(code.toLowerCase());
  await page.getByRole("button", { name: "بررسی اصالت رسید", exact: true }).click();
  await page.getByRole("heading", { name: "رسید مشارکت شما", exact: true }).waitFor();
  records.push({ receiptSearchValidation: true });
  await page.goto(BASE + "/receipts/VRF-0000000000000000", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "اصالت این رسید تأیید نشد", exact: true }).waitFor();
  records.push({ missingReceipt: true });
  await page.goto(BASE + "/dedications/missing_token", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "نیت‌نامه در دسترس نیست", exact: true }).waitFor();
  records.push({ missingDedication: true });
  for (const width of [360, 1440]) {
    await page.setViewportSize({ width, height: 950 });
    await page.addInitScript(() => {
      localStorage.setItem("cf-theme", "dark");
      document.documentElement.classList.add("dark");
    });
    await page.goto(BASE + "/payment/result?authority=QA_SUCCESS", {
      waitUntil: "domcontentloaded",
    });
    await page.getByRole("heading", { name: "همراهی شما ثبت شد", exact: true }).waitFor();
    await page.evaluate(() => document.documentElement.classList.add("dark"));
    await page.screenshot({ path: `${OUT}/dark-success-${width}.png`, fullPage: true });
    records.push({ dark: width, ok: true });
  }
  for (const [name, path] of [
    ["receipt", `/receipts/${code}`],
    ["dedication", "/dedications/dedication_qa_123456789"],
  ]) {
    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto(BASE + path, { waitUntil: "domcontentloaded" });
    await page.locator(".payment-printable").waitFor();
    await page.evaluate(() => document.documentElement.classList.add("dark"));
    await page.screenshot({ path: `${OUT}/dark-${name}-360.png`, fullPage: true });
    records.push({ dark: name, ok: true });
  }
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto(BASE + "/payment/result?authority=QA_SUCCESS", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: "همراهی شما ثبت شد", exact: true }).waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
  await page.screenshot({ path: `${OUT}/landscape-844.png`, fullPage: true });
  records.push({ landscape: true, overflow: 0 });
  for (const [suffix, title] of [
    ["1", "وضعیت این رسید تغییر کرده است"],
    ["2", "اصالت این رسید تأیید نشد"],
    ["3", "استعلام فعلاً ممکن نیست"],
  ]) {
    await page.goto(`${BASE}/receipts/VRF-000000000000000${suffix}`, {
      waitUntil: "domcontentloaded",
    });
    await page.getByRole("heading", { name: title, exact: true }).waitFor();
    assert.equal(
      await page.getByRole("button", { name: "اشتراک‌گذاری رسید", exact: true }).count(),
      0,
    );
    records.push({ receiptState: suffix, ok: true });
  }
  await ctx.close();
  await writeFile(`${OUT}/results.json`, JSON.stringify(records, null, 2));
  console.log(JSON.stringify({ checks: records.length, ok: true, output: OUT }, null, 2));
} finally {
  await browser.close();
}
