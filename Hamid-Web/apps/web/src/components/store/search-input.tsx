"use client";

import { useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { useLocale, useUi } from "@/components/site/locale-provider";

export function StoreSearchInput({ placeholder }: { placeholder: string }) {
  const ui = useUi();
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const q = searchParams.get("q") ?? "";
  const [value, setValue] = useState(q);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync the input when the URL changes externally (back/forward, category
  // links) — adjusted during render per React's "derived state" guidance.
  const [lastQ, setLastQ] = useState(q);
  if (q !== lastQ) {
    setLastQ(q);
    setValue(q);
  }

  function pushQuery(next: string) {
    const params = new URLSearchParams(searchParams);
    if (next.trim()) params.set("q", next.trim());
    else params.delete("q");
    router.push(`/${locale}/store?${params.toString()}`);
  }

  function onChange(next: string) {
    setValue(next);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => pushQuery(next), 400);
  }

  return (
    <div className="relative mx-auto mb-8 w-full max-w-md">
      <Search size={16} className="pointer-events-none absolute inset-y-0 start-4 my-auto text-[#6F5D4E]" aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full rounded-full border border-[#8E7B6A] bg-white py-2.5 ps-11 pe-11 text-base md:text-sm text-[#000000] placeholder:text-[#6F5D4E] focus:border-[#57392D] focus:outline-none [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => {
            setValue("");
            pushQuery("");
          }}
          aria-label={ui.clearSearch}
          className="absolute inset-y-0 end-4 my-auto text-[#6F5D4E] hover:text-black"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}
