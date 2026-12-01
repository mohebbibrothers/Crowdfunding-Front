"use client";

import { Check, ChevronDown, Search, Shapes } from "lucide-react";
import { useId, useMemo, useState } from "react";

import { CategoryIcon } from "@/components/ui/category-icon";
import type { CategoryItem } from "@/lib/api/schemas";
import { formatInt } from "@/lib/format/numbers";
import { cn } from "@/lib/utils/cn";

const COLLAPSED_COUNT = 5;

/**
 * انتخاب موضوع حرکت‌ها.
 *
 * چرا فهرست و نه ابرِ چیپ: عنوان دسته‌ها در بنیاد علوی بلند است («هدایت
 * دانش‌آموزان محروم نخبه به مدارس سمپاد»). چیپ‌های درهم‌پیچیده باعث می‌شد
 * چشم مسیر را گم کند، عنوان‌ها در دو خط بشکنند و ردیف‌ها بی‌نظم شوند. این‌جا
 * هر موضوع یک ردیف کامل با آیکون، عنوان کوتاه‌شده و شمار حرکت‌هاست؛ ستون
 * مو‌به‌مو تراز می‌شود و همان چیزی است که کاربر انتظار دارد.
 *
 * جزئیاتِ تجربه:
 *  - شمار حرکت‌های هر موضوع از کاتالوگ عمومی گرفته می‌شود (نه از نتیجهٔ
 *    صافی‌شده) تا عدد همیشه معنای «چند حرکت در این موضوع داریم» داشته باشد.
 *  - موضوع بدون حرکت حذف نمی‌شود؛ با عدد ۰ و رنگ کم‌کنتراست می‌آید تا
 *    انتظار کاربر با واقعیت لو نرود.
 *  - جست‌وجو و «نمایش بیشتر» باعث می‌شوند نه ستون بلند شود، نه اسکرول تودرتو
 *    (اسکرول تودرتو روی دسکتاپ، همان چیزی بود که صفحه را می‌لرزاند).
 */
export function CategoryFilter({
  categories,
  counts,
  value,
  onChange,
}: {
  categories: CategoryItem[];
  counts?: Record<string, number>;
  value: string;
  onChange: (next: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);
  const listId = useId();

  const sorted = useMemo(() => {
    const needle = query.trim();
    const items = needle
      ? categories.filter((category) => category.title.includes(needle))
      : categories;
    return items;
  }, [categories, query]);

  const searchable = categories.length > COLLAPSED_COUNT;
  const visible = expanded || query.trim() ? sorted : sorted.slice(0, COLLAPSED_COUNT);
  const hidden = sorted.length - visible.length;
  const total = counts ? Object.values(counts).reduce((sum, item) => sum + item, 0) : undefined;

  return (
    <div>
      {searchable ? (
        <div className="mb-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute end-3 top-1/2 size-3.5 -translate-y-1/2 text-muted"
              aria-hidden
            />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              type="search"
              aria-label="جست‌وجوی موضوع"
              placeholder="جست‌وجوی موضوع…"
              className="h-9 w-full rounded-xl border border-line bg-paper-2 ps-3 pe-8 text-[0.78rem] text-ink transition-colors placeholder:text-muted focus:border-brand-soft focus:outline-none"
            />
          </div>
        </div>
      ) : null}

      <ul id={listId} className="space-y-0.5" role="group" aria-label="موضوع حرکت">
        <li>
          <Row
            active={value === ""}
            onClick={() => onChange("")}
            label="همهٔ موضوع‌ها"
            count={total}
            icon={
              <span className="grid size-7 place-items-center rounded-lg bg-surface-3 text-ink-soft">
                <Shapes className="size-3.5" aria-hidden />
              </span>
            }
            emphasis
          />
        </li>

        {visible.map((category) => {
          const count = counts?.[category.slug];
          return (
            <li key={category.id}>
              <Row
                active={value === category.slug}
                onClick={() => onChange(value === category.slug ? "" : category.slug)}
                label={category.title}
                count={count}
                dimmed={count === 0}
                icon={
                  <span
                    className={cn(
                      "grid size-7 place-items-center rounded-lg transition-colors",
                      value === category.slug
                        ? "bg-brand text-on-brand"
                        : "bg-surface-3 text-brand",
                    )}
                  >
                    <CategoryIcon name={category.icon_name || category.slug} className="size-3.5" />
                  </span>
                }
              />
            </li>
          );
        })}

        {visible.length === 0 ? (
          <li className="px-2 py-4 text-center text-[0.76rem] text-muted">موضوعی پیدا نشد</li>
        ) : null}
      </ul>

      {hidden > 0 ? (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          aria-controls={listId}
          aria-expanded={false}
          className="mt-1.5 inline-flex w-full items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[0.74rem] font-semibold text-accent transition-colors hover:bg-brand-tint"
        >
          نمایش {formatInt(hidden)} موضوع دیگر
          <ChevronDown className="size-3.5" aria-hidden />
        </button>
      ) : null}
    </div>
  );
}

function Row({
  active,
  onClick,
  label,
  count,
  icon,
  dimmed = false,
  emphasis = false,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count?: number;
  icon?: React.ReactNode;
  dimmed?: boolean;
  emphasis?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      title={label}
      className={cn(
        "group flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-start transition-colors duration-200",
        active ? "bg-brand-tint text-ink" : "text-ink-soft hover:bg-surface-2 hover:text-ink",
      )}
    >
      {icon}
      {/* عنوان دسته‌ها در بنیاد بلند است؛ دو سطر با فاصلهٔ فشرده، هم خوانا
          می‌ماند و هم ستون را بی‌نظم نمی‌کند. */}
      <span
        className={cn(
          "line-clamp-2 min-w-0 flex-1 text-[0.79rem] leading-[1.35]",
          emphasis ? "font-bold" : active ? "font-bold" : "font-medium",
          dimmed && !active ? "text-muted" : undefined,
        )}
      >
        {label}
      </span>
      {typeof count === "number" ? (
        <span
          className={cn(
            "num shrink-0 rounded-pill px-1.5 py-0.5 text-[0.66rem] font-bold tabular-nums",
            active ? "bg-brand text-on-brand" : "bg-surface-3 text-ink-soft",
          )}
        >
          {formatInt(count)}
        </span>
      ) : null}
      {active ? <Check className="size-3.5 shrink-0 text-brand" aria-hidden /> : null}
    </button>
  );
}
