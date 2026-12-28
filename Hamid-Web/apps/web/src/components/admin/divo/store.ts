"use client";

import { useSyncExternalStore } from "react";
import type { Choice, Lang, Reply } from "@/lib/divo/answer";

export type Mood =
  | "greeting" | "happy" | "thinking" | "unsure" | "explaining" | "confident" | "working"
  | "wink" | "sad" | "surprised" | "sleepy" | "celebrating" | "error";

export interface Message {
  id: number;
  from: "me" | "divo";
  text: string;
  reply?: Reply;
  /** What was asked, so an answer that missed can be reported. */
  question?: string;
  reported?: boolean;
}
export interface Tour {
  title: string;
  lang: Lang;
  steps: NonNullable<Reply["steps"]>;
  at: number;
}
interface State {
  open: boolean;
  messages: Message[];
  tour: Tour | null;
  /** Shown for a moment after the last step. */
  done: Lang | null;
}

const EMPTY: State = { open: false, messages: [], tour: null, done: null };
let state: State = EMPTY;
let owner: string | null = null;
const listeners = new Set<() => void>();
const KEY = "divo";

/**
 * The conversation lives in this browser tab only, and belongs to one account: figures one
 * person was shown are gone when somebody else signs in here.
 */
export function restore(user: string) {
  if (owner === user) return;
  owner = user;
  let next = EMPTY;
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as { user: string; state: State } | null;
    if (saved?.user === user) next = { ...EMPTY, ...saved.state, done: null };
    else sessionStorage.removeItem(KEY);
  } catch {}
  state = next;
  listeners.forEach((l) => l());
}

export function update(change: Partial<State> | ((s: State) => Partial<State>)) {
  state = { ...state, ...(typeof change === "function" ? change(state) : change) };
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ user: owner, state: { ...state, messages: state.messages.slice(-40) } }));
  } catch {}
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useDivo = () => useSyncExternalStore(subscribe, () => state, () => EMPTY);
export const snapshot = () => state;

export type { Choice, Lang, Reply };
