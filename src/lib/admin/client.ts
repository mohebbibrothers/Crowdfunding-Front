"use client";

/** لایهٔ سبکِ fetch برای پنل ادمین؛ همهٔ فراخوانی‌ها از دروازهٔ امن رد می‌شوند. */

export class AdminApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "AdminApiError";
    this.status = status;
  }
}

async function parse<T>(response: Response): Promise<T> {
  const text = await response.text();
  const payload: unknown = text ? JSON.parse(text) : null;
  if (!response.ok) {
    const detail =
      payload && typeof payload === "object" && "error" in payload
        ? String((payload as { error: unknown }).error)
        : "درخواست ناموفق بود.";
    throw new AdminApiError(detail, response.status);
  }
  return payload as T;
}

export async function adminGet<T>(path: string): Promise<T> {
  const response = await fetch(`/api/admin/gateway/${path}`, {
    cache: "no-store",
    credentials: "same-origin",
  });
  return parse<T>(response);
}

export async function adminSend<T>(
  path: string,
  method: "POST" | "PATCH" | "DELETE",
  body?: unknown,
): Promise<T> {
  const response = await fetch(`/api/admin/gateway/${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: "same-origin",
  });
  return parse<T>(response);
}

// ── قراردادهای داده‌ای (زیرمجموعهٔ آنچه پنل لازم دارد) ───────────────────────

export interface SessionResponse {
  authenticated: boolean;
  user?: {
    id: string;
    phone: string;
    display_name: string;
    role: string;
    is_staff_member: boolean;
  };
  mfa?: {
    enrolled: boolean;
    session_verified: boolean;
    verified_at: string | null;
    remaining_recovery_codes: number;
  };
}

export interface AdminCategory {
  id: string;
  title: string;
  slug: string;
  icon_name: string;
  description: string;
  display_order: number;
}

export interface AdminBenefactor {
  id: string;
  name: string;
  slug: string;
  province: string;
  city: string;
  logo_url: string;
  short_bio: string;
  is_active: boolean;
}

export interface AdminCampaign {
  id: string;
  title: string;
  slug: string;
  subtitle: string;
  cover_image_url: string;
  province: string;
  city: string;
  status: string;
  urgency_level: string;
  is_featured: boolean;
  total_shares: number;
  funded_shares: number;
  progress_percent: number;
  supporter_count: number;
  share_price_rial: number;
  target_amount_toman: number;
  total_funded_toman: number;
  ends_at: string | null;
  ends_at_jalali: string | null;
  created_at: string;
  created_at_jalali: string | null;
  benefactor: { id?: string; name?: string; slug?: string };
  category: { id?: string; title?: string; slug?: string };
  why_and_what?: string;
  allow_anonymous?: boolean;
  allow_dedication?: boolean;
  min_shares_per_order?: number;
  max_shares_per_order?: number;
  video_url?: string;
}

export interface MfaSetup {
  secret: string;
  otpauth_uri: string;
  qr_svg: string;
}

export interface MfaConfirm {
  enrolled: boolean;
  recovery_codes: string[];
}
