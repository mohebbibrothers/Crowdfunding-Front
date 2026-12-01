"use client";

import { ImageIcon, Loader2, Save, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";

import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import type { AdminBenefactor, AdminCampaign, AdminCategory } from "@/lib/admin/client";
import { PROVINCES } from "@/lib/campaigns/filters";
import { formatInt } from "@/lib/format/numbers";
import { formatToman } from "@/lib/format/money";
import { cn } from "@/lib/utils/cn";

import { Alert, Field, FormRow, TextArea, TextInput, Toggle } from "./field";

const STATUS_OPTIONS = [
  { value: "active", label: "فعال (روی سایت دیده می‌شود)" },
  { value: "draft", label: "پیش‌نویس (منتشر نشده)" },
  { value: "paused", label: "متوقف موقت" },
  { value: "completed", label: "تکمیل‌شده" },
  { value: "executing", label: "در حال اجرا" },
  { value: "fulfilled", label: "به انجام رسیده" },
  { value: "cancelled", label: "لغو شده" },
] as const;

const URGENCY_OPTIONS = [
  { value: "normal", label: "عادی" },
  { value: "urgent", label: "فوری" },
  { value: "emergency", label: "اضطراری" },
] as const;

type Status = (typeof STATUS_OPTIONS)[number]["value"];
type Urgency = (typeof URGENCY_OPTIONS)[number]["value"];

interface Draft {
  title: string;
  slug: string;
  category_id: string;
  benefactor_id: string;
  subtitle: string;
  why_and_what: string;
  cover_image_url: string;
  province: string;
  city: string;
  total_shares: string;
  share_price_toman: string;
  min_shares_per_order: string;
  max_shares_per_order: string;
  status: Status;
  urgency_level: Urgency;
  is_featured: boolean;
  allow_anonymous: boolean;
  allow_dedication: boolean;
  ends_at: string;
}

const EMPTY: Draft = {
  title: "",
  slug: "",
  category_id: "",
  benefactor_id: "",
  subtitle: "",
  why_and_what: "",
  cover_image_url: "",
  province: "",
  city: "",
  total_shares: "",
  share_price_toman: "",
  min_shares_per_order: "1",
  max_shares_per_order: "0",
  status: "active",
  urgency_level: "normal",
  is_featured: false,
  allow_anonymous: true,
  allow_dedication: true,
  ends_at: "",
};

/** نامکِ پیشنهادی از عنوان؛ حروف فارسی مجازند (بک‌اند allow_unicode دارد). */
function suggestSlug(title: string): string {
  return title
    .trim()
    .replace(/[«»"'’،؛:,.!؟?()[\]{}|\\/]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120);
}

function toPersianDate(value: string): string {
  if (!value) return "";
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

export interface CampaignFormProps {
  categories: AdminCategory[];
  benefactors: AdminBenefactor[];
  editing?: AdminCampaign | null;
  onSubmit: (payload: Record<string, unknown>, id?: string) => Promise<void>;
  onCancel: () => void;
}

export function CampaignForm({
  categories,
  benefactors,
  editing,
  onSubmit,
  onCancel,
}: CampaignFormProps) {
  const [draft, setDraft] = useState<Draft>(() =>
    editing
      ? {
          ...EMPTY,
          title: editing.title,
          slug: editing.slug,
          category_id: editing.category?.id ?? "",
          benefactor_id: editing.benefactor?.id ?? "",
          subtitle: editing.subtitle ?? "",
          why_and_what: editing.why_and_what ?? "",
          cover_image_url: editing.cover_image_url,
          province: editing.province,
          city: editing.city,
          total_shares: String(editing.total_shares),
          share_price_toman: String(Math.round(editing.share_price_rial / 10)),
          min_shares_per_order: String(editing.min_shares_per_order ?? 1),
          max_shares_per_order: String(editing.max_shares_per_order ?? 0),
          status: (editing.status as Status) ?? "active",
          urgency_level: (editing.urgency_level as Urgency) ?? "normal",
          is_featured: editing.is_featured,
          allow_anonymous: editing.allow_anonymous ?? true,
          allow_dedication: editing.allow_dedication ?? true,
          ends_at: editing.ends_at ? editing.ends_at.slice(0, 10) : "",
        }
      : EMPTY,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [slugTouched, setSlugTouched] = useState(Boolean(editing));
  const [errors, setErrors] = useState<Record<string, string>>({});

  const patch = (values: Partial<Draft>) => setDraft((current) => ({ ...current, ...values }));

  const totals = useMemo(() => {
    const shares = Number(draft.total_shares.replace(/\D/g, "")) || 0;
    const price = Number(draft.share_price_toman.replace(/\D/g, "")) || 0;
    return { shares, price, target: shares * price };
  }, [draft.total_shares, draft.share_price_toman]);

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (draft.title.trim().length < 4) next.title = "عنوان باید دست‌کم ۴ کاراکتر باشد.";
    if (!/^[\p{L}\p{N}][\p{L}\p{N}-]{1,}$/u.test(draft.slug.trim()))
      next.slug = "نامک فقط حرف/رقم و خط تیره، بدون فاصله.";
    if (!draft.category_id) next.category_id = "دسته‌بندی را انتخاب کنید.";
    if (!draft.benefactor_id) next.benefactor_id = "حامی/خیریهٔ صاحب حرکت را انتخاب کنید.";
    if (totals.shares < 1) next.total_shares = "تعداد سهم باید دست‌کم ۱ باشد.";
    if (totals.price < 1000) next.share_price_toman = "قیمت هر سهم دست‌کم ۱٬۰۰۰ تومان.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setError(null);
    if (!validate()) return;
    setBusy(true);
    const payload: Record<string, unknown> = {
      title: draft.title.trim(),
      slug: draft.slug.trim(),
      category_id: draft.category_id || null,
      subtitle: draft.subtitle.trim(),
      why_and_what: draft.why_and_what.trim(),
      cover_image_url: draft.cover_image_url.trim(),
      province: draft.province,
      city: draft.city.trim(),
      total_shares: totals.shares,
      share_price_rial: totals.price * 10,
      min_shares_per_order: Number(draft.min_shares_per_order) || 1,
      max_shares_per_order: Number(draft.max_shares_per_order) || 0,
      status: draft.status,
      urgency_level: draft.urgency_level,
      is_featured: draft.is_featured,
      allow_anonymous: draft.allow_anonymous,
      allow_dedication: draft.allow_dedication,
      starts_at: null,
      ends_at: draft.ends_at ? `${draft.ends_at}T20:30:00+03:30` : null,
    };
    if (!editing) payload.benefactor_id = draft.benefactor_id;
    else if (draft.benefactor_id !== editing.benefactor?.id)
      payload.benefactor_id = draft.benefactor_id;

    try {
      await onSubmit(payload, editing?.id);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "ثبت حرکت ناموفق بود.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-6 pb-24" noValidate>
      <section className="grid gap-4 rounded-panel border border-line bg-surface p-5 shadow-e1 sm:p-6">
        <h2 className="text-sm font-black text-ink">۱. شناسنامهٔ حرکت</h2>
        <Field label="عنوان حرکت" required error={errors.title}>
          <TextInput
            name="title"
            value={draft.title}
            onChange={(event) => {
              const title = event.target.value;
              patch({ title, ...(slugTouched ? {} : { slug: suggestSlug(title) }) });
            }}
            placeholder="مثلاً: بازگشت ۲۰ دانش‌آموز ترک‌تحصیل به مدرسه"
            required
          />
        </Field>
        <FormRow>
          <Field
            label="نامک (آدرس حرکت)"
            required
            error={errors.slug}
            hint={
              draft.slug ? (
                <span className="font-mono text-[0.7rem]" dir="ltr">
                  /campaigns/{draft.slug}
                </span>
              ) : (
                "خودکار از عنوان ساخته می‌شود."
              )
            }
          >
            <TextInput
              name="slug"
              value={draft.slug}
              onChange={(event) => {
                setSlugTouched(true);
                patch({ slug: event.target.value });
              }}
              dir="ltr"
              className="text-start font-mono text-[0.82rem]"
              required
            />
          </Field>
          <div className="flex flex-col gap-2">
            <span className="text-[0.82rem] font-semibold text-ink-soft">
              دسته‌بندی
              <span aria-hidden className="ms-1 text-danger">
                *
              </span>
            </span>
            <Select
              label="دسته‌بندی"
              value={draft.category_id}
              onChange={(value) => patch({ category_id: value })}
              options={categories.map((category) => ({
                value: category.id,
                label: category.title,
              }))}
              searchable
              searchPlaceholder="جست‌وجوی دسته‌بندی…"
            />
            {errors.category_id ? (
              <span className="text-[0.75rem] font-medium text-danger">{errors.category_id}</span>
            ) : null}
          </div>
        </FormRow>
        <div className="flex flex-col gap-2">
          <span className="text-[0.82rem] font-semibold text-ink-soft">
            حامی / خیریهٔ صاحب حرکت
            <span aria-hidden className="ms-1 text-danger">
              *
            </span>
          </span>
          {benefactors.length ? (
            <Select
              label="حامی"
              value={draft.benefactor_id}
              onChange={(value) => patch({ benefactor_id: value })}
              options={benefactors.map((benefactor) => ({
                value: benefactor.id,
                label: benefactor.name,
                hint: [benefactor.province, benefactor.city].filter(Boolean).join(" · "),
              }))}
              searchable
            />
          ) : (
            <Alert tone="info">
              هنوز هیچ حامی‌ای ثبت نشده است. ابتدا از تب «حامیان» یک حامی بسازید، بعد حرکت را تعریف
              کنید.
            </Alert>
          )}
          {errors.benefactor_id ? (
            <span className="text-[0.75rem] font-medium text-danger">{errors.benefactor_id}</span>
          ) : null}
        </div>
        <Field label="زیرعنوان" hint="یک جملهٔ کوتاه که زیر عنوان کارت می‌آید.">
          <TextInput
            name="subtitle"
            value={draft.subtitle}
            onChange={(event) => patch({ subtitle: event.target.value })}
            placeholder="مثلاً: تأمین شهریه، کیف و کتاب برای یک سال تحصیلی"
            maxLength={320}
          />
        </Field>
        <Field label="چرا و چه چیزی" hint="روایت حرکت: مشکل چیست و سهم مردم چه کاری انجام می‌دهد.">
          <TextArea
            name="why_and_what"
            value={draft.why_and_what}
            onChange={(event) => patch({ why_and_what: event.target.value })}
            placeholder="این حرکت برای… آغاز شده است. با هر سهم…"
          />
        </Field>
      </section>

      <section className="grid gap-4 rounded-panel border border-line bg-surface p-5 shadow-e1 sm:p-6">
        <h2 className="text-sm font-black text-ink">۲. تصویر و محل</h2>
        <Field
          label="نشانی تصویر شاخص"
          hint="نشانی کامل تصویر (https). نسبت پیشنهادی ۱۶:۹ و عرض دست‌کم ۱۲۰۰ پیکسل."
        >
          <TextInput
            name="cover_image_url"
            value={draft.cover_image_url}
            onChange={(event) => patch({ cover_image_url: event.target.value })}
            dir="ltr"
            className="text-start font-mono text-[0.78rem]"
            placeholder="https://cdn.alavi-fars.ir/campaigns/…jpg"
          />
        </Field>
        <div className="flex items-center gap-4">
          <div className="grid aspect-video w-40 shrink-0 place-items-center overflow-hidden rounded-2xl border border-line bg-paper-2 text-muted">
            {draft.cover_image_url ? (
              // eslint-disable-next-line @next/next/no-img-element -- نشانی آزاد از مدیر است
              <img
                src={draft.cover_image_url}
                alt=""
                className="size-full object-cover"
                loading="lazy"
              />
            ) : (
              <ImageIcon className="size-6" aria-hidden />
            )}
          </div>
          <p className="text-[0.74rem] leading-6 text-muted">
            پیش‌نمایش کوچک تصویر. اگر تصویر بارگذاری نشد، نشانی را بررسی کنید؛ کارت حرکت روی سایت در
            این حالت پس‌زمینهٔ برند نشان می‌دهد.
          </p>
        </div>
        <FormRow>
          <div className="flex flex-col gap-2">
            <span className="text-[0.82rem] font-semibold text-ink-soft">استان</span>
            <Select
              label="استان"
              value={draft.province}
              onChange={(value) => patch({ province: value })}
              options={PROVINCES.map((province) => ({ value: province, label: province }))}
              searchable
              allLabel="انتخاب کنید"
            />
          </div>
          <Field label="شهر / روستا">
            <TextInput
              name="city"
              value={draft.city}
              onChange={(event) => patch({ city: event.target.value })}
              placeholder="مثلاً: قلعه‌گنج"
            />
          </Field>
        </FormRow>
      </section>

      <section className="grid gap-4 rounded-panel border border-line bg-surface p-5 shadow-e1 sm:p-6">
        <h2 className="text-sm font-black text-ink">۳. سهم‌بندی و هدف</h2>
        <FormRow>
          <Field label="تعداد کل سهم" required error={errors.total_shares}>
            <TextInput
              name="total_shares"
              value={draft.total_shares}
              onChange={(event) => patch({ total_shares: event.target.value })}
              inputMode="numeric"
              placeholder="۲۰۰۰"
              dir="ltr"
              className="text-start"
              required
            />
          </Field>
          <Field
            label="قیمت هر سهم (تومان)"
            required
            error={errors.share_price_toman}
            hint="کمینه ۱٬۰۰۰ تومان. معادل ریالی خودکار محاسبه می‌شود."
          >
            <TextInput
              name="share_price_toman"
              value={draft.share_price_toman}
              onChange={(event) => patch({ share_price_toman: event.target.value })}
              inputMode="numeric"
              placeholder="500000"
              dir="ltr"
              className="text-start"
              required
            />
          </Field>
        </FormRow>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-brand-tint px-4 py-3">
          <span className="flex items-center gap-2 text-[0.8rem] font-semibold text-ink">
            <Sparkles className="size-4 text-brand" aria-hidden />
            هدف مالی حرکت
          </span>
          <span className="text-[0.95rem] font-black text-accent">
            {totals.target > 0 ? formatToman(totals.target) : "—"}
          </span>
        </div>
        <FormRow>
          <Field label="کمینهٔ سهم در هر سفارش" hint="پیش‌فرض ۱">
            <TextInput
              name="min_shares_per_order"
              value={draft.min_shares_per_order}
              onChange={(event) => patch({ min_shares_per_order: event.target.value })}
              inputMode="numeric"
              dir="ltr"
              className="text-start"
            />
          </Field>
          <Field label="بیشینهٔ سهم در هر سفارش" hint="۰ یعنی بی‌سقف">
            <TextInput
              name="max_shares_per_order"
              value={draft.max_shares_per_order}
              onChange={(event) => patch({ max_shares_per_order: event.target.value })}
              inputMode="numeric"
              dir="ltr"
              className="text-start"
            />
          </Field>
        </FormRow>
        <FormRow>
          <div className="flex flex-col gap-2">
            <span className="text-[0.82rem] font-semibold text-ink-soft">وضعیت انتشار</span>
            <Select
              label="وضعیت"
              value={draft.status}
              onChange={(value) => patch({ status: value as Status })}
              options={STATUS_OPTIONS.map((option) => ({ ...option }))}
            />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-[0.82rem] font-semibold text-ink-soft">فوریت</span>
            <Select
              label="فوریت"
              value={draft.urgency_level}
              onChange={(value) => patch({ urgency_level: value as Urgency })}
              options={URGENCY_OPTIONS.map((option) => ({ ...option }))}
            />
          </div>
        </FormRow>
        <Field
          label="مهلت پایانی"
          hint={toPersianDate(draft.ends_at) || "خالی بگذارید تا بی‌مهلت باشد."}
        >
          <TextInput
            name="ends_at"
            type="date"
            value={draft.ends_at}
            onChange={(event) => patch({ ends_at: event.target.value })}
            dir="ltr"
            className="text-start"
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-3">
          <Toggle
            label="حرکت ویژه"
            hint="در بخش ویژهٔ صفحهٔ اصلی"
            checked={draft.is_featured}
            onChange={(value) => patch({ is_featured: value })}
          />
          <Toggle
            label="سهم ناشناس"
            hint="اجازهٔ مشارکت بی‌نام"
            checked={draft.allow_anonymous}
            onChange={(value) => patch({ allow_anonymous: value })}
          />
          <Toggle
            label="سهم هدیه"
            hint="اهدای سهم به نام دیگری"
            checked={draft.allow_dedication}
            onChange={(value) => patch({ allow_dedication: value })}
          />
        </div>
      </section>

      {error ? <Alert>{error}</Alert> : null}

      <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-panel border border-line bg-surface/95 p-3 shadow-e3 backdrop-blur">
        <p className="px-2 text-[0.75rem] text-muted">
          {totals.shares > 0 && totals.price > 0
            ? `${formatInt(totals.shares)} سهم × ${formatToman(totals.price)}`
            : "سهم‌بندی را کامل کنید تا هدف محاسبه شود."}
        </p>
        <div className="flex items-center gap-2">
          <Button type="button" variant="ghost" onClick={onCancel} disabled={busy}>
            انصراف
          </Button>
          <Button type="submit" disabled={busy} className={cn(busy && "opacity-90")}>
            {busy ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Save className="size-4" aria-hidden />
            )}
            {editing ? "ذخیرهٔ تغییرات" : "ساخت حرکت"}
          </Button>
        </div>
      </div>
    </form>
  );
}
