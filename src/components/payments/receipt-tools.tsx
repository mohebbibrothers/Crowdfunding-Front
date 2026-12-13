"use client";
import { useRef, useState } from "react";
import { Check, Copy, Printer, Share2, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ReceiptTools({ dedication = false }: { dedication?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(false);
  const [url, setUrl] = useState("");
  function open() {
    setCopied(false);
    setError(false);
    setUrl(window.location.origin + window.location.pathname);
    dialog.current?.showModal();
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setError(false);
    } catch {
      setError(true);
    }
  }
  return (
    <div className="payment-no-print mt-7">
      <div className="flex flex-wrap justify-center gap-3">
        <Button onClick={() => window.print()} variant="secondary">
          <Printer size={17} />
          چاپ / ذخیرهٔ PDF
        </Button>
        <Button onClick={open}>
          <Share2 size={17} />
          اشتراک‌گذاری {dedication ? "نیت‌نامه" : "رسید"}
        </Button>
      </div>
      <dialog
        ref={dialog}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-panel border border-line bg-surface p-6 text-ink shadow-e3 backdrop:bg-black/50 backdrop:backdrop-blur-sm"
        aria-labelledby="share-artifact-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="share-artifact-title" className="font-bold">
            اشتراک‌گذاری آگاهانه
          </h2>
          <Button
            variant="ghost"
            size="sm"
            aria-label="بستن پنجره"
            onClick={() => dialog.current?.close()}
          >
            <X size={18} />
          </Button>
        </div>
        <p className="mt-4 text-sm leading-8 text-muted">
          {dedication
            ? "هر کسی این پیوند را داشته باشد، می‌تواند نام صاحب نیت، نام اهداکننده و متن نیت‌نامه را ببیند. مبلغ در نیت‌نامه نمایش داده نمی‌شود."
            : "هر کسی این پیوند را داشته باشد، می‌تواند اطلاعات عمومی رسید، از جمله مبلغ و نام نمایشی اهداکننده را ببیند. فقط در صورت تمایل آن را به اشتراک بگذارید."}
        </p>
        <label htmlFor="artifact-link" className="mt-5 block text-xs text-muted">
          پیوند {dedication ? "نیت‌نامه" : "رسید"}
        </label>
        <input
          id="artifact-link"
          readOnly
          value={url}
          dir="ltr"
          onFocus={(event) => event.target.select()}
          className="code-latin mt-2 h-12 w-full min-w-0 rounded-xl border border-line bg-paper px-3 text-sm"
        />
        <Button className="mt-4 w-full" onClick={() => void copy()}>
          {copied ? <Check size={16} /> : <Copy size={16} />}{" "}
          {copied ? "پیوند کپی شد" : "کپی پیوند"}
        </Button>
        <p role="status" className="mt-3 text-xs text-muted">
          {error
            ? "کپی خودکار ممکن نشد؛ پیوند را از کادر بالا انتخاب و کپی کنید."
            : copied
              ? "پیوند آمادهٔ اشتراک‌گذاری است."
              : ""}
        </p>
      </dialog>
    </div>
  );
}
