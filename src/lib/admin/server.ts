import { env } from "@/lib/config/env";

/**
 * پلِ سمت‌سرور میان پنل ادمین و بک‌اند.
 *
 * چرا این فایل وجود دارد: بک‌اند برای هر فراخوانیِ مدیریتی توکن Bearer و
 * «نشستِ تأییدشده با TOTP» می‌خواهد. اگر مرورگر مستقیم به بک‌اند وصل می‌شد،
 * توکن دسترسی داخل JS قابل خواندن بود. پس توکن‌ها در کوکیِ httpOnly نگه داشته
 * می‌شوند و همهٔ درخواست‌ها از Route Handler های Next عبور می‌کنند.
 */

const API_ROOT = `${env.apiUrl}/api/v1`;

export const AT_COOKIE = "alavi_admin_at";
export const RT_COOKIE = "alavi_admin_rt";

const AT_MAX_AGE = 60 * 60 * 8; // ۸ ساعت
const RT_MAX_AGE = 60 * 60 * 24 * 30; // ۳۰ روز

export interface BackendResult {
  status: number;
  data: unknown;
}

export interface AuthBundle {
  access_token: string;
  refresh_token: string;
}

/** فراخوانی خام بک‌اند (بدون توکن مگر اینکه صریح داده شود). */
export async function backendCall(
  path: string,
  init: { method?: string; body?: unknown; token?: string; query?: string } = {},
): Promise<BackendResult> {
  const { method = "GET", body, token, query } = init;
  const url = `${API_ROOT}/${path.replace(/^\/+/, "")}${query ? `?${query}` : ""}`;
  try {
    const response = await fetch(url, {
      method,
      headers: {
        Accept: "application/json",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
    const text = await response.text();
    let data: unknown = null;
    try {
      data = text ? (JSON.parse(text) as unknown) : null;
    } catch {
      data = { detail: text.slice(0, 300) };
    }
    return { status: response.status, data };
  } catch {
    return {
      status: 503,
      data: { detail: "ارتباط با سرور برقرار نشد. لحظه‌ای بعد دوباره تلاش کنید." },
    };
  }
}

/**
 * کوکی‌ها در Route Handler قابل نوشتن و در Server Component فقط خواندنی‌اند؛
 * همین یک تفاوت، دلیل جدا بودن مسیر «ورود/نوسازی» از مسیر «نمایش اولیه» است.
 */
export type CookieJar = {
  get(name: string): { value: string } | undefined;
  set(name: string, value: string, options?: Record<string, unknown>): unknown;
  delete(name: string): unknown;
};

/**
 * کوکی فقط روی HTTPS علامت Secure می‌گیرد. برای آزمون محلی روی http
 * می‌توان با `ADMIN_INSECURE_COOKIES=1` آن را خاموش کرد.
 */
export const COOKIE_SECURE = env.isProduction && process.env.ADMIN_INSECURE_COOKIES !== "1";

export function writeTokens(jar: CookieJar, bundle: AuthBundle): void {
  const secure = COOKIE_SECURE;
  jar.set(AT_COOKIE, bundle.access_token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure,
    maxAge: AT_MAX_AGE,
  });
  jar.set(RT_COOKIE, bundle.refresh_token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure,
    maxAge: RT_MAX_AGE,
  });
}

export function clearTokens(jar: CookieJar): void {
  jar.delete(AT_COOKIE);
  jar.delete(RT_COOKIE);
}

/** استخراج پیام خطای خوانا از پاسخ DRF (خطای فیلد، detail، یا کد وضعیت). */
export function readError(data: unknown, status: number): string {
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    if (typeof record.detail === "string" && record.detail) return record.detail;
    if (typeof record.error === "string" && record.error) return record.error;
    for (const [field, value] of Object.entries(record)) {
      const message = Array.isArray(value) ? value.join("، ") : value;
      if (typeof message === "string" && message) return `${field}: ${message}`;
    }
  }
  if (status === 401) return "نشست منقضی شده است؛ دوباره وارد شوید.";
  if (status === 403) return "دسترسی این حساب به پنل مدیریت باز نیست.";
  if (status === 429) return "تلاش بیش از حد؛ چند دقیقه بعد دوباره امتحان کنید.";
  return "درخواست ناموفق بود.";
}

