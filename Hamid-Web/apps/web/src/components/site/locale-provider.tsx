"use client";

import { createContext, useContext } from "react";
import type { Locale } from "@hamid/core";
import { UI, translateError } from "@/lib/i18n/ui";

const LocaleContext = createContext<Locale>("en");

export function LocaleProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export const useLocale = () => useContext(LocaleContext);
export const useUi = () => UI[useLocale()];
export function useErrorText() {
  const locale = useLocale();
  return (message: string | null | undefined) => translateError(message, locale);
}
