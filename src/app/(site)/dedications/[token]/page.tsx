import type { Metadata } from "next";
import { Heart, Sparkles } from "lucide-react";
import { apiRequest } from "@/lib/api/client";
import { dedicationSchema } from "@/lib/payments/contracts";
import { ReceiptTools } from "@/components/payments/receipt-tools";
import { ButtonLink } from "@/components/ui/button";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "نیت‌نامهٔ همراهی | همسهم",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default async function DedicationPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let data = null;
  if (/^[A-Za-z0-9_-]{8,100}$/.test(token)) {
    try {
      const raw = await apiRequest("v1_dedications_retrieve", { params: { public_token: token } });
      const parsed = dedicationSchema.safeParse(raw);
      if (parsed.success && parsed.data.public_token === token) data = parsed.data;
    } catch {
      /* A private token never leaks upstream diagnostics. */
    }
  }
  const labels: Record<string, string> = {
    in_memory: "به یاد عزیزی ماندگار",
    gift_honor: "هدیه‌ای از جنس همراهی",
    healing_prayer: "به نیت سلامتی و شفا",
    general_niyyat: "به نیت خیر و روشنایی",
  };
  return (
    <section className="payment-page bg-paper px-4 py-10 sm:py-16">
      <div className="payment-printable relative mx-auto max-w-2xl overflow-hidden rounded-panel border border-line bg-surface p-6 text-center shadow-e3 sm:p-12">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-2 bg-gold" />
        <p className="text-xs font-bold text-accent">همسهم | بنیاد علوی</p>
        <div className="mx-auto mt-9 mb-6 flex size-20 items-center justify-center rounded-full border border-gold/40 bg-gold-tint text-gold-ink">
          <Heart size={34} />
        </div>
        <p className="text-xs text-gold-ink">
          {data ? labels[data.dedication_type] || "نیت‌نامهٔ همراهی" : "نیت‌نامهٔ همراهی"}
        </p>
        <h1 className="mt-4 text-3xl leading-relaxed font-extrabold text-balance text-ink">
          {data ? data.honoree_name : "نیت‌نامه در دسترس نیست"}
        </h1>
        {data ? (
          <>
            <p className="mt-5 text-sm leading-8 text-muted">
              با نیت خیرِ{" "}
              <strong className="text-ink-soft">
                {data.dedicator_display_name || "یک همراه نیکوکار"}
              </strong>
              ، همراهی ارزشمندی در مسیر «{data.target_title}» ثبت شد.
            </p>
            {data.message && (
              <blockquote className="my-7 rounded-card bg-paper-2 px-5 py-6 text-base leading-9 text-pretty break-words text-ink-soft">
                «{data.message}»
              </blockquote>
            )}
            <div className="my-8 flex justify-center text-gold-ink">
              <Sparkles size={22} />
            </div>
            <p className="text-sm font-semibold text-ink-soft">{data.benefactor_name}</p>
            <p className="mt-2 text-xs leading-7 text-muted">{data.participation_badge}</p>
            <p className="mt-3 text-xs text-muted">{data.issued_at_jalali}</p>
            <ReceiptTools dedication />
            <p className="mt-7 text-xs leading-7 text-muted">
              این نیت‌نامه یادگار معنوی مشارکت است و جایگزین رسید مالی نیست.
            </p>
          </>
        ) : (
          <p className="mt-5 text-sm leading-8 text-muted">
            ممکن است پیوند ناقص یا غیرفعال باشد، یا سرویس موقتاً پاسخ ندهد. نشانی را بررسی کنید و کمی
            بعد دوباره تلاش کنید.
          </p>
        )}
        <div className="payment-no-print mt-6">
          <ButtonLink variant="ghost" href="/campaigns">
            به سوی حرکت‌های خیر
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
