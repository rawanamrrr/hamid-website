"use client";

import { logoutAction } from "@/lib/auth/actions";
import { forgetPushDevice } from "@/lib/push/device";

/** Signs out, and stops order alerts on this device first. Put the button inside. */
export function LogoutForm({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <form
      className={className}
      action={async () => {
        await Promise.race([forgetPushDevice(), new Promise((done) => setTimeout(done, 2000))]);
        await logoutAction();
      }}
    >
      {children}
    </form>
  );
}
