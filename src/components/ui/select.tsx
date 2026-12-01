"use client";

import { Check, ChevronDown, Search } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";

import { cn } from "@/lib/utils/cn";

export interface SelectOption<T extends string> {
  value: T;
  label: string;
  hint?: string;
}

interface SelectProps<T extends string> {
  label: string;
  value: T;
  options: ReadonlyArray<SelectOption<T>>;
  onChange: (value: T) => void;
  /** کادر جست‌وجو داخل فهرست (برای فهرست‌های بلند مثل استان‌ها) */
  searchable?: boolean;
  searchPlaceholder?: string;
  icon?: React.ReactNode;
  className?: string;
  /** متنِ گزینهٔ «همه» — اگر داده شود، یک گزینهٔ خالی هم اضافه می‌شود */
  allLabel?: string;
}

/**
 * لیستِ کشویی سفارشی — جایگزین `<select>` بومی.
 *
 * چرا: کادر بازشوی `<select>` را هیچ مرورگری اجازهٔ استایل‌دادن نمی‌دهد؛
 * نتیجه یک جعبهٔ خاکستریِ سیستم‌عامل وسط یک سایت سبز و کرم بود.
 * این نسخه همان الگوی دسترس‌پذیر ARIA (combobox + listbox) را پیاده می‌کند:
 *   ‏↑ ↓ Home End = جابه‌جایی، Enter/Space = انتخاب، Esc = بستن،
 *   کلیک بیرون = بستن، و `aria-activedescendant` برای صفحه‌خوان.
 * فهرست در «پوستهٔ شناور» (portal به body) رندر می‌شود تا داخل شیتِ موبایل
 * که اسکرول دارد، بریده نشود.
 */
