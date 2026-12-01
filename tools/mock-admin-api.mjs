/**
 * سرور تقلیدی API برای آزمون پنل ادمین روی سیستم توسعه.
 *
 * چرا لازم است: پنل ادمین پشت TOTP و نقش کارکنی است و نمی‌توان برای هر تغییر
 * ظاهری روی سرور واقعی نشست ساخت. این سرور همان قرارداد بک‌اند را (با کد
 * «۱۲۳۴۵۶» برای هر مرحلهٔ دومرحله‌ای) بازتولید می‌کند تا جریان ورود، ثبت حرکت
 * و فهرست حرکت‌ها بدون بک‌اند واقعی هم آزموده شود.
 *
 * اجرا:  node tools/mock-admin-api.mjs 3111
 * سپس:   API_BASE_URL=http://127.0.0.1:3111 node .next/standalone/server.js
 */

import { createServer } from "node:http";

const PORT = Number(process.argv[2] ?? 3111);
const PHONE = "09121234567";
const PASSWORD = "admin12345";

let atCounter = 0;
const accessTokens = new Set();
const refreshTokens = new Set();

const categories = [
  {
    id: "c1111111-1111-1111-1111-111111111111",
    title: "بازگشت به تحصیل ترک‌تحصیلی‌ها",
    slug: "back-to-school",
    icon_name: "back-to-school",
    description: "",
    display_order: 10,
  },
  {
    id: "c2222222-2222-2222-2222-222222222222",
    title: "ساخت مدرسه در مناطق محروم",
    slug: "school-building",
    icon_name: "school-building",
    description: "",
    display_order: 60,
  },
];

const benefactors = [
  {
    id: "b1111111-1111-1111-1111-111111111111",
    name: "بنیاد علوی — دفتر فارس",
    slug: "alavi-fars",
    province: "فارس",
    city: "شیراز",
    logo_url: "",
    short_bio: "",
    is_active: true,
  },
];

const campaigns = [
  {
    id: "a1111111-1111-1111-1111-111111111111",
    title: "بازگشت ۲۰ دانش‌آموز ترک‌تحصیل به مدرسه",
    slug: "بازگشت-۲۰-دانش‌آموز",
    subtitle: "تأمین شهریه و لوازم یک سال تحصیلی",
    cover_image_url: "",
    province: "فارس",
    city: "شیراز",
    status: "active",
    urgency_level: "urgent",
    is_featured: true,
    total_shares: 2000,
    funded_shares: 640,
    progress_percent: 32,
    supporter_count: 118,
    share_price_rial: 5_000_000,
    target_amount_toman: 1_000_000_000,
    total_funded_toman: 320_000_000,
    ends_at: null,
    ends_at_jalali: null,
    created_at: "2026-10-01T10:00:00Z",
    created_at_jalali: "2026-07-09",
    why_and_what: "روایت حرکت",
    min_shares_per_order: 1,
    max_shares_per_order: 0,
    allow_anonymous: true,
    allow_dedication: true,
    benefactor: { id: benefactors[0].id, name: benefactors[0].name, slug: benefactors[0].slug },
    category: { id: categories[0].id, title: categories[0].title, slug: categories[0].slug },
  },
];

function token(prefix) {
  atCounter += 1;
  return `${prefix}.${atCounter}.${Math.random().toString(36).slice(2)}`;
}

function bundle() {
  const access = token("access");
  const refresh = token("refresh");
  accessTokens.add(access);
  refreshTokens.add(refresh);
  return {
    access_token: access,
    refresh_token: refresh,
    session_id: "s-1",
    mfa_required: true,
    user: me(),
  };
}

function me() {
  return {
    id: "u-1",
    phone: PHONE,
    first_name: "مدیر",
    last_name: "سامانه",
    display_name: "مدیر سامانه",
    role: "super_admin",
    is_staff_member: true,
  };
}

const state = { enrolled: false, sessionVerified: false };

