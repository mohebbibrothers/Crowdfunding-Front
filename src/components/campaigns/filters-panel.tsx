"use client";

import { Check, MapPin, RotateCcw, Sparkles } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";

import { CategoryFilter } from "@/components/campaigns/category-filter";
import { Select } from "@/components/ui/select";
import type { CategoryItem } from "@/lib/api/schemas";
import {
  PROVINCES,
  STATUS_FILTER_LABELS,
  STATUS_VALUES,
  URGENCY_LABELS,
  URGENCY_VALUES,
  hasActiveFilters,
  toQueryString,
  type CampaignFilters,
  type StatusFilter,
} from "@/lib/campaigns/filters";
import { formatInt } from "@/lib/format/numbers";
import { cn } from "@/lib/utils/cn";

/**
 * کنترل «تک‌انتخابیِ تکه‌ای».
 *
 * چرا نه چیپ‌های آزاد: در صافی‌های تک‌مقداری (وضعیت، فوریت) چیپ‌های
 * هم‌شکل و هم‌وزن، مرز «انتخاب‌شده» را محو می‌کردند. این‌جا گزینه‌ها در یک
 * ریلِ واحد جا می‌گیرند و انتخاب‌شده مثل کلیدِ فیزیکی بالا می‌آید.
 * گزینهٔ «همه» یک ردیف کامل می‌گیرد؛ سه‌چهار گزینهٔ دیگر زیرش شبکهٔ مساوی
 * می‌سازند تا هیچ ردیفی دندانه‌دار نشود.
 */
