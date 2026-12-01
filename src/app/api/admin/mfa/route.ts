import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { authedCall, readError } from "@/lib/admin/server";

export const dynamic = "force-dynamic";

type Action = "setup" | "confirm" | "verify";

const PATHS: Record<Action, string> = {
  setup: "auth/mfa/totp/setup",
  confirm: "auth/mfa/totp/confirm",
  verify: "auth/mfa/verify",
};

/**
 * پلِ دومرحله‌ای: راه‌اندازی TOTP، تأیید دستگاه و تأیید نشست.
 * همهٔ این‌ها روی توکنِ کوکی اجرا می‌شوند؛ مرورگر کلید مخفی را برای
 * ثبت در Authenticator می‌بیند، ولی توکن دسترسی را هرگز نمی‌بیند.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { action?: Action; code?: string };
  const action = body.action;
  if (!action || !(action in PATHS)) {
    return NextResponse.json({ error: "عملیات نامعتبر است." }, { status: 400 });
  }

  const jar = await cookies();
  const hasCode = action !== "setup";
  const code = String(body.code ?? "").trim();

  if (hasCode && !/^\d{6}$|^[A-Za-z0-9-]{6,}$/.test(code)) {
    return NextResponse.json(
      { error: "کد شش‌رقمی (یا کد بازیابی) را کامل وارد کنید." },
      { status: 400 },
    );
  }

  const result = await authedCall(jar, PATHS[action], {
    method: "POST",
    body: hasCode ? { code } : {},
  });

  if (result.status !== 200) {
    return NextResponse.json(
      { error: readError(result.data, result.status) },
      { status: result.status },
    );
  }

  return NextResponse.json(result.data, { headers: { "Cache-Control": "no-store" } });
}
