import { BadgeCheck, CalendarClock, Link2, MapPin, Sparkles, Target, Users } from "lucide-react";
import Link from "next/link";

import { MediaStage } from "@/components/campaign-detail/media-stage";
import { Badge } from "@/components/ui/badge";
import type { CampaignDetail, CampaignTransparency } from "@/lib/api/schemas";
import { formatJalali, formatRemaining } from "@/lib/format/date";
import { formatAmount, formatTomanCompact } from "@/lib/format/money";
import { formatInt, formatPercent } from "@/lib/format/numbers";
import { cn } from "@/lib/utils/cn";

const URGENCY_META = {
  normal: { label: "عادی", tone: "neutral" as const },
  urgent: { label: "فوری", tone: "gold" as const },
  emergency: { label: "اضطرارِ حیاتی", tone: "danger" as const },
};

const STATUS_META: Record<CampaignDetail["status"], string> = {
  draft: "پیش‌نویس",
  active: "در حال جذب مشارکت",
  paused: "متوقف موقت",
  completed: "تکمیل ظرفیت",
  executing: "در حال اجرای میدانی",
  fulfilled: "اجرا و گزارش نهایی شد",
  cancelled: "لغو شده",
};

/**
 * سرصفحهٔ صفحهٔ حرکت.
 *
 * چیدمان عمدی است: داستان و اعداد سمت راست (جای طبیعیِ شروع خواندن در RTL) و
 * رسانه سمت چپ؛ پایینِ هر دو، «نوار دفترِ سهم‌ها» می‌آید که تفکیک سهم‌های
 * پرداخت‌شده/مضاعف/خارج از سامانه/رزروشده/باقی‌مانده را یک‌جا نشان می‌دهد.
 * این نوار قلب هویتِ محصول است: به‌جای یک درصد مبهم، می‌گوید هر سهم از کجا
 * آمده — همان چیزی که کاربر برای اعتماد لازم دارد.
 */
