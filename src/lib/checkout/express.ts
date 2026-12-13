import { apiRequest } from "@/lib/api/client";
import { env } from "@/lib/config/env";
import type { DedicationTypeEnum } from "@/lib/api/generated/api-types";
import { normalizePhone } from "@/lib/utils/digits";

/**
 * لایهٔ «مشارکت سریع ۳۰ ثانیه‌ای» (Express One-Step Checkout).
 *
 * چرا این مسیر و نه ثبت‌نام کامل: بک‌اند یک مسیر مهمان دارد که در سه گام
 * کار را تمام می‌کند — ثبت نیت خرید، تأیید پیامکی، و هدایت مستقیم به درگاه.
 * همان چیزی که برای یک بازدیدکنندهٔ تازه لازم است: بدون ساختن حساب، بدون
 * فرم بلند، بدون رهاکردن صفحه.
 *
 * نکات قرارداد که این‌جا قفل شده‌اند:
 *  - `campaign_id` باید شناسهٔ UUID حرکت باشد (نه نامک) و حرکت باید `active` باشد.
 *  - `shares_count` بین ۱ و سهم‌های باقی‌مانده.
 *  - کد تأیید دقیقاً ۵ رقم است.
 *  - پاسخ گام دوم آدرس درگاه را می‌دهد؛ هیچ لینکی در کلاینت ساخته نمی‌شود.
 */

export interface ExpressDedication {
  type: DedicationTypeEnum;
  honoreeName: string;
  dedicatorName?: string;
  message?: string;
}

export interface ExpressStartInput {
  campaignId: string;
  sharesCount: number;
  phone: string;
  displayName?: string;
  isAnonymous?: boolean;
  publicNote?: string;
  dedication?: ExpressDedication;
  ambassadorCode?: string;
}

export interface ExpressIntent {
  intentId: string;
  expiresInSeconds: number;
  sharesCount: number;
  amountToman: number;
  amountRial: number;
  /** فقط در محیط غیرتولیدی برمی‌گردد؛ نمایش آن به کاربر در تولید بی‌معنی است. */
  devCode?: string;
}

export interface ExpressTicket {
  redirectUrl: string;
  authority: string;
  gatewayName: string;
  contributionId: string;
  paymentId: string;
  sharesCount: number;
  amountToman: number;
  holdExpiresAt: string;
}

export async function startExpress(input: ExpressStartInput): Promise<ExpressIntent> {
  const response = await apiRequest("v1_contributions_express_start", {
    body: {
      phone: normalizePhone(input.phone),
      display_name: input.displayName?.trim() || "",
      target_kind: "campaign_shares",
      campaign_id: input.campaignId,
      shares_count: input.sharesCount,
      is_anonymous: Boolean(input.isAnonymous),
      public_note: input.publicNote?.trim() || "",
      ambassador_code: input.ambassadorCode?.trim() || "",
      ...(input.dedication
        ? {
            dedication: {
              dedication_type: input.dedication.type,
              honoree_name: input.dedication.honoreeName.trim(),
              dedicator_display_name: input.dedication.dedicatorName?.trim() || "",
              message: input.dedication.message?.trim() || "",
            },
          }
        : {}),
    },
    timeoutMs: 20_000,
  });

  return {
    intentId: response.intent_id,
    expiresInSeconds: response.expires_in,
    sharesCount: response.shares_count,
    amountToman: response.amount_toman,
    amountRial: response.amount_rial,
    devCode: response.dev_code,
  };
}

export async function confirmExpress(intentId: string, code: string): Promise<ExpressTicket> {
  const response = await apiRequest("v1_contributions_express_confirm", {
    body: { intent_id: intentId, code: code.trim() },
    timeoutMs: 20_000,
  });

  return {
    redirectUrl: response.gateway_redirect_url,
    authority: response.authority,
    gatewayName: response.gateway_name,
    contributionId: response.contribution_id,
    paymentId: response.payment_id,
    sharesCount: response.shares_count,
    amountToman: response.amount_toman,
    holdExpiresAt: response.hold_expires_at,
  };
}

/**
 * فقط مقصدهایی که به درگاه‌های شناخته‌شده اشاره می‌کنند پذیرفته می‌شوند.
 * چرا: `gateway_redirect_url` از سرور می‌آید و مرورگر آن را باز می‌کند؛ اگر
 * روزی این فیلد آلوده شود، بدون این سد کاربر به دامنهٔ ناشناس نمی‌رود.
 */
const ALLOWED_GATEWAY_HOSTS = [
  "zarinpal.com",
  "www.zarinpal.com",
  "payment.zarinpal.com",
  "sandbox.zarinpal.com",
  "alavi-fars.ir",
  "api.alavi-fars.ir",
] as const;

const LOCAL_GATEWAY_HOSTS = ["localhost", "127.0.0.1"] as const;

export function isSafeGatewayUrl(value: string): boolean {
  // سرور همیشه نشانی مطلق می‌دهد؛ رشتهٔ خالی یا مسیر نسبی نباید به «همین صفحه» برسد.
  if (!/^https?:\/\//i.test(value)) return false;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    if (url.username || url.password || url.hash) return false;
    if (host === "besat.me")
      return (
        url.protocol === "https:" &&
        (!url.port || url.port === "443") &&
        !url.search &&
        /^\/api\/v1\/payment-bridge\/start\/[a-f0-9-]{36}\/$/.test(url.pathname)
      );
    if (url.port && url.port !== "443" && !LOCAL_GATEWAY_HOSTS.some((local) => host === local))
      return false;
    // درگاهِ محلی فقط بیرون از تولید مجاز است؛ در تولید هیچ‌گاه http باز نمی‌کنیم.
    const localGateway = !env.isProduction && LOCAL_GATEWAY_HOSTS.some((local) => host === local);
    if (localGateway) return true;
    if (url.protocol !== "https:") return false;
    return ALLOWED_GATEWAY_HOSTS.some((allowed) => host === allowed);
  } catch {
    return false;
  }
}
