import { cookies } from "next/headers";

import {
  authedCall,
  readSession,
  type AdminUser,
  type CookieJar,
  type MfaStatus,
} from "@/lib/admin/server";
import type { AdminBenefactor, AdminCampaign, AdminCategory, SessionResponse } from "./client";

export interface AdminData {
  campaigns: AdminCampaign[];
  categories: AdminCategory[];
  benefactors: AdminBenefactor[];
}

export interface AdminBootstrap {
  session: SessionResponse;
  data: AdminData | null;
  error: string | null;
}

const EMPTY: AdminData = { campaigns: [], categories: [], benefactors: [] };

/**
 * خواندن وضعیت اولیهٔ کنسول در نخستین رندر.
 *
 * چرا در سرور: تا صفحه با دادهٔ آماده بیاید و هیچ اسپینرِ اضافه‌ای دیده نشود.
 * اگر توکن در همین لحظه نامعتبر باشد، `readSession` نشست را «ورودنشده»
 * برمی‌گرداند و فرم ورود نمایش داده می‌شود؛ نوسازی واقعی در Route Handler
 * انجام می‌شود (تنها جایی که نوشتن کوکی مجاز است).
 */
export async function readAdminBootstrap(): Promise<AdminBootstrap> {
  const jar: CookieJar = await cookies();

  try {
    const session = await readSession(jar);
    if (!session.authenticated) {
      return {
        session: { authenticated: false },
        data: null,
        error: null,
      };
    }

    const response: SessionResponse = {
      authenticated: true,
      user: session.user as AdminUser,
      mfa: session.mfa as MfaStatus,
    };

    if (!session.mfa.session_verified) {
      return { session: response, data: EMPTY, error: null };
    }

    const [campaigns, categories, benefactors] = await Promise.all([
      authedCall(jar, "admin/campaigns"),
      authedCall(jar, "campaign-categories"),
      authedCall(jar, "admin/benefactors"),
    ]);

    const failed = [campaigns, categories, benefactors].find((item) => item.status >= 400);
    if (failed) {
      return {
        session: response,
        data: EMPTY,
        error:
          failed.status === 403
            ? "دسترسی مدیریتی این حساب فعال نیست."
            : "خواندن داده‌ها از سرور ناموفق بود؛ دکمهٔ «تازه‌سازی» را بزنید.",
      };
    }

    return {
      session: response,
      data: {
        campaigns: campaigns.data as AdminCampaign[],
        categories: categories.data as AdminCategory[],
        benefactors: benefactors.data as AdminBenefactor[],
      },
      error: null,
    };
  } catch {
    return { session: { authenticated: false }, data: null, error: null };
  }
}