function Segmented<T extends string>({
  label,
  allLabel,
  options,
  value,
  onChange,
  columns = 2,
}: {
  label: string;
  allLabel: string;
  options: ReadonlyArray<{ value: T; label: string }>;
  value: T | "";
  onChange: (next: T | "") => void;
  columns?: 2 | 3;
}) {
  return (
    <div role="group" aria-label={label} className="rounded-2xl border border-line bg-paper-2 p-1">
      <button
        type="button"
        onClick={() => onChange("")}
        aria-pressed={value === ""}
        className={cn(
          "h-8 w-full rounded-lg text-[0.78rem] font-bold transition-colors duration-200",
          value === ""
            ? "bg-brand text-on-brand shadow-e1"
            : "text-ink-soft hover:bg-surface/70 hover:text-ink",
        )}
      >
        {allLabel}
      </button>
      <div className={cn("mt-1 grid gap-1", columns === 3 ? "grid-cols-3" : "grid-cols-2")}>
        {options.map((option) => {
          const active = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(active ? "" : option.value)}
              aria-pressed={active}
              className={cn(
                "inline-flex h-8 items-center justify-center gap-1 rounded-lg px-1 text-[0.75rem] font-semibold transition-colors duration-200",
                active
                  ? "bg-brand text-on-brand shadow-e1"
                  : "text-ink-soft hover:bg-surface/70 hover:text-ink",
              )}
            >
              {active ? <Check className="size-3 text-on-brand" aria-hidden /> : null}
              <span className="truncate">{option.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h3 className="flex items-center gap-1.5 text-[0.72rem] font-bold tracking-wide text-gold-ink">
          <span aria-hidden className="size-1 rounded-full bg-gold" />
          {title}
        </h3>
        {hint ? <span className="text-[0.66rem] text-muted">{hint}</span> : null}
      </div>
      {children}
    </section>
  );
}

export interface FiltersPanelProps {
  filters: CampaignFilters;
  categories: CategoryItem[];
  /** شمار حرکت‌های هر موضوع در کل کاتالوگ عمومی */
  counts?: Record<string, number>;
  /** فقط وقتی بک‌اند این قابلیت را روشن کرده باشد */
  matchingAvailable: boolean;
  /** در شیت موبایل، بعد از انتخاب بسته شود */
  onNavigate?: () => void;
  /** در شیت، نسخهٔ فشرده‌تر برای صفحه‌های کوتاه */
  compact?: boolean;
}

/**
 * پنل صافی‌ها — هم ستون کنار فهرست (دسکتاپ) و هم بدنهٔ شیت (موبایل).
 * هر تغییر مستقیماً آدرس را عوض می‌کند؛ پس وضعیت صافی قابل اشتراک، قابل
 * بازگشت با دکمهٔ «برگشت» مرورگر و قابل بوکمارک است — و سرور همان چیزی را
 * رندر می‌کند که در آدرس است (بدون حالت دوتایی کلاینت/سرور).
 */
export function FiltersPanel({
  filters,
  categories,
  counts,
  matchingAvailable,
  onNavigate,
  compact = false,
}: FiltersPanelProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  const apply = (patch: Partial<CampaignFilters>) => {
    const qs = toQueryString({ ...filters, ...patch });
    onNavigate?.();
    startTransition(() => router.replace(`${pathname}${qs}`, { scroll: false }));
  };

  const active = hasActiveFilters(filters);

  return (
    <div
      aria-busy={pending}
      className={cn(
        "flex flex-col transition-opacity duration-200",
        compact ? "gap-5" : "gap-5",
        pending && "pointer-events-none opacity-60",
      )}
    >
      {/* در شیت موبایل، سرصفحهٔ خودِ شیت عنوان و دکمهٔ پاک‌کردن را دارد؛
          تکرارِ آن این‌جا فقط شلوغی است. */}
      {compact ? null : (
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-[0.82rem] font-bold text-ink">
            صافی‌ها
            {active ? (
              <span className="num rounded-pill bg-brand px-1.5 py-0.5 text-[0.62rem] font-bold text-on-brand">
                فعال
              </span>
            ) : null}
          </span>
          {active ? (
            <button
              type="button"
              onClick={() =>
                apply({
                  q: "",
                  category: "",
                  province: "",
                  urgency: "",
                  status: "active",
                  order: "fair",
                  matching: false,
                })
              }
              className="inline-flex items-center gap-1 rounded-pill px-2 py-1 text-[0.72rem] font-semibold text-muted transition-colors hover:text-danger"
            >
              <RotateCcw className="size-3" aria-hidden />
              پاک‌کردن همه
            </button>
          ) : (
            <span className="text-[0.68rem] text-muted">همهٔ حرکت‌ها</span>
          )}
        </div>
      )}

      <Section title="وضعیت">
        <Segmented<StatusFilter>
          label="وضعیت حرکت"
          allLabel="همه"
          value={filters.status}
          onChange={(next) => apply({ status: next || "active" })}
          options={STATUS_VALUES.map((value) => ({
            value: value as StatusFilter,
            label: STATUS_FILTER_LABELS[value],
          }))}
        />
      </Section>

      <Section
        title="موضوع"
        hint={categories.length ? `${formatInt(categories.length)} موضوع` : undefined}
      >
        <CategoryFilter
          categories={categories}
          counts={counts}
          value={filters.category}
          onChange={(next) => apply({ category: next })}
        />
      </Section>

      <Section title="استان اجرا">
        <Select
          label="همهٔ استان‌ها"
          value={filters.province}
          allLabel="همهٔ استان‌ها"
          options={PROVINCES.map((province) => ({ value: province, label: province }))}
          onChange={(next) => apply({ province: next })}
          searchable
          searchPlaceholder="نام استان…"
          icon={<MapPin className="size-4" aria-hidden />}
        />
      </Section>

      <Section title="فوریت">
        <Segmented
          label="سطح فوریت"
          allLabel="همه"
          columns={3}
          value={filters.urgency}
          onChange={(next) => apply({ urgency: next })}
          options={URGENCY_VALUES.map((value) => ({ value, label: URGENCY_LABELS[value] }))}
        />
      </Section>

      {matchingAvailable ? (
        <Section title="حامی مضاعف">
          <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-line bg-surface p-3 transition-colors hover:border-brand-soft">
            <input
              type="checkbox"
              checked={filters.matching}
              onChange={(event) => apply({ matching: event.target.checked })}
              className="mt-0.5 size-4 shrink-0 accent-[var(--brand)]"
            />
            <span className="min-w-0">
              <span className="flex items-center gap-1.5 text-[0.8rem] font-bold text-ink">
                <Sparkles className="size-3.5 text-gold" aria-hidden />
                فقط با سهمِ مضاعف
              </span>
              <span className="mt-0.5 block text-[0.7rem] leading-5 text-muted">
                حرکت‌هایی که یک حامی، هر سهم تو را چند برابر می‌کند.
              </span>
            </span>
          </label>
        </Section>
      ) : null}
    </div>
  );
}
