import type { Metadata } from "next";
import { PaymentResultView } from "@/components/payments/payment-result";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "نتیجهٔ مشارکت | همسهم",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default async function PaymentResultPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const value = params.authority ?? params.Authority;
  return <PaymentResultView authority={typeof value === "string" ? value : ""} />;
}
