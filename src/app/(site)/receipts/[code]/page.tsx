import type { Metadata } from "next";
import { CircleHelp, FileCheck2, HeartHandshake, ShieldCheck, TriangleAlert } from "lucide-react";
import { apiRequest } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { receiptSchema, verificationCodeSchema, type Receipt } from "@/lib/payments/contracts";
import { formatToman } from "@/lib/format/money";
import { formatInt } from "@/lib/format/numbers";
import { ButtonLink } from "@/components/ui/button";
import { ReceiptTools } from "@/components/payments/receipt-tools";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "رسید مشارکت | همسهم",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default async function ReceiptPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  let data: Receipt | null = null;
  let unavailable = false;
  if (verificationCodeSchema.safeParse(code).success) {
    try {
      const raw = await apiRequest("v1_receipts_verify_retrieve", {
        params: { verification_code: code },
      });
      const parsed = receiptSchema.safeParse(raw);
      if (parsed.success && parsed.data.verification_code === code) data = parsed.data;
      else unavailable = true;
    } catch (error) {
      unavailable = !(error instanceof ApiError && error.status === 404);
    }
  }
  const valid = !!data?.valid;
  const changed = !!data && ["refunded", "awaiting_refund"].includes(data.status);
  const statusLabels: Record<string, string> = {
    paid: "پرداخت قطعی و ثبت‌شده",
    captured_late: "تأیید و ثبت با تأخیر",
    refunded: "مستردشده",
    awaiting_refund: "در انتظار بازپرداخت",
    reserved: "در انتظار پرداخت",
    expired: "رزرو منقضی‌شده",
    failed: "تکمیل‌نشده",
  };
  const Icon = valid ? FileCheck2 : unavailable ? CircleHelp : TriangleAlert;
  return (
    <section className="payment-page bg-paper px-4 py-10 sm:py-16">
      <div className="payment-printable mx-auto max-w-3xl overflow-hidden rounded-panel border border-line bg-surface shadow-e3">
        <div className="border-b border-dashed border-line-strong px-5 py-8 text-center sm:px-10">
          <div className="mb-6 flex items-center justify-between gap-3 text-xs text-muted">
            <span className="font-bold text-accent">همسهم | بنیاد علوی</span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck size={14} />
              استعلام از سرور
            </span>
          </div>
          <Icon size={44} className="mx-auto mb-5 text-accent" />
          <p className="text-xs font-semibold text-gold-ink">
            {valid ? "سندی برای یک همراهی ارزشمند" : "بررسی نتیجهٔ استعلام"}
          </p>
          <h1 className="mt-3 text-2xl leading-relaxed font-extrabold text-ink sm:text-3xl">
            {valid
              ? "رسید مشارکت شما"
              : changed
                ? "وضعیت این رسید تغییر کرده است"
                : unavailable
                  ? "استعلام فعلاً ممکن نیست"
                  : "اصالت این رسید تأیید نشد"}
          </h1>
          <p className="mx-auto mt-4 max-w-lg text-sm leading-8 text-muted">
            {valid
              ? "اصالت رسید توسط سرور همسهم تأیید شد. اطلاعات زیر آخرین وضعیت قابل دریافت در زمان استعلام است."
              : changed
                ? "این رسید در وضعیت بازپرداخت یا استرداد قرار دارد و تأیید مشارکت فعال نیست. وضعیت ثبت‌شده را در جزئیات بررسی کنید."
                : unavailable
                  ? "در حال حاضر پاسخ معتبر دریافت نکردیم. این وضعیت به معنی نامعتبر بودن رسید نیست؛ کمی بعد دوباره همین صفحه را باز کنید."
                  : "کد را دوباره بررسی کنید. رسیدی با اصالت تأییدشده برای این نشانی دریافت نشد."}
          </p>
        </div>
        {data && (valid || changed) && (
          <div className="px-5 py-7 sm:px-10">
            <div className="rounded-card bg-brand-tint px-4 py-6 text-center">
              <span className="text-xs text-muted">مبلغ ثبت‌شده در رسید</span>
              <p className="mt-2 text-2xl font-extrabold text-ink sm:text-3xl">
                {formatToman(data.amount_toman)}
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs text-accent">
                <span>{formatInt(data.shares_count)} سهم مشارکت</span>
                {data.matched_shares_awarded > 0 && (
                  <span>+ {formatInt(data.matched_shares_awarded)} سهم حامی مضاعف</span>
                )}
              </div>
            </div>
            <dl className="mt-5 divide-y divide-line text-sm">
              {[
                ["شمارهٔ رسید", data.receipt_number, true],
                ["کد اصالت", data.verification_code, true],
                ["همراه نیکوکار", data.donor_display_name, false],
                ["حرکت / مقصد", data.target_title, false],
                ["خیریهٔ مجری", data.benefactor_name, false],
                ["تاریخ ثبت", data.paid_at_jalali, false],
                ["وضعیت ثبت‌شده", statusLabels[data.status] || "نیازمند بررسی", false],
              ].map(([label, value, latin]) => (
                <div
                  key={String(label)}
                  className="grid gap-2 py-4 sm:grid-cols-[9rem_minmax(0,1fr)]"
                >
                  <dt className="text-muted">{label}</dt>
                  <dd
                    className={`min-w-0 leading-7 font-semibold break-words text-ink-soft sm:text-end ${latin ? "code-latin break-all" : ""}`}
                  >
                    <bdi>{value || "—"}</bdi>
                  </dd>
                </div>
              ))}
            </dl>
            {valid && <ReceiptTools />}
          </div>
        )}
        <div className="border-t border-line bg-paper-2 px-5 py-6 text-center">
          <HeartHandshake className="mx-auto mb-2 text-accent" size={23} />
          <p className="text-xs leading-7 text-muted">
            رسید مشارکت، تأیید ثبت کمک است؛ به معنی پایان اجرای حرکت یا تحویل کمک به ذی‌نفع نهایی
            نیست.
          </p>
          <div className="payment-no-print mt-5 flex flex-wrap justify-center gap-3">
            <ButtonLink variant="secondary" href="/receipts">
              بررسی رسید دیگر
            </ButtonLink>
            <ButtonLink variant="ghost" href="/campaigns">
              مشاهدهٔ حرکت‌ها
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
