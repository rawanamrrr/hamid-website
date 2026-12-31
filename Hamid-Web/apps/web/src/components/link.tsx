"use client";

import NextLink, { useLinkStatus } from "next/link";
import { createPortal } from "react-dom";
import type { ComponentProps } from "react";
import { useLocale } from "@/components/site/locale-provider";
import { withLocalePrefix } from "@/lib/i18n/client";

/** A thin bar along the top while the next page is on its way, so a tap is always answered at once. */
function Progress() {
  const { pending } = useLinkStatus();
  // In <body>: inside a card that moves on hover, "fixed" would mean that card.
  return pending ? createPortal(<span className="nav-progress" aria-hidden="true" />, document.body) : null;
}

/**
 * Use instead of next/link. Links are written without the language ("/store");
 * going there as is cost an extra round trip, as the server answered with a
 * redirect to "/en/store" first.
 */
export default function Link({ href, children, ...props }: ComponentProps<typeof NextLink>) {
  const locale = useLocale();
  return (
    <NextLink href={typeof href === "string" ? withLocalePrefix(href, locale) : href} {...props}>
      {children}
      <Progress />
    </NextLink>
  );
}
