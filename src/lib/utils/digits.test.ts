import { describe, expect, it } from "vitest";

import { digitsOnly, isValidIranMobile, normalizePhone, toAsciiDigits } from "./digits";

describe("ارقام", () => {
  it("ارقام فارسی و عربی را لاتین می‌کند", () => {
    expect(toAsciiDigits("۰۹۱۲۳۴۵۶۷۸۹")).toBe("09123456789");
    expect(toAsciiDigits("٠٩١٢٣٤٥٦٧٨٩")).toBe("09123456789");
    expect(toAsciiDigits("۱۴۰۴/۰۹")).toBe("1404/09");
  });
});

describe("شمارهٔ موبایل", () => {
  it("فاصله و خط تیره و پرانتز را حذف می‌کند", () => {
    expect(digitsOnly("0912 345 6789")).toBe("09123456789");
    expect(normalizePhone("۰۹۱۲-۳۴۵-۶۷۸۹")).toBe("09123456789");
    expect(normalizePhone("(0912) 345 6789")).toBe("09123456789");
  });

  it("پیشوندهای بین‌المللی را به قالب ۰۹ برمی‌گرداند", () => {
    expect(normalizePhone("+989123456789")).toBe("09123456789");
    expect(normalizePhone("00989123456789")).toBe("09123456789");
    expect(normalizePhone("989123456789")).toBe("09123456789");
    expect(normalizePhone("9123456789")).toBe("09123456789");
  });

  it("شمارهٔ درست را می‌پذیرد و بقیه را رد می‌کند", () => {
    expect(isValidIranMobile("09123456789")).toBe(true);
    expect(isValidIranMobile("۰۹۱۲۳۴۵۶۷۸۹")).toBe(true);
    expect(isValidIranMobile("0912345678")).toBe(false);
    expect(isValidIranMobile("0212345678")).toBe(false);
    expect(isValidIranMobile("")).toBe(false);
  });
});