function qrSvg() {
  // QR تقلیدی: یک نقش شطرنجی که فقط برای آزمون ظاهری کافی است.
  const cells = 21;
  let rects = "";
  for (let y = 0; y < cells; y += 1) {
    for (let x = 0; x < cells; x += 1) {
      if ((x * 7 + y * 13 + x * y) % 3 === 0) {
        rects += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cells} ${cells}" shape-rendering="crispEdges"><rect width="${cells}" height="${cells}" fill="#fff"/><g fill="#111">${rects}</g></svg>`;
}

function send(response, status, payload) {
  const body = payload === undefined ? "" : JSON.stringify(payload);
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
  });
  response.end(body);
}

function auth(request) {
  const header = request.headers.authorization ?? "";
  const value = header.replace(/^Bearer\s+/i, "");
  return accessTokens.has(value) ? value : null;
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", `http://127.0.0.1:${PORT}`);
  const path = url.pathname.replace(/^\/api\/v1/, "");
  const method = request.method ?? "GET";

  let body = {};
  if (method !== "GET") {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const raw = Buffer.concat(chunks).toString("utf8");
    if (raw) {
      try {
        body = JSON.parse(raw);
      } catch {
        body = {};
      }
    }
  }

  if (path === "/mock/reset" && method === "POST") {
    state.enrolled = false;
    state.sessionVerified = false;
    accessTokens.clear();
    refreshTokens.clear();
    return send(response, 200, { ok: true });
  }

  if (path === "/auth/staff/password-login" && method === "POST") {
    if (body.phone !== PHONE || body.password !== PASSWORD) {
      return send(response, 401, { detail: "شمارهٔ موبایل یا گذرواژه نادرست است." });
    }
    state.sessionVerified = false;
    return send(response, 200, bundle());
  }

  if (path === "/auth/token/refresh" && method === "POST") {
    if (!refreshTokens.has(body.refresh_token)) {
      return send(response, 401, { detail: "توکن نوسازی نامعتبر است." });
    }
    refreshTokens.delete(body.refresh_token);
    return send(response, 200, bundle());
  }

  if (path === "/auth/logout" && method === "POST") {
    return send(response, 204, undefined);
  }

  if (!auth(request)) return send(response, 401, { detail: "توکن نامعتبر است." });

  if (path === "/me") return send(response, 200, me());

  if (path === "/auth/mfa/status") {
    return send(response, 200, {
      enrolled: state.enrolled,
      session_verified: state.sessionVerified,
      verified_at: state.sessionVerified ? new Date().toISOString() : null,
      remaining_recovery_codes: 10,
    });
  }

  if (path === "/auth/mfa/totp/setup") {
    return send(response, 200, {
      secret: "JBSWY3DPEHPK3PXP",
      otpauth_uri: "otpauth://totp/HereSahm:09121234567?secret=JBSWY3DPEHPK3PXP",
      qr_svg: qrSvg(),
    });
  }

  if (path === "/auth/mfa/totp/confirm") {
    if (!/^\d{6}$/.test(String(body.code ?? ""))) {
      return send(response, 400, { detail: "کد نامعتبر است." });
    }
    state.enrolled = true;
    state.sessionVerified = true;
    return send(response, 200, {
      enrolled: true,
      recovery_codes: Array.from({ length: 10 }, (_, index) => `RC-${1000 + index}-XY`),
    });
  }

  const staffOnly = () => {
    if (!state.enrolled) return send(response, 403, { detail: "ورود دومرحله‌ای فعال نشده است." });
    if (!state.sessionVerified)
      return send(response, 403, { detail: "نشست تأیید دومرحله‌ای ندارد." });
    return null;
  };

  if (path === "/auth/mfa/verify") {
    if (String(body.code ?? "").length < 6) return send(response, 400, { detail: "کد نامعتبر." });
    state.sessionVerified = true;
    return send(response, 200, {
      enrolled: true,
      session_verified: true,
      verified_at: new Date().toISOString(),
      remaining_recovery_codes: 10,
    });
  }

  if (path === "/campaign-categories" && method === "GET") return send(response, 200, categories);

  if (path === "/admin/campaigns" && method === "GET") {
    const denied = staffOnly();
    if (denied) return denied;
    const status = url.searchParams.get("status");
    return send(
      response,
      200,
      status ? campaigns.filter((item) => item.status === status) : campaigns,
    );
  }

  if (path === "/admin/campaigns" && method === "POST") {
    const denied = staffOnly();
    if (denied) return denied;
    if (campaigns.some((item) => item.slug === body.slug)) {
      return send(response, 409, { slug: ["نامک تکراری است."] });
    }
    const category = categories.find((item) => item.id === body.category_id);
    const benefactor = benefactors.find((item) => item.id === body.benefactor_id);
    const totalShares = Number(body.total_shares ?? 0);
    const created = {
      ...campaigns[0],
      id: token("camp"),
      title: body.title,
      slug: body.slug,
      subtitle: body.subtitle ?? "",
      cover_image_url: body.cover_image_url ?? "",
      province: body.province ?? "",
      city: body.city ?? "",
      status: body.status ?? "active",
      urgency_level: body.urgency_level ?? "normal",
      is_featured: Boolean(body.is_featured),
      total_shares: totalShares,
      funded_shares: 0,
      progress_percent: 0,
      supporter_count: 0,
      share_price_rial: Number(body.share_price_rial ?? 0),
      target_amount_toman: (totalShares * Number(body.share_price_rial ?? 0)) / 10,
      total_funded_toman: 0,
      ends_at: body.ends_at ?? null,
      ends_at_jalali: null,
      created_at: new Date().toISOString(),
      created_at_jalali: "2026-08-24",
      why_and_what: body.why_and_what ?? "",
      min_shares_per_order: body.min_shares_per_order ?? 1,
      max_shares_per_order: body.max_shares_per_order ?? 0,
      allow_anonymous: body.allow_anonymous ?? true,
      allow_dedication: body.allow_dedication ?? true,
      benefactor: benefactor
        ? { id: benefactor.id, name: benefactor.name, slug: benefactor.slug }
        : campaigns[0].benefactor,
      category: category
        ? { id: category.id, title: category.title, slug: category.slug }
        : campaigns[0].category,
    };
    campaigns.unshift(created);
    return send(response, 201, created);
  }

  if (path.startsWith("/admin/campaigns/") && method === "PATCH") {
    const denied = staffOnly();
    if (denied) return denied;
    const id = path.split("/").pop();
    const found = campaigns.find((item) => item.id === id);
    if (!found) return send(response, 404, { detail: "حرکت پیدا نشد." });
    Object.assign(found, body);
    return send(response, 200, found);
  }

  if (path === "/admin/campaign-categories" && method === "POST") {
    const denied = staffOnly();
    if (denied) return denied;
    if (categories.some((item) => item.slug === body.slug)) {
      return send(response, 409, { slug: ["نامک دسته‌بندی تکراری است."] });
    }
    const created = {
      id: token("cat"),
      title: body.title,
      slug: body.slug,
      icon_name: body.icon_name ?? "",
      description: "",
      display_order: Number(body.display_order ?? 100),
    };
    categories.push(created);
    return send(response, 201, created);
  }

  if (path === "/admin/benefactors" && method === "GET") {
    const denied = staffOnly();
    if (denied) return denied;
    return send(response, 200, benefactors);
  }

  if (path === "/admin/benefactors" && method === "POST") {
    const denied = staffOnly();
    if (denied) return denied;
    const created = {
      id: token("ben"),
      name: body.name,
      slug: body.slug,
      province: body.province ?? "",
      city: body.city ?? "",
      logo_url: body.logo_url ?? "",
      short_bio: body.short_bio ?? "",
      is_active: true,
    };
    benefactors.push(created);
    return send(response, 201, created);
  }

  return send(response, 404, { detail: `مسیر تقلیدی برای ${method} ${path} تعریف نشده است.` });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`mock admin api → http://127.0.0.1:${PORT}  (موبایل ${PHONE} / گذرواژه ${PASSWORD})`);
});
