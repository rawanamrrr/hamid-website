"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "@/components/link";
import Image from "next/image";
import { Loader2, Minus, Plus, Trash2 } from "lucide-react";
import { addToCartAction, updateCartItemQuantityAction, removeCartItemAction } from "@/lib/cart/actions";
import { useAddingToCart } from "@/lib/cart/add-to-cart";
import { formatMoney } from "@hamid/core";
import { useErrorText, useLocale, useUi } from "@/components/site/locale-provider";
import type { CartLineView } from "@/lib/cart/queries";
import type { Dictionary } from "@/lib/i18n";

export function CartView({ lines, subtotalCents, dict }: { lines: CartLineView[]; subtotalCents: number; dict: Pick<Dictionary, "cart"> }) {
  const router = useRouter();
  const ui = useUi();
  const locale = useLocale();
  const err = useErrorText();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [removed, setRemoved] = useState<CartLineView | null>(null);

  useEffect(() => {
    if (!removed) return;
    const timer = setTimeout(() => setRemoved(null), 8000);
    return () => clearTimeout(timer);
  }, [removed]);

  // Someone who taps "Add" and opens the cart straight away gets here before the
  // product does; without this the page stayed empty until a manual reload.
  const adding = useAddingToCart();
  const wasAdding = useRef(adding);
  useEffect(() => {
    if (wasAdding.current && !adding) startTransition(() => router.refresh());
    wasAdding.current = adding;
  }, [adding, router]);

  function run(action: () => Promise<{ error: string } | object>, onDone?: () => void) {
    setError(null);
    startTransition(async () => {
      const res = await action();
      // A change already comes back with the updated cart; only a refusal needs asking again.
      if ("error" in res) {
        setError(res.error as string);
        router.refresh();
      } else onDone?.();
    });
  }

  const setQuantity = (lineId: number, quantity: number) => run(() => updateCartItemQuantityAction(lineId, quantity));
  const remove = (line: CartLineView) => run(() => removeCartItemAction(line.id), () => setRemoved(line));

  const notices = (
    <>
      {error && <p role="alert" className="mb-4 rounded-xl bg-error-container px-4 py-3 text-sm text-on-error-container">{err(error)}</p>}
      {removed && (
        <div role="status" className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-[#3A261E] px-4 py-3 text-sm text-white">
          <span className="min-w-0">{removed.name} {ui.cart.removed}</span>
          <button
            type="button"
            disabled={pending}
            onClick={() => run(() => addToCartAction(removed.productId, removed.quantity), () => setRemoved(null))}
            className="shrink-0 px-2 py-1 font-bold text-[#FFE2C6] underline"
          >
            {ui.cart.undo}
          </button>
        </div>
      )}
    </>
  );

  if (lines.length === 0) {
    return (
      <div className="py-16 text-center">
        {notices}
        {adding || pending ? (
          <p role="status" className="flex items-center justify-center gap-2 text-on-surface-variant">
            <Loader2 size={18} className="animate-spin" aria-hidden="true" /> {ui.cart.adding}
          </p>
        ) : (
          <p className="text-on-surface-variant">{dict.cart.empty}</p>
        )}
        <Link href="/store" className="mt-4 inline-block font-semibold text-primary hover:underline">
          {dict.cart.continueShopping}
        </Link>
      </div>
    );
  }

  return (
    <>
    {notices}
    <div className="grid gap-8 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        {lines.map((line) => (
          <div key={line.id} className="flex gap-3 sm:gap-4 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-3 sm:p-4">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-surface-container">
              {line.image && <Image src={line.image} alt={line.name} fill sizes="80px" className="object-cover" />}
            </div>
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-medium text-on-surface">{line.name}</p>
                  <p className="text-sm text-on-surface-variant">{formatMoney(line.unitPriceCents, "EGP", locale)}</p>
                </div>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => remove(line)}
                  aria-label={`${ui.cart.remove} ${line.name}`}
                  className="-m-1.5 shrink-0 p-3 text-error hover:opacity-70"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={pending}
                    aria-label={`${ui.decrease} ${line.name}`}
                    onClick={() => (line.quantity > 1 ? setQuantity(line.id, line.quantity - 1) : remove(line))}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-outline-variant text-on-surface disabled:opacity-50"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-6 text-center text-sm">{line.quantity}</span>
                  <button
                    type="button"
                    disabled={pending || line.quantity >= line.stockQty}
                    aria-label={`${ui.increase} ${line.name}`}
                    onClick={() => setQuantity(line.id, line.quantity + 1)}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-outline-variant text-on-surface disabled:opacity-50"
                  >
                    <Plus size={14} />
                  </button>
                </div>
                <p className="whitespace-nowrap font-semibold text-on-surface">{formatMoney(line.lineTotalCents, "EGP", locale)}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="h-fit rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-6">
        <div className="flex items-center justify-between text-sm text-on-surface-variant">
          <span>{dict.cart.subtotal}</span>
          <span className="font-semibold text-on-surface">{formatMoney(subtotalCents, "EGP", locale)}</span>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-on-surface-variant">{ui.cart.deliveryNote}</p>
        <Link
          href="/checkout"
          className="mt-6 flex h-12 w-full items-center justify-center rounded-full bg-primary text-sm font-semibold text-on-primary hover:opacity-90"
        >
          {dict.cart.checkout}
        </Link>
      </div>
    </div>
    </>
  );
}