export function CampaignHero({
  campaign,
  transparency,
  matchingEnabled,
  invitedBy,
}: {
  campaign: CampaignDetail;
  transparency: CampaignTransparency | null;
  matchingEnabled: boolean;
  /** کد سفیرِ دعوت‌کننده از `?ref=` — برای قدردانی شفاف از همان پیوند */
  invitedBy?: string | null;
}) {
  const urgency = URGENCY_META[campaign.urgency_level];
  const grant = matchingEnabled ? campaign.active_matching_grant : null;
  const closed = campaign.status !== "active" || campaign.remaining_shares <= 0;
  const breakdown = transparency?.shares_breakdown;

  const segments = buildSegments(campaign, breakdown);

  return (
    <section className="relative overflow-hidden border-b border-line pt-6 pb-8 sm:pt-8">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 -top-40 h-96 opacity-80"
        style={{
          background:
            "radial-gradient(48% 58% at 72% 0%, color-mix(in oklab, var(--brand) 13%, transparent), transparent 72%)",
        }}
      />
      <div
        aria-hidden
        className="dot-grid pointer-events-none absolute inset-x-0 top-0 h-72 opacity-25"
      />

      <div className="shell relative">
        <nav aria-label="مسیر" className="mb-5">
          <ol className="flex flex-wrap items-center gap-1.5 text-[0.74rem] text-muted">
            <li>
              <Link href="/" className="-my-1 px-1 py-1.5 transition-colors hover:text-accent">
                خانه
              </Link>
            </li>
            <li aria-hidden className="text-line-strong">
              /
            </li>
            <li>
              <Link
                href="/campaigns"
                className="-my-1 px-1 py-1.5 transition-colors hover:text-accent"
              >
                حرکت‌ها
              </Link>
            </li>
            {campaign.category ? (
              <>
                <li aria-hidden className="text-line-strong">
                  /
                </li>
                <li>
                  <Link
                    href={`/campaigns?category=${campaign.category.slug}`}
                    className="-my-1 px-1 py-1.5 transition-colors hover:text-accent"
                  >
                    {campaign.category.title}
                  </Link>
                </li>
              </>
            ) : null}
            <li aria-hidden className="text-line-strong">
              /
            </li>
            <li
              aria-current="page"
              className="max-w-[16rem] truncate py-1.5 font-semibold text-ink-soft"
            >
              {campaign.title}
            </li>
          </ol>
        </nav>

        {invitedBy ? (
          <p className="mb-4 flex w-fit max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border border-gold/35 bg-gold-tint px-3 py-1.5 text-[0.74rem] leading-6 font-semibold text-gold-ink sm:rounded-pill">
            <Link2 className="size-3.5 shrink-0" aria-hidden />
            <span>با دعوت سفیرِ خیر</span>
            <span className="code-latin rounded-md bg-gold/15 px-1.5 py-0.5 text-[0.72rem] font-black">
              {invitedBy}
            </span>
          </p>
        ) : null}

        <div className="grid items-start gap-7 lg:grid-cols-12 lg:gap-9">
          <div className="lg:col-span-7">
            <p className="eyebrow mb-3">
              <span aria-hidden className="h-px w-5 bg-gold" />
              {campaign.category?.title ?? "حرکت خیر"} · {campaign.province}
              {campaign.city ? `، ${campaign.city}` : ""}
            </p>

            <h1 className="display-2 text-ink">{campaign.title}</h1>

            {campaign.subtitle ? (
              <p className="text-justify-fa mt-3 max-w-2xl text-[0.95rem] leading-8 text-muted">
                {campaign.subtitle}
              </p>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Badge tone={urgency.tone}>{urgency.label}</Badge>
              <Badge tone={campaign.status === "active" ? "brand" : "neutral"}>
                {STATUS_META[campaign.status]}
              </Badge>
              {grant && grant.match_ratio > 1 && grant.remaining_pool_shares > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-pill border border-gold/30 bg-gold-tint px-2.5 py-1 text-[0.72rem] leading-none font-bold text-gold-ink">
                  <Sparkles className="size-3.5" aria-hidden />
                  حامی مضاعف ×{formatInt(grant.match_ratio)}
                </span>
              ) : null}
              {campaign.ends_at_jalali && !closed ? (
                <span className="num inline-flex items-center gap-1.5 rounded-pill border border-line bg-surface px-2.5 py-1 text-[0.72rem] leading-none text-ink-soft">
                  <CalendarClock className="size-3.5" aria-hidden />
                  {formatRemaining(campaign.ends_at)}
                </span>
              ) : null}
            </div>

            <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3.5 sm:grid-cols-4">
              <Stat
                icon={<Target className="size-3.5" aria-hidden />}
                label="مبلغ هدف"
                value={formatTomanCompact(campaign.target_amount_toman)}
              />
              <Stat
                icon={<Sparkles className="size-3.5" aria-hidden />}
                label="تأمین‌شده"
                value={formatPercent(campaign.progress_percent)}
                highlight
              />
              <Stat
                icon={<Users className="size-3.5" aria-hidden />}
                label="همراهان"
                value={`${formatInt(campaign.supporter_count)} نفر`}
              />
              <Stat
                icon={<MapPin className="size-3.5" aria-hidden />}
                label="سهم باقی‌مانده"
                value={`${formatInt(campaign.remaining_shares)} از ${formatInt(campaign.total_shares)}`}
              />
            </dl>
          </div>

          <div className="lg:col-span-5">
            <MediaStage
              title={campaign.title}
              cover={campaign.cover_image_url}
              videoUrl={campaign.video_url}
              items={campaign.media_items}
              iconName={campaign.category?.icon_name}
              badges={
                <>
                  {campaign.urgency_level === "emergency" ? (
                    <span className="inline-flex items-center gap-1.5 rounded-pill border border-white/25 bg-black/60 px-2.5 py-1 text-[0.7rem] font-bold text-rose-100 backdrop-blur-md">
                      <span className="relative flex size-1.5">
                        <span className="absolute inline-flex size-full animate-ping rounded-full bg-current opacity-60" />
                        <span className="relative inline-flex size-1.5 rounded-full bg-current" />
                      </span>
                      اضطراری
                    </span>
                  ) : null}
                  {campaign.is_featured ? (
                    <span className="inline-flex items-center gap-1.5 rounded-pill border border-white/25 bg-black/60 px-2.5 py-1 text-[0.7rem] font-bold text-amber-100 backdrop-blur-md">
                      <Sparkles className="size-3" aria-hidden />
                      برگزیده
                    </span>
                  ) : null}
                  {campaign.benefactor.is_verified ? (
                    <span className="inline-flex items-center gap-1.5 rounded-pill border border-white/25 bg-black/60 px-2.5 py-1 text-[0.7rem] font-bold text-emerald-100 backdrop-blur-md">
                      <BadgeCheck className="size-3" aria-hidden />
                      خیریهٔ تأییدشده
                    </span>
                  ) : null}
                </>
              }
            />
          </div>
        </div>

        {/* ── نوار دفترِ سهم‌ها ─────────────────────────────────────────── */}
        <div className="mt-7 rounded-2xl border border-line bg-surface p-4 shadow-e1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <p className="text-[0.82rem] font-bold text-ink">
              دفتر سهم‌های این حرکت
              <span className="ms-2 text-[0.7rem] font-medium text-muted">
                {formatInt(campaign.funded_shares)} از {formatInt(campaign.total_shares)} سهم تأمین
                شد
              </span>
            </p>
            <p className="num text-[0.72rem] text-muted">
              شروع: {formatJalali(campaign.created_at_jalali ?? campaign.created_at)}
              {campaign.ends_at_jalali ? ` · پایان: ${formatJalali(campaign.ends_at_jalali)}` : ""}
            </p>
          </div>

          <div
            className="mt-3 flex h-3 w-full overflow-hidden rounded-pill bg-surface-2 shadow-[inset_0_0_0_1px_var(--line)]"
            role="img"
            aria-label={`تفکیک سهم‌ها: ${segments
              .map((segment) => `${segment.label} ${formatInt(segment.value)}`)
              .join("، ")}`}
          >
            {segments.map((segment) =>
              segment.value > 0 ? (
                <span
                  key={segment.key}
                  className={cn(
                    "h-full first:rounded-s-pill last:rounded-e-pill",
                    segment.className,
                  )}
                  style={{ width: `${segment.percent}%` }}
                  title={`${segment.label}: ${formatInt(segment.value)} سهم`}
                />
              ) : null,
            )}
          </div>

          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
            {segments.map((segment) => (
              <li key={segment.key} className="flex items-center gap-1.5 text-[0.72rem]">
                <span aria-hidden className={cn("size-2 rounded-full", segment.className)} />
                <span className="text-muted">{segment.label}</span>
                <span className="num font-bold text-ink">{formatInt(segment.value)}</span>
              </li>
            ))}
          </ul>

          <p className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.68rem] text-muted">
            <span className="num">
              جمع آوردهٔ آنلاین:{" "}
              {formatTomanCompact(
                transparency?.amounts_breakdown.collected_online_toman ??
                  campaign.collected_online_toman,
              )}
            </span>
            <span className="num">
              واریزشده به خیریه:{" "}
              {formatTomanCompact(
                transparency?.amounts_breakdown.disbursed_to_benefactor_toman ??
                  campaign.disbursed_amount_toman,
              )}
            </span>
            <span className="num">هر سهم: {formatAmount(campaign.share_price_toman)} تومان</span>
          </p>
        </div>
      </div>
    </section>
  );
}

