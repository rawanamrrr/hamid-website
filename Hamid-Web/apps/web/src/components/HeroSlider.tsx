"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import type { HeroSlideView } from "@/lib/content/queries";
import { addToCartAction } from "@/lib/cart/actions";
import { sized } from "@/lib/media/resize";
import { useUi } from "@/components/site/locale-provider";
import { SlideDots, SwipeSlides, useSlides } from "@/components/site/swipe-slides";
import { notifyAddedToCart } from "@/lib/cart/added-to-cart-bus";

export interface HeroCopy {
  kicker: string;
  title: string;
  subtitle: string;
  shopCoffee: string;
  ourStory: string;
}

export interface HeroCartProduct {
  name: string;
  image: string;
  price: string;
}

const SLIDE_INTERVAL_MS = 6000;

/**
 * Phones zoom into the artwork. These slides carry the brand name off-centre, so the zoom is
 * shifted to keep it whole; keyed by the picture's media id, every other slide is centred.
 */
const PHONE_FOCUS: Record<string, string> = {
  c0dsdzwm2tb2syefvs15: "60%",
  vxx2crxvi3dz2lisbsuz: "34%",
};

function phoneFocus(url: string): string {
  return PHONE_FOCUS[Object.keys(PHONE_FOCUS).find((id) => url.includes(id)) ?? ""] ?? "50%";
}

/** Admin encodes "add this product to the cart" as the string "cart:<id>" in a link field — see LinkPicker's cartActionValue(). */
function parseCartProductId(href: string | null | undefined): number | null {
  const match = href?.match(/^cart:(\d+)$/);
  return match ? Number(match[1]) : null;
}

function isPictureOnly(s: HeroSlideView): boolean {
  return s.id !== 0 && !s.title && !s.subtitle && !s.ctaText && !s.ctaText2;
}

/**
 * Renders a slide's link destination as either a normal navigable link, or —
 * when the admin picked "Add to cart" for that destination — a button that
 * adds the product to the cart in place, without leaving the homepage.
 */
function HeroAction({
  href,
  className,
  ariaLabel,
  tabIndex,
  products,
  children,
}: {
  href: string | null | undefined;
  className: string;
  ariaLabel?: string;
  tabIndex?: number;
  products: Record<number, HeroCartProduct>;
  children: React.ReactNode;
}) {
  const cartProductId = parseCartProductId(href);
  const [pending, startTransition] = useTransition();
  const [added, setAdded] = useState(false);

  if (cartProductId != null) {
    const product = products[cartProductId];
    return (
      <button
        type="button"
        className={className}
        tabIndex={tabIndex}
        disabled={pending}
        onClick={() => {
          startTransition(async () => {
            const res = await addToCartAction(cartProductId, 1);
            if (!("error" in res)) {
              setAdded(true);
              setTimeout(() => setAdded(false), 1500);
              notifyAddedToCart(
                product ? { name: product.name, image: product.image, meta: product.price } : {},
              );
            }
          });
        }}
      >
        {added ? "✓" : children}
      </button>
    );
  }

  if (!href) return null;

  return (
    <Link href={href} aria-label={ariaLabel} tabIndex={tabIndex} className={className}>
      {children}
    </Link>
  );
}

/**
 * Homepage hero. One slide renders as a static hero; multiple slides
 * advance automatically and can be swiped by hand, with dot navigation. Slide text falls back to the
 * site dictionary copy when a slide has no override of its own.
 *
 * Mobile is composed bottom-up (content anchored to the lower edge over a
 * bottom scrim) — portrait screens read this as intentional art direction,
 * where the desktop's vertically-centred, side-lit layout felt unbalanced.
 */
