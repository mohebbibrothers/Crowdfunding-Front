/**
 * QA اصلاحات دور دوم: نوار بخش‌ها، پنجرهٔ پرداخت، چیدمان موبایل.
 * اجرا: LD_LIBRARY_PATH=… BASE=http://127.0.0.1:3073 node tools/detail-fixes-qa.mjs
 */
import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";

const BASE = process.env.BASE ?? "http://127.0.0.1:3073";
const OUT = process.env.OUT ?? "/home/user/shots-fixes";
const SLUG = process.env.SLUG ?? "release-father-workshop-debt";
await mkdir(OUT, { recursive: true });

const errors = [];
const say = (value) => console.log(value);

const browser = await chromium.launch();
const makeContext = async (options) => {
  const ctx = await browser.newContext({ deviceScaleFactor: 2, ...options });
  ctx.setDefaultTimeout(45000);
  ctx.setDefaultNavigationTimeout(45000);
  return ctx;
};

const activeLabel = (page) =>
  page.evaluate(
    () =>
      document
        .querySelector('nav[aria-label="بخش‌های این حرکت"] [aria-current="true"]')
        ?.textContent?.trim() ?? "(none)",
  );

// ── ۱) همگامی نوار بخش‌ها با اسکرول تدریجی (باگ گزارش‌شده) ─────────────────
{
  const ctx = await makeContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 200)));
  await page.goto(`${BASE}/campaigns/${SLUG}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);

  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  const seen = [];
  for (let y = 0; y < total; y += 260) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(60);
    const label = await activeLabel(page);
    if (seen.at(-1)?.label !== label) seen.push({ y, label });
  }
  say(`scroll-spy transitions: ${seen.map((item) => `${item.y}px→${item.label}`).join(" | ")}`);

  // بررسی مستقیم سناریوی گزارش‌شده: وقتی عنوان «شفافیت مالی» بالای صفحه است
  await page.evaluate(() => {
    const el = document.getElementById("transparency");
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 150);
  });
  await page.waitForTimeout(400);
  say(`at #transparency (offset 150): active = ${await activeLabel(page)}`);
  await page.screenshot({ path: `${OUT}/01-desktop-transparency-active.png` });

  await page.evaluate(() => {
    const el = document.getElementById("supporters");
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 150);
  });
  await page.waitForTimeout(400);
  say(`at #supporters (offset 150): active = ${await activeLabel(page)}`);
  await ctx.close();
}

// ── ۲) موبایل: نوار بخش‌ها (دکمه‌های جابه‌جایی) + هدر وسط‌چین + دفتر سهم‌ها ──
{
  const ctx = await makeContext({ viewport: { width: 360, height: 780 } });
  const page = await ctx.newPage();
  page.on("console", (m) => m.type() === "error" && errors.push(`360: ${m.text().slice(0, 200)}`));
  await page.goto(`${BASE}/campaigns/${SLUG}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/02-mobile-hero.png` });

  const arrows = await page.locator('nav[aria-label="بخش‌های این حرکت"] button').count();
  say(`mobile nav edge buttons: ${arrows}`);
  const visibleArrows = await page
    .locator('nav[aria-label="بخش‌های این حرکت"] button')
    .evaluateAll((nodes) =>
      nodes
        .filter(
          (node) =>
            node.offsetParent !== null && getComputedStyle(node.parentElement).opacity !== "0",
        )
        .map((node) => node.getAttribute("aria-label")),
    );
  say(`visible edge buttons at top: ${JSON.stringify(visibleArrows)}`);
  await page.screenshot({
    path: `${OUT}/03-mobile-nav-top.png`,
    clip: { x: 0, y: 60, width: 360, height: 90 },
  });

  // با کلیک روی دکمهٔ سمت چپ، پیل‌های بعدی دیده می‌شوند
  const leftArrow = page.locator('button[aria-label="بخش‌های سمت چپ"]');
  if (await leftArrow.isVisible()) {
    await leftArrow.click();
    await page.waitForTimeout(600);
    const stripState = await page.evaluate(() => {
      const strip = document.querySelector(
        'nav[aria-label="بخش‌های این حرکت"] div[role="presentation"]',
      );
      const arrows = Array.from(
        document.querySelectorAll('nav[aria-label="بخش‌های این حرکت"] button'),
      ).map((button) => ({
        label: button.getAttribute("aria-label"),
        visible: getComputedStyle(button.parentElement).opacity === "1",
      }));
      return {
        scrollLeft: Math.round(strip.scrollLeft),
        max: strip.scrollWidth - strip.clientWidth,
        arrows,
      };
    });
    say(
      `after left arrow → scrollLeft=${stripState.scrollLeft} از ${stripState.max} · ` +
        `لبه‌ها: ${JSON.stringify(stripState.arrows)}`,
    );
    await page.screenshot({
      path: `${OUT}/04-mobile-nav-scrolled.png`,
      clip: { x: 0, y: 60, width: 360, height: 90 },
    });
  }

  // هدر: وسط‌چینی نشان‌ها و آمار
  const centered = await page.evaluate(() => {
    const dl = document.querySelector("section dl");
    const badges = dl?.parentElement?.querySelector("div.flex.flex-wrap");
    const box = dl?.getBoundingClientRect();
    const firstDt = dl?.querySelector("dt");
    return {
      dlTextAlign: dl ? getComputedStyle(dl).textAlign : "?",
      dtJustify: firstDt ? getComputedStyle(firstDt).justifyContent : "?",
      badgesJustify: badges ? getComputedStyle(badges).justifyContent : "?",
      dlCenter: box ? Math.round(box.width / 2 + box.left) : 0,
      viewportCenter: Math.round(window.innerWidth / 2),
    };
  });
  say(`mobile hero centring: ${JSON.stringify(centered)}`);

  // دفتر سهم‌ها و پایین صفحه
  await page.evaluate(() => {
    const el = document.getElementById("transparency");
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 130);
  });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/05-mobile-transparency.png` });

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/06-mobile-bottom.png` });

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  say(`mobile 360 overflow: ${overflow}px`);
  await ctx.close();
}

