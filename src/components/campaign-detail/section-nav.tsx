"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils/cn";

export interface SectionLink {
  id: string;
  label: string;
}

/** فاصلهٔ هدر چسبان + نوار؛ خطی که «بخش فعال» بر اساس آن تعیین می‌شود. */
const READ_LINE_RATIO = 0.28;
const READ_LINE_MAX = 260;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * ناوبری درون‌صفحه‌ای صفحهٔ حرکت.
 *
 * سه وظیفه، هر کدام با دقت:
 *
 * ۱) **«کجای صفحه‌ام؟»** — بخش فعال با یک «خط خواندن» (نزدیک بالای صفحه) سنجیده
 *    می‌شود، نه با IntersectionObserverِ ساده. آن روش قبلی دو ایراد داشت: وقتی
 *    دو بخش هم‌زمان در نوارِ باریک ناظر بودند، بالاترین را انتخاب می‌کرد (پس روی
 *    «شفافیت مالی» برچسبِ «گزارش میدانی» روشن می‌ماند) و چون فقط ورودی‌های
 *    تغییرکرده را می‌دید، حالت‌ها کهنه می‌شدند. این‌جا در هر تغییر اسکرول، همهٔ
 *    بخش‌ها اندازه‌گیری می‌شوند؛ محاسبه با `requestAnimationFrame` قفل می‌شود
 *    تا در هر فریم حداکثر یک بار انجام شود.
 *
 * ۲) **دسترسی به بخش‌های پنهان در موبایل** — نوار در عرض کم سرریز می‌شود؛
 *    دکمه‌های لبه (با محوشدگی تدریجی) فقط در سمتی ظاهر می‌شوند که محتوایی
 *    پنهان مانده و با رسیدن به همان لبه محو می‌شوند تا پیل اول/آخر کامل دیده شود.
 *
 * ۳) **همراهی با کاربر** — پیل فعال خودکار به وسط نوار می‌آید (RTL-aware) تا
 *    وقتی اسکرول می‌کنی، نوار هم با تو حرکت کند.
 */
