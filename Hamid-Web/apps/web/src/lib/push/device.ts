"use client";

import { useCallback, useEffect, useState } from "react";
import { removePushDeviceAction, savePushDeviceAction, sendTestPushAction } from "./actions";

/**
 * - install: an iPhone, where alerts exist only inside the home-screen app
 * - blocked: the person refused alerts, and only the phone's own settings can undo it
 */
export type PushState = "loading" | "unsupported" | "install" | "blocked" | "off" | "on";

export function isStandalone(): boolean {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
}

export function isApplePhone(): boolean {
  // An iPad calls itself a Mac, but no Mac has a touch screen.
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
}

function toBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const raw = atob(base64url.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

function usesKey(sub: PushSubscription, publicKey: string): boolean {
  const current = sub.options.applicationServerKey;
  if (!current) return false;
  const a = new Uint8Array(current);
  const b = toBytes(publicKey);
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

async function currentSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker?.getRegistration("/");
  return (await registration?.pushManager?.getSubscription()) ?? null;
}

async function subscribe(publicKey: string): Promise<PushSubscription> {
  await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
  const registration = await navigator.serviceWorker.ready;
  const old = await registration.pushManager.getSubscription();
  if (old && usesKey(old, publicKey)) return old;
  await old?.unsubscribe();
  return registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(publicKey) });
}

const SYNCED = "hamid-push-synced";

async function save(sub: PushSubscription, owner: string): Promise<boolean> {
  const result = await savePushDeviceAction(JSON.parse(JSON.stringify(sub)));
  if ("error" in result) return false;
  sessionStorage.setItem(SYNCED, `${owner} ${sub.endpoint}`);
  return true;
}

async function readState(publicKey: string, owner: string): Promise<PushState> {
  if (isApplePhone() && !isStandalone()) return "install";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "unsupported";
  if (Notification.permission === "denied") return "blocked";
  let sub = await currentSubscription();
  if (!sub || Notification.permission !== "granted") return "off";
  if (!usesKey(sub, publicKey)) sub = await subscribe(publicKey);
  // Once per visit, so the device follows whoever is signed in now and their language.
  if (sessionStorage.getItem(SYNCED) !== `${owner} ${sub.endpoint}` && !(await save(sub, owner))) return "off";
  return "on";
}

/** Called on sign-out: the push service then drops the device, so no more orders show on it. */
export async function forgetPushDevice(): Promise<void> {
  try {
    await (await currentSubscription())?.unsubscribe();
  } catch {
    // Signing out matters more.
  }
}

export function usePushDevice(publicKey: string, owner: string) {
  const [state, setState] = useState<PushState>("loading");

  useEffect(() => {
    let live = true;
    readState(publicKey, owner)
      .catch((): PushState => "off")
      .then((next) => {
        if (live) setState(next);
      });
    return () => {
      live = false;
    };
  }, [publicKey, owner]);

  /** Must run straight from a tap: phones ignore the request otherwise. False means it broke, not that they refused. */
  const turnOn = useCallback(async (): Promise<boolean> => {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setState(permission === "denied" ? "blocked" : "off");
      return true;
    }
    try {
      const sub = await subscribe(publicKey);
      if (await save(sub, owner)) {
        setState("on");
        return true;
      }
      await sub.unsubscribe();
    } catch (err) {
      console.error("Turning on alerts failed:", err);
    }
    setState("off");
    return false;
  }, [publicKey, owner]);

  const turnOff = useCallback(async () => {
    const sub = await currentSubscription();
    if (sub) {
      await removePushDeviceAction(sub.endpoint).catch(() => null);
      await sub.unsubscribe();
    }
    setState("off");
  }, []);

  const test = useCallback(async (): Promise<boolean> => {
    const sub = await currentSubscription();
    if (!sub) return false;
    const result = await sendTestPushAction(sub.endpoint).catch(() => null);
    return result !== null && "success" in result;
  }, []);

  return { state, turnOn, turnOff, test };
}
