"use client";

import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { stripLocalePrefix } from "@/lib/i18n/client";
import { update, useDivo } from "./store";

const WORDS = {
  ar: { step: (n: number, of: number) => `خطوة ${n} من ${of}`, back: "السابق", next: "التالي", finish: "إنهاء", close: "إغلاق الشرح", open: "افتح الصفحة", away: "هذه الخطوة في صفحة أخرى.", first: "افتح أحد عناصر القائمة أولًا، ثم أكمل معك.", missing: "لا أرى هذا على الشاشة الآن؛ ربما القائمة فارغة أو لا ينطبق على هذا العنصر.", done: "انتهينا! إذا ظهرت رسالة حمراء فصحّح خانتها واحفظ من جديد." },
  en: { step: (n: number, of: number) => `Step ${n} of ${of}`, back: "Back", next: "Next", finish: "Finish", close: "Close the guide", open: "Open the page", away: "This step is on another page.", first: "Open one from the list first, then I'll carry on.", missing: "I can't see this on the screen right now; the list may be empty, or it doesn't apply to this one.", done: "All done! If a red message appears, fix that box and save again." },
};

/** `*` in a step's page stands for one record's number. */
const isOn = (path: string, page: string) => new RegExp(`^${page.replace(/\*/g, "[^/]+")}$`).test(path) && !(page.includes("*") && /\/new(\/|$)/.test(path));

const shown = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
};

/** The thing a step points at. See `target` in lib/divo/content.ts. */
function find(target: string): HTMLElement | null {
  for (const one of target.split("||").map((s) => s.trim())) {
    let found: Element[];
    if (one.startsWith("text=")) {
      const text = one.slice(5);
      const all = [...document.querySelectorAll("main button, main a, main label, main [role=button]")].filter(shown);
      found = all.filter((e) => e.textContent?.trim() === text);
      if (!found.length) found = all.filter((e) => e.textContent?.includes(text));
    } else {
      // Links on the page start with the language: "/en/admin/…".
      found = [...document.querySelectorAll(one.replaceAll('a[href="/', 'a[href$="/'))].filter((e) => shown(e) || (e as HTMLInputElement).type === "checkbox");
    }
    if (found[0]) return found[0] as HTMLElement;
  }
  return null;
}

/** A tick box is small, and often drawn by its label. */
function boxOf(el: HTMLElement): DOMRect {
  const small = el instanceof HTMLInputElement && el.type === "checkbox";
  return ((small && el.closest("label")) || el).getBoundingClientRect();
}