/**
 * فراخوانی بک‌اند با توکن کوکی و نوسازیِ خودکار در صورت انقضا.
 * توکن نوسازی‌شده (چرخشی) بلافاصله در کوکی نوشته می‌شود.
 */
export async function authedCall(
  jar: CookieJar,
  path: string,
  init: { method?: string; body?: unknown; query?: string } = {},
): Promise<BackendResult> {
  const access = jar.get(AT_COOKIE)?.value;
  if (!access) return { status: 401, data: { detail: "نشست یافت نشد." } };

  const first = await backendCall(path, { ...init, token: access });
  if (first.status !== 401) return first;

  const refresh = jar.get(RT_COOKIE)?.value;
  if (!refresh) {
    clearTokens(jar);
    return first;
  }

  const bundle = await refreshTokens(refresh);
  if (!bundle) {
    clearTokens(jar);
    return first;
  }

  writeTokens(jar, bundle);
  return backendCall(path, { ...init, token: bundle.access_token });
}

/**
 * نوسازیِ توکن با «قفل درون‌فرایندی».
 *
 * چرا قفل لازم است: توکن نوسازی چرخشی است و بک‌اند استفادهٔ دوبارهٔ یک توکن را
 * سرقت تلقی می‌کند. اگر چند درخواست هم‌زمان ۴۰۱ بگیرند (کاملاً رایج در یک
 * داشبورد)، همه با همان توکن نوسازی می‌زنند و نشست باطل می‌شود. اینجا نتیجه
 * برای چند ثانیه کش می‌شود و درخواست‌های هم‌زمان روی یک Promise سوار می‌شوند.
 */
const REFRESH_TTL_MS = 20_000;
const refreshCache = new Map<string, { at: number; promise: Promise<AuthBundle | null> }>();

export function refreshTokens(refreshToken: string): Promise<AuthBundle | null> {
  const cached = refreshCache.get(refreshToken);
  const now = Date.now();
  if (cached && now - cached.at < REFRESH_TTL_MS) return cached.promise;

  const promise = backendCall("auth/token/refresh", {
    method: "POST",
    body: { refresh_token: refreshToken },
  }).then((result) => (result.status === 200 ? (result.data as AuthBundle) : null));

  refreshCache.set(refreshToken, { at: now, promise });
  promise.then(() => {
    for (const [key, entry] of refreshCache) {
      if (now - entry.at >= REFRESH_TTL_MS) refreshCache.delete(key);
    }
  });
  return promise;
}

export interface MfaStatus {
  enrolled: boolean;
  session_verified: boolean;
  verified_at: string | null;
  remaining_recovery_codes: number;
}

export interface AdminUser {
  id: string;
  phone: string;
  display_name: string;
  role: string;
  is_staff_member: boolean;
}

/** وضعیت کامل نشست: کاربر + وضعیت دومرحله‌ای. */
export async function readSession(
  jar: CookieJar,
): Promise<{ authenticated: false } | { authenticated: true; user: AdminUser; mfa: MfaStatus }> {
  const me = await authedCall(jar, "me");
  if (me.status !== 200) return { authenticated: false };
  const user = me.data as AdminUser;

  const status = await authedCall(jar, "auth/mfa/status");
  const mfa: MfaStatus =
    status.status === 200
      ? (status.data as MfaStatus)
      : {
          enrolled: false,
          session_verified: false,
          verified_at: null,
          remaining_recovery_codes: 0,
        };

  return { authenticated: true, user, mfa };
}
