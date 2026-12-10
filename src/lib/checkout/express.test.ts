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
