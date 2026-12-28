"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { BellRing, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/components/ui/toast";
import { isApplePhone, isStandalone, usePushDevice, type PushState } from "@/lib/push/device";
import type { Dictionary, Locale } from "@/lib/i18n";

type Strings = Dictionary["admin"]["alerts"];
interface Props {
  pushKey: string;
  owner: string;
  locale: Locale;
  dict: Strings;
}

/** Android's own "install app" prompt. It can fire before any of this is on screen, so keep it here. */
type InstallEvent = Event & { prompt: () => Promise<unknown> };
let installEvent: InstallEvent | null = null;
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    installEvent = e as InstallEvent;
    window.dispatchEvent(new Event("hamid-install"));
  });
}

function useInstall() {
  const [mode, setMode] = useState<"installed" | "prompt" | "apple" | "menu" | null>(null);
  useEffect(() => {
    const read = () => setMode(isStandalone() ? "installed" : installEvent ? "prompt" : isApplePhone() ? "apple" : "menu");
    const frame = requestAnimationFrame(read);
    window.addEventListener("hamid-install", read);
    window.addEventListener("appinstalled", read);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hamid-install", read);
      window.removeEventListener("appinstalled", read);
    };
  }, []);
  const install = async () => {
    const event = installEvent;
    installEvent = null;
    await event?.prompt();
    setMode(isStandalone() ? "installed" : "menu");
  };
  return { mode, install };
}

function Steps({ items }: { items: string[] }) {
  return (
    <ol className="list-decimal space-y-1 ps-5 text-sm text-on-surface-variant">
      {items.map((s) => (
        <li key={s}>{s}</li>
      ))}
    </ol>
  );
}

const STATUS: Record<Exclude<PushState, "loading">, keyof Strings> = {
  on: "on",
  off: "off",
  install: "installFirst",
  blocked: "blocked",
  unsupported: "unsupported",
};

/** My Account: turn alerts on or off for this device, try them, and put the site on the home screen. */
export function OrderAlertsCard({ pushKey, owner, locale, dict }: Props) {
  const { state, turnOn, turnOff, test } = usePushDevice(pushKey, owner);
  const { mode, install } = useInstall();
  const [busy, setBusy] = useState(false);

  const run = async (job: () => Promise<void>) => {
    setBusy(true);
    try {
      await job();
    } catch {
      toast(dict.failed, "error");
    }
    setBusy(false);
  };

  return (
    <Card className="mb-6 max-w-lg" id="order-alerts" dir={locale === "ar" ? "rtl" : "ltr"}>
      <CardHeader>
        <CardTitle>{dict.title}</CardTitle>
        <p className="mt-1 text-sm text-on-surface-variant">{dict.intro}</p>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="min-h-11 space-y-3">
          {state !== "loading" && (
            <p className="text-sm font-semibold text-on-surface" role="status">
              {dict[STATUS[state]] as string}
            </p>
          )}
          {state === "off" && (
            <Button type="button" loading={busy} onClick={() => run(async () => { if (!(await turnOn())) toast(dict.failed, "error"); })}>
              {dict.turnOn}
            </Button>
          )}
          {state === "on" && (
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="secondary" loading={busy} onClick={() => run(async () => { if (await test()) toast(dict.testSent); else toast(dict.testFailed, "error"); })}>
                {dict.test}
              </Button>
              <Button type="button" variant="outline" disabled={busy} onClick={() => run(turnOff)}>
                {dict.turnOff}
              </Button>
            </div>
          )}
          {state === "on" && <p className="text-xs text-on-surface-variant">{dict.logoutNote}</p>}
        </div>

        {mode && mode !== "installed" && (
          <div className="space-y-2 border-t border-outline-variant/60 pt-5">
            <h4 className="text-sm font-bold text-on-surface">{dict.homeTitle}</h4>
            {mode === "prompt" ? (
              <Button type="button" variant="outline" onClick={install}>
                {dict.homeAdd}
              </Button>
            ) : (
              <Steps items={mode === "apple" ? dict.appleSteps : dict.androidSteps} />
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

const HIDDEN = "hamid-alerts-hidden";

/** Every dashboard page, until alerts are on or the person says no thanks. */
export function OrderAlertsBanner(props: Props) {
  const pathname = usePathname();
  // My Account has the full card.
  return /\/admin\/account$/.test(pathname) ? null : <Banner {...props} />;
}

function Banner({ pushKey, owner, locale, dict }: Props) {
  const { state, turnOn } = usePushDevice(pushKey, owner);
  const [busy, setBusy] = useState(false);
  const [closed, setClosed] = useState(false);
  if (closed || (state !== "off" && state !== "install") || localStorage.getItem(HIDDEN)) return null;

  return (
    <div
      dir={locale === "ar" ? "rtl" : "ltr"}
      className="mb-4 flex items-start gap-3 rounded-2xl border border-outline-variant/60 bg-secondary-container p-4 text-on-secondary-container"
    >
      <BellRing size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1 space-y-2">
        <p className="text-sm font-semibold">{dict.bannerTitle}</p>
        {state === "install" ? (
          <Steps items={dict.appleSteps} />
        ) : (
          <Button
            type="button"
            size="sm"
            loading={busy}
            onClick={async () => {
              setBusy(true);
              const ok = await turnOn().catch(() => false);
              setBusy(false);
              if (!ok) toast(dict.failed, "error");
              else if (Notification.permission === "granted") toast(dict.on);
              else if (Notification.permission === "denied") toast(dict.blocked, "error");
            }}
          >
            {dict.turnOn}
          </Button>
        )}
      </div>
      <button
        type="button"
        className="-m-2 shrink-0 p-2"
        aria-label={dict.close}
        title={dict.close}
        onClick={() => {
          localStorage.setItem(HIDDEN, "1");
          setClosed(true);
        }}
      >
        <X size={18} />
      </button>
    </div>
  );
}
