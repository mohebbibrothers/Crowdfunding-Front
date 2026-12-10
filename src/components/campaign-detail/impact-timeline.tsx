import {
  Banknote,
  ClipboardCheck,
  FileCheck2,
  PackageCheck,
  Truck,
  type LucideIcon,
} from "lucide-react";

import { Progress } from "@/components/ui/progress";
import type { ImpactUpdate } from "@/lib/api/schemas";
import { formatJalali } from "@/lib/format/date";
import { formatTomanCompact } from "@/lib/format/money";
import { formatPercent } from "@/lib/format/numbers";

/** نگاشت گام‌های میدانی به آیکون و رنگ — عیناً از `ImpactMilestoneType`. */
const MILESTONES: Record<string, { label: string; icon: LucideIcon; tone: string }> = {
  funding_complete: { label: "تکمیل جذب", icon: Banknote, tone: "text-accent" },
  disbursed: { label: "واریز به خیریه", icon: FileCheck2, tone: "text-brand" },
  procurement: { label: "تهیه و تدارک", icon: PackageCheck, tone: "text-gold-ink" },
  field_delivery: { label: "اجرای میدانی", icon: Truck, tone: "text-accent" },
  final_report: { label: "گزارش پایانی", icon: ClipboardCheck, tone: "text-success" },
};

/**
 * خط زمانی گزارش‌های میدانی.
 *
 * این بخش همان چیزی است که «خیر» را از «کمپین» جدا می‌کند: پول رفته، چه شد؟
 * هر گام با درصد پیشرفت، مبلغ خرج‌شده، تاریخ شمسی و رسانه‌هایش می‌آید.
 * ترتیب نمایش از تازه به قدیم است تا آخرین خبر بالا باشد.
 */
export function ImpactTimeline({ updates }: { updates: ImpactUpdate[] }) {
  if (!updates.length) {
    return (
      <div className="rounded-2xl border border-dashed border-line-strong bg-surface px-5 py-8 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-surface-2 text-muted">
          <Truck className="size-5" aria-hidden />
        </span>
        <p className="mt-3 text-[0.9rem] font-bold text-ink">هنوز گزارش میدانی ثبت نشده</p>
        <p className="mx-auto mt-1.5 max-w-md text-[0.8rem] leading-7 text-muted">
          به‌محض اینکه خیریهٔ مجری گامی را اجرا کند، مستندات و مبلغ خرج‌شده همین‌جا منتشر می‌شود.
        </p>
      </div>
    );
  }

  const sorted = [...updates].sort((a, b) => b.created_at.localeCompare(a.created_at));

  return (
    <ol className="relative space-y-4 ps-6">
      <span
        aria-hidden
        className="absolute inset-y-2 start-[0.4rem] w-px bg-gradient-to-b from-brand/40 via-line to-transparent"
      />
      {sorted.map((update, index) => {
        const meta = MILESTONES[update.milestone_type] ?? {
          label: "گزارش پیشرفت",
          icon: Truck,
          tone: "text-accent",
        };
        const Icon = meta.icon;
        return (
          <li key={update.id} className="relative">
            <span
              aria-hidden
              className="absolute -start-6 top-4 grid size-4 place-items-center rounded-full border-2 border-paper bg-brand-tint"
            >
              <span className="size-1.5 rounded-full bg-brand" />
            </span>

            <article className="card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p
                  className={`inline-flex items-center gap-1.5 text-[0.72rem] font-bold ${meta.tone}`}
                >
                  <Icon className="size-3.5" aria-hidden />
                  {meta.label}
                </p>
                <p className="num text-[0.68rem] text-muted">
                  {formatJalali(update.created_at_jalali ?? update.created_at)}
                  {index === 0 ? (
                    <span className="ms-2 rounded-pill bg-brand-tint px-1.5 py-0.5 text-[0.62rem] font-bold text-accent">
                      تازه‌ترین
                    </span>
                  ) : null}
                </p>
              </div>

              <h4 className="mt-1.5 text-[0.94rem] leading-7 font-bold text-ink">{update.title}</h4>
              {update.body ? (
                <p className="text-justify-fa mt-1.5 text-[0.82rem] leading-7 text-muted">
                  {update.body}
                </p>
              ) : null}

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                <div className="flex min-w-[10rem] flex-1 items-center gap-2">
                  <Progress
                    value={update.progress_percent}
                    className="h-1.5"
                    label={`پیشرفت میدانی ${update.title}`}
                  />
                  <span className="num shrink-0 text-[0.68rem] font-bold text-accent">
                    {formatPercent(update.progress_percent)}
                  </span>
                </div>
                {update.spent_amount_toman > 0 ? (
                  <p className="num inline-flex items-center gap-1 text-[0.7rem] text-muted">
                    <Banknote className="size-3.5" aria-hidden />
                    هزینه‌شده: {formatTomanCompact(update.spent_amount_toman)}
                  </p>
                ) : null}
              </div>

              {update.media_urls.length ? (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {update.media_urls.slice(0, 4).map((url) => (
                    <li key={url}>
                      <a
                        href={url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="block size-20 overflow-hidden rounded-xl border border-line transition-transform hover:scale-[1.03]"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={url} alt="" loading="lazy" className="size-full object-cover" />
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </article>
          </li>
        );
      })}
    </ol>
  );
}