export function Select<T extends string>({
  label,
  value,
  options,
  onChange,
  searchable = false,
  searchPlaceholder = "جست‌وجو…",
  icon,
  className,
  allLabel,
}: SelectProps<T>) {
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [rect, setRect] = useState<{ top: number; bottom: number; left: number; width: number }>();
  const [placement, setPlacement] = useState<"bottom" | "top">("bottom");
  const listId = useId();
  const buttonId = useId();

  const all = useMemo<SelectOption<T>[]>(
    () => [...(allLabel ? [{ value: "" as T, label: allLabel }] : []), ...options],
    [options, allLabel],
  );

  const filtered = useMemo(() => {
    if (!searchable || !query.trim()) return all;
    const needle = query.trim();
    return all.filter((option) => option.label.includes(needle));
  }, [all, query, searchable]);

  const current = all.find((option) => option.value === value) ?? all[0];

  // موقعیت فهرست نسبت به دکمه (چون در portal رندر می‌شود)
  const place = () => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const r = trigger.getBoundingClientRect();
    const spaceBelow = window.innerHeight - r.bottom;
    const nextPlacement = spaceBelow > 280 || spaceBelow > r.top ? "bottom" : "top";
    setPlacement(nextPlacement);
    setRect({ top: r.top, bottom: r.bottom, left: r.left, width: r.width });
  };

  const openList = () => {
    place();
    setQuery("");
    const index = filtered.findIndex((option) => option.value === value);
    setActiveIndex(index >= 0 ? index : 0);
    setOpen(true);
  };

  /** بازگرداندن فوکوس به دکمه پس از انتخاب یا بستن (بدون خواندن ref در رندر) */
  const focusTrigger = () => {
    document.getElementById(buttonId)?.focus();
  };

  const commit = (option: SelectOption<T> | undefined) => {
    if (!option) return;
    onChange(option.value);
    setOpen(false);
    focusTrigger();
  };

  // بستن با کلیک بیرون، اسکرول یا تغییر اندازه
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || listRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onScroll = (event: Event) => {
      if (listRef.current?.contains(event.target as Node)) return;
      setOpen(false);
    };
    const onResize = () => setOpen(false);

    document.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  // فوکوس هنگام باز شدن: فهرست، یا کادر جست‌وجو اگر جست‌وجوپذیر است.
  // چرا: کلیدهای جهت باید به listbox برسند، نه دوباره به دکمه (که فهرست را ری‌ست می‌کرد).
  useEffect(() => {
    if (!open) return;
    if (searchable) searchRef.current?.focus();
    else listRef.current?.focus();
  }, [open, searchable]);

  // گزینهٔ فعال همیشه در دید بماند
  useEffect(() => {
    if (!open) return;
    const node = listRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`);
    node?.scrollIntoView({ block: "nearest" });
  }, [open, activeIndex]);

  const onListKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      focusTrigger();
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => Math.min(filtered.length - 1, index + 1));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(0, index - 1));
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(filtered.length - 1);
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      commit(filtered[activeIndex]);
    }
  };

  const onTriggerKeyDown = (event: React.KeyboardEvent) => {
    if (open) {
      onListKeyDown(event);
      return;
    }
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
      event.preventDefault();
      openList();
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        id={buttonId}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onTriggerKeyDown}
        className={cn(
          "inline-flex h-11 w-full items-center justify-between gap-2 rounded-pill border border-line bg-surface px-4 text-[0.85rem] font-semibold text-ink transition-colors hover:border-brand-soft focus-visible:border-accent",
          open && "border-accent ring-2 ring-accent/20",
          className,
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          {icon ? <span className="text-muted">{icon}</span> : null}
          <span className="truncate">{current?.label ?? label}</span>
        </span>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-muted transition-transform duration-300 ease-out-soft",
            open && "rotate-180 text-accent",
          )}
          aria-hidden
        />
      </button>

      {open ? (
        <div
          ref={listRef}
          role="listbox"
          id={listId}
          aria-labelledby={buttonId}
          aria-activedescendant={`${listId}-${activeIndex}`}
          tabIndex={-1}
          onKeyDown={onListKeyDown}
          style={{
            position: "fixed",
            left: rect?.left,
            width: rect?.width,
            ...(placement === "bottom"
              ? { top: (rect?.bottom ?? 0) + 6 }
              : { bottom: window.innerHeight - (rect?.top ?? 0) + 6 }),
            maxHeight: 288,
          }}
          className="z-[70] overflow-hidden rounded-2xl border border-line bg-surface shadow-e3"
        >
          {searchable ? (
            <div className="flex items-center gap-2 border-b border-line px-3 py-2">
              <Search className="size-4 shrink-0 text-muted" aria-hidden />
              <input
                ref={searchRef}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={onListKeyDown}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="h-8 w-full bg-transparent text-[0.84rem] text-ink placeholder:text-muted focus-visible:outline-none"
              />
            </div>
          ) : null}

          <div className="pretty-scroll max-h-60 overflow-y-auto p-1.5">
            {filtered.length === 0 ? (
              <p className="px-3 py-6 text-center text-[0.8rem] text-muted">چیزی پیدا نشد</p>
            ) : (
              filtered.map((option, index) => {
                const selected = option.value === value;
                const active = index === activeIndex;
                return (
                  <button
                    key={option.value || "__all"}
                    id={`${listId}-${index}`}
                    data-index={index}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onPointerEnter={() => setActiveIndex(index)}
                    onClick={() => commit(option)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-start text-[0.84rem] transition-colors",
                      active ? "bg-brand-tint text-accent" : "text-ink-soft hover:bg-surface-2",
                      selected && "font-bold",
                    )}
                  >
                    <span className="min-w-0 truncate">
                      {option.label}
                      {option.hint ? (
                        <span className="ms-2 text-[0.72rem] font-normal text-muted">
                          {option.hint}
                        </span>
                      ) : null}
                    </span>
                    {selected ? (
                      <Check className="size-3.5 shrink-0 text-accent" aria-hidden />
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
