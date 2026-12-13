"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CheckCheck,
  CircleHelp,
  Clock3,
  Copy,
  FileCheck2,
  Heart,
  LoaderCircle,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { formatToman } from "@/lib/format/money";
import { formatInt } from "@/lib/format/numbers";
import {
  authoritySchema,
  paymentOutcome,
  resultSchema,
  type PaymentResult,
} from "@/lib/payments/contracts";

type ViewState = "loading" | "ready" | "error" | "invalid";
const content = {
  success: {
    eyebrow: "یک همراهی، یک اثر ماندگار",
    title: "همراهی شما ثبت شد",
    body: "از اعتماد و همراهی شما سپاسگزاریم. مشارکت شما تأیید شده و رسید آن آماده است.",
    icon: CheckCheck,
  },
  pending: {
    eyebrow: "در حال روشن‌شدن نتیجه",
    title: "هنوز منتظر تأیید نهایی هستیم",
    body: "نتیجهٔ قطعی پرداخت هنوز دریافت نشده است. برای جلوگیری از پرداخت تکراری، دوباره پرداخت نکنید؛ همین صفحه را نگه دارید.",
    icon: Clock3,
  },
  failed: {
    eyebrow: "این بار به پایان نرسید",
    title: "پرداخت تکمیل نشد",
    body: "این درخواست به‌صورت موفق ثبت نشده است. اگر وجهی از حساب شما کسر شده، وضعیت آن را از بانک و پذیرنده پیگیری کنید.",
    icon: TriangleAlert,
  },
  refund: {
    eyebrow: "پیگیری وجه، با شفافیت",
    title: "وضعیت بازپرداخت مشارکت",
    body: "این مشارکت در مسیر بازپرداخت است یا مسترد شده است. ثبت این وضعیت به‌تنهایی به معنی واریز قطعی وجه به حساب شما نیست.",
    icon: RefreshCw,
  },
};

