"use client";

import { RotateCcw, SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { FiltersPanel } from "@/components/campaigns/filters-panel";
import { useScrollLock } from "@/components/ui/use-scroll-lock";
import type { CategoryItem } from "@/lib/api/schemas";
import { activeFilterKeys, type CampaignFilters } from "@/lib/campaigns/filters";
import { formatInt } from "@/lib/format/numbers";

/**
 * شیت صافی‌ها در موبایل.
 *
 * از `<dialog>` بومی استفاده می‌کند تا قفل فوکوس، بستن با Esc و لایهٔ پشتی را
 * مرورگر بدهد (بدون کتابخانهٔ اضافه). ساختار سه‌بخشی عمدی است:
 *   سرصفحهٔ چسبان (عنوان + پاک‌کردن + بستن) — بدنهٔ اسکرول‌شو — پانوشت چسبان
 *   (دکمهٔ نمایش نتیجه).
 * پیش‌تر سرصفحه و پانوشت روی محتوا می‌افتادند و اول/آخر فهرست زیرشان گم
 * می‌شد؛ حالا بدنه دقیقاً به اندازهٔ فضای آزاد است و لبه‌هایش سایهٔ محو دارد.
 */
export function FiltersSheet({
  filters,
  categories,
  counts,
  matchingAvailable,
  count,
}: {
  filters: CampaignFilters;
  categories: CategoryItem[];
  counts?: Record<string, number>;
  matchingAvailable: boolean;
  count: number;
}) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [open, setOpen] = useState(false);
  const activeCount = activeFilterKeys(filters).length;
  useScrollLock(open);

  // اگر صفحه به عرض دسکتاپ رسید (چرخش تبلت یا تغییر اندازهٔ پنجره)، شیت بسته شود
  // تا هم‌زمان با ستون صافی‌های دسکتاپ دو نسخه روی صفحه نماند.
  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) dialogRef.current?.close();
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-11 shrink-0 items-center gap-2 rounded-pill border border-line bg-surface px-4 text-[0.84rem] font-semibold text-ink transition-colors hover:border-brand-soft lg:hidden"
        aria-haspopup="dialog"
      >
        <SlidersHorizontal className="size-4 text-accent" aria-hidden />
        صافی‌ها
        {activeCount > 0 ? (
          <span className="num grid size-5 place-items-center rounded-full bg-brand text-[0.66rem] font-bold text-on-brand">
            {formatInt(activeCount)}
          </span>
        ) : null}
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="filters-sheet-title"
        onClose={() => setOpen(false)}
        onClick={(event) => {
          // کلیک روی لایهٔ پشتی (نه محتوای شیت) → بستن
          if (event.target === dialogRef.current) setOpen(false);
        }}
        className="fixed inset-x-0 bottom-0 m-0 max-h-[92dvh] w-full max-w-none overflow-hidden rounded-t-[1.6rem] border-0 bg-paper p-0 text-ink shadow-e3 backdrop:bg-ink/45 backdrop:backdrop-blur-sm sm:mx-auto sm:max-w-lg sm:rounded-t-[1.6rem]"
        style={{ marginTop: "auto" }}
      >
        <div className="flex max-h-[92dvh] flex-col">
          {/* ── سرصفحهٔ چسبان ─────────────────────────────────────────── */}
          <div className="relative shrink-0 border-b border-line bg-paper px-4 pt-3 pb-3">
            <span
              aria-hidden
              className="mx-auto mb-2.5 block h-1 w-10 rounded-pill bg-line-strong"
            />
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 id="filters-sheet-title" className="text-[0.95rem] font-bold text-ink">
                  صافی‌ها
                </h2>
                <p className="num mt-0.5 text-[0.7rem] text-muted" aria-live="polite">
                  {activeCount > 0
                    ? `${formatInt(activeCount)} صافی فعال · ${formatInt(count)} حرکت`
                    : `${formatInt(count)} حرکت با همهٔ صافی‌ها`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="بستن صافی‌ها"
                className="grid size-9 shrink-0 place-items-center rounded-full border border-line text-ink-soft transition-colors hover:border-brand-soft hover:text-accent"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
          </div>

          {/* ── بدنه ──────────────────────────────────────────────────── */}
          <div className="pretty-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-5">
            <FiltersPanel
              filters={filters}
              categories={categories}
              counts={counts}
              matchingAvailable={matchingAvailable}
              compact
            />
          </div>

          {/* ── پانوشت چسبان ──────────────────────────────────────────── */}
          <div className="shrink-0 border-t border-line bg-paper px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="flex items-center gap-2">
              {activeCount > 0 ? (
                <Link
                  href="/campaigns"
                  scroll={false}
                  onClick={() => setOpen(false)}
                  className="inline-flex h-12 shrink-0 items-center gap-1.5 rounded-pill border border-line px-4 text-[0.8rem] font-bold text-ink-soft transition-colors hover:border-danger/40 hover:text-danger"
                >
                  <RotateCcw className="size-3.5" aria-hidden />
                  پاک‌کردن
                </Link>
              ) : null}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="h-12 flex-1 rounded-pill bg-brand text-[0.92rem] font-bold text-on-brand transition-colors hover:bg-brand-soft"
              >
                نمایش {formatInt(count)} حرکت
              </button>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
