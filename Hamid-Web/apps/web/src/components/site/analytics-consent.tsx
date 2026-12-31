"use client";

import Link from "@/components/link";
import Script from "next/script";
import { useEffect, useState } from "react";
import { useUi } from "./locale-provider";
import { CONSENT_COOKIE, OPEN_CONSENT_EVENT, type Consent } from "@/lib/consent";

/** Cookie banner plus GA4, which only loads after the visitor accepts analytics cookies. */
export function AnalyticsConsent({ initial, gaId }: { initial: Consent | null; gaId: string | null }) {
  const ui = useUi().consent;
  const [consent, setConsent] = useState(initial);
  const [open, setOpen] = useState(initial === null);

  useEffect(() => {
    const reopen = () => setOpen(true);
    window.addEventListener(OPEN_CONSENT_EVENT, reopen);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, reopen);
  }, []);

  function choose(value: Consent) {
    document.cookie = `${CONSENT_COOKIE}=${value}; path=/; max-age=${60 * 60 * 24 * 180}; samesite=lax`;
    setOpen(false);
    // A loaded GA script can't be unloaded, so withdrawing consent needs a fresh page.
    if (consent === "all" && value !== "all" && gaId) window.location.reload();
    setConsent(value);
  }

  return (
    <>
      {gaId && consent === "all" && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
          <Script id="ga4" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}');`}
          </Script>
        </>
      )}
      {open && (
        <section
          aria-label={ui.title}
          data-consent-banner
          className="fixed inset-x-3 z-[70] mx-auto max-w-xl rounded-2xl border border-[#57392D]/20 bg-white p-4 shadow-[0_16px_40px_rgba(28,18,14,0.3)] md:p-5"
        >
          <p className="text-sm font-bold text-black">{ui.title}</p>
          <p className="mt-1 text-xs leading-relaxed text-[#4A3026] md:text-sm">
            {ui.body}{" "}
            <Link href="/privacy" className="font-semibold text-[#57392D] underline">
              {ui.more}
            </Link>
          </p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => choose("all")} className="h-11 flex-1 rounded-full bg-[#57392D] px-4 text-sm font-semibold text-white hover:bg-[#412B22]">
              {ui.accept}
            </button>
            <button type="button" onClick={() => choose("essential")} className="h-11 flex-1 rounded-full border border-[#57392D] px-4 text-sm font-semibold text-[#57392D] hover:bg-[#FAECD2]">
              {ui.essential}
            </button>
          </div>
        </section>
      )}
    </>
  );
}
