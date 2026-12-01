"use client";

import { Check, Loader2, LogOut, Plus, ShieldCheck, ShieldQuestion } from "lucide-react";
import { useState } from "react";

import { CategoryIcon } from "@/components/ui/category-icon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import type { AdminBenefactor, AdminCategory, SessionResponse } from "@/lib/admin/client";
import { PROVINCES } from "@/lib/campaigns/filters";

import { Alert, Field, FormRow, TextInput } from "./field";

const ICON_CHOICES = [
  { value: "back-to-school", label: "کلاه فارغ‌التحصیلی (بازگشت به تحصیل)" },
  { value: "award", label: "نشان (نخبگان)" },
  { value: "briefcase", label: "کیف کار (اشتغال)" },
  { value: "stethoscope", label: "گوشی پزشکی (درمان)" },
  { value: "sports-hall", label: "دمبل (ورزش)" },
  { value: "school-building", label: "ساختمان مدرسه" },
  { value: "mosque", label: "مسجد" },
  { value: "heart-pulse", label: "ضربان قلب (سلامت)" },
  { value: "hand-heart", label: "دست و قلب (نیکوکاری)" },
  { value: "book-open", label: "کتاب باز (آموزش)" },
  { value: "utensils", label: "غذا" },
  { value: "home", label: "خانه (مسکن)" },
  { value: "users", label: "گروه مردم" },
  { value: "droplet", label: "قطره (آب)" },
];

function PanelsCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-panel border border-line bg-surface p-5 shadow-e1 sm:p-6">
      <header className="mb-4">
        <h2 className="text-sm font-black text-ink">{title}</h2>
        {description ? (
          <p className="mt-1 text-[0.76rem] leading-6 text-muted">{description}</p>
        ) : null}
      </header>
      {children}
    </section>
  );
}

function slugify(title: string): string {
  return title
    .trim()
    .replace(/[«»"'’،؛:,.!؟?()[\]{}|\\/]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}

export function CategoryPanel({
  categories,
  onCreated,
}: {
  categories: AdminCategory[];
  onCreated: () => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [icon, setIcon] = useState("hand-heart");
  const [order, setOrder] = useState("100");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/gateway/admin/campaign-categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          slug: (slug || slugify(title)).trim(),
          icon_name: icon,
          display_order: Number(order) || 100,
        }),
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(payload.error ?? "ثبت دسته‌بندی ناموفق بود.");
      }
      setTitle("");
      setSlug("");
      setOrder("100");
      await onCreated();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "ثبت دسته‌بندی ناموفق بود.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <PanelsCard
        title={`دسته‌بندی‌های موجود (${categories.length})`}
        description="دسته‌بندی پیدا نشد؟ از فرم روبه‌رو اضافه کنید. ترتیب نمایش در صفحهٔ حرکت‌ها و فیلترها اثر دارد."
      >
        <ul className="grid gap-2">
          {categories.map((category) => (
            <li
              key={category.id}
              className="flex items-center gap-3 rounded-2xl border border-line bg-paper-2 px-3 py-2.5"
            >
              <span className="grid size-9 place-items-center rounded-xl bg-brand-tint text-brand">
                <CategoryIcon name={category.icon_name} className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.85rem] font-semibold text-ink">
                  {category.title}
                </span>
                <span className="block truncate font-mono text-[0.7rem] text-muted" dir="ltr">
                  {category.slug}
                </span>
              </span>
              <Badge tone="neutral">{category.display_order}</Badge>
            </li>
          ))}
          {categories.length === 0 ? (
            <li className="rounded-2xl border border-dashed border-line-strong px-4 py-8 text-center text-[0.8rem] text-muted">
              هنوز دسته‌بندی‌ای ثبت نشده است.
            </li>
          ) : null}
        </ul>
      </PanelsCard>

      <PanelsCard title="دسته‌بندی تازه" description="نامک باید یکتا و بدون فاصله باشد.">
        <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
          <Field label="عنوان" required>
            <TextInput
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                if (!slug) setSlug(slugify(event.target.value));
              }}
              placeholder="مثلاً: آزادی زندانیان جرایم غیرعمد"
              required
            />
          </Field>
          <Field label="نامک" required hint="حروف فارسی هم مجاز است.">
            <TextInput
              value={slug}
              onChange={(event) => setSlug(event.target.value)}
              dir="ltr"
              className="text-start font-mono text-[0.8rem]"
              required
            />
          </Field>
          <div className="flex flex-col gap-2">
            <span className="text-[0.82rem] font-semibold text-ink-soft">آیکون</span>
            <Select
              label="آیکون"
              value={icon}
              onChange={setIcon}
              options={ICON_CHOICES}
              searchable
            />
          </div>
          <Field label="ترتیب نمایش" hint="عدد کوچک‌تر، جلوتر.">
            <TextInput
              value={order}
              onChange={(event) => setOrder(event.target.value)}
              inputMode="numeric"
              dir="ltr"
              className="text-start"
            />
          </Field>
          {error ? <Alert>{error}</Alert> : null}
          <Button type="submit" disabled={busy || title.trim().length < 2}>
            {busy ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Plus className="size-4" aria-hidden />
            )}
            ثبت دسته‌بندی
          </Button>
        </form>
      </PanelsCard>
    </div>
  );
}

