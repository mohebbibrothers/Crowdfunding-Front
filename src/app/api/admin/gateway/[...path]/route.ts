import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { authedCall, readError } from "@/lib/admin/server";

export const dynamic = "force-dynamic";

/**
 * دروازهٔ امن به API مدیریتی.
 *
 * فقط مسیرهای فهرست‌شدهٔ زیر عبور می‌کنند تا این Route Handler به یک
 * «پروکسی باز» برای کل API (شامل مسیرهای مالی) تبدیل نشود.
 */
const ALLOWED_PREFIXES = [
  "admin/",
  "benefactors",
  "campaign-categories",
  "campaigns",
  "meta",
] as const;

function resolvePath(segments: string[]): string | null {
  if (!segments.length) return null;
  const joined = segments.join("/");
  if (joined.includes("..") || joined.includes("//")) return null;
  const allowed = ALLOWED_PREFIXES.some((prefix) => joined === prefix || joined.startsWith(prefix));
  return allowed ? joined : null;
}

function forward(request: Request): string {
  const url = new URL(request.url);
  const entries = [...url.searchParams.entries()].filter(([key]) => key !== "path");
  return new URLSearchParams(entries).toString();
}

async function handle(request: Request, rawSegments: string[]) {
  const path = resolvePath(rawSegments);
  if (!path) {
    return NextResponse.json({ error: "مسیر مجاز نیست." }, { status: 400 });
  }

  const method = request.method.toUpperCase();
  const body =
    method === "GET" || method === "DELETE"
      ? undefined
      : await request.json().catch(() => undefined);

  const jar = await cookies();
  const result = await authedCall(jar, path, { method, body, query: forward(request) });

  if (result.status >= 400) {
    return NextResponse.json(
      { error: readError(result.data, result.status), status: result.status },
      { status: result.status },
    );
  }

  return NextResponse.json(result.data, { headers: { "Cache-Control": "no-store" } });
}

type Context = { params: Promise<{ path: string[] }> };

export async function GET(request: Request, context: Context) {
  return handle(request, (await context.params).path);
}

export async function POST(request: Request, context: Context) {
  return handle(request, (await context.params).path);
}

export async function PATCH(request: Request, context: Context) {
  return handle(request, (await context.params).path);
}

export async function DELETE(request: Request, context: Context) {
  return handle(request, (await context.params).path);
}
