"use client";

import { sized } from "@/lib/media/resize";
import { useUi } from "./locale-provider";
import { SlideDots, SwipeSlides, useSlides } from "./swipe-slides";

/** Swipeable banner background for the menu and store intros, from the admin-managed hero images. */
export function SwipeHeroBackground({ images }: { images: { desktopUrl: string; mobileUrl: string | null }[] }) {
  const ui = useUi();
  const slides = useSlides(images.length, 6000);
  if (images.length === 0) return null;

  return (
    <div className="absolute inset-0 z-0">
      <SwipeSlides slides={slides}>
        {(i) => (
          <>
            <div className="absolute inset-0 bg-cover bg-center md:hidden" style={{ backgroundImage: `url('${sized(images[i].mobileUrl || images[i].desktopUrl, 900)}')` }} />
            <div className="absolute inset-0 hidden bg-cover bg-center md:block" style={{ backgroundImage: `url('${sized(images[i].desktopUrl, 1920)}')` }} />
            <div className="absolute inset-0 bg-black/55" />
          </>
        )}
      </SwipeSlides>
      <SlideDots slides={slides} label={ui.slide} className="bottom-3" />
    </div>
  );
}
