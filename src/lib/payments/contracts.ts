import { z } from "zod";

const count = z.number().int().nonnegative().safe();
export const authoritySchema = z.string().regex(/^[A-Za-z0-9_-]{8,80}$/);
export const verificationCodeSchema = z.string().regex(/^VRF-[A-Fa-f0-9]{16}$/);
export const resultSchema = z
  .object({
    verified: z.boolean(),
    payment_status: z.string(),
    contribution_id: z.string(),
    ref_id: z.string(),
    shares_count: count,
    matched_shares_awarded: count,
    amount_rial: count,
    amount_toman: count,
    receipt_number: z.string().nullable(),
    verification_code: z.string().nullable(),
    dedication_token: z.string().nullable(),
    contribution_status: z.string().default(""),
    target_title: z.string().default(""),
    campaign_slug: z.string().default(""),
    gateway_name: z.string().default(""),
    paid_at: z.string().nullable().default(null),
  })
  .refine((value) => value.amount_rial === value.amount_toman * 10, "Money units mismatch");
export type PaymentResult = z.infer<typeof resultSchema>;
export type Outcome = "success" | "failed" | "pending" | "refund";
export function paymentOutcome(data: PaymentResult): Outcome {
  if (
    data.contribution_status === "awaiting_refund" ||
    data.contribution_status === "refunded" ||
    data.payment_status === "refunded"
  )
    return "refund";
  if (
    data.verified &&
    data.payment_status === "verified" &&
    ["", "paid", "captured_late"].includes(data.contribution_status) &&
    data.receipt_number &&
    data.verification_code
  )
    return "success";
  if (data.payment_status === "failed") return "failed";
  return "pending";
}
export const receiptSchema = z
  .object({
    valid: z.boolean(),
    status: z.string(),
    receipt_number: z.string(),
    verification_code: z.string(),
    donor_display_name: z.string(),
    benefactor_name: z.string(),
    target_kind: z.string(),
    target_title: z.string(),
    shares_count: count,
    matched_shares_awarded: count,
    amount_rial: count,
    amount_toman: count,
    paid_at: z.string().nullable(),
    paid_at_jalali: z.string(),
  })
  .refine((value) => value.amount_rial === value.amount_toman * 10, "Money units mismatch");
export type Receipt = z.infer<typeof receiptSchema>;
export const dedicationSchema = z.object({
  public_token: z.string(),
  dedication_type: z.string(),
  honoree_name: z.string(),
  dedicator_display_name: z.string(),
  message: z.string(),
  benefactor_name: z.string(),
  target_title: z.string(),
  target_slug: z.string(),
  participation_badge: z.string(),
  issued_at_jalali: z.string(),
});
