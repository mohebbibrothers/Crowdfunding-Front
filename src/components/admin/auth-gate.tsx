"use client";

import { Check, Copy, KeyRound, Loader2, LockKeyhole, ShieldCheck, Smartphone } from "lucide-react";
import { useState } from "react";

import { BrandMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import {
  AdminApiError,
  type MfaConfirm,
  type MfaSetup,
  type SessionResponse,
} from "@/lib/admin/client";
import { cn } from "@/lib/utils/cn";
import { digitsOnly, isValidIranMobile, normalizePhone } from "@/lib/utils/digits";

import { Alert, Field, TextInput } from "./field";

type Step = "credentials" | "setup" | "recovery" | "verify";

async function jsonRequest<T>(url: string, body?: unknown, method = "POST"): Promise<T> {
  const response = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: "same-origin",
  });
  const text = await response.text();
  const payload: unknown = text ? JSON.parse(text) : null;
  if (!response.ok) {
    const detail =
      payload && typeof payload === "object" && "error" in payload
        ? String((payload as { error: unknown }).error)
        : "درخواست ناموفق بود.";
    throw new AdminApiError(detail, response.status);
  }
  return payload as T;
}

const STEPS: Array<{ key: Step; title: string; icon: typeof LockKeyhole }> = [
  { key: "credentials", title: "گذرواژه", icon: LockKeyhole },
  { key: "setup", title: "ثبت دستگاه", icon: Smartphone },
  { key: "verify", title: "کد دومرحله‌ای", icon: ShieldCheck },
];

