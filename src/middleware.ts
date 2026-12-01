import { NextResponse, type NextRequest } from "next/server";

import { AT_COOKIE, COOKIE_SECURE, RT_COOKIE, refreshTokens } from "@/lib/admin/server";

/**
 * نگهبانِ نشستِ کنسول مدیریت.
 *
 * مسئله: توکن دسترسی فقط ۱۵ دقیقه عمر دارد. اگر صفحه بعد از این مدت باز شود،
 * Server Component (که اجازهٔ نوشتن کوکی ندارد) نشست را «منقضی» می‌بیند و مدیر
 * مجبور می‌شد هر ربع ساعت دوباره گذرواژه بزند. Middleware تنها جایی است که
 * می‌تواند پیش از رندر، توکن را نوسازی و کوکی را بازنویسی کند.
 *
 * فقط روی مسیرهای صفحهٔ پنل اجرا می‌شود؛ مسیرهای API پنل نوسازی خودشان را
 * (با قفل درون‌فرایندی در `lib/admin/server.ts`) دارند تا چرخش توکن دوبار
 * انجام نشود و نشست باطل نشود.
 */
export async function middleware(request: NextRequest): Promise<NextResponse> {
  const access = request.cookies.get(AT_COOKIE)?.value;
  if (access && !isExpired(access)) return NextResponse.next();

  const refresh = request.cookies.get(RT_COOKIE)?.value;
  if (!refresh) return NextResponse.next();

  const bundle = await refreshTokens(refresh);
  if (!bundle) {
    const response = NextResponse.next();
    response.cookies.delete(AT_COOKIE);
    response.cookies.delete(RT_COOKIE);
    return response;
  }

  // کوکی تازه باید هم به رندر پیش‌رو برسد و هم در مرورگر ماندگار شود.
  request.cookies.set(AT_COOKIE, bundle.access_token);
  request.cookies.set(RT_COOKIE, bundle.refresh_token);

  const response = NextResponse.next({ request });
  const secure = COOKIE_SECURE;
  response.cookies.set(AT_COOKIE, bundle.access_token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure,
    maxAge: 60 * 60 * 8,
  });
  response.cookies.set(RT_COOKIE, bundle.refresh_token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure,
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}

/** خواندن تاریخ انقضای JWT بدون اعتبارسنجی امضا (امضا را بک‌اند بررسی می‌کند). */
function isExpired(token: string, skewMs = 30_000): boolean {
  const payload = token.split(".")[1];
  if (!payload) return true;
  try {
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = JSON.parse(atob(normalized)) as { exp?: number };
    if (typeof decoded.exp !== "number") return true;
    return decoded.exp * 1000 - skewMs < Date.now();
  } catch {
    return true;
  }
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
