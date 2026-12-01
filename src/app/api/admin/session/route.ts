import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { normalizePhone } from "@/lib/utils/digits";

import {
  backendCall,
  clearTokens,
  readError,
  readSession,
  writeTokens,
  type AuthBundle,
} from "@/lib/admin/server";

export const dynamic = "force-dynamic";

/** وضعیت نشست پنل: کاربر، نقش و وضعیت دومرحله‌ای. */
export async function GET() {
  const jar = await cookies();
  const session = await readSession(jar);
  return NextResponse.json(session, { headers: { "Cache-Control": "no-store" } });
}

/** ورود کارکنان با شماره موبایل و گذرواژه. */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    phone?: string;
    password?: string;
  };
  const phone = normalizePhone(String(body.phone ?? ""));
  const password = String(body.password ?? "");

  if (!phone || !password) {
    return NextResponse.json({ error: "شمارهٔ موبایل و گذرواژه هر دو لازم است." }, { status: 400 });
  }

  const result = await backendCall("auth/staff/password-login", {
    method: "POST",
    body: { phone, password },
  });

  if (result.status !== 200) {
    return NextResponse.json(
      {
        error:
          result.status === 401
            ? "شمارهٔ موبایل یا گذرواژه نادرست است."
            : readError(result.data, result.status),
      },
      { status: result.status === 401 ? 401 : result.status },
    );
  }

  const jar = await cookies();
  const bundle = result.data as AuthBundle & { user?: unknown };
  writeTokens(jar, bundle);

  const session = await readSession(jar);
  return NextResponse.json(session, { headers: { "Cache-Control": "no-store" } });
}

/** خروج از پنل: ابطال نشست در بک‌اند و پاک‌کردن کوکی‌ها. */
export async function DELETE() {
  const jar = await cookies();
  const access = jar.get("alavi_admin_at")?.value;
  if (access) {
    await backendCall("auth/logout", { method: "POST", body: {}, token: access });
  }
  clearTokens(jar);
  return NextResponse.json({ ok: true });
}
