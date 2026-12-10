import {
  ArrowLeft,
  BadgeCheck,
  CalendarClock,
  Compass,
  MapPin,
  ServerCrash,
  Sparkles,
  Ticket,
} from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";

import { CampaignHero } from "@/components/campaign-detail/campaign-hero";
import { ImpactTimeline } from "@/components/campaign-detail/impact-timeline";
import { PurchaseSurface } from "@/components/campaign-detail/purchase-surface";
import { SectionNav } from "@/components/campaign-detail/section-nav";
import { SupportersPanel } from "@/components/campaign-detail/supporters-panel";
import { TransparencyPanel } from "@/components/campaign-detail/transparency-panel";
import { CampaignCard } from "@/components/home/campaign-card";
import { Reveal } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/ui/button";
import { CategoryIcon } from "@/components/ui/category-icon";
import {
  getCampaign,
  getCampaignTransparency,
  getPlatform,
  listCampaigns,
  listCampaignSupporters,
} from "@/lib/api/public";
import type { CampaignDetail } from "@/lib/api/schemas";
import { env } from "@/lib/config/env";
import { site } from "@/lib/config/site";
import { formatJalali } from "@/lib/format/date";
import { formatInt } from "@/lib/format/numbers";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ ref?: string | string[] }>;
};

/**
 * کد سفیر از پیوندکِ دعوت (`/campaigns/<slug>?ref=<code>`).
 *
 * عمداً `v1_short_links_resolve` را این‌جا صدا نمی‌زنیم: آن مسیر هر بار یک
 * «کلیک سفیر» ثبت می‌کند و فراخوانی‌اش در رندر صفحه، آمار سفیر را باد می‌کند.
 * کد را همان‌طور که هست به مرحلهٔ پرداخت می‌دهیم؛ اعتبارسنجی و ثبتِ نهایی
 * کارِ سرور است.
 */
function readAmbassadorCode(raw: string | string[] | undefined): string | null {
  const value = (Array.isArray(raw) ? raw[0] : raw)?.trim() ?? "";
  return /^[A-Za-z0-9_-]{3,32}$/.test(value) ? value : null;
}

const STATUS_LABEL: Record<string, string> = {
  draft: "پیش‌نویس",
  active: "در حال جذب مشارکت",
  paused: "متوقف موقت",
  completed: "تکمیل ظرفیت",
  executing: "در حال اجرای میدانی",
  fulfilled: "اجرا و گزارش نهایی شد",
  cancelled: "لغو شده",
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { campaign } = await getCampaign(slug);
  if (!campaign) {
    /*
     * اگر حرکت وجود نداشته باشد، متادیتا هم نباید ایندکس شود. خودِ Next هنگام
     * `notFound()` یک `<meta name="robots" content="noindex">` هم تزریق می‌کند؛
     * این‌جا برای اطمینان، عنوان و توضیح مناسب همان حالت را می‌دهیم.
     */
    return { title: "حرکت پیدا نشد", robots: { index: false, follow: true } };
  }

  const description =
    (campaign.subtitle || campaign.why_and_what || "").replace(/\s+/g, " ").trim().slice(0, 180) ||
    `مشارکت سهم‌محور در حرکت «${campaign.title}» از ${campaign.benefactor.name}.`;
  const images = campaign.cover_image_url
    ? [{ url: campaign.cover_image_url, alt: campaign.title }]
    : [{ url: "/og.png", width: 1200, height: 630, alt: `${site.name} — ${campaign.title}` }];

  return {
    title: campaign.title,
    description,
    alternates: { canonical: `/campaigns/${campaign.slug}` },
    openGraph: {
      type: "article",
      locale: site.locale,
      siteName: site.name,
      title: campaign.title,
      description,
      url: `${env.siteUrl}/campaigns/${campaign.slug}`,
      images,
    },
    twitter: { card: "summary_large_image", title: campaign.title, description, images },
    other: {
      "campaign:status": STATUS_LABEL[campaign.status] ?? campaign.status,
      "campaign:progress": `${Math.round(campaign.progress_percent)}%`,
    },
  };
}