export function BenefactorPanel({
  benefactors,
  onCreated,
}: {
  benefactors: AdminBenefactor[];
  onCreated: () => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [province, setProvince] = useState("");
  const [city, setCity] = useState("");
  const [logo, setLogo] = useState("");
  const [bio, setBio] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/gateway/admin/benefactors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          slug: (slug || slugify(name)).trim(),
          province,
          city: city.trim(),
          logo_url: logo.trim(),
          short_bio: bio.trim(),
          contact_phone: phone.trim(),
        }),
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(payload.error ?? "ثبت حامی ناموفق بود.");
      }
      setName("");
      setSlug("");
      setCity("");
      setLogo("");
      setBio("");
      setPhone("");
      await onCreated();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "ثبت حامی ناموفق بود.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <PanelsCard
        title={`حامیان ثبت‌شده (${benefactors.length})`}
        description="هر حرکت باید یک حامی داشته باشد؛ حامی، نهاد مسئول اجرا و گزارش‌دهی است."
      >
        <ul className="grid gap-2">
          {benefactors.map((benefactor) => (
            <li
              key={benefactor.id}
              className="flex items-center gap-3 rounded-2xl border border-line bg-paper-2 px-3 py-2.5"
            >
              <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-xl bg-brand-tint text-[0.7rem] font-black text-brand">
                {benefactor.logo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element -- نشانی لوگو از مدیر می‌آید
                  <img src={benefactor.logo_url} alt="" className="size-full object-contain" />
                ) : (
                  benefactor.name.slice(0, 2)
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.85rem] font-semibold text-ink">
                  {benefactor.name}
                </span>
                <span className="block truncate text-[0.7rem] text-muted">
                  {[benefactor.province, benefactor.city].filter(Boolean).join(" · ") || "—"}
                </span>
              </span>
              {benefactor.is_active ? (
                <Badge tone="success">فعال</Badge>
              ) : (
                <Badge tone="neutral">غیرفعال</Badge>
              )}
            </li>
          ))}
          {benefactors.length === 0 ? (
            <li className="rounded-2xl border border-dashed border-line-strong px-4 py-8 text-center text-[0.8rem] text-muted">
              هنوز حامی‌ای ثبت نشده است؛ بدون حامی نمی‌توان حرکت ساخت.
            </li>
          ) : null}
        </ul>
      </PanelsCard>

      <PanelsCard
        title="حامی تازه"
        description="حداقل نام و نامک لازم است؛ بقیه را بعداً کامل کنید."
      >
        <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
          <FormRow>
            <Field label="نام حامی" required>
              <TextInput
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  if (!slug) setSlug(slugify(event.target.value));
                }}
                placeholder="مثلاً: بنیاد علوی — دفتر فارس"
                required
              />
            </Field>
            <Field label="نامک" required>
              <TextInput
                value={slug}
                onChange={(event) => setSlug(event.target.value)}
                dir="ltr"
                className="text-start font-mono text-[0.8rem]"
                required
              />
            </Field>
          </FormRow>
          <FormRow>
            <div className="flex flex-col gap-2">
              <span className="text-[0.82rem] font-semibold text-ink-soft">استان</span>
              <Select
                label="استان"
                value={province}
                onChange={setProvince}
                options={PROVINCES.map((item) => ({ value: item, label: item }))}
                searchable
                allLabel="انتخاب کنید"
              />
            </div>
            <Field label="شهر">
              <TextInput value={city} onChange={(event) => setCity(event.target.value)} />
            </Field>
          </FormRow>
          <Field label="نشانی لوگو" hint="نشانی https تصویر مربعی یا افقی با پس‌زمینهٔ روشن.">
            <TextInput
              value={logo}
              onChange={(event) => setLogo(event.target.value)}
              dir="ltr"
              className="text-start font-mono text-[0.78rem]"
            />
          </Field>
          <Field label="معرفی کوتاه">
            <TextInput
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              maxLength={320}
            />
          </Field>
          <Field label="تلفن تماس">
            <TextInput
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              dir="ltr"
              className="text-start"
              inputMode="tel"
            />
          </Field>
          {error ? <Alert>{error}</Alert> : null}
          <Button type="submit" disabled={busy || name.trim().length < 2}>
            {busy ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Plus className="size-4" aria-hidden />
            )}
            ثبت حامی
          </Button>
        </form>
      </PanelsCard>
    </div>
  );
}

