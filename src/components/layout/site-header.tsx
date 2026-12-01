"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { BrandLockup } from "@/components/brand/logo";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { ButtonLink } from "@/components/ui/button";
import { site } from "@/lib/config/site";
import { cn } from "@/lib/utils/cn";

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 transition-[background-color,border-color,box-shadow] duration-300",
        scrolled
          ? "glass border-b border-line shadow-e1"
          : "border-b border-transparent bg-paper/60",
      )}
    >
      {/* نوار پیشرفت مطالعه — فقط جایی که scroll-driven animation پشتیبانی شود */}
      <span aria-hidden className="scroll-progress" />

      <a
        href="#main"
        className="sr-only start-4 top-3 focus:not-sr-only focus:absolute focus:z-50 focus:rounded-pill focus:bg-brand focus:px-4 focus:py-2 focus:text-on-brand"
      >
        پرش به محتوای اصلی
      </a>

      {/*
        ارتفاع هدر ثابت است و هنگام اسکرول تغییر نمی‌کند.
        پیش‌تر ارتفاع از ۵.۵rem به ۴.۵rem می‌رفت؛ چون هدر sticky است و در جریان
        صفحه فضا می‌گیرد، این تغییر ارتفاعِ ناگهانی کل محتوا را ۱۶ پیکسل بالا/پایین
        می‌پراند و در آستانهٔ scrollY>۸ باعث «لرزش» صفحه می‌شد (سنجیده شد:
        ارتفاع سند ۲۱۵۴↔۲۱۳۸ و جهش اسکرول ۱۱۲→۱۰۴). حالا فقط شیشه‌ای‌شدن پس‌زمینه
        و یک مقیاسِ transform روی نشان تغییر می‌کند — بی‌هیچ اثری بر چیدمان.
      */}
      <div className="shell flex h-[4.6rem] items-center justify-between gap-3 lg:h-20">
        <Link
          href="/"
          aria-label={`${site.organisation} — ${site.name}`}
          className={cn(
            "group shrink-0 origin-right rounded-xl transition-transform duration-500 ease-out-soft hover:scale-[1.02]",
            scrolled ? "scale-[0.94]" : "scale-100",
          )}
        >
          <BrandLockup />
        </Link>

        <nav aria-label="ناوبری اصلی" className="hidden items-center gap-0.5 lg:flex">
          {site.nav.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={item.href === "/campaigns"}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group relative rounded-pill px-3.5 py-2 text-[0.9rem] font-semibold transition-colors",
                  active ? "text-accent" : "text-ink-soft hover:text-accent",
                )}
              >
                <span className="relative z-10">{item.label}</span>
                <span
                  aria-hidden
                  className={cn(
                    "absolute inset-x-3 bottom-1 h-px origin-right bg-gold transition-transform duration-300 ease-out-soft",
                    active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100",
                  )}
                />
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            href="/auth/login"
            prefetch={false}
            className="hidden rounded-pill px-3 py-2 text-[0.86rem] font-semibold text-ink-soft transition-colors hover:text-accent sm:inline-flex"
          >
            ورود
          </Link>
          <ButtonLink href="/campaigns" size="sm" className="hidden md:inline-flex">
            سهیم می‌شوم
            <ArrowLeft className="size-3.5" aria-hidden />
          </ButtonLink>

          <MobileMenu />
        </div>
      </div>
    </header>
  );
}
