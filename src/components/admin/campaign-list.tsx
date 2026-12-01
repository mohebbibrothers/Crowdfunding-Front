"use client";

import { CalendarClock, Eye, Loader2, Pause, Pencil, Play, Plus, Users } from "lucide-react";
import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { CategoryIcon } from "@/components/ui/category-icon";
import { Progress } from "@/components/ui/progress";
import type { AdminCampaign } from "@/lib/admin/client";
import { formatJalali } from "@/lib/format/date";
import { formatToman } from "@/lib/format/money";
import { formatInt, formatPercent } from "@/lib/format/numbers";
import { cn } from "@/lib/utils/cn";

import { Alert } from "./field";

const FILTERS = [
  { value: "all", label: "همه" },
  { value: "active", label: "فعال" },
  { value: "draft", label: "پیش‌نویس" },
  { value: "completed", label: "تکمیل‌شده" },
  { value: "paused", label: "متوقف" },
] as const;

type Tone = "brand" | "neutral" | "success" | "danger" | "gold";

const STATUS_FALLBACK: { label: string; tone: Tone } = { label: "پیش‌نویس", tone: "neutral" };

const STATUS_LABEL: Record<string, { label: string; tone: Tone }> = {
  active: { label: "فعال", tone: "brand" },
  draft: { label: "پیش‌نویس", tone: "neutral" },
  paused: { label: "متوقف", tone: "gold" },
  completed: { label: "تکمیل‌شده", tone: "success" },
  executing: { label: "در حال اجرا", tone: "success" },
  fulfilled: { label: "به انجام رسیده", tone: "success" },
  cancelled: { label: "لغو شده", tone: "danger" },
};

