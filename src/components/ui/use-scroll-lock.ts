"use client";

import { useEffect } from "react";

/**
 * قفل اسکرول پس‌زمینه وقتی یک شیت/دیالوگ باز است.
 *
 * چرا لازم است: `dialog.showModal()` پس‌زمینه را inert می‌کند ولی اسکرول
 * صفحه را متوقف نمی‌کند؛ روی موبایل کاربر با کشیدن انگشت، صفحهٔ پشت شیت را
 * جابه‌جا می‌کرد و حس «پنل شناور» از بین می‌رفت.
 * جبران عرض نوار اسکرول تا صفحه هنگام باز شدن نلرزد.
 */
export function useScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    const { body, documentElement } = document;
    const previousOverflow = body.style.overflow;
    const previousPadding = body.style.paddingInlineEnd;
    const gap = window.innerWidth - documentElement.clientWidth;

    body.style.overflow = "hidden";
    if (gap > 0) body.style.paddingInlineEnd = `${gap}px`;

    return () => {
      body.style.overflow = previousOverflow;
      body.style.paddingInlineEnd = previousPadding;
    };
  }, [locked]);
}
