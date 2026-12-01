import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

/**
 * پوستهٔ عمومی سایت (هدر + فوتر).
 *
 * چرا گروه مسیر `(site)`: کنسول مدیریت نباید هدر و فوتر عمومی را دور خود ببیند.
 * گروه مسیر نشانی‌ها را تغییر نمی‌دهد؛ فقط پوسته را جدا می‌کند.
 */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