export function CampaignList({
  campaigns,
  loading,
  error,
  onEdit,
  onCreate,
  onStatusChange,
  busyId,
}: {
  campaigns: AdminCampaign[];
  loading: boolean;
  error: string | null;
  onEdit: (campaign: AdminCampaign) => void;
  onCreate: () => void;
  onStatusChange: (campaign: AdminCampaign, status: string) => void;
  busyId: string | null;
}) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["value"]>("all");

  const visible = useMemo(
    () => (filter === "all" ? campaigns : campaigns.filter((item) => item.status === filter)),
    [campaigns, filter],
  );

  const stats = useMemo(
    () => ({
      total: campaigns.length,
      active: campaigns.filter((item) => item.status === "active").length,
      funded: campaigns.reduce((sum, item) => sum + (item.total_funded_toman || 0), 0),
      supporters: campaigns.reduce((sum, item) => sum + (item.supporter_count || 0), 0),
    }),
    [campaigns],
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[
          { label: "کل حرکت‌ها", value: formatInt(stats.total) },
          { label: "فعال روی سایت", value: formatInt(stats.active) },
          { label: "مجموع مشارکت", value: formatToman(stats.funded) },
          { label: "تعداد مشارکت‌کننده", value: formatInt(stats.supporters) },
        ].map((item) => (
          <div
            key={item.label}
            className="flex flex-col justify-center gap-1 rounded-panel border border-line bg-surface px-4 py-3 shadow-e1"
          >
            <p className="text-[0.7rem] text-muted sm:text-[0.72rem]">{item.label}</p>
            <p className="text-[0.95rem] font-black text-ink sm:text-[1.05rem]">{item.value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="صافی وضعیت">
          {FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={filter === item.value}
              onClick={() => setFilter(item.value)}
              className={cn(
                "rounded-pill px-3 py-1.5 text-[0.78rem] font-semibold transition-colors",
                filter === item.value
                  ? "bg-brand text-on-brand"
                  : "bg-surface-2 text-ink-soft hover:text-accent",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <Button size="sm" onClick={onCreate}>
          <Plus className="size-4" aria-hidden />
          حرکت تازه
        </Button>
      </div>

      {error ? <Alert>{error}</Alert> : null}

      {loading ? (
        <div className="grid place-items-center rounded-panel border border-line bg-surface py-16 text-muted">
          <Loader2 className="size-6 animate-spin" aria-hidden />
          <span className="mt-3 text-[0.8rem]">در حال خواندن حرکت‌ها…</span>
        </div>
      ) : visible.length === 0 ? (
        <div className="grid place-items-center gap-3 rounded-panel border border-dashed border-line-strong bg-surface px-6 py-14 text-center">
          <p className="text-[0.9rem] font-bold text-ink">هیچ حرکتی در این وضعیت نیست.</p>
          <p className="max-w-md text-[0.78rem] leading-6 text-muted">
            با دکمهٔ «حرکت تازه» اولین حرکت را بسازید؛ پس از ثبت، بلافاصله روی صفحهٔ حرکت‌های سایت
            دیده می‌شود.
          </p>
          <Button size="sm" onClick={onCreate}>
            <Plus className="size-4" aria-hidden />
            ساخت حرکت
          </Button>
        </div>
      ) : (
        <ul className="grid gap-3">
          {visible.map((campaign) => {
            const status = STATUS_LABEL[campaign.status] ?? STATUS_FALLBACK;
            const busy = busyId === campaign.id;
            return (
              <li
                key={campaign.id}
                className="rounded-panel border border-line bg-surface p-4 shadow-e1 transition-shadow hover:shadow-e2"
              >
                <div className="flex flex-wrap items-start gap-4">
                  <div className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-2xl bg-brand-tint text-brand">
                    {campaign.cover_image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element -- نشانی تصویر از مدیر می‌آید
                      <img
                        src={campaign.cover_image_url}
                        alt=""
                        className="size-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <CategoryIcon
                        name={campaign.category?.slug ?? "hand-heart"}
                        className="size-5"
                      />
                    )}
                  </div>

                  <div className="min-w-48 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-[0.95rem] font-bold text-ink">{campaign.title}</h3>
                      <Badge tone={status.tone}>{status.label}</Badge>
                      {campaign.is_featured ? <Badge tone="gold">ویژه</Badge> : null}
                      {campaign.urgency_level !== "normal" ? (
                        <Badge tone="danger">
                          {campaign.urgency_level === "emergency" ? "اضطراری" : "فوری"}
                        </Badge>
                      ) : null}
                    </div>
                    <p className="mt-1 text-[0.75rem] text-muted">
                      {campaign.category?.title ?? "بدون دسته"}
                      {campaign.province ? ` · ${campaign.province}` : ""}
                      {campaign.city ? ` · ${campaign.city}` : ""}
                      {campaign.created_at_jalali
                        ? ` · ${formatJalali(campaign.created_at_jalali)}`
                        : ""}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.74rem] text-ink-soft">
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="size-3.5 text-muted" aria-hidden />
                        {formatInt(campaign.supporter_count)} مشارکت‌کننده
                      </span>
                      <span>
                        {formatInt(campaign.funded_shares)} از {formatInt(campaign.total_shares)}{" "}
                        سهم
                      </span>
                      <span className="font-semibold text-accent">
                        {formatPercent(campaign.progress_percent)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarClock className="size-3.5 text-muted" aria-hidden />
                        {campaign.ends_at_jalali
                          ? formatJalali(campaign.ends_at_jalali)
                          : "بی‌مهلت"}
                      </span>
                    </div>
                    <Progress
                      value={campaign.progress_percent}
                      className="mt-2.5"
                      label={`پیشرفت ${campaign.title}`}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {campaign.status === "active" ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={busy}
                        onClick={() => onStatusChange(campaign, "paused")}
                      >
                        <Pause className="size-3.5" aria-hidden />
                        توقف
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={busy}
                        onClick={() => onStatusChange(campaign, "active")}
                      >
                        <Play className="size-3.5" aria-hidden />
                        فعال‌سازی
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busy}
                      onClick={() => onEdit(campaign)}
                    >
                      <Pencil className="size-3.5" aria-hidden />
                      ویرایش
                    </Button>
                    {campaign.status === "active" ? (
                      <ButtonLink
                        href="/campaigns"
                        target="_blank"
                        rel="noreferrer"
                        variant="ghost"
                        size="sm"
                      >
                        <Eye className="size-3.5" aria-hidden />
                        نمایش
                      </ButtonLink>
                    ) : null}
                    {busy ? (
                      <Loader2 className="size-4 animate-spin text-muted" aria-hidden />
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
