import { BY_KEY, ENTRIES, SMALL_TALK, type Entry, type Text } from "./content";
import { takePeriod } from "./period";
import { correct, intentOf, isElsewhere, near, normalize, stem, tokens, withoutName, type Intent } from "./text";

/** Sure enough to answer outright; between the two he asks which one was meant. */
export const SURE = 0.66;
export const MAYBE = 0.4;

/** What people do to things. Asking to add is not asking to delete, however alike the rest is. */
const ACTIONS = new Set(["=add", "=edit", "=delete", "=off", "=on", "=sort", "=upload", "=cancel", "=approve", "=reject", "=print", "=export"]);

interface Ask { words: string[]; weight: number; said: Set<string> }
const asks = new Map<string, Ask[]>();
const known = new Set<string>();
const seenIn = new Map<string, number>();

/** The wording itself, small words included: «مين عمل ايه» and "who works here" are nothing but small words. */
const wording = (s: string) => new Set(normalize(s).split(" ").filter(Boolean).map((w) => stem(w)));
function alikeness(a: ReadonlySet<string>, b: ReadonlySet<string>): number {
  let both = 0;
  for (const w of a) if (b.has(w)) both++;
  return a.size + b.size ? (2 * both) / (a.size + b.size) : 0;
}

// Days are taken out of the wordings as they are out of a question, whatever today is.
const undated = (s: string) => takePeriod(s, 1_780_000_000_000).rest;
const read = (s: string) => tokens(undated(s)).filter((w) => !/^\d+$/.test(w));

for (const e of ENTRIES) {
  const said = [e.title.ar, e.title.en, ...e.ask.split("|")];
  const list = said.map(read);
  asks.set(e.key, list.map((words, i) => ({ words, weight: 0, said: wording(undated(said[i])) })));
  for (const w of new Set(list.flat())) {
    known.add(w);
    seenIn.set(w, (seenIn.get(w) ?? 0) + 1);
  }
}

/** A word many answers share says little about which one is meant. */
const weigh = (w: string) => (w.startsWith("=") ? 1.25 : 1) * (1 + Math.log(ENTRIES.length / (seenIn.get(w) ?? 0.6)));
for (const list of asks.values()) for (const a of list) a.weight = a.words.reduce((s, w) => s + weigh(w), 0);

export const words = (question: string) => {
  const out: string[] = [];
  for (const w of tokens(question)) {
    const c = correct(w, known);
    if (!out.includes(c)) out.push(c);
  }
  return out;
};

export const isKnown = (w: string) => known.has(w);

const FIT: Record<Intent, Partial<Record<Entry["kind"], number>>> = {
  how: { lesson: 0.1, live: -0.08, page: -0.02, fix: -0.05 },
  ask: { live: 0.1, fact: 0.03, lesson: -0.06, fix: -0.05 },
  why: { fix: 0.14, lesson: -0.06, live: -0.12 },
  what: { fact: 0.12, page: 0.03, live: -0.12, fix: -0.1 },
  where: { page: 0.1, lesson: 0.03, fix: -0.15 },
  none: { live: 0.02, fix: -0.04 },
};

/** Asking about oneself: «دوري ايه» is not «الادوار ايه». */
const MINE = /(^| )(انا|my|i|me|mine|am i|دوري|حسابي|صلاحياتي|بتاعي|بتاعتي|ليا|اقدر)( |$)/;
const LISTING = /(^| )(هات|هاتلي|وريني|وريلي|اعرض|اعرضلي|show|list|see|which|display|اخر|last|latest)( |$)/;
const COUNTING = /(^| )(كام|كم|عدد|how many|how much|number of|count|kam|bekam|بكام|total)( |$)/;

export interface Match { entry: Entry; score: number }

/** Nothing but filler words, so there is nothing to compare: it is known by its wording. */
const WHO_AM_I = /^(هو )?(انا مين|مين انا|من انا|انا ابقي مين|who am i|ana meen|ana min|meen ana)( هنا| here)?$/;

