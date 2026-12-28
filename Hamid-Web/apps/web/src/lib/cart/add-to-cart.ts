"use client";

import { useSyncExternalStore } from "react";
import { addToCartAction } from "./actions";

let adding = 0;
const listeners = new Set<() => void>();

function change(by: number) {
  adding += by;
  listeners.forEach((l) => l());
}

/** Adds to the cart and lets the cart page know while the request is still on its way. */
export async function addToCart(productId: number, quantity = 1) {
  change(1);
  try {
    return await addToCartAction(productId, quantity);
  } finally {
    change(-1);
  }
}

/** True while a product is being added, including when the customer has already moved to another page. */
export function useAddingToCart(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => adding > 0,
    () => false,
  );
}
