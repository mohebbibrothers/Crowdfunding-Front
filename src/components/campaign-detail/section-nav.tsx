"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils/cn";

export interface SectionLink {
  id: string;
  label: string;
}

/**
 * ناوبری درون‌صفحه‌ای صفحهٔ حرکت.
 *
 * چرا: صفحهٔ حرکت بلند است (داستان، گزارش‌های میدانی، شفافیت، حامیان). این
 * نوارِ چسبان، هم «کجای صفحه‌ام» را می‌گوید و هم پرش یک‌کلیکی می‌دهد.
 * برجسته‌سازی با IntersectionObserver است، نه با شنوندهٔ اسکرول — یعنی هیچ
 * محاسبه‌ای در هر فریم انجام نمی‌شود.
 */
export function SectionNav({ sections }: { sections: SectionLink[] }) {
  const [active, setActive] = useState(sections[0]?.id ?? "");

  useEffect(() => {
    const elements = sections
      .map((section) => document.getElementById(section.id))
      .filter((element): element is HTMLElement => Boolean(element));
    if (!elements.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) setActive(visible[0].target.id);
      },
      { rootMargin: "-120px 0px -62% 0px", threshold: [0, 0.2, 1] },
    );
    for (const element of elements) observer.observe(element);
    return () => observer.disconnect();
  }, [sections]);

  return (
    <nav
      aria-label="بخش‌های این حرکت"
      className="pretty-scroll sticky top-[4.6rem] z-30 -mx-1 mb-6 overflow-x-auto border-b border-line bg-paper/92 px-1 py-2 backdrop-blur-md lg:top-[5.1rem]"
    >
      <ul className="flex items-center gap-1.5">
        {sections.map((section) => {
          const isActive = active === section.id;
          return (
            <li key={section.id} className="shrink-0">
              <a
                href={`#${section.id}`}
                aria-current={isActive ? "true" : undefined}
                className={cn(
                  "inline-flex h-8 items-center rounded-pill px-3 text-[0.76rem] font-semibold transition-colors",
                  isActive
                    ? "bg-brand text-on-brand shadow-e1"
                    : "text-ink-soft hover:bg-brand-tint hover:text-accent",
                )}
              >
                {section.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