export default async function CampaignDetailPage({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const ambassadorCode = readAmbassadorCode(query.ref);

  const [{ campaign, ok, status }, platform] = await Promise.all([
    getCampaign(slug),
    getPlatform(),
  ]);
  if (!campaign) {
    if (status === 404) notFound();
    // یعنی سرویس در دسترس نیست یا پاسخ قرارداد را نمی‌خواند — این «حذف» نیست.
    return <UnavailableState usable={ok} />;
  }

  const shareUrl = `${env.siteUrl}/campaigns/${campaign.slug}`;
  const { features } = platform;

  const sections = [
    { id: "story", label: "داستان حرکت" },
    ...(features.impact_updates ? [{ id: "reports", label: "گزارش میدانی" }] : []),
    { id: "transparency", label: "شفافیت مالی" },
    { id: "supporters", label: "حامیان" },
    { id: "charity", label: "خیریهٔ مجری" },
  ];

  return (
    <>
      <CampaignHero
        campaign={campaign}
        transparency={null}
        matchingEnabled={features.matching_grants}
        invitedBy={ambassadorCode}
      />

      <div className="shell pt-6 pb-[5.5rem] lg:pb-16">
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-10">
          {/* ── ستون محتوا ─────────────────────────────────────────────── */}
          <div className="min-w-0">
            <SectionNav sections={sections} />

            <section id="story" className="scroll-mt-32">
              <h2 className="display-3 text-ink">داستان این حرکت</h2>
              <p className="text-justify-fa mt-3 text-[0.92rem] leading-8 whitespace-pre-line text-ink-soft">
                {campaign.why_and_what ||
                  "خیریهٔ مجری هنوز توضیح تکمیلی برای این حرکت منتشر نکرده است؛ جزئیات اجرا در گزارش‌های میدانی به‌روز می‌شود."}
              </p>

              <dl className="mt-5 grid gap-2.5 sm:grid-cols-2">
                <MetaRow
                  icon={<MapPin className="size-3.5" aria-hidden />}
                  label="محل اجرا"
                  value={`${campaign.province}${campaign.city ? `، ${campaign.city}` : ""}`}
                />
                <MetaRow
                  icon={<Sparkles className="size-3.5" aria-hidden />}
                  label="حداقل و حداکثر سهم در هر سفارش"
                  value={`${formatInt(Math.max(1, campaign.min_shares_per_order))} تا ${
                    campaign.max_shares_per_order > 0
                      ? formatInt(campaign.max_shares_per_order)
                      : "بی‌نهایت"
                  } سهم`}
                />
                <MetaRow
                  icon={<CalendarClock className="size-3.5" aria-hidden />}
                  label="مهلت مشارکت"
                  value={
                    campaign.ends_at_jalali
                      ? formatJalali(campaign.ends_at_jalali)
                      : "بدون مهلت اعلام‌شده"
                  }
                />
                <MetaRow
                  icon={<Ticket className="size-3.5" aria-hidden />}
                  label="کد کوتاه حرکت"
                  value={campaign.short_code || "—"}
                  ltr
                />
              </dl>
            </section>

            {features.impact_updates ? (
              <section id="reports" className="mt-10 scroll-mt-32">
                <div className="mb-3 flex items-baseline justify-between gap-3">
                  <h2 className="display-3 text-ink">گزارش‌های میدانی</h2>
                  <span className="num text-[0.72rem] text-muted">
                    {formatInt(campaign.impact_updates.length)} گزارش
                  </span>
                </div>
                <ImpactTimeline updates={campaign.impact_updates} />
              </section>
            ) : null}

            {/* دادهٔ مالی و حامیان: از سرور جریان می‌گیرد تا اسکلت صفحه فوراً بیاید */}
            <Suspense fallback={<FinancialsSkeleton />}>
              <FinancialsSection campaign={campaign} features={features} />
            </Suspense>

            <section id="charity" className="mt-10 scroll-mt-32">
              <h2 className="display-3 text-ink">خیریهٔ مجری</h2>
              <div className="card mt-3.5 flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                <span
                  aria-hidden
                  className="mx-auto grid size-14 shrink-0 place-items-center overflow-hidden rounded-2xl bg-brand-tint text-[1.2rem] font-black text-accent lg:mx-0"
                >
                  {campaign.benefactor.logo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={campaign.benefactor.logo_url}
                      alt=""
                      className="size-full object-cover"
                    />
                  ) : (
                    campaign.benefactor.name.trim().charAt(0) || "خ"
                  )}
                </span>
                <div className="min-w-0 flex-1 text-center lg:text-start">
                  <p className="flex items-center justify-center gap-1.5 text-[0.95rem] font-bold text-ink lg:justify-start">
                    <span className="min-w-0 text-balance lg:truncate">
                      {campaign.benefactor.name}
                    </span>
                    {campaign.benefactor.is_verified ? (
                      <BadgeCheck
                        className="size-4 shrink-0 text-accent"
                        aria-label="خیریهٔ تأییدشده"
                      />
                    ) : null}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[0.74rem] text-muted lg:justify-start">
                    <span className="inline-flex items-center gap-1">
                      <CategoryIcon
                        name={campaign.category?.icon_name ?? ""}
                        className="size-3.5"
                      />
                      {campaign.category?.title ?? "بدون موضوع"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="size-3.5" aria-hidden />
                      {campaign.province}
                    </span>
                    <span className="num">
                      {formatInt(campaign.supporter_count)} حامی در این حرکت
                    </span>
                  </p>
                </div>
                <ButtonLink
                  href={`/campaigns?q=${encodeURIComponent(campaign.benefactor.name)}`}
                  variant="secondary"
                  size="sm"
                  className="shrink-0 self-center lg:self-auto"
                >
                  حرکت‌های این خیریه
                  <ArrowLeft className="size-3.5" aria-hidden />
                </ButtonLink>
              </div>
            </section>
          </div>

          {/* ── ستون مشارکت ─────────────────────────────────────────────── */}
          {/* self-stretch لازم است: بدون آن ارتفاع ستون به اندازهٔ محتوا می‌شود و
              sticky هیچ فضایی برای چسبیدن ندارد. */}
          <aside className="min-w-0 lg:self-stretch">
            <PurchaseSurface
              campaign={campaign}
              shareUrl={shareUrl}
              expressEnabled={features.express_one_step_checkout}
              spiritualEnabled={features.spiritual_dedications}
              anonymousEnabled={features.anonymous_and_live_feed}
              holdTtlMinutes={platform.shareHoldTtlMinutes}
              matchingEnabled={features.matching_grants}
              ambassadorCode={ambassadorCode}
            />
          </aside>
        </div>

        <Suspense fallback={null}>
          <SimilarCampaigns campaign={campaign} />
        </Suspense>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 rounded-card border border-dashed border-line-strong bg-surface-2/60 p-6 text-center sm:flex-row sm:items-center lg:items-start lg:text-start">
          <p className="text-[0.86rem] leading-7 text-muted">
            این حرکت را باور داری و می‌خواهی بیشتر کمک کنی؟ حرکت‌های فوری همیشه در صفِ مشارکت‌اند.
          </p>
          <div className="flex shrink-0 flex-wrap justify-center gap-2">
            <ButtonLink href="/campaigns?urgency=emergency" size="md">
              حرکت‌های فوری
              <Compass className="size-4" aria-hidden />
            </ButtonLink>
            <ButtonLink href="/campaigns" variant="secondary" size="md">
              همهٔ حرکت‌ها
            </ButtonLink>
          </div>
        </div>
      </div>

      <JsonLd campaign={campaign} shareUrl={shareUrl} />
    </>
  );
}

/**
 * بخش مالی + حامیان، در مرزِ Suspense.
 *
 * چرا جدا: این دو، تنها بخش‌هایی هستند که به دو درخواست دیگر نیاز دارند. با
 * جدا کردنشان، بالای صفحه (سرصفحه، داستان، کارت مشارکت) بدون انتظار برای این
 * درخواست‌ها رندر و ارسال می‌شود و در ضمن وضعیت HTTP ۴۰۴ پیش از شروع استریم
 * قطعی می‌شود (بدون این تفکیک، اسکلتِ مسیر باعث می‌شد پاسخِ «پیدا نشد» با
 * کد ۲۰۰ برگردد).
 */
async function FinancialsSection({
  campaign,
  features,
}: {
  campaign: CampaignDetail;
  features: { merkle_transparency: boolean; external_offline_funding: boolean };
}) {
  const [transparency, supporters] = await Promise.all([
    getCampaignTransparency(campaign.slug),
    listCampaignSupporters(campaign.slug),
  ]);

  return (
    <>
      <section id="transparency" className="mt-10 scroll-mt-32">
        <h2 className="display-3 text-ink">شفافیت مالی</h2>
        <p className="mt-2 text-[0.82rem] leading-7 text-muted">
          هر ریال از این حرکت، مسیر مشخصی دارد: از درگاه بانکی تا حساب خیریهٔ مجری.
        </p>
        <div className="mt-3.5">
          <TransparencyPanel
            campaign={campaign}
            transparency={transparency.transparency}
            merkleEnabled={features.merkle_transparency}
            externalEnabled={features.external_offline_funding}
          />
        </div>
      </section>

      <section id="supporters" className="mt-10 scroll-mt-32">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="display-3 text-ink">حامیان این حرکت</h2>
          <span className="num text-[0.72rem] text-muted">
            {formatInt(campaign.supporter_count)} همراه
          </span>
        </div>
        <SupportersPanel
          supporters={supporters.items}
          totalCount={campaign.supporter_count}
          campaignTitle={campaign.title}
        />
      </section>
    </>
  );
}

/** اسکلتِ بخش مالی — هم‌اندازهٔ محتوای نهایی تا هنگام رسیدن داده‌ها پرش نباشد. */
function FinancialsSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">در حال بارگذاری شفافیت مالی و حامیان…</span>
      <div className="mt-10 space-y-3">
        <div className="h-7 w-40 animate-pulse rounded-pill bg-surface-2" />
        <div className="h-3 w-3/4 animate-pulse rounded-pill bg-surface-2" />
        <div className="mt-3 h-52 animate-pulse rounded-card bg-surface-2" />
        <div className="h-28 animate-pulse rounded-card bg-surface-2" />
      </div>
      <div className="mt-10 space-y-3">
        <div className="h-7 w-32 animate-pulse rounded-pill bg-surface-2" />
        <div className="h-40 animate-pulse rounded-card bg-surface-2" />
      </div>
    </div>
  );
}