export function AuthGate({
  onAuthenticated,
  notice,
  initialStep = "credentials",
}: {
  onAuthenticated: (session: SessionResponse) => void;
  notice?: string;
  /** برای حالت «نشست هست ولی تأیید دومرحله‌ای منقضی شده» مستقیم به مرحلهٔ کد می‌رویم. */
  initialStep?: "credentials" | "verify";
}) {
  const [step, setStep] = useState<Step>(initialStep);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [setup, setSetup] = useState<MfaSetup | null>(null);
  const [recovery, setRecovery] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeIndex = step === "recovery" ? 1 : STEPS.findIndex((item) => item.key === step);

  async function afterSecondFactor(): Promise<void> {
    const session = await jsonRequest<SessionResponse>("/api/admin/session", undefined, "GET");
    if (session.authenticated && session.mfa?.session_verified) {
      onAuthenticated(session);
      return;
    }
    setStep("verify");
  }

  async function submitCredentials(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const session = await jsonRequest<SessionResponse>("/api/admin/session", {
        phone: normalizePhone(phone),
        password,
      });
      if (!session.authenticated) {
        setError("این حساب دسترسی پنل مدیریت ندارد.");
        return;
      }
      if (session.mfa?.session_verified) {
        onAuthenticated(session);
        return;
      }
      if (!session.mfa?.enrolled) {
        const data = await jsonRequest<MfaSetup>("/api/admin/mfa", { action: "setup" });
        setSetup(data);
        setStep("setup");
        return;
      }
      setStep("verify");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "ورود ناموفق بود.");
    } finally {
      setBusy(false);
    }
  }

  async function submitSetup(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const data = await jsonRequest<MfaConfirm>("/api/admin/mfa", { action: "confirm", code });
      setRecovery(data.recovery_codes ?? []);
      setCode("");
      setStep("recovery");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "تأیید دستگاه ناموفق بود.");
    } finally {
      setBusy(false);
    }
  }

  async function submitVerify(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await jsonRequest("/api/admin/mfa", { action: "verify", code });
      setCode("");
      await afterSecondFactor();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "کد پذیرفته نشد.");
    } finally {
      setBusy(false);
    }
  }

  async function copySecret(): Promise<void> {
    if (!setup) return;
    try {
      await navigator.clipboard.writeText(setup.secret);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setError("کپی نشد؛ کلید را دستی انتخاب کنید.");
    }
  }

  return (
    <div className="relative min-h-dvh overflow-hidden bg-paper">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.5]"
        style={{
          background:
            "radial-gradient(60rem 40rem at 80% -10%, var(--brand-tint), transparent 70%), radial-gradient(40rem 30rem at 10% 110%, var(--gold-tint), transparent 70%)",
        }}
      />
      <div className="relative mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center px-5 py-12">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <span className="grid size-14 place-items-center rounded-panel bg-brand-tint text-brand">
            <BrandMark className="h-8" />
          </span>
          <div>
            <h1 className="text-xl font-black text-ink">کنسول مدیریت هم‌سهم</h1>
            <p className="mt-1 text-[0.8rem] text-muted">بنیاد علوی — ساخت و مدیریت حرکت‌ها</p>
          </div>
        </div>

        <ol className="mb-6 flex items-center justify-center gap-1.5 text-[0.7rem] text-muted">
          {STEPS.map((item, index) => {
            const done = index < activeIndex;
            const active = index === activeIndex;
            const Icon = item.icon;
            return (
              <li key={item.key} className="flex items-center gap-1.5">
                {index > 0 ? <span aria-hidden className="h-px w-6 bg-line-strong" /> : null}
                <span
                  className={cn(
                    "flex items-center gap-1.5 rounded-pill px-2.5 py-1 transition-colors",
                    active && "bg-brand text-on-brand",
                    done && "bg-brand-tint text-brand",
                  )}
                >
                  {done ? (
                    <Check className="size-3.5" aria-hidden />
                  ) : (
                    <Icon className="size-3.5" aria-hidden />
                  )}
                  {item.title}
                </span>
              </li>
            );
          })}
        </ol>

        <div className="rounded-panel border border-line bg-surface p-6 shadow-e3 sm:p-8">
          {notice ? (
            <div className="mb-5">
              <Alert tone="info">{notice}</Alert>
            </div>
          ) : null}

          {step === "credentials" ? (
            <form onSubmit={submitCredentials} className="flex flex-col gap-4" noValidate>
              <Field
                label="شمارهٔ موبایل"
                required
                hint={
                  phone && !isValidIranMobile(phone)
                    ? "شماره باید ۱۱ رقم و با ۰۹ شروع شود — نمونه: ۰۹۱۲۱۲۳۴۵۶۷"
                    : "همان شماره‌ای که مدیر سامانه ساخته است (نام کاربری نداریم)."
                }
              >
                <TextInput
                  name="phone"
                  value={phone}
                  onChange={(event) => setPhone(digitsOnly(event.target.value).slice(0, 13))}
                  inputMode="tel"
                  autoComplete="username"
                  placeholder="09121234567"
                  dir="ltr"
                  className="text-start"
                  required
                />
              </Field>
              <Field label="گذرواژه" required>
                <TextInput
                  name="password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  required
                />
              </Field>
              {error ? (
                <Alert>
                  {error}
                  <span className="mt-1 block text-[0.72rem] opacity-80">
                    ورود با «شمارهٔ موبایل» انجام می‌شود، نه نام کاربری. اگر شماره را مطمئن می‌دانید،
                    گذرواژه را از ترمینال هاست بازنشانی کنید.
                  </span>
                </Alert>
              ) : null}
              <Button
                type="submit"
                size="lg"
                disabled={busy || !isValidIranMobile(phone) || password.length < 1}
              >
                {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                {busy ? "در حال بررسی…" : "ورود به پنل"}
              </Button>
            </form>
          ) : null}

          {step === "setup" && setup ? (
            <form onSubmit={submitSetup} className="flex flex-col gap-4" noValidate>
              <p className="text-[0.82rem] leading-7 text-ink-soft">
                برای امنیت پنل، ورود کارکنان با کد دومرحله‌ای محافظت می‌شود. اپلیکیشن Google
                Authenticator یا Aegis را باز کنید و این کد را اسکن کنید:
              </p>
              <div className="mx-auto grid w-full max-w-56 place-items-center rounded-2xl border border-line bg-white p-3">
                <div
                  className="[&>svg]:h-auto [&>svg]:w-full"
                  // SVG از بک‌اند خودمان می‌آید (کتابخانهٔ qrcode) و فقط شامل مسیرهای QR است.
                  dangerouslySetInnerHTML={{ __html: setup.qr_svg }}
                />
              </div>
              <div className="flex items-center gap-2 rounded-2xl border border-line-strong bg-paper-2 px-3 py-2">
                <code dir="ltr" className="flex-1 truncate font-mono text-[0.78rem] text-ink">
                  {setup.secret}
                </code>
                <Button type="button" variant="ghost" size="sm" onClick={copySecret}>
                  {copied ? (
                    <Check className="size-4" aria-hidden />
                  ) : (
                    <Copy className="size-4" aria-hidden />
                  )}
                  {copied ? "کپی شد" : "کپی کلید"}
                </Button>
              </div>
              <Field label="کد شش‌رقمی برنامهٔ Authenticator" required>
                <TextInput
                  name="code"
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="۱۲۳۴۵۶"
                  maxLength={6}
                  dir="ltr"
                  className="text-center text-lg tracking-[0.4em]"
                  required
                />
              </Field>
              {error ? <Alert>{error}</Alert> : null}
              <Button type="submit" size="lg" disabled={busy || code.length < 6}>
                {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                {busy ? "در حال فعال‌سازی…" : "فعال‌سازی و ورود"}
              </Button>
            </form>
          ) : null}

          {step === "recovery" ? (
            <div className="flex flex-col gap-4">
              <Alert tone="success">
                دستگاه تأیید شد. این ۱۰ کد بازیابی را همین حالا جایی امن ذخیره کنید — هر کد یک‌بار
                برای ورود اضطراری کاربرد دارد.
              </Alert>
              <div className="grid grid-cols-2 gap-2 rounded-2xl border border-line-strong bg-paper-2 p-4">
                {recovery.map((item) => (
                  <code key={item} dir="ltr" className="font-mono text-[0.8rem] text-ink">
                    {item}
                  </code>
                ))}
              </div>
              <Button
                type="button"
                size="lg"
                onClick={() => {
                  void afterSecondFactor().catch(() => setStep("verify"));
                }}
              >
                ذخیره کردم، ادامه
              </Button>
            </div>
          ) : null}

          {step === "verify" ? (
            <form onSubmit={submitVerify} className="flex flex-col gap-4" noValidate>
              <p className="text-[0.82rem] leading-7 text-ink-soft">
                کد شش‌رقمی برنامهٔ Authenticator را وارد کنید. اگر به گوشی دسترسی ندارید، یکی از
                کدهای بازیابی را وارد کنید.
              </p>
              <Field label="کد تأیید" required>
                <TextInput
                  name="code"
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  inputMode="text"
                  autoComplete="one-time-code"
                  placeholder="۱۲۳۴۵۶"
                  autoFocus
                  dir="ltr"
                  className="text-center text-lg tracking-[0.4em]"
                  required
                />
              </Field>
              {error ? <Alert>{error}</Alert> : null}
              <Button type="submit" size="lg" disabled={busy || code.length < 6}>
                {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                {busy ? "در حال بررسی…" : "تأیید و ورود"}
              </Button>
              <button
                type="button"
                onClick={() => {
                  setStep("credentials");
                  setCode("");
                  setError(null);
                }}
                className="text-[0.78rem] font-semibold text-accent hover:underline"
              >
                <KeyRound className="me-1 inline size-3.5" aria-hidden />
                بازگشت به مرحلهٔ گذرواژه
              </button>
            </form>
          ) : null}
        </div>

        <p className="mt-6 text-center text-[0.72rem] leading-6 text-muted">
          این نشانی برای عموم منتشر نمی‌شود و در نقشهٔ سایت قرار ندارد.
        </p>
      </div>
    </div>
  );
}
