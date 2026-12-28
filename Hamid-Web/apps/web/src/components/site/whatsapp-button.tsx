"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useLocale } from "./locale-provider";
import { WhatsAppIcon } from "./whatsapp-icon";
import { whatsappUrl } from "@/lib/contact-info";

const STORAGE_KEY = "hamid-whatsapp-spot";
/** Arabic in both languages: the branch team answers in Arabic. */
const MESSAGE = "السلام عليكم، عندي استفسار: ";

/** `up` is the distance from the bottom of the screen, as a percentage of its height. */
interface Spot {
  side: "left" | "right";
  up: number;
}

/**
 * Floating WhatsApp button on every shop page. A tap opens the chat directly; dragging moves it,
 * and on release it settles on the nearer side and stays there on later visits.
 * The .whatsapp-float rules in globals.css keep it clear of the header and any bottom bar.
 */
export function WhatsAppButton() {
  const ar = useLocale() === "ar";
  const link = useRef<HTMLAnchorElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; box: DOMRect; on: boolean } | null>(null);
  const moved = useRef(false);
  const [spot, setSpot] = useState<Spot | null>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
      if ((saved?.side === "left" || saved?.side === "right") && Number.isFinite(saved.up)) setSpot({ side: saved.side, up: saved.up });
    } catch {
      // Storage blocked or unreadable: keep the default corner.
    }
  }, []);

  function release(e: React.PointerEvent) {
    const d = drag.current;
    const el = link.current;
    if (!d || !el || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.on) return;
    const from = el.getBoundingClientRect();
    const next: Spot = {
      side: from.left + from.width / 2 < document.documentElement.clientWidth / 2 ? "left" : "right",
      up: Math.round(((window.innerHeight - from.bottom) / window.innerHeight) * 1000) / 10,
    };
    el.style.transform = "";
    flushSync(() => setSpot(next));
    const to = el.getBoundingClientRect();
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.animate([{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)` }, { transform: "none" }], { duration: 260, easing: "ease-out" });
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Not remembered, but it still stays put on this page.
    }
  }

  return (
    <a
      ref={link}
      href={whatsappUrl(MESSAGE)}
      target="_blank"
      rel="noopener noreferrer"
      draggable={false}
      aria-label={ar ? "تواصل معنا على واتساب" : "Chat with us on WhatsApp"}
      data-side={spot?.side ?? "right"}
      style={spot ? ({ "--float-up": `${spot.up}vh` } as React.CSSProperties) : undefined}
      onPointerDown={(e) => {
        moved.current = false;
        if (!e.isPrimary || e.button !== 0) return;
        // Grabbed again while still settling: the running animation would override the drag.
        e.currentTarget.getAnimations().forEach((a) => a.cancel());
        drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, box: e.currentTarget.getBoundingClientRect(), on: false };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || d.id !== e.pointerId) return;
        const dx = e.clientX - d.x;
        const dy = e.clientY - d.y;
        if (!d.on && Math.hypot(dx, dy) < 8) return;
        d.on = true;
        moved.current = true;
        const x = Math.min(Math.max(dx, 8 - d.box.left), document.documentElement.clientWidth - 8 - d.box.right);
        const y = Math.min(Math.max(dy, 8 - d.box.top), window.innerHeight - 8 - d.box.bottom);
        e.currentTarget.style.transform = `translate(${x}px, ${y}px)`;
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onContextMenu={(e) => {
        // A long press before dragging would open the browser's link menu.
        if (drag.current) e.preventDefault();
      }}
      onClick={(e) => {
        if (!moved.current) return;
        moved.current = false;
        e.preventDefault();
      }}
      className="whatsapp-float fixed z-40 flex h-14 w-14 touch-none select-none items-center justify-center rounded-full bg-[#57392D] text-[#EEE5D4] shadow-[0_8px_24px_rgba(28,18,14,0.4)] ring-2 ring-[#EEE5D4] transition-colors [-webkit-touch-callout:none] hover:bg-[#412B22]"
    >
      <WhatsAppIcon className="pointer-events-none h-7 w-7" />
    </a>
  );
}
