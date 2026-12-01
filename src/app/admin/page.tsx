import type { Metadata } from "next";

import { AdminApp } from "@/components/admin/admin-app";
import { readAdminBootstrap } from "@/lib/admin/initial";

export const metadata: Metadata = {
  title: "کنسول مدیریت",
  description: "ساخت و مدیریت حرکت‌های هم‌سهم — بنیاد علوی",
  robots: { index: false, follow: false, nocache: true },
};

export const dynamic = "force-dynamic";

/**
 * کنسول مدیریت.
 *
 * وضعیت اولیه (نشست + داده‌ها) روی سرور خوانده می‌شود تا صفحه بدون اسپینر و
 * بدون «آبشار درخواست» بالا بیاید؛ هر تغییر بعدی از مسیرهای امن API می‌گذرد.
 */
export default async function AdminPage() {
  const bootstrap = await readAdminBootstrap();
  return <AdminApp bootstrap={bootstrap} />;
}