export function SectionNav({ sections }: { sections: SectionLink[] }) {
  const [active, setActive] = useState(sections[0]?.id ?? "");
  const [edges, setEdges] = useState({ start: false, end: false });
  const stripRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef(new Map<string, HTMLAnchorElement>());
  const frameRef = useRef<number | null>(null);

  /** اندازه‌گیری لبه‌ها (RTL-aware: فاصله از «شروع» = قدرمطلق scrollLeft). */
  const measureEdges = useCallback(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const max = strip.scrollWidth - strip.clientWidth;
    const position = Math.abs(strip.scrollLeft);
    const next = { start: position > 2, end: max > 2 && position < max - 2 };
    setEdges((previous) =>
      previous.start === next.start && previous.end === next.end ? previous : next,
    );
  }, []);

  /** بخش فعال = آخرین بخشی که عنوانش از خط خواندن گذشته است. */
  const measureActive = useCallback(() => {
    const first = sections[0];
    const last = sections[sections.length - 1];
    if (!first || !last) return;
    const readLine = Math.min(window.innerHeight * READ_LINE_RATIO, READ_LINE_MAX);
    let current = first.id;

    for (const section of sections) {
      const element = document.getElementById(section.id);
      if (!element) continue;
      if (element.getBoundingClientRect().top <= readLine) current = section.id;
    }

    // انتهای صفحه: آخرین بخش کوتاه است و شاید هرگز از خط نگذرد.
    const doc = document.documentElement;
    if (window.innerHeight + window.scrollY >= doc.scrollHeight - 8) {
      current = last.id;
    }

    setActive((previous) => (previous === current ? previous : current));
  }, [sections]);

  useEffect(() => {
    const schedule = () => {
      if (frameRef.current !== null) return;
      frameRef.current = window.requestAnimationFrame(() => {
        frameRef.current = null;
        measureActive();
        measureEdges();
      });
    };

    schedule();
    const settle = window.setTimeout(schedule, 400); // بعد از نشستن فونت/چیدمان
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.clearTimeout(settle);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    };
  }, [measureActive, measureEdges]);

  /** پیل فعال را به وسط نوار می‌آورد (بدون دست‌زدن به اسکرول عمودی صفحه). */
  useEffect(() => {
    const strip = stripRef.current;
    const item = itemRefs.current.get(active);
    if (!strip || !item) return;
    const stripBox = strip.getBoundingClientRect();
    const itemBox = item.getBoundingClientRect();
    const delta = itemBox.left + itemBox.width / 2 - (stripBox.left + stripBox.width / 2);
    if (Math.abs(delta) < 8) return;
    strip.scrollBy({ left: delta, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [active]);

  const scrollStrip = (direction: 1 | -1) => {
    const strip = stripRef.current;
    if (!strip) return;
    const amount = Math.max(140, strip.clientWidth * 0.72);
    strip.scrollBy({
      // در RTL، حرکت به سمت «پایانِ» نوار یعنی scrollLeft کوچک‌تر
      left: direction === 1 ? -amount : amount,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  };

  return (
    <nav
      aria-label="بخش‌های این حرکت"
      className="sticky top-[4.6rem] z-30 -mx-1 mb-6 border-b border-line bg-paper/92 px-1 py-2 backdrop-blur-md lg:top-[5.1rem]"
    >
      <div className="relative">
        <EdgeControl
          side="start"
          visible={edges.start}
          onPress={() => scrollStrip(-1)}
          label="بخش‌های سمت راست"
        />

        <div
          ref={stripRef}
          onScroll={measureEdges}
          role="presentation"
          className="pretty-scroll flex items-center gap-1.5 overflow-x-auto scroll-smooth"
        >
          {sections.map((section) => {
            const isActive = active === section.id;
            return (
              <a
                key={section.id}
                href={`#${section.id}`}
                ref={(node) => {
                  if (node) itemRefs.current.set(section.id, node);
                  else itemRefs.current.delete(section.id);
                }}
                onClick={() => setActive(section.id)}
                aria-current={isActive ? "true" : undefined}
                className={cn(
                  "inline-flex h-8 shrink-0 items-center rounded-pill px-3 text-[0.76rem] font-semibold transition-colors",
                  isActive
                    ? "bg-brand text-on-brand shadow-e1"
                    : "text-ink-soft hover:bg-brand-tint hover:text-accent",
                )}
              >
                {section.label}
              </a>
            );
          })}
        </div>

        <EdgeControl
          side="end"
          visible={edges.end}
          onPress={() => scrollStrip(1)}
          label="بخش‌های سمت چپ"
        />
      </div>
    </nav>
  );
}

/**
 * دکمهٔ لبهٔ نوار با محوشدگی.
 * چرا دکمه و نه فقط محوشدگی: در موبایل، نوار اسکرول‌پذیر است اما کاربر نشانهٔ
 * «چیز دیگری هم هست» را نمی‌بیند؛ این دکمه هم نشانه است و هم یک ضربهٔ میان‌بر.
 * دکمه در لبه‌ای که محتوایش تمام شده محو می‌شود تا پیل اول/آخر زیرش نماند.
 */
function EdgeControl({
  side,
  visible,
  onPress,
  label,
}: {
  side: "start" | "end";
  visible: boolean;
  onPress: () => void;
  label: string;
}) {
  const Icon = side === "start" ? ChevronRight : ChevronLeft;
  return (
    <div
      aria-hidden={!visible}
      className={cn(
        "pointer-events-none absolute inset-y-0 z-10 flex w-14 items-center transition-opacity duration-200",
        side === "start" ? "start-0 justify-start ps-0.5" : "end-0 justify-end pe-0.5",
        visible ? "opacity-100" : "opacity-0",
      )}
      style={{
        background: `linear-gradient(to ${side === "start" ? "left" : "right"}, var(--paper) 30%, transparent)`,
      }}
    >
      <button
        type="button"
        onClick={onPress}
        tabIndex={visible ? 0 : -1}
        aria-label={label}
        className={cn(
          "grid size-7 place-items-center rounded-full border border-line bg-paper text-ink-soft shadow-e1 transition-colors hover:border-brand-soft hover:text-accent",
          visible ? "pointer-events-auto" : "pointer-events-none",
        )}
      >
        <Icon className="size-4" aria-hidden />
      </button>
    </div>
  );
}