export function AccountPanel({
  session,
  onLogout,
  onReverify,
}: {
  session: SessionResponse;
  onLogout: () => void;
  onReverify: () => void;
}) {
  const verified = session.mfa?.session_verified ?? false;
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <PanelsCard title="حساب مدیر" description="این حساب به همهٔ امکانات مدیریتی دسترسی دارد.">
        <dl className="grid gap-3 text-[0.82rem]">
          {[
            { label: "نام", value: session.user?.display_name || "—" },
            { label: "موبایل", value: session.user?.phone ?? "—", ltr: true },
            { label: "نقش", value: session.user?.role ?? "—", ltr: true },
          ].map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-3 border-b border-line pb-2"
            >
              <dt className="text-muted">{row.label}</dt>
              <dd
                className={row.ltr ? "font-mono text-ink" : "font-semibold text-ink"}
                dir={row.ltr ? "ltr" : undefined}
              >
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
        <Button variant="secondary" className="mt-5 w-full" onClick={onLogout}>
          <LogOut className="size-4" aria-hidden />
          خروج از پنل
        </Button>
      </PanelsCard>

      <PanelsCard
        title="ورود دومرحله‌ای"
        description="برای امنیت، هر نشست مدیریتی باید با کد Authenticator تأیید شود."
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-paper-2 px-4 py-3">
            <span className={verified ? "text-success" : "text-gold"}>
              {verified ? (
                <ShieldCheck className="size-5" />
              ) : (
                <ShieldQuestion className="size-5" />
              )}
            </span>
            <div className="text-[0.8rem]">
              <p className="font-semibold text-ink">
                {verified ? "این نشست تأیید شده است" : "این نشست هنوز تأیید نشده"}
              </p>
              <p className="mt-0.5 text-muted">
                {session.mfa?.enrolled
                  ? `${session.mfa.remaining_recovery_codes} کد بازیابی باقی مانده است.`
                  : "دستگاه Authenticator ثبت نشده است."}
              </p>
            </div>
          </div>
          <Button variant="secondary" onClick={onReverify}>
            <Check className="size-4" aria-hidden />
            تأیید دوبارهٔ نشست با کد
          </Button>
        </div>
      </PanelsCard>
    </div>
  );
}
