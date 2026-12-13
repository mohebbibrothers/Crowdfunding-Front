// Development-only fixtures; not imported by application/runtime builds.
import { createServer } from "node:http";
const port = Number(process.argv[2] ?? 3101);
const code = "VRF-ABCDEF1234567890";
const result = {
  verified: true,
  payment_status: "verified",
  contribution_status: "paid",
  contribution_id: "0192f000-0000-7000-8000-0000000000a2",
  ref_id: "123456789012345",
  shares_count: 5,
  matched_shares_awarded: 5,
  amount_rial: 5000000,
  amount_toman: 500000,
  receipt_number: "CF-140509-000125",
  verification_code: code,
  dedication_token: "dedication_qa_123456789",
  target_title: "آزادی پدرِ یک خانواده از بند بدهی کارگاه",
  campaign_slug: "release-father-workshop-debt",
  gateway_name: "besat",
  paid_at: "2026-11-15T10:00:00Z",
};
createServer(async (req, res) => {
  const url = new URL(req.url, "http://fixture.test");
  const json = (status, data) => {
    res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    res.end(JSON.stringify(data));
  };
  if (url.pathname === "/api/v1/payments/callback") {
    let text = "";
    for await (const part of req) text += part;
    const { authority } = JSON.parse(text || "{}");
    if (authority === "QA_MISSING") return json(404, { code: "not_found" });
    if (authority === "QA_NETWORK") return json(503, { code: "unavailable" });
    if (authority === "QA_MALFORMED") return json(200, { ...result, amount_rial: 1 });
    if (authority === "QA_PENDING")
      return json(200, {
        ...result,
        verified: false,
        payment_status: "initiated",
        contribution_status: "reserved",
        receipt_number: null,
        verification_code: null,
        dedication_token: null,
        ref_id: "",
        matched_shares_awarded: 0,
      });
    if (authority === "QA_FAILED")
      return json(200, {
        ...result,
        verified: false,
        payment_status: "failed",
        contribution_status: "failed",
        receipt_number: null,
        verification_code: null,
        dedication_token: null,
        ref_id: "",
        matched_shares_awarded: 0,
      });
    if (authority === "QA_REFUND")
      return json(200, {
        ...result,
        contribution_status: "awaiting_refund",
        receipt_number: null,
        verification_code: null,
        dedication_token: null,
      });
    return json(200, result);
  }
  if (url.pathname === "/api/v1/receipts/verify/VRF-0000000000000003")
    return json(503, { code: "unavailable" });
  if (
    [
      "/api/v1/receipts/verify/VRF-0000000000000001",
      "/api/v1/receipts/verify/VRF-0000000000000002",
    ].includes(url.pathname)
  )
    return json(200, {
      ...result,
      verification_code: url.pathname.split("/").at(-1),
      valid: false,
      status: url.pathname.endsWith("1") ? "refunded" : "paid",
      donor_display_name: "خیر گمنام",
      benefactor_name: "خیریهٔ آزمایشی",
      target_kind: "campaign_shares",
      paid_at_jalali: "۱۴۰۵/۰۸/۲۴",
    });
  if (url.pathname === `/api/v1/receipts/verify/${code}`)
    return json(200, {
      ...result,
      valid: true,
      status: "paid",
      donor_display_name: "خیر گمنام",
      benefactor_name: "پوشش مردمی رهایی و امید (زندانیان غیرعمد)",
      target_kind: "campaign_shares",
      paid_at_jalali: "۱۴۰۵/۰۸/۲۴ — ۱۳:۳۰",
    });
  if (url.pathname.startsWith("/api/v1/receipts/verify/")) return json(404, { code: "not_found" });
  if (url.pathname === "/api/v1/dedications/dedication_qa_123456789")
    return json(200, {
      public_token: "dedication_qa_123456789",
      dedication_type: "healing_prayer",
      honoree_name: "به نیت سلامتی مادر مهربانم",
      dedicator_display_name: "یک همراه نیکوکار",
      message:
        "برای تمام دل‌هایی که به امید فردایی روشن‌تر می‌تپند؛ باشد که این همراهی کوچک، آغاز لبخندی بزرگ باشد.",
      benefactor_name: "پوشش مردمی رهایی و امید",
      target_title: result.target_title,
      target_slug: result.campaign_slug,
      participation_badge: "یادگار یک همراهی ارزشمند",
      issued_at_jalali: "۱۴۰۵/۰۸/۲۴",
    });
  if (url.pathname.startsWith("/api/v1/dedications/")) return json(404, { code: "not_found" });
  try {
    const upstream = await fetch(`http://127.0.0.1:3099${url.pathname}${url.search}`);
    res.writeHead(upstream.status, { "Content-Type": "application/json" });
    res.end(await upstream.text());
  } catch {
    return json(503, { code: "fixture_unavailable" });
  }
}).listen(port, "0.0.0.0", () => console.log(`Payment fixture API: ${port}`));
