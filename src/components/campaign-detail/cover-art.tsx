import { CategoryIcon } from "@/components/ui/category-icon";
import { cn } from "@/lib/utils/cn";

/**
 * پوشش گرافیکی حرکت وقتی تصویر واقعی ندارد.
 *
 * همان زبانِ کارت فهرست (زمرد عمیق + هالهٔ کهربایی + نقش هندسیِ نشان) با
 * مقیاسِ بزرگ‌تر، تا صفحهٔ حرکت بدون عکس هم «طراحی‌شده» دیده شود و هیچ
 * درخواست شبکه‌ای هم نداشته باشد.
 */
export function CoverArt({
  iconName,
  title,
  className,
  compact = false,
}: {
  iconName?: string;
  title: string;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div aria-hidden className={cn("relative size-full overflow-hidden bg-brand-deep", className)}>
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(120% 105% at 84% -5%, color-mix(in oklab, var(--gold) 40%, transparent), transparent 60%), radial-gradient(100% 90% at 0% 105%, color-mix(in oklab, var(--brand-soft) 88%, transparent), transparent 68%)",
        }}
      />
      <div className="dot-grid absolute inset-0 opacity-25" />
      <svg
        viewBox="0 0 40 40"
        aria-hidden
        className={cn(
          "absolute -start-12 -bottom-12 text-on-brand/10",
          compact ? "size-56" : "size-[22rem]",
        )}
        fill="currentColor"
      >
        <path d="M20 4 L20 20 L6 28 Z" />
        <path d="M20 20 L36 20 L28 34 Z" />
      </svg>
      <div className="relative flex size-full flex-col items-center justify-center gap-4 px-6 text-center">
        <span
          className={cn(
            "inline-flex items-center justify-center rounded-3xl border border-on-brand/25 bg-on-brand/10 text-on-brand/90 backdrop-blur-sm",
            compact ? "size-14" : "size-20",
          )}
        >
          <CategoryIcon name={iconName ?? ""} className={compact ? "size-6" : "size-9"} />
        </span>
        {!compact ? (
          <p className="line-clamp-2 max-w-sm text-[0.9rem] leading-7 font-semibold text-on-brand/80">
            {title}
          </p>
        ) : null}
      </div>
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/55 to-transparent" />
    </div>
  );
}
