/**
 * عیب‌یابی «لرزش صفحه» در فهرست حرکت‌ها.
 *
 * چه چیزی را می‌سنجد:
 *  ۱) آیا موقعیت اسکرول خودش جابه‌جا می‌شود (oscillation)؛
 *  ۲) کدام عنصر باعث Layout Shift می‌شود؛
 *  ۳) آیا ارتفاع صفحه هنگام اسکرول تغییر می‌کند (منبع پرش).
 *
 * اجرا: BASE=http://127.0.0.1:3069 node tools/diag-scroll.mjs
 */

import { chromium } from "playwright-core";

const BASE = process.env.BASE ?? "http://127.0.0.1:3069";
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();

await page.goto(`${BASE}/campaigns`, { waitUntil: "domcontentloaded" });
await page.waitForSelector("text=صافی‌ها", { timeout: 20000 });
await page.waitForTimeout(1200);

await page.evaluate(() => {
  window.__shifts = [];
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (!entry.value) continue;
      window.__shifts.push({
        value: Number(entry.value.toFixed(4)),
        time: Math.round(entry.startTime),
        y: Math.round(window.scrollY),
        sources: (entry.sources ?? []).map((source) => ({
          node: source.node
            ? `${source.node.nodeName}.${(source.node.className || "").toString().slice(0, 60)}`
            : "?",
          prev: source.previousRect
            ? `${Math.round(source.previousRect.y)}/${Math.round(source.previousRect.height)}`
            : "",
          next: source.currentRect
            ? `${Math.round(source.currentRect.y)}/${Math.round(source.currentRect.height)}`
            : "",
        })),
      });
    }
  }).observe({ type: "layout-shift", buffered: true });
});

const steps = [];
for (let y = 0; y <= 2400; y += 120) {
  await page.evaluate((target) => window.scrollTo({ top: target, behavior: "instant" }), y);
  await page.waitForTimeout(90);
  const probe = await page.evaluate(async () => {
    const before = window.scrollY;
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
    await new Promise((resolve) => setTimeout(resolve, 240));
    return {
      before,
      after: Math.round(window.scrollY),
      height: document.documentElement.scrollHeight,
      header: Math.round(document.querySelector("header")?.getBoundingClientRect().height ?? 0),
    };
  });
  steps.push({ target: y, ...probe, drift: probe.after - Math.round(probe.before) });
}

const shifts = await page.evaluate(() => window.__shifts ?? []);

console.log("── جابه‌جایی خودکار اسکرول ──");
const drifts = steps.filter((step) => Math.abs(step.drift) > 1);
if (!drifts.length) console.log("  هیچ جهش خودبه‌خودی دیده نشد");
for (const step of drifts)
  console.log(`  y≈${step.target} → قبل ${step.before} / بعد ${step.after}`);

console.log("\n── ارتفاع صفحه در طول اسکرول ──");
const heights = [...new Set(steps.map((step) => step.height))];
console.log("  ارتفاع‌های دیده‌شده:", heights.join(" , "));
console.log("  ارتفاع هدر:", [...new Set(steps.map((step) => step.header))].join(" , "));

console.log("\n── Layout Shift ها ──");
if (!shifts.length) console.log("  هیچ shift ثبت نشد");
for (const shift of shifts.slice(0, 15)) {
  console.log(`  +${shift.value} @ y=${shift.y} (t=${shift.time}ms)`);
  for (const source of shift.sources)
    console.log(`      ${source.node}  ${source.prev} → ${source.next}`);
}

await browser.close();
