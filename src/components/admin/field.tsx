"use client";

import { cn } from "@/lib/utils/cn";
import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";

const baseField =
  "w-full rounded-2xl border border-line-strong bg-surface px-4 py-3 text-sm text-ink placeholder:text-muted transition-[border-color,box-shadow] duration-200 focus:border-brand-soft focus:shadow-[0_0_0_4px_var(--brand-tint)] focus:outline-none disabled:opacity-60";

export function Field({
  label,
  hint,
  error,
  required,
  children,
  className,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("flex flex-col gap-2", className)}>
      <span className="flex items-center gap-1.5 text-[0.82rem] font-semibold text-ink-soft">
        {label}
        {required ? (
          <span aria-hidden className="text-danger">
            *
          </span>
        ) : (
          <span className="text-[0.7rem] font-normal text-muted">(اختیاری)</span>
        )}
      </span>
      {children}
      {error ? (
        <span className="text-[0.75rem] font-medium text-danger" role="alert">
          {error}
        </span>
      ) : hint ? (
        <span className="text-[0.72rem] leading-6 text-muted">{hint}</span>
      ) : null}
    </label>
  );
}

export function TextInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(baseField, className)} {...props} />;
}

export function TextArea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(baseField, "min-h-28 leading-7", className)} {...props} />;
}

export function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        "flex items-center justify-between gap-4 rounded-2xl border px-4 py-3 text-start transition-colors duration-200",
        checked
          ? "border-brand-soft bg-brand-tint text-ink"
          : "border-line-strong bg-surface text-ink-soft hover:border-brand-soft/60",
      )}
    >
      <span className="flex flex-col gap-0.5">
        <span className="text-[0.85rem] font-semibold">{label}</span>
        {hint ? <span className="text-[0.7rem] text-muted">{hint}</span> : null}
      </span>
      <span
        aria-hidden
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-pill transition-colors duration-200",
          checked ? "bg-brand" : "bg-line-strong",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-e1 transition-[inset-inline-start] duration-200",
            checked ? "start-5.5" : "start-0.5",
          )}
        />
      </span>
    </button>
  );
}

export function FormRow({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid gap-4 sm:grid-cols-2", className)}>{children}</div>;
}

export function Alert({
  tone = "error",
  children,
}: {
  tone?: "error" | "success" | "info";
  children: ReactNode;
}) {
  const tones = {
    error: "border-danger/30 bg-danger/8 text-danger",
    success: "border-success/30 bg-success/8 text-success",
    info: "border-brand-soft/40 bg-brand-tint text-ink-soft",
  } as const;
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("rounded-2xl border px-4 py-3 text-[0.8rem] leading-6", tones[tone])}
    >
      {children}
    </div>
  );
}
