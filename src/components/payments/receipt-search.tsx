"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, SearchCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { verificationCodeSchema } from "@/lib/payments/contracts";
export function ReceiptSearch() {
  const [code, setCode] = useState("");
  const [error, setError] = useState(false);
  const router = useRouter();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const value = code.trim().toUpperCase();
        if (!verificationCodeSchema.safeParse(value).success) {
          setError(true);
          return;
        }
        router.push(`/receipts/${encodeURIComponent(value)}`);
      }}
      className="mx-auto mt-7 max-w-md text-start"
    >
      <label htmlFor="receipt-code" className="text-sm font-semibold text-ink-soft">
        کد اصالت رسید
      </label>
      <div className="relative mt-3">
        <SearchCheck size={18} className="absolute start-4 top-4 text-muted" />
        <input
          autoComplete="off"
          spellCheck={false}
          maxLength={20}
          id="receipt-code"
          value={code}
          onChange={(event) => {
            setCode(event.target.value);
            setError(false);
          }}
          placeholder="VRF-…"
          dir="ltr"
          aria-invalid={error}
          aria-describedby="receipt-code-hint"
          className="code-latin h-13 w-full rounded-2xl border border-line-strong bg-paper ps-12 pe-4 text-start text-sm text-ink uppercase outline-offset-4 focus:outline-brand"
        />
      </div>
      <p
        id="receipt-code-hint"
        className={`mt-3 text-xs leading-7 ${error ? "text-danger" : "text-muted"}`}
      >
        {error
          ? "کد باید با VRF- شروع شود و پس از آن ۱۶ حرف یا رقم لاتین معتبر داشته باشد."
          : "کد اصالت درج‌شده روی رسید را وارد کنید؛ نه شمارهٔ پیگیری بانکی."}
      </p>
      <Button type="submit" className="mt-5 w-full">
        بررسی اصالت رسید <ArrowLeft size={17} />
      </Button>
    </form>
  );
}
