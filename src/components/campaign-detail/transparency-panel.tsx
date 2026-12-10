import { Fingerprint, Link2, ShieldCheck, Wallet } from "lucide-react";

import type { CampaignDetail, CampaignTransparency } from "@/lib/api/schemas";
import { formatJalali } from "@/lib/format/date";
import { formatTomanCompact } from "@/lib/format/money";
import { formatInt } from "@/lib/format/numbers";

/**
 * دیوار شفافیت حرکت.
 *
 * سه لایه دارد و هر لایه برای یک پرسش است:
 *  ۱. «پول‌ها کجاست؟» — تفکیک مبلغ (آنلاین، مضاعف، خارج از سامانه، واریزشده).
 *  ۲. «چطور ثابت می‌شود؟» — لنگر مرکل: هر مشارکت یک برگ در درخت است و ریشه
 *     عمومی منتشر می‌شود؛ کاربر می‌تواند برگ خودش را راستی‌آزمایی کند.
 *  ۳. «چه کسانی خارج از سامانه کمک کرده‌اند؟» — فهرست مشارکت‌های آفلاین.
 * اگر سرویس شفافیت در دسترس نباشد، به‌جای پیام خطا، توضیح روشن می‌دهد.
 */
export function TransparencyPanel({
  campaign,
  transparency,
  merkleEnabled,
  externalEnabled,
}: {
  campaign: CampaignDetail;
  transparency: CampaignTransparency | null;
  merkleEnabled: boolean;
  externalEnabled: boolean;
}) {
  const amounts = transparency?.amounts_breakdown;
  const rows = [
    {
      label: "مبلغ هدف",
      value: amounts?.target_amount_toman ?? campaign.target_amount_toman,
      tone: "bg-surface-3",
    },
    {
      label: "آوردهٔ آنلاین",
      value: amounts?.collected_online_toman ?? campaign.collected_online_toman,
      tone: "bg-brand",
    },
    {
      label: "سهم حامی مضاعف",
      value: amounts?.matched_amount_toman ?? campaign.matched_amount_toman,
      tone: "bg-gold",
    },
    {
      label: "خارج از سامانه",
      value: amounts?.external_amount_toman ?? campaign.external_amount_toman,
      tone: "bg-accent-soft",
    },
    {
      label: "واریزشده به خیریه",
      value: amounts?.disbursed_to_benefactor_toman ?? campaign.disbursed_amount_toman,
      tone: "bg-success",
    },
  ];
  const max = Math.max(...rows.map((row) => row.value), 1);
  const anchor = transparency?.merkle_anchor ?? null;
  const externals = transparency?.external_contributions ?? [];

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <h4 className="flex items-center gap-2 text-[0.86rem] font-bold text-ink">
          <Wallet className="size-4 text-accent" aria-hidden />
          تفکیک مبلغ
        </h4>
        <ul className="mt-3 space-y-2.5">
          {rows.map((row) => (
            <li key={row.label}>
              <div className="flex items-baseline justify-between gap-3 text-[0.76rem]">
                <span className="text-ink-soft">{row.label}</span>
                <span className="num font-bold text-ink">{formatTomanCompact(row.value)}</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-pill bg-surface-3">
                <span
                  className={`block h-full origin-right rounded-pill ${row.tone}`}
                  style={{ width: `${Math.max((row.value / max) * 100, row.value > 0 ? 2 : 0)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      </div>

      {merkleEnabled ? (
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-line bg-surface-2/70 px-4 py-2.5">
            <h4 className="flex items-center gap-2 text-[0.86rem] font-bold text-ink">
              <Fingerprint className="size-4 text-accent" aria-hidden />
              اثبات رمزنگاری (درخت مرکل)
            </h4>
            <span className="rounded-pill bg-brand-tint px-2 py-0.5 text-[0.62rem] font-bold text-accent">
              قابل راستی‌آزمایی
            </span>
          </div>
          <div className="px-4 py-3">
            {anchor ? (
              <>
                <p className="text-[0.76rem] leading-6 text-muted">
                  هر مشارکت یک برگ از این درخت است؛ ریشهٔ زیر به‌صورت عمومی منتشر شده و با آن می‌توان
                  ثابت کرد هیچ سهمی از قلم نیفتاده است.
                </p>
                <dl className="mt-3 space-y-1.5 text-[0.72rem]">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-muted">ریشهٔ مرکل</dt>
                    <dd className="min-w-0 truncate font-mono text-[0.68rem] text-ink" dir="ltr">
                      {anchor.merkle_root}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-muted">تعداد برگ</dt>
                    <dd className="num font-bold text-ink">{formatInt(anchor.leaf_count)}</dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-muted">تاریخ ثبت لنگر</dt>
                    <dd className="num font-bold text-ink">{formatJalali(anchor.anchored_at)}</dd>
                  </div>
                </dl>
              </>
            ) : (
              <p className="text-[0.76rem] leading-6 text-muted">
                لنگر مرکل پس از پایان هر دورهٔ مالی و بستن دفتر مشارکت‌ها منتشر می‌شود. تا آن زمان،
                تفکیک مبلغ بالا و رسید رسمی هر مشارکت، سند شماست.
              </p>
            )}
          </div>
        </div>
      ) : null}

      {externalEnabled && externals.length ? (
        <div className="card p-4">
          <h4 className="flex items-center gap-2 text-[0.86rem] font-bold text-ink">
            <Link2 className="size-4 text-accent" aria-hidden />
            مشارکت‌های خارج از سامانه
          </h4>
          <ul className="mt-2.5 divide-y divide-line">
            {externals.map((item, index) => (
              <li
                key={`${item.source_name}-${index}`}
                className="flex items-center justify-between gap-3 py-2 text-[0.74rem]"
              >
                <span className="min-w-0 truncate text-ink-soft">{item.source_name}</span>
                <span className="num shrink-0 font-bold text-ink">
                  {item.shares_count > 0
                    ? `${formatInt(item.shares_count)} سهم`
                    : formatTomanCompact(item.amount_toman)}
                  <span className="ms-2 text-[0.66rem] font-medium text-muted">
                    {item.recorded_at_jalali}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <p className="flex items-start gap-2 rounded-xl bg-surface-2 px-3.5 py-3 text-[0.72rem] leading-6 text-ink-soft">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
        همهٔ پرداخت‌ها از درگاه بانکی دارای مجوز انجام می‌شود و رسید رسمی با کد رهگیری صادر می‌شود.
        مبلغ‌های این بخش از دفتر کل سامانه خوانده می‌شوند، نه از ورودی دستی.
      </p>
    </div>
  );
}
