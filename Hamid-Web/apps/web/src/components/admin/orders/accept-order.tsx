"use client";

import { useState, useTransition } from "react";
import NextImage from "next/image";
import { useRouter } from "next/navigation";
import { Check, X } from "lucide-react";
import { reviewPaymentAction } from "@/lib/payments/review-actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Dictionary, Locale } from "@/lib/i18n";

/** An InstaPay order waiting for a decision: the screenshot, the amount to compare it with, and one button to accept. */
export function AcceptOrder({
  paymentId,
  amount,
  proofUrl,
  orderPending,
  locale,
  dict,
}: {
  paymentId: number;
  amount: string;
  proofUrl: string | null;
  /** False when someone already moved the order on by hand, so only the payment is left to approve. */
  orderPending: boolean;
  locale: Locale;
  dict: Dictionary["admin"]["acceptOrder"];
}) {
  const router = useRouter();
  const [choice, setChoice] = useState<"approved" | "rejected" | null>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function decide(decision: "approved" | "rejected") {
    if (decision === "rejected" && !window.confirm(dict.rejectConfirm)) return;
    setChoice(decision);
    setError(null);
    startTransition(async () => {
      const res = await reviewPaymentAction(paymentId, decision).catch(() => ({ error: dict.failed }));
      if ("error" in res) setError(res.error);
      else router.refresh();
    });
  }

  return (
    <Card className="mt-6" id="accept-order" dir={locale === "ar" ? "rtl" : "ltr"}>
      <CardContent className="flex flex-col gap-5 sm:flex-row sm:items-center">
        {proofUrl && (
          <a
            href={proofUrl}
            target="_blank"
            rel="noreferrer"
            title={dict.openProof}
            className="relative block h-48 w-full shrink-0 overflow-hidden rounded-xl bg-surface-container sm:h-36 sm:w-28"
          >
            <NextImage src={proofUrl} alt={dict.openProof} fill sizes="(min-width: 640px) 112px, 100vw" className="object-contain" />
          </a>
        )}
        <div className="min-w-0 flex-1 space-y-3">
          <div>
            <h2 className="font-display text-lg font-bold text-on-surface">
              {dict.title} · <bdi>{amount}</bdi>
            </h2>
            <p className="mt-1 text-sm text-on-surface-variant">{proofUrl ? dict.check : dict.noProof}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" loading={pending && choice === "approved"} disabled={pending} onClick={() => decide("approved")}>
              {!(pending && choice === "approved") && <Check size={16} aria-hidden="true" />} {orderPending ? dict.accept : dict.approve}
            </Button>
            <Button type="button" variant="outline" loading={pending && choice === "rejected"} disabled={pending} onClick={() => decide("rejected")}>
              {!(pending && choice === "rejected") && <X size={16} aria-hidden="true" />} {dict.reject}
            </Button>
          </div>
          {error && <p role="alert" className="text-sm text-error">{error}</p>}
        </div>
      </CardContent>
    </Card>
  );
}