function Stat({
  icon,
  label,
  value,
  highlight = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-[0.7rem] text-muted">
        <span className={highlight ? "text-accent" : "text-muted"}>{icon}</span>
        {label}
      </dt>
      <dd
        className={cn("num mt-1 text-[0.95rem] font-black", highlight ? "text-accent" : "text-ink")}
      >
        {value}
      </dd>
    </div>
  );
}

interface Segment {
  key: string;
  label: string;
  value: number;
  percent: number;
  className: string;
}

/**
 * تفکیک سهم‌ها برای نوار دفتر.
 * اگر پاسخ شفافیت نرسیده باشد، از فیلدهای خود حرکت استفاده می‌شود تا نوار
 * هرگز خالی نماند (همیشه یک منبع داده، ولی دو مسیر).
 */
function buildSegments(
  campaign: CampaignDetail,
  breakdown?: CampaignTransparency["shares_breakdown"],
): Segment[] {
  const raw = breakdown ?? {
    total_shares: campaign.total_shares,
    paid_online_shares: campaign.paid_shares,
    matched_sponsor_shares: campaign.matched_shares,
    external_offline_shares: campaign.external_shares,
    reserved_shares: campaign.reserved_shares,
    remaining_shares: campaign.remaining_shares,
  };
  const total = Math.max(raw.total_shares, 1);
  const items = [
    { key: "paid", label: "سهم پرداخت‌شده", value: raw.paid_online_shares, className: "bg-brand" },
    {
      key: "matched",
      label: "سهم حامی مضاعف",
      value: raw.matched_sponsor_shares,
      className: "bg-gold",
    },
    {
      key: "external",
      label: "خارج از سامانه",
      value: raw.external_offline_shares,
      className: "bg-accent-soft",
    },
    { key: "reserved", label: "رزرو موقت", value: raw.reserved_shares, className: "bg-gold-soft" },
    {
      key: "remaining",
      label: "باقی‌مانده",
      value: raw.remaining_shares,
      // راه‌راه مورب: «ظرفیتِ خالی» را از سهمِ ثبت‌شده جدا می‌کند، حتی وقتی رنگ‌ها هم‌خانواده‌اند
      className:
        "bg-[repeating-linear-gradient(-45deg,var(--surface-3)_0_7px,var(--surface-2)_7px_14px)]",
    },
  ];
  return items.map((item) => ({
    ...item,
    percent: Math.max(0, Math.min(100, (item.value / total) * 100)),
  }));
}
