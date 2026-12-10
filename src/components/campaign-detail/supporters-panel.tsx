import { HeartHandshake, Quote, Sparkles, Users } from "lucide-react";

import type { CampaignSupporter } from "@/lib/api/schemas";
import { formatJalali } from "@/lib/format/date";
import { formatInt } from "@/lib/format/numbers";

/**
 * فهرست حامیان اعلام‌شده.
 *
 * نام‌ها از سرور کوتاه‌شده می‌آیند (حریم خصوصی در بک‌اند اعمال می‌شود)، پس
 * این‌جا هیچ ماسک‌کردنی انجام نمی‌شود. یادداشت و نیت هر حامی، همان چیزی است
 * که این فهرست را از یک جدول خشک جدا می‌کند.
 */
export function SupportersPanel({
  supporters,
  totalCount,
  campaignTitle,
}: {
  supporters: CampaignSupporter[];
  totalCount: number;
  campaignTitle: string;
}) {
  if (!supporters.length) {
    return (
      <div className="rounded-2xl border border-dashed border-line-strong bg-surface px-5 py-8 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-brand-tint text-accent">
          <HeartHandshake className="size-5" aria-hidden />
        </span>
        <p className="mt-3 text-[0.9rem] font-bold text-ink">هنوز نام کسی این‌جا نیست</p>
        <p className="mx-auto mt-1.5 max-w-md text-[0.8rem] leading-7 text-muted">
          {totalCount > 0
            ? `${formatInt(totalCount)} نفر مشارکت کرده‌اند اما ترجیح داده‌اند نامشان نمایش داده نشود.`
            : `اولین نفری باش که در «${campaignTitle}» سهیم می‌شود.`}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <ul className="grid gap-2.5 sm:grid-cols-2">
        {supporters.map((supporter, index) => (
          <li
            key={`${supporter.supporter_name}-${index}`}
            className="card flex gap-3 p-3.5 transition-colors hover:border-brand-soft"
          >
            <span
              aria-hidden
              className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-tint text-[0.8rem] font-black text-accent"
            >
              {supporter.supporter_name.trim().charAt(0) || "؟"}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="truncate text-[0.82rem] font-bold text-ink">
                  {supporter.supporter_name || "حامی بی‌نام"}
                </p>
                <span className="num shrink-0 rounded-pill bg-surface-2 px-1.5 py-0.5 text-[0.66rem] font-bold text-ink-soft">
                  {formatInt(supporter.shares_count)} سهم
                </span>
              </div>

              {supporter.honoree_name ? (
                <p className="mt-1 inline-flex items-center gap-1 rounded-pill bg-gold-tint px-2 py-0.5 text-[0.66rem] font-semibold text-gold-ink">
                  <Sparkles className="size-3" aria-hidden />
                  به یاد {supporter.honoree_name}
                </p>
              ) : null}

              {supporter.public_note ? (
                <p className="mt-1.5 flex gap-1 text-[0.74rem] leading-6 text-muted">
                  <Quote className="mt-0.5 size-3 shrink-0 text-line-strong" aria-hidden />
                  <span className="line-clamp-2">{supporter.public_note}</span>
                </p>
              ) : null}

              <p className="num mt-1 text-[0.66rem] text-muted">
                {formatJalali(supporter.paid_at_jalali || supporter.paid_at)}
                {supporter.matched_shares_awarded > 0
                  ? ` · ${formatInt(supporter.matched_shares_awarded)} سهم مضاعف`
                  : ""}
              </p>
            </div>
          </li>
        ))}
      </ul>

      <p className="flex items-center gap-1.5 text-[0.7rem] text-muted">
        <Users className="size-3.5" aria-hidden />
        {formatInt(totalCount)} نفر تا امروز در این حرکت سهیم شده‌اند
        {supporters.length < totalCount ? " — نام بقیه خصوصی مانده است." : "."}
      </p>
    </div>
  );
}
