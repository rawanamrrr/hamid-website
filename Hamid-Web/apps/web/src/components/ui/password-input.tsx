"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { useUi } from "@/components/site/locale-provider";

export const PasswordInput = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => {
    const ui = useUi().password;
    const [visible, setVisible] = React.useState(false);
    return (
      <div className="relative">
        <input
          ref={ref}
          type={visible ? "text" : "password"}
          className={cn(
            "flex h-11 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-4 pe-11 text-base md:text-sm text-on-surface placeholder:text-[#7D6B5D] focus:outline-none focus:ring-2 focus:ring-[#57392D]/60 disabled:cursor-not-allowed disabled:opacity-50",
            className,
          )}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? ui.hide : ui.show}
          className="absolute inset-y-0 end-0 flex w-11 items-center justify-center text-on-surface-variant hover:text-on-surface"
        >
          {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </div>
    );
  },
);
PasswordInput.displayName = "PasswordInput";