// ── ۳) پنجرهٔ پرداخت: چیپ‌های وسط‌چین + پاک‌شدن خطا با بازگشت ───────────────
{
  const ctx = await makeContext({
    viewport: { width: 390, height: 844 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const page = await ctx.newPage();
  page.on(
    "console",
    (m) => m.type() === "error" && errors.push(`dialog: ${m.text().slice(0, 200)}`),
  );
  await page.goto(`${BASE}/campaigns/${SLUG}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1000);
  await page.getByTestId("checkout-cta-mobile").click();
  await page.waitForTimeout(400);
  const dlg = page.locator("dialog[open]");
  const chipsJustify = await dlg
    .locator("div.flex.flex-wrap")
    .first()
    .evaluate((node) => getComputedStyle(node).justifyContent);
  say(`dialog chip row justify: ${chipsJustify}`);
  await page.screenshot({ path: `${OUT}/07-dialog-amount.png` });

  // گام ۲: شمارهٔ نامعتبر → خطا → بازگشت → خطا باید پاک شود
  await dlg.getByRole("button", { name: /ادامه —/ }).click();
  await page.waitForTimeout(300);
  await dlg.getByRole("textbox", { name: "شمارهٔ موبایل" }).fill("0912");
  await dlg.getByRole("button", { name: /ارسال کد تأیید/ }).click();
  await page.waitForTimeout(400);
  say(`phone error visible: ${await dlg.getByRole("alert").count()}`);
  await page.screenshot({ path: `${OUT}/08-dialog-phone-error.png` });
  await dlg.getByRole("button", { name: "بازگشت" }).click();
  await page.waitForTimeout(400);
  say(
    `after back → alerts: ${await dlg.getByRole("alert").count()} | label: ${(await dlg.locator("h2").innerText()).trim()}`,
  );
  await page.screenshot({ path: `${OUT}/09-dialog-back-clean.png` });

  // بازگشت به گام شماره: خطا نباید برگردد
  await dlg.getByRole("button", { name: /ادامه —/ }).click();
  await page.waitForTimeout(350);
  say(`phone step again → alerts: ${await dlg.getByRole("alert").count()}`);
  await page.screenshot({ path: `${OUT}/10-dialog-phone-again.png` });
  await ctx.close();
}

// ── ۴) تبلت ۸۲۰ و دسکتاپ ۱۴۴۰ ─────────────────────────────────────────────
for (const [width, height, name] of [
  [820, 1100, "11-tablet-820"],
  [1440, 950, "12-desktop-1440"],
]) {
  const ctx = await makeContext({ viewport: { width, height } });
  const page = await ctx.newPage();
  page.on(
    "console",
    (m) => m.type() === "error" && errors.push(`${width}: ${m.text().slice(0, 200)}`),
  );
  await page.goto(`${BASE}/campaigns/${SLUG}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1100);
  await page.screenshot({ path: `${OUT}/${name}.png` });
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/${name}-bottom.png` });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  say(`${width}px overflow: ${overflow}`);
  await ctx.close();
}

// ── ۵) تم تاریک موبایل (نوار بخش‌ها با دکمه‌ها) ─────────────────────────────
{
  const ctx = await makeContext({ viewport: { width: 360, height: 780 }, colorScheme: "dark" });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/campaigns/${SLUG}`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(900);
  await page.evaluate(() => {
    const el = document.getElementById("supporters");
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 140);
  });
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/13-dark-mobile-nav.png` });
  await ctx.close();
}

say(`\nconsole errors: ${errors.length ? JSON.stringify([...new Set(errors)], null, 1) : "none"}`);
await browser.close();
