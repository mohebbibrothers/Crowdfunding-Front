"use client";

import {
  ArrowLeft,
  Check,
  Loader2,
  Lock,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { useScrollLock } from "@/components/ui/use-scroll-lock";
import { ApiError } from "@/lib/api/errors";
import type { DedicationTypeEnum } from "@/lib/api/generated/api-types";
import {
  confirmExpress,
  isSafeGatewayUrl,
  startExpress,
  type ExpressIntent,
} from "@/lib/checkout/express";
import { formatAmount } from "@/lib/format/money";
import { toPersianDigits } from "@/lib/format/date";
import { formatInt } from "@/lib/format/numbers";
import { isValidIranMobile, normalizePhone, toAsciiDigits } from "@/lib/utils/digits";
import { cn } from "@/lib/utils/cn";

const DEDICATION_TYPES: Array<{ value: DedicationTypeEnum; label: string; hint: string }> = [
  { value: "in_memory", label: "به یاد عزیزی", hint: "ثواب به یاد درگذشتگان" },
  { value: "gift_honor", label: "هدیه به عزیزان", hint: "تولد، سالگرد، قدردانی" },
  { value: "healing_prayer", label: "به نیت شفا", hint: "سلامتی بیماران" },
  { value: "general_niyyat", label: "نیت قلبی", hint: "شکرگزاری و نیت آزاد" },
];

type Step = "amount" | "phone" | "otp" | "redirect";

export interface CheckoutCampaign {
  id: string;
  title: string;
  sharePriceToman: number;
  remainingShares: number;
  minShares: number;
  /** ۰ یعنی سقف ندارد */
  maxShares: number;
  allowAnonymous: boolean;
  allowDedication: boolean;
}

/** گام‌های مسیر مشارکت سریع — همان ترتیبی که بک‌اند انتظار دارد. */
const STEP_ORDER: Step[] = ["amount", "phone", "otp", "redirect"];

/**
 * پنجرهٔ «مشارکت سریع ۳۰ ثانیه‌ای».
 *
 * چرا گفت‌وگو (dialog) و نه صفحهٔ جدا: کاربر در میانهٔ خواندن داستان حرکت است؛
 * بیرون‌بردنش به یک صفحهٔ تازه، بیشترین دلیل رهاشدنِ پرداخت است. همه‌چیز همان‌جا
 * تمام می‌شود و فقط برای خودِ پرداخت از سایت خارج می‌شویم.
 *
 * سه گام عمدی است: «چقدر» → «چه کسی» → «تأیید کد». هیچ فیلدی که بک‌اند
 * نمی‌خواهد پرسیده نمی‌شود؛ هر فیلد اختیاری (نیت‌نامه، ناشناس‌بودن، یادداشت)
 * تاشو است تا فرمِ پیش‌فرض کوتاه بماند.
 */
export function CheckoutDialog({
  open,
  onClose,
  campaign,
  initialShares,
  expressEnabled,
  spiritualEnabled,
  holdTtlMinutes,
  matching,
  ambassadorCode,
}: {
  open: boolean;
  onClose: () => void;
  campaign: CheckoutCampaign;
  initialShares: number;
  expressEnabled: boolean;
  spiritualEnabled: boolean;
  holdTtlMinutes: number;
  matching: { ratio: number; poolRemaining: number } | null;
  ambassadorCode?: string | null;
}) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const phoneRef = useRef<HTMLInputElement | null>(null);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);
  useScrollLock(open);

  const maxShares = Math.max(
    1,
    Math.min(
      campaign.maxShares > 0 ? campaign.maxShares : campaign.remainingShares,
      campaign.remainingShares,
    ),
  );

  const [step, setStep] = useState<Step>("amount");
  const [shares, setShares] = useState(initialShares);
  const [phone, setPhone] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [note, setNote] = useState("");
  const [showExtras, setShowExtras] = useState(false);
  const [dedication, setDedication] = useState<{
    type: DedicationTypeEnum;
    honoree: string;
    dedicator: string;
    message: string;
  }>({ type: "in_memory", honoree: "", dedicator: "", message: "" });
  const [intent, setIntent] = useState<ExpressIntent | null>(null);
  const [otp, setOtp] = useState<string[]>(["", "", "", "", ""]);
  const [busy, setBusy] = useState(false);
  /**
   * هر خطا به گام خودش بسته است.
   * چرا: پیش‌تر خطای «شمارهٔ نامعتبر» بعد از برگشتن به گام مبلغ هم روی صفحه
   * می‌ماند؛ پیامِ گامِ قبلی نباید در گام دیگر ترسناک باشد.
   */
  const [error, setError] = useState<{
    title: string;
    action: string;
    step: Step;
    fields?: string[];
  } | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [countdown, setCountdown] = useState(0);

  const amount = shares * campaign.sharePriceToman;
  const matchedShares = matching
    ? Math.min(shares * Math.max(matching.ratio - 1, 0), matching.poolRemaining)
    : 0;

  // باز/بستهٔ بومی <dialog> — قفل فوکوس و Esc را مرورگر می‌دهد
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // شمارش معکوس ارسال دوبارهٔ کد
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((value) => Math.max(value - 1, 0)), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  // شمارش عمر نیت خرید (اعتبار کد پیامکی)
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => setCountdown((value) => Math.max(value - 1, 0)), 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  useEffect(() => {
    if (!open) return;
    const focusTimer = setTimeout(() => {
      if (step === "phone") phoneRef.current?.focus();
      if (step === "otp") otpRefs.current[0]?.focus();
    }, 120);
    return () => clearTimeout(focusTimer);
  }, [open, step]);

  /** جابه‌جایی بین گام‌ها همیشه خطای گام قبلی را پاک می‌کند. */
  const goTo = useCallback((next: Step) => {
    setError(null);
    setStep(next);
  }, []);

  const clearStepError = useCallback((stepToClear: Step) => {
    setError((previous) => (previous?.step === stepToClear ? null : previous));
  }, []);

  const guidance = useCallback((cause: unknown) => {
    if (cause instanceof ApiError) {
      return {
        title: cause.guidance.title,
        action: cause.guidance.action,
        fields: Object.entries(cause.fieldErrors).map(
          ([field, messages]) => `${field}: ${messages.join("، ")}`,
        ),
      };
    }
    return {
      title: "ارتباط برقرار نشد",
      action: "اینترنت یا فیلترشکن را بررسی کنید و دوباره تلاش کنید.",
    };
  }, []);

  const sendCode = async () => {
    setError(null);
    if (!isValidIranMobile(phone)) {
      setError({
        title: "شمارهٔ موبایل معتبر نیست",
        action: "شماره را با ۰۹ و ۱۱ رقم وارد کنید.",
        step: "phone",
      });
      return;
    }
    // نیت‌نامه اختیاری است: بازکردنِ بخش، تعهد نمی‌سازد. فقط اگر کاربر چیزی
    // نوشته باشد و نام صاحب نیت خالی مانده باشد، یادآوری می‌کنیم.
    const dedicationTouched = Boolean(
      dedication.message.trim() || dedication.dedicator.trim() || dedication.honoree.trim(),
    );
    if (spiritualEnabled && showExtras && dedicationTouched && !dedication.honoree.trim()) {
      setError({
        title: "نام صاحب نیت را بنویسید",
        action: "برای ثبت نیت‌نامه، نام صاحب نیت لازم است.",
        step: "amount",
      });
      return;
    }

    setBusy(true);
    try {
      const result = await startExpress({
        campaignId: campaign.id,
        sharesCount: shares,
        phone,
        displayName,
        isAnonymous: anonymous,
        publicNote: note,
        ambassadorCode: ambassadorCode ?? undefined,
        dedication:
          spiritualEnabled && showExtras && dedication.honoree.trim()
            ? {
                type: dedication.type,
                honoreeName: dedication.honoree,
                dedicatorName: dedication.dedicator,
                message: dedication.message,
              }
            : undefined,
      });
      setIntent(result);
      setOtp(["", "", "", "", ""]);
      goTo("otp");
      setCountdown(result.expiresInSeconds);
      setCooldown(120);
    } catch (cause) {
      setError({ ...guidance(cause), step: "phone" });
    } finally {
      setBusy(false);
    }
  };

  const verify = async (code: string) => {
    if (!intent) return;
    setError(null);
    setBusy(true);
    try {
      const ticket = await confirmExpress(intent.intentId, code);
      if (!isSafeGatewayUrl(ticket.redirectUrl)) {
        setError({
          title: "نشانی درگاه معتبر نیست",
          action: "برای جلوگیری از سوءاستفاده متوقف شدیم. با پشتیبانی تماس بگیرید.",
          step: "otp",
        });
        setBusy(false);
        return;
      }
      setStep("redirect");
      window.location.assign(ticket.redirectUrl);
    } catch (cause) {
      setError({ ...guidance(cause), step: "otp" });
      setOtp(["", "", "", "", ""]);
      otpRefs.current[0]?.focus();
      setBusy(false);
    }
  };

  const onOtpChange = (index: number, raw: string) => {
    const digits = toAsciiDigits(raw).replace(/\D/g, "").slice(-1);
    const next = [...otp];
    next[index] = digits;
    setOtp(next);
    if (digits && index < 4) otpRefs.current[index + 1]?.focus();
    const code = next.join("");
    if (code.length === 5 && !busy) void verify(code);
  };

  const onOtpPaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    const digits = toAsciiDigits(event.clipboardData.getData("text"))
      .replace(/\D/g, "")
      .slice(0, 5);
    if (digits.length !== 5) return;
    event.preventDefault();
    setOtp(digits.split(""));
    void verify(digits);
  };

  const stepIndex = STEP_ORDER.indexOf(step);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="checkout-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialogRef.current && !busy) onClose();
      }}
      className="fixed inset-x-0 bottom-0 m-0 max-h-[94dvh] w-full max-w-none overflow-hidden rounded-t-panel border-0 bg-paper p-0 text-ink shadow-e3 backdrop:bg-ink/55 backdrop:backdrop-blur-sm sm:inset-0 sm:m-auto sm:max-w-lg sm:rounded-panel"
      style={{ marginTop: "auto" }}
    >
      <div className="flex max-h-[94dvh] flex-col">
        {/* سرصفحه */}
        <div className="relative shrink-0 border-b border-line px-4 pt-3 pb-3 sm:px-5">
          <span
            aria-hidden
            className="mx-auto mb-2.5 block h-1 w-10 rounded-pill bg-line-strong sm:hidden"
          />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id="checkout-title" className="text-[0.98rem] font-bold text-ink">
                مشارکت در این حرکت
              </h2>
              <p className="mt-0.5 line-clamp-1 text-[0.72rem] text-muted">{campaign.title}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              aria-label="بستن"
              className="grid size-9 shrink-0 place-items-center rounded-full border border-line text-ink-soft transition-colors hover:border-brand-soft hover:text-accent disabled:opacity-40"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>

          {/* نشانگر گام */}
          <ol className="mt-3 flex items-center gap-1.5" aria-label="مراحل مشارکت">
            {["مبلغ", "شماره", "تأیید"].map((label, index) => (
              <li key={label} className="flex flex-1 items-center gap-1.5">
                <span
                  className={cn(
                    "num grid size-5 shrink-0 place-items-center rounded-full text-[0.62rem] font-bold transition-colors",
                    index < Math.min(stepIndex, 3)
                      ? "bg-brand text-on-brand"
                      : index === Math.min(stepIndex, 3)
                        ? "bg-brand-tint text-accent ring-1 ring-brand/40"
                        : "bg-surface-3 text-muted",
                  )}
                  aria-current={index === Math.min(stepIndex, 3) ? "step" : undefined}
                >
                  {index < Math.min(stepIndex, 3) ? (
                    <Check className="size-3" aria-hidden />
                  ) : (
                    toPersianDigits(String(index + 1))
                  )}
                </span>
                <span
                  className={cn(
                    "text-[0.7rem] font-semibold",
                    index <= Math.min(stepIndex, 3) ? "text-ink" : "text-muted",
                  )}
                >
                  {label}
                </span>
                {index < 2 ? <span aria-hidden className="h-px flex-1 bg-line" /> : null}
              </li>
            ))}
          </ol>
        </div>

        {/* بدنه */}
        <div className="pretty-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
          {error && error.step === step ? (
            <div
              role="alert"
              className="mb-3 flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/8 px-3 py-2.5 text-[0.76rem] leading-6"
            >
              <div className="min-w-0 flex-1">
                <p className="font-bold text-danger">{error.title}</p>
                <p className="text-ink-soft">{error.action}</p>
                {error.fields?.length ? (
                  <ul className="mt-1 list-inside list-disc text-ink-soft">
                    {error.fields.slice(0, 3).map((field) => (
                      <li key={field}>{field}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => setError(null)}
                aria-label="بستن پیام خطا"
                className="-mt-0.5 grid size-7 shrink-0 place-items-center rounded-full text-danger/70 transition-colors hover:bg-danger/10 hover:text-danger"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            </div>
          ) : null}

          {step === "amount" ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-line bg-surface p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[0.78rem] font-semibold text-ink-soft">چند سهم؟</span>
                  <span className="num text-[0.72rem] text-muted">
                    هر سهم {formatAmount(campaign.sharePriceToman)} تومان
                  </span>
                </div>
                <div className="mt-2.5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setShares((value) => Math.max(campaign.minShares || 1, value - 1))
                    }
                    disabled={shares <= Math.max(campaign.minShares, 1)}
                    aria-label="یک سهم کمتر"
                    className="grid size-10 place-items-center rounded-full border border-line-strong text-ink transition-colors hover:border-brand-soft hover:text-accent disabled:opacity-40"
                  >
                    <Minus className="size-4" aria-hidden />
                  </button>
                  <span
                    className="num text-[1.6rem] leading-none font-black text-ink"
                    aria-live="polite"
                  >
                    {formatInt(shares)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShares((value) => Math.min(maxShares, value + 1))}
                    disabled={shares >= maxShares}
                    aria-label="یک سهم بیشتر"
                    className="grid size-10 place-items-center rounded-full border border-line-strong text-ink transition-colors hover:border-brand-soft hover:text-accent disabled:opacity-40"
                  >
                    <Plus className="size-4" aria-hidden />
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                  {[1, 5, 10, 25, maxShares].map((value, index) => {
                    if (value < 1 || value > maxShares) return null;
                    const unique = [1, 5, 10, 25, maxShares].indexOf(value) === index;
                    if (!unique) return null;
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setShares(value)}
                        aria-pressed={shares === value}
                        className={cn(
                          "num rounded-pill border px-3 py-1 text-[0.74rem] font-bold transition-colors",
                          shares === value
                            ? "border-brand bg-brand text-on-brand"
                            : "border-line text-ink-soft hover:border-brand-soft hover:text-accent",
                        )}
                      >
                        {value === maxShares ? `همه (${formatInt(value)})` : formatInt(value)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <dl className="space-y-1.5 rounded-2xl bg-surface-2 px-3.5 py-3 text-[0.8rem]">
                <div className="flex items-center justify-between">
                  <dt className="text-ink-soft">مبلغ مشارکت</dt>
                  <dd className="num font-bold text-ink">{formatAmount(amount)} تومان</dd>
                </div>
                {matchedShares > 0 ? (
                  <div className="flex items-center justify-between text-gold-ink">
                    <dt className="flex items-center gap-1">
                      <Sparkles className="size-3.5" aria-hidden />
                      سهم حامی مضاعف
                    </dt>
                    <dd className="num font-bold">+{formatInt(matchedShares)} سهم</dd>
                  </div>
                ) : null}
                {campaign.remainingShares > 0 && campaign.remainingShares <= 50 ? (
                  <div className="flex items-center justify-between text-gold-ink">
                    <dt>سهم باقی‌مانده</dt>
                    <dd className="num font-bold">فقط {formatInt(campaign.remainingShares)} سهم</dd>
                  </div>
                ) : null}
                <div className="flex items-center justify-between border-t border-line pt-1.5 text-[0.72rem] text-muted">
                  <dt>اعتبار رزرو سهم پس از تأیید</dt>
                  <dd className="num">{formatInt(holdTtlMinutes)} دقیقه</dd>
                </div>
              </dl>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowExtras((value) => !value)}
                  aria-expanded={showExtras}
                  className="flex w-full items-center justify-between rounded-xl border border-line px-3 py-2.5 text-[0.78rem] font-semibold text-ink-soft transition-colors hover:border-brand-soft hover:text-accent"
                >
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="size-3.5 text-gold" aria-hidden />
                    افزودن نیت‌نامه یا یادداشت (اختیاری)
                  </span>
                  <Plus
                    className={cn("size-4 transition-transform", showExtras && "rotate-45")}
                    aria-hidden
                  />
                </button>

                {showExtras ? (
                  <div className="space-y-3 rounded-xl border border-line bg-surface p-3">
                    {spiritualEnabled ? (
                      <fieldset>
                        <legend className="mb-1.5 text-[0.74rem] font-bold text-ink-soft">
                          نوع نیت
                        </legend>
                        <div className="grid grid-cols-2 gap-1.5">
                          {DEDICATION_TYPES.map((option) => (
                            <button
                              key={option.value}
                              type="button"
                              onClick={() =>
                                setDedication((value) => ({ ...value, type: option.value }))
                              }
                              aria-pressed={dedication.type === option.value}
                              title={option.hint}
                              className={cn(
                                "rounded-lg border px-2 py-1.5 text-[0.72rem] font-semibold transition-colors",
                                dedication.type === option.value
                                  ? "border-brand bg-brand-tint text-accent"
                                  : "border-line text-ink-soft hover:border-brand-soft",
                              )}
                            >
                              {option.label}
                            </button>
                          ))}
                        </div>
                        <label className="mt-2 block">
                          <span className="text-[0.72rem] font-semibold text-ink-soft">
                            نام صاحب نیت
                          </span>
                          <input
                            value={dedication.honoree}
                            onChange={(event) =>
                              setDedication((value) => ({ ...value, honoree: event.target.value }))
                            }
                            maxLength={140}
                            placeholder="مثلاً مرحوم حاج‌آقا رضا"
                            className="mt-1 h-10 w-full rounded-lg border border-line bg-paper px-3 text-[0.82rem] focus:border-accent focus:outline-none"
                          />
                        </label>
                        <label className="mt-2 block">
                          <span className="text-[0.72rem] font-semibold text-ink-soft">
                            پیام کوتاه (اختیاری)
                          </span>
                          <input
                            value={dedication.message}
                            onChange={(event) =>
                              setDedication((value) => ({ ...value, message: event.target.value }))
                            }
                            maxLength={320}
                            className="mt-1 h-10 w-full rounded-lg border border-line bg-paper px-3 text-[0.82rem] focus:border-accent focus:outline-none"
                          />
                        </label>
                      </fieldset>
                    ) : null}

                    {campaign.allowAnonymous ? (
                      <label className="flex items-start gap-2 text-[0.76rem] text-ink-soft">
                        <input
                          type="checkbox"
                          checked={anonymous}
                          onChange={(event) => setAnonymous(event.target.checked)}
                          className="mt-0.5 size-4 accent-[var(--brand)]"
                        />
                        <span>
                          نامم در فهرست حامیان نمایش داده نشود
                          <span className="mt-0.5 block text-[0.68rem] text-muted">
                            مبلغ و رسید همچنان برای خودت ثبت است.
                          </span>
                        </span>
                      </label>
                    ) : null}

                    <label className="block">
                      <span className="text-[0.72rem] font-semibold text-ink-soft">
                        یادداشت عمومی (اختیاری)
                      </span>
                      <input
                        value={note}
                        onChange={(event) => setNote(event.target.value)}
                        maxLength={200}
                        placeholder="یک جمله برای همراهان این حرکت…"
                        className="mt-1 h-10 w-full rounded-lg border border-line bg-paper px-3 text-[0.82rem] focus:border-accent focus:outline-none"
                      />
                    </label>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {step === "phone" ? (
            <div className="space-y-3">
              <label className="block">
                <span className="mb-1 block text-[0.78rem] font-semibold text-ink">
                  شمارهٔ موبایل
                </span>
                <input
                  ref={phoneRef}
                  value={phone}
                  onChange={(event) => {
                    const ascii = toAsciiDigits(event.target.value).replace(/[^\d+]/g, "");
                    setPhone(ascii.slice(0, 13));
                    clearStepError("phone");
                  }}
                  inputMode="tel"
                  autoComplete="tel"
                  dir="ltr"
                  placeholder="09xxxxxxxxx"
                  className="num h-12 w-full rounded-xl border border-line bg-surface px-3 text-center text-[1.05rem] tracking-[0.12em] focus:border-accent focus:outline-none"
                />
                <span className="mt-1 block text-[0.7rem] text-muted">
                  کد تأیید ۵ رقمی برای همین شماره پیامک می‌شود.
                </span>
              </label>

              <label className="block">
                <span className="mb-1 block text-[0.78rem] font-semibold text-ink">
                  نام نمایشی (اختیاری)
                </span>
                <input
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  maxLength={120}
                  placeholder="مثلاً محمد رضایی"
                  className="h-11 w-full rounded-xl border border-line bg-surface px-3 text-[0.85rem] focus:border-accent focus:outline-none"
                />
              </label>

              {ambassadorCode ? (
                <p className="flex flex-wrap items-center gap-1.5 rounded-xl border border-gold/35 bg-gold-tint px-3 py-2 text-[0.72rem] font-semibold text-gold-ink">
                  <Sparkles className="size-3.5 shrink-0" aria-hidden />
                  دعوت سفیر فعال است
                  <span className="code-latin rounded-md bg-gold/15 px-1.5 py-0.5 font-black">
                    {ambassadorCode}
                  </span>
                </p>
              ) : null}

              <p className="rounded-xl bg-surface-2 px-3 py-2.5 text-[0.72rem] leading-6 text-ink-soft">
                با ادامه، یک حساب سبک برای همین شماره ساخته می‌شود تا رسید رسمی و کد رهگیری مشارکتت
                همیشه در دسترس باشد.
              </p>
            </div>
          ) : null}

          {step === "otp" ? (
            <div className="space-y-3">
              <p className="text-[0.8rem] text-ink-soft">
                کد ۵ رقمی به{" "}
                <span dir="ltr" className="num font-bold text-ink">
                  {normalizePhone(phone)}
                </span>{" "}
                فرستاده شد.
              </p>
              <div dir="ltr" className="flex justify-center gap-2">
                {otp.map((digit, index) => (
                  <input
                    key={index}
                    ref={(node) => {
                      otpRefs.current[index] = node;
                    }}
                    value={digit}
                    onChange={(event) => onOtpChange(index, event.target.value)}
                    onPaste={onOtpPaste}
                    onKeyDown={(event) => {
                      if (event.key === "Backspace" && !otp[index] && index > 0) {
                        otpRefs.current[index - 1]?.focus();
                      }
                    }}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={1}
                    aria-label={`رقم ${index + 1}`}
                    disabled={busy}
                    className="num size-12 rounded-xl border border-line bg-surface text-center text-[1.15rem] font-bold focus:border-accent focus:outline-none disabled:opacity-60"
                  />
                ))}
              </div>

              {intent?.devCode ? (
                <p className="rounded-lg bg-gold-tint px-3 py-2 text-center text-[0.72rem] text-gold-ink">
                  محیط آزمایشی — کد: <span className="num font-bold">{intent.devCode}</span>
                </p>
              ) : null}

              <div className="flex items-center justify-between text-[0.74rem]">
                <span className="text-muted">
                  {countdown > 0 ? (
                    <>
                      اعتبار کد: <span className="num">{toPersianDigits(String(countdown))}</span>{" "}
                      ثانیه
                    </>
                  ) : (
                    "اعتبار کد تمام شد."
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => void sendCode()}
                  disabled={cooldown > 0 || busy}
                  className="font-bold text-accent disabled:text-muted"
                >
                  {cooldown > 0
                    ? `ارسال دوباره (${toPersianDigits(String(cooldown))})`
                    : "ارسال دوبارهٔ کد"}
                </button>
              </div>

              <button
                type="button"
                onClick={() => goTo("phone")}
                className="text-[0.74rem] font-semibold text-muted underline-offset-4 hover:text-accent hover:underline"
              >
                شماره را اشتباه زدم
              </button>
            </div>
          ) : null}

          {step === "redirect" ? (
            <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
              <Loader2 className="size-8 animate-spin text-brand" aria-hidden />
              <p className="text-[0.9rem] font-bold text-ink">در حال انتقال به درگاه پرداخت…</p>
              <p className="text-[0.76rem] text-muted">پنجرهٔ بانک باز می‌شود؛ صفحه را نبند.</p>
            </div>
          ) : null}
        </div>

        {/* پانوشت اقدام */}
        {step !== "redirect" ? (
          <div className="shrink-0 border-t border-line px-4 pt-3 pb-[max(0.85rem,env(safe-area-inset-bottom))] sm:px-5">
            {step === "amount" ? (
              <Button
                type="button"
                size="lg"
                onClick={() => goTo("phone")}
                disabled={!expressEnabled}
                className="w-full"
              >
                {expressEnabled
                  ? `ادامه — ${formatAmount(amount)} تومان`
                  : "پرداخت آنلاین موقتاً غیرفعال است"}
                {expressEnabled ? <ArrowLeft className="size-4" aria-hidden /> : null}
              </Button>
            ) : null}

            {step === "phone" ? (
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  onClick={() => goTo("amount")}
                  disabled={busy}
                  className="shrink-0"
                >
                  بازگشت
                </Button>
                <Button
                  type="button"
                  size="lg"
                  onClick={() => void sendCode()}
                  disabled={busy}
                  className="w-full"
                >
                  {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                  {busy ? "در حال ارسال کد…" : "ارسال کد تأیید"}
                </Button>
              </div>
            ) : null}

            {step === "otp" ? (
              <Button
                type="button"
                size="lg"
                onClick={() => void verify(otp.join(""))}
                disabled={busy || otp.join("").length !== 5}
                className="w-full"
              >
                {busy ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <Lock className="size-4" aria-hidden />
                )}
                {busy ? "در حال تأیید…" : `تأیید و پرداخت ${formatAmount(amount)} تومان`}
              </Button>
            ) : null}

            <p className="mt-2 flex items-center justify-center gap-1.5 text-[0.68rem] text-muted">
              <ShieldCheck className="size-3.5 text-success" aria-hidden />
              پرداخت از درگاه امن بانکی · رسید رسمی و کد رهگیری
            </p>
          </div>
        ) : null}
      </div>
    </dialog>
  );
}