/** Lights up each step of an answer on the real screen. The page stays fully usable underneath. */
export function DivoTour() {
  const { tour, done } = useDivo();
  const path = stripLocalePrefix(usePathname());
  const router = useRouter();
  const [found, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  /** The step that was looked for long enough to say it is not there. */
  const [lost, setLost] = useState<string | null>(null);
  const [height, setHeight] = useState(190);
  const note = useRef<HTMLDivElement>(null);

  const step = tour?.steps[tour.at];
  const here = !!step && isOn(path, step.page);
  const target = here ? step.target : undefined;
  const clicks = !!step?.click;
  const at = tour?.at;
  const box = target ? found : null;
  const missing = !!target && !box && lost === `${at} ${target}`;

  const go = (by: number) =>
    update(({ tour: t }) => {
      if (!t) return {};
      const at = t.at + by;
      return at >= t.steps.length ? { tour: null, done: t.lang } : { tour: { ...t, at: Math.max(0, at) } };
    });

  // Arriving on the next step's page moves the guide along, however they got there.
  useEffect(() => {
    if (!tour || here) return;
    const next = tour.steps[tour.at + 1];
    if (next && isOn(path, next.page)) go(1);
  }, [path, tour, here]);

  useEffect(() => {
    if (!target) return;
    let el: HTMLElement | null = null;
    let brought = false;
    const place = () => {
      if (!el?.isConnected) el = find(target);
      if (!el) return setBox(null);
      if (!brought) {
        brought = true;
        el.scrollIntoView({ block: "center", inline: "center" });
      }
      const r = boxOf(el);
      setBox((b) => (b && b.x === r.x && b.y === r.y && b.w === r.width && b.h === r.height ? b : { x: r.x, y: r.y, w: r.width, h: r.height }));
    };
    const pressed = (e: MouseEvent) => {
      if (clicks && el && e.target instanceof Node && el.contains(e.target)) setTimeout(() => go(1), 0);
    };
    place();
    // Pages take a moment to fill in.
    const giveUp = setTimeout(() => setLost(`${at} ${target}`), 4000);
    const timer = setInterval(place, 250);
    document.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    document.addEventListener("click", pressed, true);
    return () => {
      clearInterval(timer);
      clearTimeout(giveUp);
      document.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
      document.removeEventListener("click", pressed, true);
    };
  }, [target, clicks, at]);

  useEffect(() => {
    if (note.current) setHeight(note.current.offsetHeight);
  }, [at, here, box, missing]);

  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => update({ done: null }), 7000);
    return () => clearTimeout(timer);
  }, [done]);

  useEffect(() => {
    if (!tour) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && update({ tour: null });
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [tour]);

  if (done) {
    return (
      <div role="status" lang={done} dir={done === "ar" ? "rtl" : "ltr"} className="divo-note divo-stage fixed inset-x-4 bottom-4 z-[90] mx-auto flex max-w-sm items-center gap-3 rounded-2xl p-3 text-white shadow-2xl">
        <Image src="/divo/celebrating.webp" alt="" width={72} height={72} unoptimized className="size-[72px] shrink-0 rounded-xl" />
        <p className="text-sm leading-relaxed">{WORDS[done].done}</p>
      </div>
    );
  }
  if (!tour || !step) return null;

  const w = WORDS[tour.lang];
  const gap = 14;
  const width = Math.min(340, window.innerWidth - 24);
  let style: React.CSSProperties = { left: "50%", bottom: 24, transform: "translateX(-50%)", width };
  if (box) {
    const below = box.y + box.h + gap + height < window.innerHeight;
    const above = box.y - gap - height > 0;
    const top = below ? box.y + box.h + gap : above ? box.y - gap - height : window.innerHeight - height - 12;
    style = { width, top, left: Math.min(Math.max(12, box.x + box.w / 2 - width / 2), window.innerWidth - width - 12) };
  }

  return (
    <>
      {box && (
        <div
          aria-hidden
          className="divo-ring pointer-events-none fixed z-[80] rounded-lg border-2 border-[#11A2EB]"
          style={{ left: box.x - 6, top: box.y - 6, width: box.w + 12, height: box.h + 12, boxShadow: "0 0 0 200vmax rgb(1 10 36 / 0.45)" }}
        />
      )}
      <div ref={note} role="dialog" aria-label={tour.title} lang={tour.lang} dir={tour.lang === "ar" ? "rtl" : "ltr"} className="divo-note fixed z-[90] rounded-2xl bg-white p-3 shadow-2xl ring-1 ring-black/5" style={style}>
        <div className="flex gap-3">
          <Image src="/divo/explaining.webp" alt="" width={72} height={72} unoptimized className="size-[72px] shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-semibold text-[#156FAC]">{w.step(tour.at + 1, tour.steps.length)}</p>
              <button type="button" onClick={() => update({ tour: null })} aria-label={w.close} className="-m-1.5 rounded-full p-1.5 text-slate-500 hover:bg-slate-100">
                <X size={16} />
              </button>
            </div>
            <p aria-live="polite" className="mt-0.5 text-sm leading-relaxed text-[#0D1426]">
              {here ? step.note : step.page.includes("*") ? w.first : w.away}
            </p>
            {missing && <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{w.missing}</p>}
          </div>
        </div>
        <div className="mt-3 flex items-center justify-end gap-2">
          {tour.at > 0 && (
            <button type="button" onClick={() => go(-1)} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">
              {w.back}
            </button>
          )}
          {!here ? (step.page.includes("*") ? null : (
            <button type="button" onClick={() => router.push(step.page)} className="rounded-lg bg-[#156FAC] px-4 py-2 text-sm font-semibold text-white hover:bg-[#115a8c]">
              {w.open}
            </button>
          )) : (
            <button type="button" onClick={() => go(1)} className="rounded-lg bg-[#156FAC] px-4 py-2 text-sm font-semibold text-white hover:bg-[#115a8c]">
              {tour.at === tour.steps.length - 1 ? w.finish : w.next}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
