"use client";

import { useCallback, useState } from "react";

import {
  adminGet,
  type AdminBenefactor,
  type AdminCampaign,
  type AdminCategory,
  type SessionResponse,
} from "@/lib/admin/client";
import type { AdminBootstrap, AdminData } from "@/lib/admin/initial";

import { AuthGate } from "./auth-gate";
import { Dashboard } from "./dashboard";

async function fetchAll(): Promise<AdminData> {
  const [campaigns, categories, benefactors] = await Promise.all([
    adminGet<AdminCampaign[]>("admin/campaigns"),
    adminGet<AdminCategory[]>("campaign-categories"),
    adminGet<AdminBenefactor[]>("admin/benefactors"),
  ]);
  return { campaigns, categories, benefactors };
}

/**
 * ریشهٔ کنسول مدیریت.
 *
 * وضعیت آغازین از سرور می‌آید، پس هیچ effect ای برای بارگذاری لازم نیست؛
 * همهٔ درخواست‌های بعدی از رویداد کاربر (ورود، ثبت، ذخیره) شروع می‌شوند.
 */
export function AdminApp({ bootstrap }: { bootstrap: AdminBootstrap }) {
  const verified = Boolean(
    bootstrap.session.authenticated && bootstrap.session.mfa?.session_verified,
  );

  const [session, setSession] = useState<SessionResponse>(bootstrap.session);
  const [phase, setPhase] = useState<"gate" | "ready">(verified ? "ready" : "gate");
  const [data, setData] = useState<AdminData>(
    bootstrap.data ?? { campaigns: [], categories: [], benefactors: [] },
  );
  const [notice, setNotice] = useState<string | undefined>(
    bootstrap.session.authenticated && !verified
      ? "برای ادامه، کد دومرحله‌ای این نشست را تأیید کنید."
      : undefined,
  );
  const [gateStep, setGateStep] = useState<"credentials" | "verify">(
    bootstrap.session.authenticated ? "verify" : "credentials",
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(bootstrap.error);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setData(await fetchAll());
      setError(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "خواندن داده‌ها ناموفق بود.");
    } finally {
      setLoading(false);
    }
  }, []);

  const handleAuthenticated = useCallback(
    (next: SessionResponse) => {
      setSession(next);
      setNotice(undefined);
      setGateStep("credentials");
      setPhase("ready");
      void reload();
    },
    [reload],
  );

  const handleLogout = useCallback(async () => {
    try {
      await fetch("/api/admin/session", { method: "DELETE", credentials: "same-origin" });
    } catch {
      // خروج محلی حتی وقتی بک‌اند پاسخ نمی‌دهد انجام می‌شود.
    }
    setSession({ authenticated: false });
    setData({ campaigns: [], categories: [], benefactors: [] });
    setNotice("از پنل خارج شدید.");
    setGateStep("credentials");
    setPhase("gate");
  }, []);

  const handleReverify = useCallback(() => {
    setGateStep("verify");
    setNotice("کد تازهٔ برنامهٔ Authenticator را وارد کنید.");
    setPhase("gate");
  }, []);

  const handleSessionLost = useCallback((message: string) => {
    setSession({ authenticated: false });
    setNotice(message);
    setGateStep("credentials");
    setPhase("gate");
  }, []);

  if (phase === "gate") {
    return (
      <AuthGate onAuthenticated={handleAuthenticated} notice={notice} initialStep={gateStep} />
    );
  }

  return (
    <Dashboard
      session={session}
      data={data}
      loading={loading}
      error={error}
      onReload={reload}
      onLogout={() => void handleLogout()}
      onReverify={handleReverify}
      onSessionLost={handleSessionLost}
    />
  );
}
