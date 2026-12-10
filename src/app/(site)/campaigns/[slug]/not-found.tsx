import { Compass, MoveLeft } from "lucide-react";
import Link from "next/link";

import { ButtonLink } from "@/components/ui/button";

/**
 * ۴۰۴ صفحهٔ حرکت — وقتی نامک وجود ندارد یا حرکت از دسترس عمومی خارج شده.
 * به‌جای صفحهٔ خالی، سه مسیر پیشنهادی می‌دهد؛ کاربر هرگز بن‌بست نمی‌بیند.
 */
export default function CampaignNotFound() {
  return (
    <section className="shell flex min-h-[70vh] flex-col items-center justify-center py-24 text-center">
      <span className="grid size-20 place-items-center rounded-full bg-brand-tint text-accent">
        <Compass className="size-9" aria-hidden />
      </span>
      <p className="eyebrow mt-6">
        <span aria-hidden className="h-px w-5 bg-gold" />
        این مسیر خالی است
      </p>
      <h1 className="display-2 mt-2 text-ink">چنین حرکتی پیدا نشد</h1>
      <p className="mt-3 max-w-md text-[0.9rem] leading-8 text-muted">
        ممکن است نشانی اشتباه تایپ شده باشد، یا این حرکت به پایان رسیده و از فهرست عمومی خارج شده
        باشد. حرکت‌های در جریان همیشه در دسترس‌اند.
      </p>
      <div className="mt-7 flex flex-wrap justify-center gap-2">
        <ButtonLink href="/campaigns" size="md">
          دیدن همهٔ حرکت‌ها
          <MoveLeft className="size-4" aria-hidden />
        </ButtonLink>
        <ButtonLink href="/campaigns?urgency=emergency" variant="secondary" size="md">
          حرکت‌های فوری
        </ButtonLink>
      </div>
      <Link
        href="/"
        className="mt-6 text-[0.8rem] font-semibold text-muted underline-offset-4 hover:text-accent hover:underline"
      >
        بازگشت به صفحهٔ اصلی
      </Link>
    </section>
  );
}
