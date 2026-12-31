"use client";

import { useActionState, useEffect, useRef } from "react";
import Link from "@/components/link";
import { useErrorText, useUi } from "@/components/site/locale-provider";
import { verifyEmailAction } from "@/lib/auth/email-verification";
import { Card, CardContent, CardHeader, FormError } from "@/components/ui/card";

export function VerifyEmailForm({ token }: { token: string }) {
  const ui = useUi().verify;
  const err = useErrorText();
  const [state, formAction] = useActionState(verifyEmailAction, null);
  const formRef = useRef<HTMLFormElement>(null);
  const submitted = useRef(false);

  useEffect(() => {
    if (token && !submitted.current) {
      submitted.current = true;
      formRef.current?.requestSubmit();
    }
  }, [token]);

  return (
    <Card>
      <CardHeader>
        <h1 className="font-display text-2xl font-bold text-on-surface">{ui.title}</h1>
      </CardHeader>
      <CardContent>
        {!token ? (
          <FormError>{ui.missing}</FormError>
        ) : state === null ? (
          <p className="text-sm text-on-surface-variant">{ui.verifying}</p>
        ) : "success" in state ? (
          <>
            <p className="rounded-lg bg-secondary-container px-3 py-3 text-sm text-on-secondary-container" role="status">
              {ui.done}
            </p>
            <p className="mt-4 text-center text-sm">
              <Link href="/account" className="font-medium text-primary hover:underline">
                {ui.go}
              </Link>
            </p>
          </>
        ) : (
          <FormError>{err(state.error)}</FormError>
        )}
        <form ref={formRef} action={formAction} className="hidden">
          <input type="hidden" name="token" value={token} />
        </form>
      </CardContent>
    </Card>
  );
}
