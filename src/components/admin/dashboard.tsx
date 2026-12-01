"use client";

import {
  FolderTree,
  LayoutGrid,
  Loader2,
  LogOut,
  PlusCircle,
  RefreshCw,
  Sparkles,
  UsersRound,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { BrandMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import {
  AdminApiError,
  adminSend,
  type AdminCampaign,
  type SessionResponse,
} from "@/lib/admin/client";
import type { AdminData } from "@/lib/admin/initial";
import { cn } from "@/lib/utils/cn";

import { CampaignForm } from "./campaign-form";
import { CampaignList } from "./campaign-list";
import { Alert } from "./field";
import { AccountPanel, BenefactorPanel, CategoryPanel } from "./panels";

type Tab = "list" | "form" | "categories" | "benefactors" | "account";

const TABS: Array<{ key: Tab; label: string; icon: typeof LayoutGrid }> = [
  { key: "list", label: "حرکت‌ها", icon: LayoutGrid },
  { key: "form", label: "حرکت تازه", icon: PlusCircle },
  { key: "categories", label: "دسته‌بندی‌ها", icon: FolderTree },
  { key: "benefactors", label: "حامیان", icon: UsersRound },
  { key: "account", label: "حساب", icon: Sparkles },
];

export function Dashboard({
  session,
  data,
  loading,
  error,
  onReload,
  onLogout,
  onReverify,
  onSessionLost,
}: {
  session: SessionResponse;
  data: AdminData;
  loading: boolean;
  error: string | null;
  onReload: () => Promise<void>;
  onLogout: () => void;
  onReverify: () => void;
  onSessionLost: (message: string) => void;
}) {
  const [tab, setTab] = useState<Tab>("list");
  const [editing, setEditing] = useState<AdminCampaign | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const guard = useCallback(
    (caught: unknown, fallback: string) => {
      if (caught instanceof AdminApiError && (caught.status === 401 || caught.status === 403)) {
        onSessionLost(
          caught.status === 403
            ? "نشست تأیید دومرحله‌ای معتبر نیست؛ دوباره کد را وارد کنید."
            : "نشست منقضی شده است؛ دوباره وارد شوید.",
        );
        return;
      }
      setActionError(caught instanceof Error ? caught.message : fallback);
    },
    [onSessionLost],
  );

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function submitCampaign(payload: Record<string, unknown>, id?: string) {
    if (id) await adminSend<AdminCampaign>(`admin/campaigns/${id}`, "PATCH", payload);
    else await adminSend<AdminCampaign>("admin/campaigns", "POST", payload);
    await onReload();
    setEditing(null);
    setTab("list");
    setToast(id ? "تغییرات حرکت ذخیره شد." : "حرکت ساخته شد و روی سایت منتشر شد.");
  }

  async function changeStatus(campaign: AdminCampaign, status: string) {
    setBusyId(campaign.id);
    setActionError(null);
    try {
      await adminSend<AdminCampaign>(`admin/campaigns/${campaign.id}`, "PATCH", {
        status,
        reason: "تغییر وضعیت از کنسول مدیریت",
      });
      await onReload();
      setToast(status === "active" ? "حرکت فعال شد." : "حرکت از انتشار خارج شد.");
    } catch (caught) {
      guard(caught, "تغییر وضعیت ناموفق بود.");
    } finally {
      setBusyId(null);
    }
  }

  function openForm(campaign: AdminCampaign | null) {
    setEditing(campaign);
    setTab("form");
  }

  return (
    <div className="min-h-dvh bg-paper">
      <header className="sticky top-0 z-20 border-b border-line bg-paper/85 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-nowrap items-center gap-2 px-4 py-3 sm:gap-3">
          <span className="grid size-10 place-items-center rounded-2xl bg-brand-tint text-brand">
            <BrandMark className="h-6" />
          </span>
          <div className="me-auto min-w-0">
            <p className="truncate text-[0.92rem] font-black text-ink">کنسول مدیریت هم‌سهم</p>
            <p className="text-[0.7rem] text-muted">
              {session.user?.display_name || session.user?.phone}
              {session.mfa?.session_verified ? " · نشست تأییدشده" : ""}
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => void onReload()} disabled={loading}>
            {loading ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <RefreshCw className="size-4" aria-hidden />
            )}
            تازه‌سازی
          </Button>
          <Button variant="ghost" size="sm" onClick={onLogout}>
            <LogOut className="size-4" aria-hidden />
            خروج
          </Button>
        </div>
        <nav
          aria-label="بخش‌های پنل"
          className="mx-auto flex w-full max-w-6xl [scrollbar-width:none] gap-1 overflow-x-auto px-3 pb-2 [&::-webkit-scrollbar]:hidden"
        >
          {TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  if (item.key === "form") setEditing(null);
                  setActionError(null);
                  setTab(item.key);
                }}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-1.5 rounded-pill px-3 py-2 text-[0.78rem] font-semibold transition-colors sm:px-3.5 sm:text-[0.8rem]",
                  active
                    ? "bg-brand text-on-brand shadow-e1"
                    : "text-ink-soft hover:bg-brand-tint hover:text-accent",
                )}
              >
                <Icon className="size-4" aria-hidden />
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-6">
        {toast ? (
          <div className="mb-4">
            <Alert tone="success">{toast}</Alert>
          </div>
        ) : null}

        {tab === "list" ? (
          <CampaignList
            campaigns={data.campaigns}
            loading={loading}
            error={error ?? actionError}
            busyId={busyId}
            onEdit={openForm}
            onCreate={() => openForm(null)}
            onStatusChange={changeStatus}
          />
        ) : null}

        {tab === "form" ? (
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-lg font-black text-ink">
                  {editing ? "ویرایش حرکت" : "ساخت حرکت تازه"}
                </h1>
                <p className="mt-1 text-[0.76rem] text-muted">
                  {editing
                    ? "پس از ذخیره، تغییرات بلافاصله روی سایت اعمال می‌شود."
                    : "حرکت پس از ثبت، در فهرست حرکت‌های سایت نمایش داده می‌شود."}
                </p>
              </div>
              {editing ? (
                <Button variant="ghost" size="sm" onClick={() => setEditing(null)}>
                  <PlusCircle className="size-4" aria-hidden />
                  حرکت تازه به‌جای ویرایش
                </Button>
              ) : null}
            </div>
            <CampaignForm
              key={editing?.id ?? "new"}
              categories={data.categories}
              benefactors={data.benefactors}
              editing={editing}
              onSubmit={submitCampaign}
              onCancel={() => {
                setEditing(null);
                setTab("list");
              }}
            />
          </div>
        ) : null}

        {tab === "categories" ? (
          <CategoryPanel
            categories={data.categories}
            onCreated={async () => {
              await onReload();
              setToast("دسته‌بندی ثبت شد.");
            }}
          />
        ) : null}

        {tab === "benefactors" ? (
          <BenefactorPanel
            benefactors={data.benefactors}
            onCreated={async () => {
              await onReload();
              setToast("حامی ثبت شد؛ حالا می‌توانید حرکت بسازید.");
            }}
          />
        ) : null}

        {tab === "account" ? (
          <AccountPanel session={session} onLogout={onLogout} onReverify={onReverify} />
        ) : null}
      </main>
    </div>
  );
}
