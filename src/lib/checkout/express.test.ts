import { describe, expect, it } from "vitest";

import { isSafeGatewayUrl } from "./express";

/**
 * این سد امنیتی، آخرین چیزی است که بین «آدرس درگاهِ آمده از سرور» و
 * «باز شدنش در مرورگر کاربر» ایستاده؛ پس ارزش تست دارد.
 * محیط تست happy-dom است، بنابراین `window.location.origin` = http://localhost:3000.
 */
describe("isSafeGatewayUrl", () => {
  it("درگاه‌های شناخته‌شدهٔ https را می‌پذیرد", () => {
    expect(isSafeGatewayUrl("https://sandbox.zarinpal.com/pg/StartPay/A0001")).toBe(true);
    expect(isSafeGatewayUrl("https://www.zarinpal.com/pg/StartPay/A0001")).toBe(true);
    expect(isSafeGatewayUrl("https://zarinpal.com/pg/StartPay/A0001")).toBe(true);
    expect(isSafeGatewayUrl("https://api.alavi-fars.ir/pay/A0001")).toBe(true);
  });

  it("دامنهٔ ناشناس، شبیه‌ساز دامنه و http را رد می‌کند", () => {
    expect(isSafeGatewayUrl("https://evil.example.com/pay")).toBe(false);
    expect(isSafeGatewayUrl("https://zarinpal.com.evil.example/pay")).toBe(false);
    expect(isSafeGatewayUrl("https://evil-zarinpal.com/pay")).toBe(false);
    expect(isSafeGatewayUrl("http://sandbox.zarinpal.com/pg/StartPay/A0001")).toBe(false);
    expect(isSafeGatewayUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeGatewayUrl("")).toBe(false);
  });

  it("آدرس نسبی را نسبت به همین دامنه می‌سنجد و رد می‌کند", () => {
    expect(isSafeGatewayUrl("/pg/StartPay/A0001")).toBe(false);
  });
});

it("accepts only the exact Besat bridge launch route", () => {
  const id = "11111111-2222-3333-4444-555555555555";
  expect(isSafeGatewayUrl(`https://besat.me/api/v1/payment-bridge/start/${id}/`)).toBe(true);
  for (const url of [
    "https://besat.me/",
    `https://besat.me.evil.test/api/v1/payment-bridge/start/${id}/`,
    `https://besat.me:8443/api/v1/payment-bridge/start/${id}/`,
    `https://user@besat.me/api/v1/payment-bridge/start/${id}/`,
    `https://besat.me/api/v1/payment-bridge/start/${id}/?next=evil`,
  ])
    expect(isSafeGatewayUrl(url)).toBe(false);
});
