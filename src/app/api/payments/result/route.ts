import { NextResponse } from "next/server";
import { apiRequest } from "@/lib/api/client";
import { env } from "@/lib/config/env";
import { ApiError } from "@/lib/api/errors";
import { authoritySchema, resultSchema } from "@/lib/payments/contracts";

export const dynamic = "force-dynamic";
const headers = {
  "Cache-Control": "private, no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
};
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  // No cross-origin browser use; credentials/secrets are never accepted here.
  if (origin) {
    let allowed = false;
    try {
      const candidate = new URL(origin);
      allowed =
        candidate.origin === new URL(env.siteUrl).origin ||
        candidate.origin === new URL(request.url).origin ||
        (["http:", "https:"].includes(candidate.protocol) &&
          candidate.host === request.headers.get("host"));
    } catch {
      /* malformed Origin is not a same-origin request */
    }
    if (!allowed) return NextResponse.json({ code: "forbidden" }, { status: 403, headers });
  }
  try {
    const text = await request.text();
    if (text.length > 512)
      return NextResponse.json({ code: "invalid_authority" }, { status: 400, headers });
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      return NextResponse.json({ code: "invalid_authority" }, { status: 400, headers });
    }
    const input = authoritySchema.safeParse(
      parsed && typeof parsed === "object" && "authority" in parsed ? parsed.authority : null,
    );
    if (!input.success)
      return NextResponse.json({ code: "invalid_authority" }, { status: 400, headers });
    const response = await apiRequest("v1_payments_verify_post", {
      body: { authority: input.data, status: "OK" },
      timeoutMs: 25_000,
    });
    const result = resultSchema.safeParse(response);
    if (!result.success)
      return NextResponse.json({ code: "invalid_response" }, { status: 502, headers });
    return NextResponse.json(result.data, { headers });
  } catch (error) {
    const status = error instanceof ApiError && error.status === 404 ? 404 : 503;
    return NextResponse.json(
      { code: status === 404 ? "not_found" : "temporarily_unavailable" },
      { status, headers },
    );
  }
}
