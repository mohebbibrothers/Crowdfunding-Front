"use client";

import { ChevronLeft, ChevronRight, FileText, Images, Play, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { CoverArt } from "@/components/campaign-detail/cover-art";
import type { CampaignMedia } from "@/lib/api/schemas";
import { cn } from "@/lib/utils/cn";

interface Slide {
  id: string;
  kind: "image" | "video" | "document";
  url: string;
  caption: string;
}

/**
 * گالری حرکت: پوشش، ویدیو و مستندات تاییدیه.
 *
 * - یک «استیج» ۴:۳ با نشان‌های فوریت/حامی مضاعف روی آن.
 * - نوار بندانگشتی وقتی بیش از یک رسانه هست.
 * - نمایش تمام‌صفحه با `<dialog>` بومی: کلیدهای ← → برای جابه‌جایی، Esc برای
 *   بستن، و دامِ فوکوسِ خود مرورگر — بدون کتابخانهٔ گالری.
 */
export function MediaStage({
  title,
  cover,
  videoUrl,
  items,
  iconName,
  badges,
}: {
  title: string;
  cover: string;
  videoUrl: string;
  items: CampaignMedia[];
  iconName?: string;
  badges?: React.ReactNode;
}) {
  const slides: Slide[] = [];
  if (cover) slides.push({ id: "cover", kind: "image", url: cover, caption: title });
  if (videoUrl) slides.push({ id: "video", kind: "video", url: videoUrl, caption: title });
  for (const item of [...items].sort((a, b) => a.display_order - b.display_order)) {
    if (!item.url) continue;
    const kind = item.kind === "video" || item.kind === "document" ? item.kind : "image";
    if (kind === "image" && item.url === cover) continue;
    slides.push({ id: item.id, kind, url: item.url, caption: item.caption || title });
  }

  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const current = slides[active];

  const move = useCallback(
    (delta: number) => {
      setActive((index) => (slides.length ? (index + delta + slides.length) % slides.length : 0));
    },
    [slides.length],
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") move(1);
      if (event.key === "ArrowRight") move(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, move]);

  return (
    <div>
      <div className="group relative aspect-[4/3] max-h-[22rem] w-full overflow-hidden rounded-panel border border-line bg-surface shadow-e3 sm:aspect-[16/10] sm:max-h-[26rem] lg:aspect-[4/3] lg:max-h-none">
        {current ? (
          current.kind === "video" ? (
            <video
              key={current.url}
              src={current.url}
              controls
              playsInline
              preload="metadata"
              className="size-full bg-black object-cover"
            />
          ) : current.kind === "document" ? (
            <a
              href={current.url}
              target="_blank"
              rel="noreferrer noopener"
              className="flex size-full flex-col items-center justify-center gap-3 bg-surface-2 text-center"
            >
              <FileText className="size-10 text-accent" aria-hidden />
              <span className="max-w-[80%] text-[0.9rem] font-semibold text-ink">
                {current.caption}
              </span>
              <span className="text-[0.78rem] text-muted">برای دیدن مستند، کلیک کنید</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="نمایش تمام‌صفحهٔ تصویر"
              className="size-full cursor-zoom-in"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={current.url}
                alt={current.caption}
                className="size-full object-cover transition-transform duration-700 ease-out-soft group-hover:scale-[1.02]"
              />
            </button>
          )
        ) : (
          <CoverArt iconName={iconName} title={title} />
        )}

        {badges ? (
          <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-start gap-2">
            {badges}
          </div>
        ) : null}

        {slides.length > 1 ? (
          <div className="pointer-events-none absolute inset-x-2 inset-y-0 flex items-center justify-between opacity-0 transition-opacity duration-300 group-hover:opacity-100 focus-within:opacity-100">
            <button
              type="button"
              onClick={() => move(1)}
              aria-label="رسانهٔ بعدی"
              className="pointer-events-auto grid size-9 place-items-center rounded-full bg-black/45 text-white backdrop-blur-md transition-colors hover:bg-black/65"
            >
              <ChevronLeft className="size-4" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => move(-1)}
              aria-label="رسانهٔ قبلی"
              className="pointer-events-auto grid size-9 place-items-center rounded-full bg-black/45 text-white backdrop-blur-md transition-colors hover:bg-black/65"
            >
              <ChevronRight className="size-4" aria-hidden />
            </button>
          </div>
        ) : null}

        {slides.length > 1 ? (
          <span className="pointer-events-none absolute end-3 bottom-3 inline-flex items-center gap-1.5 rounded-pill bg-black/50 px-2.5 py-1 text-[0.7rem] font-semibold text-white backdrop-blur-md">
            <Images className="size-3" aria-hidden />
            {new Intl.NumberFormat("fa-IR").format(slides.length)} رسانه
          </span>
        ) : null}
      </div>

      {slides.length > 1 ? (
        <ul className="pretty-scroll mt-3 flex gap-2 overflow-x-auto pb-1">
          {slides.map((slide, index) => (
            <li key={slide.id} className="shrink-0">
              <button
                type="button"
                onClick={() => setActive(index)}
                aria-label={slide.caption}
                aria-current={index === active}
                className={cn(
                  "relative grid size-16 place-items-center overflow-hidden rounded-xl border-2 transition-colors",
                  index === active
                    ? "border-brand"
                    : "border-line opacity-80 hover:border-brand-soft",
                )}
              >
                {slide.kind === "image" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={slide.url} alt="" className="size-full object-cover" />
                ) : slide.kind === "video" ? (
                  <span className="grid size-full place-items-center bg-brand-deep text-on-brand">
                    <Play className="size-5" aria-hidden />
                  </span>
                ) : (
                  <span className="grid size-full place-items-center bg-surface-2 text-accent">
                    <FileText className="size-5" aria-hidden />
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <dialog
        ref={dialogRef}
        onClose={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === dialogRef.current) setOpen(false);
        }}
        aria-label="نمایش رسانهٔ حرکت"
        className="fixed inset-0 m-auto max-h-[92dvh] w-[min(96vw,64rem)] overflow-hidden rounded-panel border border-line bg-ink p-0 text-on-brand backdrop:bg-ink/85 backdrop:backdrop-blur-sm"
      >
        <div className="relative">
          {current?.kind === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={current.url}
              alt={current.caption}
              className="max-h-[86dvh] w-full object-contain"
            />
          ) : null}
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="بستن"
            className="absolute end-3 top-3 grid size-9 place-items-center rounded-full bg-black/55 text-white transition-colors hover:bg-black/75"
          >
            <X className="size-4" aria-hidden />
          </button>
          {current?.caption ? (
            <p className="bg-ink px-4 py-3 text-[0.82rem] text-on-brand/80">{current.caption}</p>
          ) : null}
        </div>
      </dialog>
    </div>
  );
}