export function HeroSlider({
  slides,
  copy,
  cartProducts = {},
}: {
  slides: HeroSlideView[];
  copy: HeroCopy;
  /** Product name/image/price, keyed by id — used only to show a nice "added to cart" toast for slides configured with an "Add to cart" destination. */
  cartProducts?: Record<number, HeroCartProduct>;
}) {
  const ui = useUi();
  const carousel = useSlides(slides.length, SLIDE_INTERVAL_MS);
  const { active } = carousel;
  // Later slides download only after the page has settled, so the first one paints sooner.
  const [loadAll, setLoadAll] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLoadAll(true), 3000);
    return () => clearTimeout(timer);
  }, []);
  const many = slides.length > 1;

  const slide = slides[active];
  // A real admin slide (id !== 0 — 0 is the synthetic built-in fallback) with
  // no title, subtitle, or buttons of its own renders as a bare image.
  const isBare = !!slide && isPictureOnly(slide);
  // Picture slides fill the frame edge to edge. 600:311 is the shape of the main artwork; the
  // wider 3.2:1 banners only lose their empty side margins in it. Phones get a taller 3:2 frame,
  // the most zoom that keeps the brand name uncut. The 4:5 frame is used only when every slide
  // has a phone picture.
  const picturesOnly = slides.every(isPictureOnly);
  const phonePictures = slides.every((s) => s.mobileImageUrl);
  const frame = !picturesOnly
    ? "min-h-[56svh] md:min-h-[600px]"
    : phonePictures
      ? "aspect-[4/5] md:aspect-[600/311] xl:aspect-auto xl:h-[600px]"
      : "aspect-[3/2] sm:aspect-[600/311] xl:aspect-auto xl:h-[600px]";

  return (
    <section className={`relative flex items-end overflow-hidden bg-[#1C120E] md:items-center ${frame}`}>
      <SwipeSlides slides={carousel} onTouched={() => setLoadAll(true)}>
        {(i, isActive) => {
          const s = slides[i];
          const show = i === 0 || loadAll;
          const phoneUrl = (!picturesOnly || phonePictures) && s.mobileImageUrl ? s.mobileImageUrl : s.imageUrl;
          const bg = (
            <>
              <div className="absolute inset-0 bg-cover bg-center md:hidden" style={{ backgroundImage: show ? `url('${sized(phoneUrl, 1920)}')` : undefined, backgroundPositionX: phoneFocus(phoneUrl) }} />
              <div className="absolute inset-0 hidden bg-cover bg-center md:block" style={{ backgroundImage: show ? `url('${sized(s.imageUrl, 1920)}')` : undefined }} />
              {/* Mobile: bottom-up scrim under the content. Desktop: classic side light. */}
              {!isPictureOnly(s) && (
                <>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10 md:hidden" />
                  <div className="absolute inset-0 hidden bg-gradient-to-r from-black/70 via-black/40 to-transparent md:block rtl:md:bg-gradient-to-l" />
                </>
              )}
            </>
          );
          return s.imageLinkUrl ? (
            <HeroAction
              href={s.imageLinkUrl}
              ariaLabel={ui.viewSlide}
              className="absolute inset-0 block w-full text-start"
              tabIndex={isActive ? 0 : -1}
              products={cartProducts}
            >
              {bg}
            </HeroAction>
          ) : (
            bg
          );
        }}
      </SwipeSlides>

      {!isBare && (
        <div className={`pointer-events-none relative z-10 mx-auto w-full max-w-[1280px] px-5 pt-24 md:px-16 md:py-0 ${many ? "pb-14" : "pb-10"} md:pb-0`}>
          <div className="max-w-2xl space-y-4 text-white md:space-y-7">
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#FFE2C6] md:text-xs">
              {copy.kicker}
            </p>
            <h1 className="font-[family-name:var(--font-plus-jakarta)] text-[1.9rem] font-bold leading-[1.12] tracking-tight md:text-5xl md:leading-[1.1]">
              {slide?.title || copy.title}
            </h1>
            <p className="max-w-lg text-[15px] leading-relaxed text-[#FEE5C9] md:text-lg">
              {slide?.subtitle || copy.subtitle}
            </p>
            <div className="pointer-events-auto flex w-fit flex-col gap-2.5 pt-1 sm:flex-row md:gap-4 md:pt-0">
              <HeroAction
                href={slide?.linkUrl || "/store"}
                products={cartProducts}
                className="flex h-12 items-center justify-center rounded-full bg-[#57392D] px-8 text-xs font-semibold uppercase tracking-widest text-white shadow-lg transition-colors hover:bg-[#412B22] md:h-auto md:px-10 md:py-4"
              >
                {slide?.ctaText || copy.shopCoffee}
              </HeroAction>
              {/* Button 2: a real slide only gets one if it configured its own; the
                  synthetic default fallback slide always shows "Our Story". */}
              {slide?.id === 0 ? (
                <Link
                  href="/about"
                  className="flex h-12 items-center justify-center rounded-full border border-white/70 px-8 text-xs font-semibold uppercase tracking-widest text-white backdrop-blur-[2px] transition-all hover:bg-white hover:text-black md:h-auto md:border-white md:px-10 md:py-4"
                >
                  {copy.ourStory}
                </Link>
              ) : (
                slide?.ctaText2 && (
                  <HeroAction
                    href={slide.link2Url || "/store"}
                    products={cartProducts}
                    className="flex h-12 items-center justify-center rounded-full border border-white/70 px-8 text-xs font-semibold uppercase tracking-widest text-white backdrop-blur-[2px] transition-all hover:bg-white hover:text-black md:h-auto md:border-white md:px-10 md:py-4"
                  >
                    {slide.ctaText2}
                  </HeroAction>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {isBare && <h1 className="sr-only">{copy.title}</h1>}

      <SlideDots slides={carousel} label={ui.slide} className="bottom-3 md:bottom-5" />
    </section>
  );
}
