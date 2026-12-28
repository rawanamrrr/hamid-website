"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Signed distance from `to` to `i` on a loop of n slides, taking the shorter way round. */
function offset(i: number, to: number, n: number): number {
  const d = (((i - to) % n) + n) % n;
  return d > n / 2 ? d - n : d;
}

/** Looping slide position, with optional autoplay. */
export function useSlides(count: number, intervalMs?: number) {
  // Two slides are laid out twice so there is always a neighbour on both sides.
  const n = count === 2 ? 4 : count;
  const [{ pos, prev }, setState] = useState({ pos: 0, prev: 0 });
  const held = useRef(false);

  const go = useCallback((delta: number) => setState((s) => ({ pos: (((s.pos + delta) % n) + n) % n, prev: s.pos })), [n]);

  useEffect(() => {
    if (!intervalMs || n < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Depends on pos, so a manual swipe restarts the countdown.
    const timer = setInterval(() => {
      if (!held.current && !document.hidden) go(1);
    }, intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs, n, pos, go]);

  const active = count > 0 ? pos % count : 0;
  return { count, n, pos, prev, active, go, held, select: (i: number) => go(offset(i, active, count)) };
}

/**
 * Slides that follow the finger (or the mouse) sideways and loop. Vertical scrolling stays with
 * the page. The direction is the same in Arabic and English, like the product rows.
 */
export function SwipeSlides({
  slides,
  onTouched,
  className = "",
  children,
}: {
  slides: ReturnType<typeof useSlides>;
  onTouched?: () => void;
  className?: string;
  children: (index: number, isActive: boolean) => React.ReactNode;
}) {
  const { count, n, pos, prev, go, held } = slides;
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; t: number; dx: number; on: boolean } | null>(null);
  const swiped = useRef(false);

  function release(e: React.PointerEvent, cancelled: boolean) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    held.current = false;
    const el = track.current;
    if (!d.on || !el) return;
    delete el.dataset.dragging;
    el.style.setProperty("--drag", "0px");
    const fast = Math.abs(d.dx) / Math.max(1, e.timeStamp - d.t) > 0.4;
    if (!cancelled && (fast || Math.abs(d.dx) > el.clientWidth * 0.2)) go(d.dx < 0 ? 1 : -1);
  }

  return (
    <div
      ref={track}
      dir="ltr"
      className={`group/slides absolute inset-0 overflow-hidden ${n > 1 ? "cursor-grab touch-pan-y select-none data-[dragging]:cursor-grabbing" : ""} ${className}`}
      onPointerDown={(e) => {
        swiped.current = false;
        if (n < 2 || !e.isPrimary || e.button !== 0) return;
        onTouched?.();
        held.current = true;
        drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, dx: 0, on: false };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        const el = track.current;
        if (!d || !el || d.id !== e.pointerId) return;
        d.dx = e.clientX - d.x;
        if (!d.on) {
          if (Math.abs(d.dx) < 8 || Math.abs(d.dx) < Math.abs(e.clientY - d.y)) return;
          d.on = true;
          swiped.current = true;
          el.setPointerCapture(d.id);
          el.dataset.dragging = "";
        }
        el.style.setProperty("--drag", `${d.dx}px`);
      }}
      onPointerUp={(e) => release(e, false)}
      onPointerCancel={(e) => release(e, true)}
      onPointerLeave={(e) => {
        if (!drag.current?.on) release(e, true);
      }}
      onDragStart={(e) => e.preventDefault()}
      onClickCapture={(e) => {
        // Letting go after a swipe must not open the slide's link.
        if (!swiped.current) return;
        swiped.current = false;
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      {Array.from({ length: n }, (_, i) => {
        const at = offset(i, pos, n);
        // A slide that jumps from one end of the loop to the other passes underneath the rest.
        const jumps = at - offset(i, prev, n) !== -offset(pos, prev, n);
        return (
          <div
            key={i}
            aria-hidden={i !== pos}
            className="absolute inset-0 transition-transform duration-500 ease-out group-data-[dragging]/slides:transition-none"
            style={{ transform: `translate3d(calc(${at * 100}% + var(--drag, 0px)), 0, 0)`, zIndex: jumps ? 0 : 1 }}
          >
            {children(i % count, i === pos)}
          </div>
        );
      })}
    </div>
  );
}

export function SlideDots({
  slides,
  label,
  className = "",
}: {
  slides: ReturnType<typeof useSlides>;
  label: string;
  className?: string;
}) {
  if (slides.count < 2) return null;
  return (
    <div dir="ltr" className={`pointer-events-none absolute inset-x-0 z-10 flex justify-center gap-2.5 ${className}`}>
      {Array.from({ length: slides.count }, (_, i) => (
        <button
          key={i}
          type="button"
          onClick={() => slides.select(i)}
          aria-label={`${label} ${i + 1}`}
          aria-current={i === slides.active}
          className={`pointer-events-auto relative h-2 rounded-full shadow-[0_0_0_1px_rgba(28,18,14,0.35)] transition-all duration-300 before:absolute before:-inset-x-1 before:-inset-y-3 ${
            i === slides.active ? "w-7 bg-white" : "w-2 bg-white/60 hover:bg-white/80"
          }`}
        />
      ))}
    </div>
  );
}
