"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useUi } from "./locale-provider";

/** Horizontal product carousel with working previous/next buttons on desktop. */
export function ScrollRow({ title, children }: { title: string; children: React.ReactNode }) {
  const ui = useUi();
  const ref = useRef<HTMLDivElement>(null);
  const button = "w-12 h-12 rounded-full border border-[#6F5D4E] flex items-center justify-center hover:bg-[#57392D] hover:text-white transition-colors";
  return (
    <>
      <div className="flex justify-between items-center mb-8 md:mb-12">
        <h2 className="font-[family-name:var(--font-plus-jakarta)] text-2xl md:text-[32px] font-semibold text-black">{title}</h2>
        {/* dir="ltr": previous/next in a carousel shouldn't invert with the page language. */}
        <div className="hidden md:flex gap-4" dir="ltr">
          <button type="button" aria-label={ui.previous} className={button} onClick={() => ref.current?.scrollBy({ left: -324, behavior: "smooth" })}>
            <ChevronLeft size={22} aria-hidden="true" />
          </button>
          <button type="button" aria-label={ui.next} className={button} onClick={() => ref.current?.scrollBy({ left: 324, behavior: "smooth" })}>
            <ChevronRight size={22} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div ref={ref} className="flex gap-4 md:gap-6 overflow-x-auto no-scrollbar pb-4 -mx-5 px-5 md:mx-0 md:px-0" dir="ltr">
        {children}
      </div>
    </>
  );
}