/** حرکت‌های هم‌موضوع — پایین صفحه، پس نیازی به اسکلت ندارد. */
async function SimilarCampaigns({ campaign }: { campaign: CampaignDetail }) {
  if (!campaign.category) return null;
  const similar = await listCampaigns({ category: campaign.category.slug, status: "active" });
  const items = similar.items.filter((item) => item.id !== campaign.id).slice(0, 3);
  if (!items.length) return null;

  return (
    <section className="mt-14">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow mb-1.5">
            <span aria-hidden className="h-px w-5 bg-gold" />
            همان موضوع، همان مسیر
          </p>
          <h2 className="display-3 text-ink">حرکت‌های مشابه</h2>
        </div>
        <ButtonLink
          href={`/campaigns?category=${campaign.category.slug}`}
          variant="ghost"
          size="sm"
        >
          همهٔ حرکت‌های این موضوع
          <ArrowLeft className="size-3.5" aria-hidden />
        </ButtonLink>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((item, index) => (
          <Reveal key={item.id} variant="up" delay={index * 70} className="h-full min-w-0">
            <CampaignCard campaign={item} />
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function MetaRow({
  icon,
  label,
  value,
  ltr = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  ltr?: boolean;
}) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-line bg-surface px-3 py-2.5">
      <span className="text-muted">{icon}</span>
      <div className="min-w-0">
        <dt className="text-[0.68rem] text-muted">{label}</dt>
        <dd
          className={
            ltr
              ? "code-latin mt-0.5 truncate text-[0.8rem] font-bold text-ink"
              : "num mt-0.5 truncate text-[0.8rem] font-bold text-ink"
          }
        >
          {value}
        </dd>
      </div>
    </div>
  );
}

function UnavailableState({ usable }: { usable: boolean }) {
  return (
    <section className="shell flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-gold-tint text-gold-ink">
        <ServerCrash className="size-7" aria-hidden />
      </span>
      <h1 className="display-3 mt-5 text-ink">
        {usable ? "این حرکت در دسترس نیست" : "ارتباط با سرور برقرار نشد"}
      </h1>
      <p className="mt-2 max-w-md text-[0.86rem] leading-7 text-muted">
        فهرست حرکت‌ها همین حالا در دسترس نیست. چند لحظه بعد دوباره سر بزن — اطلاعات حرکتی از دست
        نرفته.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <ButtonLink href="/campaigns" size="md">
          بازگشت به فهرست
          <ArrowLeft className="size-4" aria-hidden />
        </ButtonLink>
        <ButtonLink href="/" variant="secondary" size="md">
          صفحهٔ اصلی
        </ButtonLink>
      </div>
    </section>
  );
}

function JsonLd({ campaign, shareUrl }: { campaign: CampaignDetail; shareUrl: string }) {
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "DonateAction",
        "@id": `${shareUrl}#donate`,
        name: campaign.title,
        description: campaign.subtitle || campaign.why_and_what.slice(0, 200),
        startTime: campaign.created_at,
        endTime: campaign.ends_at ?? undefined,
        recipient: {
          "@type": "NGO",
          name: campaign.benefactor.name,
          url: `${env.siteUrl}/campaigns?q=${encodeURIComponent(campaign.benefactor.name)}`,
        },
        target: {
          "@type": "EntryPoint",
          urlTemplate: shareUrl,
          actionPlatform: "https://schema.org/DesktopWebPlatform",
        },
        result: {
          "@type": "DonationAction",
          amount: {
            "@type": "MonetaryAmount",
            currency: "IRR",
            value: campaign.share_price_rial,
          },
        },
        object: {
          "@type": "Thing",
          name: campaign.title,
          description: campaign.subtitle,
          image: campaign.cover_image_url || `${env.siteUrl}/og.png`,
          url: shareUrl,
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "خانه", item: env.siteUrl },
          {
            "@type": "ListItem",
            position: 2,
            name: "حرکت‌ها",
            item: `${env.siteUrl}/campaigns`,
          },
          { "@type": "ListItem", position: 3, name: campaign.title, item: shareUrl },
        ],
      },
    ],
  };

  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />
  );
}
