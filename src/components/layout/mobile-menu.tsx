"use client";

import { ArrowLeft, Heart, LogIn, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { BrandMark } from "@/components/brand/logo";
import { useScrollLock } from "@/components/ui/use-scroll-lock";
import { site } from "@/lib/config/site";
import { cn } from "@/lib/utils/cn";

/**
 * منوی موبایل — به‌صورت `<dialog>` در «لایهٔ بالا» (top layer) مرورگر.
 *
 * چرا dialog و نه یک div با `position: fixed`:
 * هدر برای شیشه‌ای‌شدن از `backdrop-filter` استفاده می‌کند و CSS، هر عنصر
 * دارای filter/backdrop-filter را به «جعبهٔ مرجعِ» فرزندانِ fixed تبدیل می‌کند.
 * نتیجه: پنلی که داخل هدر بود، به ارتفاع هدر (۶۴px) محدود می‌شد و بعد از
 * اسکرول یا حتی همان لحظهٔ باز شدن، عملاً صفر ارتفاع می‌گرفت و دیده نمی‌شد.
 * `showModal()` عنصر را از این دام بیرون می‌برد، و فوکوس‌ترپ، Esc و غیرفعال‌شدن
 * پس‌زمینه را هم رایگان می‌دهد.
 */
export function MobileMenu() {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useScrollLock(open);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // بستن خودکار با تغییر مسیر — مستقیم روی dialog، بدون setState در افکت
  useEffect(() => {
    dialogRef.current?.close();
  }, [pathname]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="باز کردن منو"
        className="inline-flex size-10 items-center justify-center rounded-pill border border-line text-ink-soft transition-colors hover:border-brand-soft hover:text-accent lg:hidden"
      >
        <Menu className="size-5" aria-hidden />
      </button>

      <dialog
        ref={dialogRef}
        aria-label="منوی اصلی"
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === dialogRef.current) setOpen(false);
        }}
        className="mobile-menu m-0 h-dvh max-h-none w-full max-w-none border-0 bg-transparent p-0 text-ink"
      >
        <div className="flex h-dvh w-full justify-start">
          <div className="menu-panel relative flex h-full w-[min(88vw,22rem)] flex-col overflow-y-auto bg-paper shadow-[0_0_80px_-20px_rgba(0,0,0,0.45)]">
            {/* سر پنل */}
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <span className="flex items-center gap-2">
                <BrandMark className="h-8 w-auto text-brand" />
                <span className="flex flex-col leading-none">
                  <span className="text-[0.92rem] font-extrabold text-ink">بنیاد علوی</span>
                  <span className="mt-1 text-[0.6rem] font-semibold tracking-wide text-muted">
                    {site.name} · {site.tagline}
                  </span>
                </span>
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="بستن منو"
                className="grid size-9 place-items-center rounded-full border border-line text-ink-soft transition-colors hover:border-brand-soft hover:text-accent"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>

            {/* پیوندها */}
            <nav aria-label="ناوبری موبایل" className="px-4 py-4">
              <ul className="space-y-1">
                {site.nav.map((item, index) => {
                  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        prefetch={item.href === "/campaigns"}
                        onClick={() => setOpen(false)}
                        aria-current={active ? "page" : undefined}
                        style={{ animationDelay: `${80 + index * 45}ms` }}
                        className={cn(
                          "menu-item group flex items-center justify-between gap-3 rounded-2xl px-3.5 py-3.5 text-[1rem] font-bold transition-colors",
                          active
                            ? "bg-brand-tint text-accent"
                            : "text-ink hover:bg-surface-2 hover:text-accent",
                        )}
                      >
                        <span className="flex items-center gap-2.5">
                          <span
                            aria-hidden
                            className={cn(
                              "num text-[0.68rem] font-bold",
                              active ? "text-gold-ink" : "text-muted",
                            )}
                          >
                            {["۰۱", "۰۲", "۰۳", "۰۴", "۰۵"][index] ?? ""}
                          </span>
                          {item.label}
                        </span>
                        <ArrowLeft
                          className="size-4 text-muted transition-transform duration-300 ease-out-soft group-hover:-translate-x-1"
                          aria-hidden
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            {/* میان‌برهای پرکاربرد */}
            <div className="px-4 pb-2">
              <p className="mb-2 px-1 text-[0.7rem] font-bold tracking-wide text-gold-ink">
                میان‌بر
              </p>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/campaigns?urgency=emergency"
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center gap-1.5 rounded-pill border border-danger/25 bg-danger/5 px-3 py-1.5 text-[0.76rem] font-semibold text-danger transition-colors hover:border-danger/50"
                >
                  حرکت‌های اضطراری
                </Link>
                <Link
                  href="/campaigns?matching=1"
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center gap-1.5 rounded-pill border border-gold/35 bg-gold-tint/60 px-3 py-1.5 text-[0.76rem] font-semibold text-gold-ink transition-colors hover:border-gold/60"
                >
                  با سهمِ مضاعف
                </Link>
                <Link
                  href="/campaigns?order=newest"
                  onClick={() => setOpen(false)}
                  className="inline-flex items-center gap-1.5 rounded-pill border border-line px-3 py-1.5 text-[0.76rem] font-semibold text-ink-soft transition-colors hover:border-brand-soft hover:text-accent"
                >
                  تازه‌ترین‌ها
                </Link>
              </div>
            </div>

            {/* فراخوان‌ها */}
            <div className="mt-auto space-y-2.5 border-t border-line px-5 py-5">
              <Link
                href="/campaigns"
                prefetch
                onClick={() => setOpen(false)}
                className="sheen flex h-12 w-full items-center justify-center gap-2 rounded-pill bg-brand text-[0.95rem] font-bold text-on-brand shadow-e2 transition-colors hover:bg-brand-soft"
              >
                <Heart className="size-4" aria-hidden />
                سهیم می‌شوم
              </Link>
              <Link
                href="/auth/login"
                prefetch={false}
                onClick={() => setOpen(false)}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-pill border border-line-strong bg-surface text-[0.88rem] font-semibold text-ink transition-colors hover:border-brand-soft hover:text-accent"
              >
                <LogIn className="size-4" aria-hidden />
                ورود به حساب
              </Link>
              <p className="pt-1 text-center text-[0.7rem] leading-5 text-muted">
                {site.organisation} — نهادی عام‌المنفعه، با مجوز رسمی
              </p>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
