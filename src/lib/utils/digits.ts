/**
 * ارقام فارسی/عربی → لاتین و استانداردسازی شمارهٔ موبایل.
 *
 * چرا لازم است: کاربر ایرانی با صفحه‌کلید فارسی «۰۹۱۲…» تایپ می‌کند و مرورگر
 * همان را می‌فرستد. سرویس ورود بک‌اند هم ارقام فارسی را می‌شناسد، اما
 * یکسان‌سازی در همین لایه باعث می‌شود پیام‌های خطا و مقایسه‌ها همیشه با
 * قالب استاندارد `09xxxxxxxxx` انجام شود.
 */

const PERSIAN = "۰۱۲۳۴۵۶۷۸۹";
const ARABIC = "٠١٢٣٤٥٦٧٨٩";

export function toAsciiDigits(value: string): string {
  return value.replace(/[۰-۹٠-٩]/g, (digit) => {
    const persian = PERSIAN.indexOf(digit);
    if (persian >= 0) return String(persian);
    return String(ARABIC.indexOf(digit));
  });
}

/** فقط ارقام و `+` را نگه می‌دارد (فاصله، خط تیره، پرانتز حذف می‌شود). */
export function digitsOnly(value: string): string {
  return toAsciiDigits(value).replace(/[^\d+]/g, "");
}

/** قالب استاندارد ایران: `09xxxxxxxxx` (از `+989…`، `00989…`، `989…` و `9…`). */
export function normalizePhone(value: string): string {
  let digits = digitsOnly(value);
  if (digits.startsWith("+98")) digits = `0${digits.slice(3)}`;
  else if (digits.startsWith("0098")) digits = `0${digits.slice(4)}`;
  else if (digits.startsWith("98") && digits.length === 12) digits = `0${digits.slice(2)}`;
  else if (digits.length === 10 && digits.startsWith("9")) digits = `0${digits}`;
  return digits;
}

/** اعتبارسنجی سبک سمت کلاینت؛ منبع حقیقت همان بک‌اند است. */
export function isValidIranMobile(value: string): boolean {
  return /^09\d{9}$/.test(normalizePhone(value));
}
