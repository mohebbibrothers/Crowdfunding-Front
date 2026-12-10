"use client";

import {
  BadgeCheck,
  CalendarClock,
  Check,
  Copy,
  Link2,
  Minus,
  Plus,
  Share2,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";

import { CheckoutDialog } from "@/components/campaign-detail/checkout-dialog";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { CampaignDetail } from "@/lib/api/schemas";
import { daysRemaining, formatRemaining } from "@/lib/format/date";
import { formatAmount, formatTomanCompact } from "@/lib/format/money";
import { formatInt, formatPercent } from "@/lib/format/numbers";
import { cn } from "@/lib/utils/cn";

interface PurchaseSurfaceProps {
  campaign: CampaignDetail;
  shareUrl: string;
  expressEnabled: boolean;
  spiritualEnabled: boolean;
  anonymousEnabled: boolean;
  holdTtlMinutes: number;
  matchingEnabled: boolean;
  /** کد سفیر از پیوندک دعوت (`?ref=`); برای نسبت‌دادن مشارکت به همان سفیر */
  ambassadorCode?: string | null;
}

/**
 * سطح «مشارکت» صفحهٔ حرکت: کارت چسبان دسکتاپ + نوار چسبان موبایل + پنجرهٔ پرداخت.
 *
 * چرا یک کامپوننت و نه دو: تعداد سهم یک حالت مشترک است؛ اگر کارت و نوار موبایل
 * جدا بودند، کاربر با تغییر اندازهٔ صفحه عدد انتخابی‌اش را از دست می‌داد.
 */
export function PurchaseSurface({
  campaign,
  shareUrl,
  expressEnabled,
  spiritualEnabled,
  anonymousEnabled,
  holdTtlMinutes,
  matchingEnabled,
  ambassadorCode,
}: PurchaseSurfaceProps) {
  const maxShares = Math.max(
    1,
    Math.min(
      campaign.max_shares_per_order > 0 ? campaign.max_shares_per_order : campaign.remaining_shares,
      campaign.remaining_shares,
    ),
  );
  const minShares = Math.max(1, campaign.min_shares_per_order || 1);
  const [shares, setShares] = useState(minShares);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState<"link" | "code" | null>(null);

  const closed =
    campaign.status !== "active" ||
    campaign.remaining_shares <= 0 ||
    (daysRemaining(campaign.ends_at) ?? 1) <= 0;
  const amount = shares * campaign.share_price_toman;
  const grant = matchingEnabled ? campaign.active_matching_grant : null;
  const poolRemaining = grant?.remaining_pool_shares ?? 0;
  const matchedShares =
    grant && grant.match_ratio > 1 ? Math.min(shares * (grant.match_ratio - 1), poolRemaining) : 0;

  const closingLabel = useMemo(() => {
    if (campaign.status !== "active") return "این حرکت در حال جذب مشارکت نیست";
    if (campaign.remaining_shares <= 0) return "همهٔ سهم‌ها تأمین شد";
    return formatRemaining(campaign.ends_at);
  }, [campaign.ends_at, campaign.remaining_shares, campaign.status]);

  const copy = async (value: string, kind: "link" | "code") => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(kind);
      setTimeout(() => setCopied(null), 1800);
    } catch {
      setCopied(null);
    }
  };

  const share = async () => {
    const payload = { title: campaign.title, text: campaign.subtitle, url: shareUrl };
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share(payload);
        return;
      } catch {
        // کاربر لغو کرد یا مرورگر پشتیبانی نکرد → کپی
      }
    }
    await copy(shareUrl, "link");
  };

  const quickValues = useMemo(() => {
    const candidates = [1, 5, 10, 25, maxShares];
    return [...new Set(candidates)].filter((value) => value >= minShares && value <= maxShares);
  }, [maxShares, minShares]);

  return (
    <>
      {/* ── کارت چسبان (دسکتاپ) ─────────────────────────────────────────── */}
      <div className="hidden lg:sticky lg:top-[5.75rem] lg:block">
        <div className="card overflow-hidden">
          <div className="relative border-b border-line bg-surface-2/70 px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[0.86rem] font-bold text-ink">سهیم می‌شوم</span>
              {expressEnabled && !closed ? (
                <span className="inline-flex items-center gap-1 rounded-pill bg-brand px-2 py-0.5 text-[0.64rem] font-bold text-on-brand">
                  <Zap className="size-3" aria-hidden />
                  ۳۰ ثانیه‌ای
                </span>
              ) : null}
            </div>
            <p className="num mt-1 text-[0.72rem] text-muted">
              هر سهم {formatAmount(campaign.share_price_toman)} تومان
            </p>
          </div>

          <div className="space-y-3.5 p-4">
            {!closed ? (
              <>
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[0.74rem] font-semibold text-ink-soft">تعداد سهم</span>
                    <span className="num text-[0.68rem] text-muted">
                      تا {formatInt(maxShares)} سهم
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShares((value) => Math.max(minShares, value - 1))}
                      disabled={shares <= minShares}
                      aria-label="یک سهم کمتر"
                      className="grid size-9 shrink-0 place-items-center rounded-full border border-line-strong text-ink transition-colors hover:border-brand-soft hover:text-accent disabled:opacity-40"
                    >
                      <Minus className="size-3.5" aria-hidden />
                    </button>
                    <input
                      value={formatInt(shares)}
                      onChange={(event) => {
                        const digits = event.target.value
                          .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
                          .replace(/\D/g, "");
                        const parsed = Number(digits || "0");
                        setShares(
                          parsed < minShares ? minShares : parsed > maxShares ? maxShares : parsed,
                        );
                      }}
                      inputMode="numeric"
                      aria-label="تعداد سهم"
                      className="num h-9 w-full min-w-0 rounded-lg border border-line bg-paper text-center text-[1rem] font-black text-ink focus:border-accent focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShares((value) => Math.min(maxShares, value + 1))}
                      disabled={shares >= maxShares}
                      aria-label="یک سهم بیشتر"
                      className="grid size-9 shrink-0 place-items-center rounded-full border border-line-strong text-ink transition-colors hover:border-brand-soft hover:text-accent disabled:opacity-40"
                    >
                      <Plus className="size-3.5" aria-hidden />
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                    {quickValues.map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setShares(value)}
                        aria-pressed={shares === value}
                        className={cn(
                          "num rounded-pill border px-2.5 py-1 text-[0.7rem] font-bold transition-colors",
                          shares === value
                            ? "border-brand bg-brand text-on-brand"
                            : "border-line text-ink-soft hover:border-brand-soft hover:text-accent",
                        )}
                      >
                        {value === maxShares ? `همه (${formatInt(value)})` : formatInt(value)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl bg-surface-2 px-3 py-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[0.74rem] text-ink-soft">مبلغ مشارکت</span>
                    <span className="num text-[1.02rem] font-black text-ink">
                      {formatAmount(amount)}{" "}
                      <span className="text-[0.7rem] font-semibold text-muted">تومان</span>
                    </span>
                  </div>
                  {matchedShares > 0 ? (
                    <p className="mt-1 flex items-center gap-1 text-[0.7rem] font-semibold text-gold-ink">
                      <Sparkles className="size-3" aria-hidden />
                      {grant?.sponsor_name || "حامی"} {formatInt(matchedShares)} سهم دیگر می‌افزاید
                    </p>
                  ) : null}
                </div>

                <Button
                  type="button"
                  size="lg"
                  onClick={() => setOpen(true)}
                  disabled={!expressEnabled}
                  data-testid="checkout-cta-desktop"
                  className="w-full"
                >
                  {expressEnabled ? (
                    <>
                      سهیم می‌شوم
                      <Zap className="size-4" aria-hidden />
                    </>
                  ) : (
                    "پرداخت آنلاین موقتاً غیرفعال است"
                  )}
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={() => void share()}
                  className="w-full"
                >
                  <Share2 className="size-4" aria-hidden />
                  {copied === "link" ? "پیوند کپی شد" : "اشتراک‌گذاری حرکت"}
                </Button>
              </>
            ) : (
              <div className="rounded-xl border border-dashed border-line-strong px-3 py-4 text-center">
                <p className="text-[0.82rem] font-bold text-ink">{closingLabel}</p>
                <p className="mt-1 text-[0.72rem] leading-6 text-muted">
                  این حرکت دیگر سهم آزاد ندارد؛ می‌توانی حرکت‌های در جریان را ببینی.
                </p>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => void share()}
                  className="mt-2"
                >
                  <Share2 className="size-3.5" aria-hidden />
                  اشتراک‌گذاری
                </Button>
              </div>
            )}

            {/* وضعیت کوتاه */}
            <div className="space-y-2 border-t border-line pt-3">
              <div className="flex items-center justify-between text-[0.72rem]">
                <span className="text-muted">تأمین‌شده</span>
                <span className="num font-bold text-accent">
                  {formatPercent(campaign.progress_percent)}
                </span>
              </div>
              <Progress
                value={campaign.progress_percent}
                className="h-1.5"
                label={`پیشرفت ${campaign.title}`}
              />
              <ul className="space-y-1.5 pt-1 text-[0.72rem] text-ink-soft">
                <li className="flex items-center gap-1.5">
                  <Users className="size-3.5 shrink-0 text-muted" aria-hidden />
                  <span className="num">{formatInt(campaign.supporter_count)}</span> همراه تا امروز
                </li>
                <li className="flex items-center gap-1.5">
                  <CalendarClock className="size-3.5 shrink-0 text-muted" aria-hidden />
                  {closingLabel}
                </li>
                <li className="flex items-center gap-1.5">
                  <ShieldCheck className="size-3.5 shrink-0 text-success" aria-hidden />
                  رسید رسمی + کد رهگیری
                </li>
                {campaign.benefactor.is_verified ? (
                  <li className="flex items-center gap-1.5">
                    <BadgeCheck className="size-3.5 shrink-0 text-accent" aria-hidden />
                    خیریهٔ تأییدشده
                  </li>
                ) : null}
              </ul>
            </div>

            {/* پیوندک و کد کوتاه */}
            <div className="flex items-center gap-2 border-t border-line pt-3">
              <button
                type="button"
                onClick={() => void copy(shareUrl, "link")}
                className="inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-[0.7rem] font-semibold text-ink-soft transition-colors hover:border-brand-soft hover:text-accent"
              >
                {copied === "link" ? (
                  <Check className="size-3.5 text-success" aria-hidden />
                ) : (
                  <Link2 className="size-3.5" aria-hidden />
                )}
                <span className="truncate">{copied === "link" ? "کپی شد" : "کپی پیوند حرکت"}</span>
              </button>
              {campaign.short_code ? (
                <button
                  type="button"
                  onClick={() => void copy(campaign.short_code, "code")}
                  title="کد کوتاه حرکت برای پیامک و بنر"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-[0.7rem] font-bold text-ink-soft transition-colors hover:border-brand-soft hover:text-accent"
                >
                  {copied === "code" ? (
                    <Check className="size-3.5 text-success" aria-hidden />
                  ) : (
                    <Copy className="size-3.5" aria-hidden />
                  )}
                  <span className="code-latin">{campaign.short_code}</span>
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {/* ── نوار چسبان (موبایل) ─────────────────────────────────────────── */}
      <div
        data-detail-sticky-cta=""
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 px-3 pt-2 pb-[max(0.6rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden"
      >
        <div className="flex items-center gap-2.5">
          <div className="min-w-0 flex-1">
            <p className="num text-[0.78rem] font-black text-ink">
              {closed ? closingLabel : `${formatAmount(amount)} تومان`}
            </p>
            <p className="num truncate text-[0.66rem] text-muted">
              {closed
                ? `${formatInt(campaign.remaining_shares)} سهم آزاد`
                : `${formatInt(shares)} سهم · ${formatPercent(campaign.progress_percent)} تأمین`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void share()}
            aria-label="اشتراک‌گذاری حرکت"
            className="grid size-11 shrink-0 place-items-center rounded-full border border-line text-ink-soft transition-colors hover:border-brand-soft hover:text-accent"
          >
            <Share2 className="size-4" aria-hidden />
          </button>
          <Button
            type="button"
            size="md"
            onClick={() => setOpen(true)}
            disabled={closed || !expressEnabled}
            data-testid="checkout-cta-mobile"
            className="shrink-0"
          >
            {closed ? "تکمیل‌شده" : "سهیم می‌شوم"}
          </Button>
        </div>
      </div>

      <CheckoutDialog
        open={open}
        onClose={() => setOpen(false)}
        initialShares={shares}
        expressEnabled={expressEnabled && !closed}
        spiritualEnabled={spiritualEnabled}
        holdTtlMinutes={holdTtlMinutes}
        ambassadorCode={ambassadorCode}
        matching={
          grant && grant.match_ratio > 1 && poolRemaining > 0
            ? { ratio: grant.match_ratio, poolRemaining }
            : null
        }
        campaign={{
          id: campaign.id,
          title: campaign.title,
          sharePriceToman: campaign.share_price_toman,
          remainingShares: campaign.remaining_shares,
          maxShares: campaign.max_shares_per_order,
          minShares,
          allowAnonymous: anonymousEnabled && campaign.allow_anonymous,
          allowDedication: campaign.allow_dedication,
        }}
      />
    </>
  );
}

/** خلاصهٔ مبلغِ نمایشی برای استفادهٔ بیرونی (تست/کارت مشابه). */
export function estimateTotal(shares: number, sharePriceToman: number): string {
  return formatTomanCompact(shares * sharePriceToman);
}
