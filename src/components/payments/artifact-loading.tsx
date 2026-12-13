import { LoaderCircle, ShieldCheck } from "lucide-react";
export function ArtifactLoading() {
  return (
    <section className="bg-paper px-4 py-12 sm:py-20" role="status" aria-live="polite">
      <div className="mx-auto max-w-2xl rounded-panel border border-line bg-surface p-8 text-center">
        <ShieldCheck className="mx-auto mb-5 text-accent" size={36} />
        <p className="font-bold text-ink">در حال دریافت اطلاعات معتبر از سرور</p>
        <p className="mt-3 text-sm leading-8 text-muted">لطفاً کمی منتظر بمانید.</p>
        <LoaderCircle
          className="mx-auto mt-5 animate-spin text-accent motion-reduce:animate-none"
          size={24}
        />
      </div>
    </section>
  );
}
