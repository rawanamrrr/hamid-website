"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useTransition } from "react";
import { Minus, Plus, ShoppingCart } from "lucide-react";
import { addToCartAction } from "@/lib/cart/actions";
import { notifyAddedToCart } from "@/lib/cart/added-to-cart-bus";
import { useErrorText, useUi } from "@/components/site/locale-provider";
import { SwipeSlides, useSlides } from "@/components/site/swipe-slides";
import type { StoreProductDetailView } from "@/lib/store/queries";

export function ProductDetail({
  product,
  dict,
}: {
  product: StoreProductDetailView;
  dict: { addToCart: string; added: string; outOfStock: string };
}) {
  const ui = useUi();
  const err = useErrorText();
  const validImages = product.images.filter((img) => Boolean(img?.url));
  const images = validImages.length > 0 ? validImages : (product.image ? [{ url: product.image, alt: product.alt }] : []);

  const gallery = useSlides(images.length);
  const [broken, setBroken] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [pending, startTransition] = useTransition();
  const [added, setAdded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const outOfStock = product.stockQty <= 0;

  // Phones always show the pinned buy bar. Wider screens have the controls next to the
  // picture, and the bar takes over whenever those are scrolled out of view.
  const inlineControls = useRef<HTMLDivElement>(null);
  const [inlineVisible, setInlineVisible] = useState(true);
  useEffect(() => {
    const el = inlineControls.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setInlineVisible(entry.isIntersecting), { rootMargin: "-64px 0px 0px 0px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, [outOfStock]);

  function handleAddToCart() {
    setError(null);
    startTransition(async () => {
      const res = await addToCartAction(product.id, quantity);
      if ("error" in res) {
        setError(res.error);
        return;
      }
      setAdded(true);
      setTimeout(() => setAdded(false), 1500);
      notifyAddedToCart({ name: product.name, image: product.image, meta: [product.tag, product.price].filter(Boolean).join(" · ") });
    });
  }

  const stepButton = "flex h-10 w-10 items-center justify-center rounded-full text-[#000000] hover:bg-[#FCE8CD]";
  const stepper = (
    <div className="flex shrink-0 items-center rounded-full border border-[#8E7B6A]/40 px-1 py-0.5 sm:gap-2">
      <button type="button" aria-label={ui.decrease} onClick={() => setQuantity((q) => Math.max(1, q - 1))} className={stepButton}>
        <Minus size={14} />
      </button>
      <span className="w-6 text-center text-sm font-semibold">{quantity}</span>
      <button type="button" aria-label={ui.increase} onClick={() => setQuantity((q) => Math.min(product.stockQty, q + 1))} className={stepButton}>
        <Plus size={14} />
      </button>
    </div>
  );
  const buyButton = (
    <button
      type="button"
      onClick={handleAddToCart}
      disabled={pending}
      className={`${added ? "pulse-confirm " : ""}flex h-12 min-w-0 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-black px-4 text-sm font-semibold text-white transition-colors hover:bg-[#57392D] disabled:opacity-60`}
    >
      {added ? "✓" : <ShoppingCart size={16} />}
      {added ? dict.added : dict.addToCart}
    </button>
  );

  return (
    <div className="grid gap-10 md:grid-cols-2">
      {/* Gallery */}
      <div>
        <div className="relative aspect-square overflow-hidden rounded-3xl bg-[#FCE8CD]">
          {images.length === 0 ? (
            <GalleryPlaceholder />
          ) : (
            <SwipeSlides slides={gallery}>
              {(i) =>
                broken.includes(images[i].url) ? (
                  <GalleryPlaceholder />
                ) : (
                  <Image
                    src={images[i].url}
                    alt={images[i].alt || ""}
                    fill
                    priority={i === 0}
                    draggable={false}
                    sizes="(max-width: 768px) 100vw, 480px"
                    className="object-cover"
                    onError={() => setBroken((b) => [...b, images[i].url])}
                  />
                )
              }
            </SwipeSlides>
          )}
          {product.badge && (
            <span className="pointer-events-none absolute top-4 start-4 z-10 rounded-full bg-[#57392D] px-3 py-1 text-xs uppercase tracking-tighter text-white">
              {product.badge}
            </span>
          )}
        </div>
        {images.length > 1 && (
          <div className="mt-4 flex gap-3">
            {images.map((img, i) => {
              if (!img.url) return null;
              return (
                <button
                  key={img.url + i}
                  aria-label={`${product.name} ${i + 1}`}
                  aria-pressed={i === gallery.active}
                  type="button"
                  onClick={() => gallery.select(i)}
                  className={`h-16 w-16 overflow-hidden rounded-xl border-2 ${i === gallery.active ? "border-[#57392D]" : "border-transparent"}`}
                >
                  <Image src={img.url} alt={img.alt || ""} width={64} height={64} className="h-full w-full object-cover" />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Info */}
      <div>
        {product.rating != null && (
          <span className="mb-2 flex items-center gap-1 text-xs font-semibold text-[#57392D]">
            <span aria-hidden="true" className="flex items-center gap-1">
              {product.rating}{" "}
              <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>
                star
              </span>
            </span>
            <span className="sr-only">{product.rating} {ui.outOf5}</span>
          </span>
        )}
        <h1 className="font-[family-name:var(--font-plus-jakarta)] text-3xl font-bold text-black md:text-4xl">{product.name}</h1>
        <div className="mt-3 flex items-baseline gap-3">
          <span className={`text-2xl font-semibold ${product.compareAtPrice ? "text-red-600" : "text-[#57392D]"}`}>{product.price}</span>
          {product.compareAtPrice && <span className="text-lg text-[#6F5D4E] line-through">{product.compareAtPrice}</span>}
        </div>

        {product.description && <p className="mt-6 leading-relaxed text-[#4A3026]">{product.description}</p>}
        {product.notes && <p className="mt-3 text-sm italic leading-relaxed text-[#6F5D4E]">{product.notes}</p>}

        {outOfStock ? (
          <p className="mt-8 text-sm font-semibold text-error">{dict.outOfStock}</p>
        ) : (
          <div ref={inlineControls} className="mt-8 hidden items-center gap-4 md:flex">
            {stepper}
            {buyButton}
          </div>
        )}
        {error && <p className="mt-3 text-sm text-error">{err(error)}</p>}
      </div>

      {!outOfStock && (
        <div
          data-dock={inlineVisible ? "md" : "all"}
          className={`fixed inset-x-0 bottom-0 z-40 border-t border-[#57392D]/15 bg-[#EEE5D4] shadow-[0_-8px_24px_-8px_rgba(28,18,14,0.25)] transition-[transform,visibility] duration-300 ${
            inlineVisible ? "md:invisible md:translate-y-full" : ""
          }`}
        >
          {error && <p className="px-4 pt-2 text-center text-sm text-error">{err(error)}</p>}
          <div className="mx-auto flex h-[4.75rem] max-w-5xl items-center gap-3 px-4 md:gap-6 md:px-16">
            <div className="flex min-w-0 shrink-0 items-center gap-3 md:flex-1">
              {product.image && (
                <Image src={product.image} alt="" width={48} height={48} className="hidden h-12 w-12 shrink-0 rounded-xl object-cover md:block" />
              )}
              <div className="min-w-0">
                <p className="hidden truncate text-sm font-semibold text-black md:block">{product.name}</p>
                <p className={`whitespace-nowrap text-sm font-bold ${product.compareAtPrice ? "text-red-600" : "text-[#57392D]"}`}>{product.price}</p>
              </div>
            </div>
            {stepper}
            <div className="flex min-w-0 flex-1 md:max-w-60">{buyButton}</div>
          </div>
        </div>
      )}
    </div>
  );
}

function GalleryPlaceholder() {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <span className="material-symbols-outlined text-6xl text-[#6F5D4E]">local_cafe</span>
    </div>
  );
}
