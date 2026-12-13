import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { ReceiptSearch } from "@/components/payments/receipt-search";
export const metadata: Metadata = {
  title: "بررسی اصالت رسید | همسهم",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default function ReceiptsPage() {
  return (
    <section className="bg-paper px-4 py-12 sm:py-20">
      <div className="mx-auto max-w-2xl rounded-panel border border-line bg-surface px-5 py-10 text-center shadow-e2 sm:px-12">
        <ShieldCheck className="mx-auto mb-5 text-accent" size={42} />
        <p className="text-xs font-semibold text-gold-ink">شفافیت، از یک رسید شروع می‌شود</p>
        <h1 className="mt-3 text-2xl font-extrabold text-ink sm:text-3xl">
          بررسی اصالت رسید مشارکت
        </h1>
        <p className="mt-4 text-sm leading-8 text-muted">
          با کد اصالت، وضعیت ثبت‌شدهٔ رسید را مستقیماً از همسهم بررسی کنید.
        </p>
        <ReceiptSearch />
      </div>
    </section>
  );
}
