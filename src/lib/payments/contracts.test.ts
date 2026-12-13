import { describe, expect, it } from "vitest";
import { authoritySchema, paymentOutcome, resultSchema, verificationCodeSchema } from "./contracts";
const valid = {
  verified: true,
  payment_status: "verified",
  contribution_id: "id",
  ref_id: "999",
  shares_count: 2,
  matched_shares_awarded: 2,
  amount_rial: 2000000,
  amount_toman: 200000,
  receipt_number: "CF-1",
  verification_code: "VRF-ABCDEF1234567890",
  dedication_token: null,
};
describe("payment contracts", () => {
  it("does not turn contradictory server states into success", () => {
    expect(paymentOutcome(resultSchema.parse({ ...valid, payment_status: "initiated" }))).toBe(
      "pending",
    );
    expect(paymentOutcome(resultSchema.parse({ ...valid, contribution_status: "reserved" }))).toBe(
      "pending",
    );
  });
  it("validates precise money units", () => {
    expect(resultSchema.safeParse(valid).success).toBe(true);
    expect(resultSchema.safeParse({ ...valid, amount_toman: 20 }).success).toBe(false);
    expect(resultSchema.safeParse({ ...valid, shares_count: 1.5 }).success).toBe(false);
  });
  it("never presents refund as successful allocation", () => {
    expect(
      paymentOutcome(resultSchema.parse({ ...valid, contribution_status: "awaiting_refund" })),
    ).toBe("refund");
  });
  it("requires a receipt before declaring completion", () => {
    expect(paymentOutcome(resultSchema.parse({ ...valid, receipt_number: null }))).toBe("pending");
  });
  it("classifies authoritative states", () => {
    expect(paymentOutcome(resultSchema.parse(valid))).toBe("success");
    expect(
      paymentOutcome(resultSchema.parse({ ...valid, verified: false, payment_status: "failed" })),
    ).toBe("failed");
    expect(
      paymentOutcome(
        resultSchema.parse({ ...valid, verified: false, payment_status: "abandoned" }),
      ),
    ).toBe("pending");
  });
  it("rejects malformed or executable identifiers", () => {
    for (const input of ["", "javascript:alert(1)", "/etc/passwd", "a".repeat(81), "۱۲۳۴۵۶۷۸"])
      expect(authoritySchema.safeParse(input).success).toBe(false);
    expect(authoritySchema.safeParse("SBX-0123456789").success).toBe(true);
  });
  it("checks receipt code structure", () => {
    expect(verificationCodeSchema.safeParse(valid.verification_code).success).toBe(true);
    expect(verificationCodeSchema.safeParse("VRF-<script>").success).toBe(false);
  });
});