/** Every answer worth considering, best first, whoever is asking. */
export function match(question: string, intentFrom = question): Match[] {
  if (WHO_AM_I.test(normalize(question))) return [{ entry: BY_KEY.get("live:me")!, score: 1 }];
  // A bare number says how much or how many, never what about.
  const q = words(question).filter((w) => !/^\d+$/.test(w));
  const said = wording(question);
  if (said.size === 0 || isElsewhere(question)) return [];
  // In a long question a stray word he has never met matters little; when half of it is strange, he has not understood it.
  const strange = q.filter((w) => !known.has(w)).length;
  const total = q.reduce((s, w) => s + weigh(w) * (known.has(w) || strange * 2 >= q.length ? 1 : 0.45), 0);
  const plain = normalize(intentFrom);
  const doing = q.filter((w) => ACTIONS.has(w));
  const asking = COUNTING.test(plain) ? "ask" : intentOf(intentFrom);
  // «منين اغير السعر» asks how, not where.
  const intent = asking === "where" && doing.length ? "how" : asking;
  const out: Match[] = [];
  for (const entry of ENTRIES) {
    let best = 0;
    for (const ask of asks.get(entry.key)!) {
      const shared = ask.words.reduce((s, w) => s + (q.includes(w) ? weigh(w) : 0), 0);
      const alike = alikeness(said, ask.said);
      // Nothing but small words: only the same wording will do.
      if (!q.length) { if (!ask.words.length && alike >= 0.7) best = Math.max(best, alike); continue; }
      if (!shared) continue;
      let score = 0.55 * (shared / total) + 0.45 * (shared / ask.weight) + 0.12 * alike + (alike === 1 ? 0.08 : 0);
      const does = ask.words.filter((w) => ACTIONS.has(w));
      if (doing.length && !doing.some((w) => does.includes(w))) score -= does.length ? 0.22 : 0.12;
      else if (!doing.length && does.length && entry.kind === "lesson" && intent !== "how") score -= 0.05;
      best = Math.max(best, score);
    }
    if (best <= 0) continue;
    if (entry.key === "live:me" && !MINE.test(plain)) best -= 0.3;
    if (entry.kind === "page" && COUNTING.test(plain)) best -= 0.15;
    if (entry.kind === "page" && q.includes("=section") && !doing.length) best += 0.1;
    // «مش لاقي صفحة الخصومات» is a missing page, not a question about discounts.
    if (entry.key === "x:no-access" && q.includes("=visible") && q.includes("=section")) best += 0.2;
    // «الفروع فين» wants the addresses, not the page.
    if (entry.key === "live:branches" && intent === "where" && !q.includes("=section")) best += 0.15;
    if (entry.key === "live:orders-latest" && LISTING.test(plain)) best += 0.05;
    out.push({ entry, score: best + (FIT[intent][entry.kind] ?? 0) + (entry.popular ?? 0) / 4000 });
  }
  return out.sort((a, b) => b.score - a.score);
}

const chats = SMALL_TALK.map((c) => ({ ...c, forms: c.ask.split("|").map((a) => normalize(a)) }));
const HELLO = chats[0].forms;

/** Answers a greeting, a thank-you or «مين ديڤو؟»; only when the whole message is that. */
export function smallTalk(raw: string): { mood: string; text: Text } | null {
  const forms = new Set([normalize(raw), normalize(withoutName(raw))]);
  for (const n of forms) if (n) for (const c of chats) if (c.forms.includes(n)) return c;
  // A slip of the finger, word by word: «انا مين» is not a mistyped «انت مين».
  const alike = (x: string[], y: string[]) => x.length === y.length && x.every((w, i) => near(w, y[i]));
  for (const n of forms) if (n.length >= 5) for (const c of chats) if (c.forms.some((f) => alike(n.split(" "), f.split(" ")))) return c;
  return null;
}

/** «السلام عليكم، ازاي اضيف منتج» → «ازاي اضيف منتج». */
export function withoutHello(raw: string): string {
  const text = withoutName(raw);
  const n = normalize(text);
  for (const h of [...HELLO].sort((a, b) => b.length - a.length)) {
    if (n.startsWith(h + " ")) {
      const rest = n.slice(h.length + 1).replace(/^(و )?(ورحمه الله( وبركاته)?|بك|there) ?/, "");
      if (rest) return withoutName(rest);
    }
  }
  return text;
}

export const mayUse = (entry: Entry, permissions: readonly string[]) => !entry.needs || entry.needs.some((p) => permissions.includes(p));
export const entryOf = (key: string) => BY_KEY.get(key);