export function PaymentResultView({ authority }: { authority: string }) {
  const valid = authoritySchema.safeParse(authority).success;
  const [state, setState] = useState<ViewState>(valid ? "loading" : "invalid");
  const [data, setData] = useState<PaymentResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [automaticDone, setAutomaticDone] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const attempt = useRef(0);
  const inFlight = useRef(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fetchResult = useCallback(async () => {
    if (!valid || inFlight.current) return;
    inFlight.current = true;
    controller.current = new AbortController();
    setBusy(true);
    try {
      const response = await fetch("/api/payments/result", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ authority }),
        cache: "no-store",
        signal: AbortSignal.any([controller.current.signal, AbortSignal.timeout(30_000)]),
      });
      if (!response.ok) {
        setState(response.status === 404 || response.status === 400 ? "invalid" : "error");
        return;
      }
      const result = resultSchema.safeParse(await response.json());
      if (!result.success) {
        setState("error");
        return;
      }
      setData(result.data);
      setState("ready");
    } catch {
      if (!controller.current?.signal.aborted) setState("error");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }, [authority, valid]);
  useEffect(() => {
    const timer = setTimeout(() => void fetchResult(), 0);
    return () => {
      clearTimeout(timer);
      controller.current?.abort();
      if (copyTimer.current) clearTimeout(copyTimer.current);
    };
  }, [fetchResult]);
  const outcome = data ? paymentOutcome(data) : "pending";
  useEffect(() => {
    if (state !== "ready" || outcome !== "pending" || busy || automaticDone) return;
    if (attempt.current >= 3) return;
    const timer = setTimeout(() => {
      attempt.current += 1;
      if (attempt.current >= 3) setAutomaticDone(true);
      void fetchResult();
    }, [10_000, 15_000, 25_000][attempt.current]);
    return () => clearTimeout(timer);
  }, [state, outcome, busy, automaticDone, fetchResult]);
  const copyReference = async () => {
    try {
      await navigator.clipboard.writeText(data?.ref_id || authority);
      setCopied(true);
      setCopyError(false);
      copyTimer.current = setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopyError(true);
    }
  };
  const details = content[outcome];
  const Icon = details.icon;
  const hasResult = state === "ready" && data;
  return (
    <section
      className="payment-page relative isolate overflow-hidden bg-paper py-10 sm:py-16 lg:py-20"
      aria-labelledby="payment-title"
    >
      <div
        className="pointer-events-none absolute -top-40 right-1/2 -z-10 h-120 w-160 translate-x-1/2 rounded-full bg-brand-tint opacity-70 blur-3xl"
        aria-hidden="true"
      />
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-center justify-center gap-2 text-xs text-muted">
          <ShieldCheck size={16} className="text-accent" />
          <span>پیگیری امن مشارکت در همسهم</span>
        </div>
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-8">
          <div className="payment-ticket min-w-0 overflow-hidden rounded-panel border border-line bg-surface shadow-e3">
            <div
              className="px-5 pt-9 pb-8 text-center sm:px-10 sm:pt-12"
              aria-live="polite"
              aria-atomic="true"
            >
              <div className="mx-auto mb-6 flex size-20 items-center justify-center rounded-[1.75rem] border border-line bg-brand-tint text-accent sm:size-24">
                {state === "loading" ? (
                  <LoaderCircle size={36} className="animate-spin motion-reduce:animate-none" />
                ) : state === "invalid" || state === "error" ? (
                  <CircleHelp size={36} />
                ) : (
                  <Icon size={36} />
                )}
              </div>
              <p className="mb-3 text-xs font-semibold tracking-wide text-gold-ink">
                {hasResult ? details.eyebrow : "هر همراهی برای ما ارزشمند است"}
              </p>
              <h1
                id="payment-title"
                className="text-2xl leading-relaxed font-extrabold text-balance text-ink sm:text-3xl"
              >
                {state === "loading"
                  ? "در حال بررسی نتیجهٔ پرداخت"
                  : state === "invalid"
                    ? "این پیوند پرداخت معتبر نیست"
                    : state === "error"
                      ? "فعلاً به نتیجه دسترسی نداریم"
                      : details.title}
              </h1>
              <p className="mx-auto mt-4 max-w-lg text-sm leading-8 text-pretty text-muted">
                {state === "loading"
                  ? "لطفاً چند لحظه منتظر بمانید؛ نتیجه از سرور بررسی می‌شود."
                  : state === "invalid"
                    ? "ممکن است نشانی ناقص باشد یا این درخواست پیدا نشود. اگر کد اصالت رسید را دارید، از بخش بررسی رسید استفاده کنید."
                    : state === "error"
                      ? "قطع ارتباط به معنی ناموفق‌بودن پرداخت نیست. دوباره پرداخت نکنید؛ کمی بعد وضعیت را بررسی کنید."
                      : details.body}
              </p>
            </div>
            {hasResult && (
              <>
                <div className="relative mx-5 border-t border-dashed border-line-strong sm:mx-10">
                  <span className="absolute -start-8 -top-3 size-6 rounded-full border border-line bg-paper sm:-start-13" />
                  <span className="absolute -end-8 -top-3 size-6 rounded-full border border-line bg-paper sm:-end-13" />
                </div>
                <div className="px-5 py-7 sm:px-10">
                  {data.target_title && (
                    <p className="mb-5 text-center text-sm leading-7 font-semibold text-ink-soft">
                      {data.target_title}
                    </p>
                  )}
                  <div className="rounded-card bg-paper-2 px-4 py-6 text-center">
                    <span className="text-xs text-muted">مبلغ این درخواست مشارکت</span>
                    <p className="mt-2 text-2xl leading-relaxed font-extrabold text-ink sm:text-3xl">
                      {formatToman(data.amount_toman)}
                    </p>
                    <div className="mt-3 flex flex-wrap justify-center gap-2">
                      <span className="rounded-pill border border-line bg-surface px-3 py-1 text-xs text-ink-soft">
                        {formatInt(data.shares_count)} سهم مشارکت
                      </span>
                      {data.matched_shares_awarded > 0 && (
                        <span className="rounded-pill bg-gold-tint px-3 py-1 text-xs text-gold-ink">
                          +{formatInt(data.matched_shares_awarded)} سهم حامی مضاعف
                        </span>
                      )}
                    </div>
                  </div>
                  <dl className="mt-5 divide-y divide-line text-sm">
                    <Detail
                      label="وضعیت"
                      value={
                        outcome === "success"
                          ? "تأییدشده و ثبت‌شده"
                          : outcome === "failed"
                            ? "تکمیل‌نشده"
                            : outcome === "refund"
                              ? data.contribution_status === "refunded"
                                ? "مستردشده"
                                : "در انتظار بازپرداخت"
                              : "در انتظار نتیجهٔ قطعی"
                      }
                    />
                    {data.gateway_name === "besat" && (
                      <Detail label="مسیر پرداخت" value="بعثت — زیبال" />
                    )}
                    {data.receipt_number && outcome === "success" && (
                      <Detail label="شمارهٔ رسید" value={data.receipt_number} latin />
                    )}
                    {data.ref_id && <Detail label="شمارهٔ پیگیری" value={data.ref_id} latin />}
                  </dl>
                  {outcome === "success" && data.verification_code && (
                    <div className="mt-6 grid gap-3 sm:grid-cols-2">
                      <ButtonLink href={`/receipts/${encodeURIComponent(data.verification_code)}`}>
                        <FileCheck2 size={18} />
                        مشاهدهٔ رسید <ArrowLeft size={16} />
                      </ButtonLink>
                      {data.dedication_token && (
                        <ButtonLink
                          href={`/dedications/${encodeURIComponent(data.dedication_token)}`}
                          variant="secondary"
                        >
                          <Heart size={17} />
                          نیت‌نامهٔ شما
                        </ButtonLink>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
            <div className="flex flex-wrap justify-center gap-3 border-t border-line bg-paper-2 px-5 py-5">
              {(state === "error" || (hasResult && outcome === "pending")) && (
                <Button onClick={() => void fetchResult()} disabled={busy}>
                  <RefreshCw
                    size={16}
                    className={busy ? "animate-spin motion-reduce:animate-none" : ""}
                  />
                  {busy ? "در حال بررسی…" : "بررسی دوبارهٔ وضعیت"}
                </Button>
              )}
              {valid && state !== "invalid" && state !== "loading" && (
                <Button variant="secondary" onClick={() => void copyReference()}>
                  {copied ? <Check size={16} /> : <Copy size={16} />}{" "}
                  {copied ? "کپی شد" : "کپی شناسهٔ پیگیری"}
                </Button>
              )}
              {state === "invalid" && (
                <ButtonLink href="/receipts" variant="secondary">
                  بررسی اصالت رسید
                </ButtonLink>
              )}
            </div>
            <p className="sr-only" role="status">
              {copied
                ? "شناسه کپی شد"
                : copyError
                  ? "کپی خودکار ممکن نشد؛ شناسه را از جزئیات انتخاب کنید."
                  : ""}
            </p>
            {copyError && (
              <p className="px-5 pb-4 text-center text-xs text-muted">
                کپی خودکار ممکن نشد. شناسه:{" "}
                <bdi className="code-latin break-all">{data?.ref_id || authority}</bdi>
              </p>
            )}
          </div>
          <aside className="min-w-0 space-y-5">
            <div className="rounded-panel border border-line bg-surface p-6 sm:p-8">
              <div className="mb-6 flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-2xl bg-gold-tint text-gold-ink">
                  <Sparkles size={21} />
                </span>
                <h2 className="font-bold text-ink">مسیر همراهی شما</h2>
              </div>
              <ol className="space-y-6">
                {[
                  {
                    title: "انتخاب حرکت و سهم",
                    body: "درخواست مشارکت در همسهم",
                    done: !!hasResult,
                  },
                  {
                    title: "پردازش امن پرداخت",
                    body: "بررسی نتیجه با سرویس پرداخت",
                    done: !!hasResult && (outcome === "success" || outcome === "refund"),
                  },
                  {
                    title: "ثبت مشارکت و صدور رسید",
                    body: "قابل پیگیری با کد اصالت",
                    done: !!hasResult && outcome === "success",
                  },
                ].map((step, index) => (
                  <li key={step.title} className="flex gap-3">
                    <span
                      className={`mt-1 flex size-7 shrink-0 items-center justify-center rounded-full border text-xs ${step.done ? "border-brand bg-brand text-on-brand" : "border-line-strong text-muted"}`}
                    >
                      {step.done ? <Check size={14} /> : formatInt(index + 1)}
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-ink-soft">{step.title}</h3>
                      <p className="mt-1 text-xs leading-6 text-muted">{step.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <div className="rounded-card border border-line p-6">
              <div className="flex items-center gap-2 text-sm font-bold text-ink-soft">
                <LockKeyhole size={17} className="text-accent" />
                نتیجه را از همین‌جا پیگیری کنید
              </div>
              <p className="mt-3 text-xs leading-7 text-muted">
                هیچ‌گاه برای پیگیری پرداخت، رمز کارت یا کد پیامکی بانکی خود را در اختیار دیگران
                نگذارید. شناسهٔ پیگیری را نگه دارید و پیوند نتیجهٔ پرداخت را عمومی نکنید.
              </p>
              {hasResult && data.campaign_slug && (
                <Link
                  href={`/campaigns/${encodeURIComponent(data.campaign_slug)}`}
                  className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-accent"
                >
                  بازگشت به همین حرکت <ArrowLeft size={14} />
                </Link>
              )}
            </div>
            <Link
              href="/campaigns"
              className="flex min-h-11 items-center justify-center gap-2 text-sm font-semibold text-muted hover:text-accent"
            >
              مشاهدهٔ حرکت‌های همسهم <ArrowLeft size={16} />
            </Link>
          </aside>
        </div>
      </div>
    </section>
  );
}
function Detail({
  label,
  value,
  latin = false,
}: {
  label: string;
  value: string;
  latin?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 py-3">
      <dt className="text-muted">{label}</dt>
      <dd
        className={`max-w-full min-w-0 text-end font-semibold break-words text-ink-soft ${latin ? "code-latin break-all" : ""}`}
      >
        <bdi>{value}</bdi>
      </dd>
    </div>
  );
}
