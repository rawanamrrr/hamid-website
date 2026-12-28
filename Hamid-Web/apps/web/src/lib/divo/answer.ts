import { ENTRIES, type Entry, type Step, type Text } from "./content";
import { entryOf, isKnown, match, MAYBE, mayUse, smallTalk, SURE, withoutHello, words } from "./engine";
import { can, findCustomer, LIVE_ANSWERS, named, orderCard, thingCard, things, TIMED, trueNow, type Ask, type Live, type Row } from "./live";
import { takePeriod } from "./period";
import { intentOf, languageOf, tokens } from "./text";

export type Lang = "ar" | "en";
export interface Person { id: number; name: string; email: string; roles: string[]; permissions: string[] }
export interface Choice { key: string; label: string }
export interface Reply {
  kind: "answer" | "choose" | "unknown" | "denied" | "chat";
  lang: Lang;
  mood: string;
  text: string;
  key?: string;
  steps?: { page: string; target?: string; note: string; click?: boolean }[];
  rows?: Row[];
  /** The screen it is about. */
  link?: string;
  choices?: Choice[];
  see?: Choice[];
  /** What a follow-up such as «وامبارح؟» would be about. */
  last?: { key: string; text: string };
}

const MOOD: Record<Entry["kind"], string> = { page: "working", lesson: "explaining", fact: "confident", fix: "thinking", live: "confident" };
const say = (l: Lang, ar: string, en: string) => (l === "ar" ? ar : en);
const choice = (e: Entry, l: Lang): Choice => ({ key: e.key, label: e.title[l] });

const steps = (list: Step[], l: Lang) => list.map((s) => ({ page: s.page, target: s.target, note: s.note[l], click: s.click }));

function seeAlso(keys: (string | undefined)[], l: Lang, user: Person, not?: string): Choice[] {
  return [...new Set(keys)]
    .map((k) => (k ? entryOf(k) : undefined))
    .filter((e): e is Entry => !!e && e.key !== not && mayUse(e, user.permissions))
    .slice(0, 3)
    .map((e) => choice(e, l));
}

function fromLive(r: Live, l: Lang, user: Person, key?: string, more: string[] = []): Reply {
  return { kind: "answer", lang: l, mood: r.mood ?? "confident", text: r.text[l], rows: r.rows?.length ? r.rows : undefined, link: r.link, key, see: seeAlso([...(r.see ?? []), ...more], l, user, key) };
}

/** One entry's full answer. */
export async function tell(key: string, a: Ask, more: string[] = []): Promise<Reply | null> {
  const e = entryOf(key);
  if (!e) return null;
  if (!mayUse(e, a.user.permissions)) return denied(e, a.lang);
  if (e.kind === "live") {
    const r = fromLive(await LIVE_ANSWERS[key](a), a.lang, a.user, key, more);
    return TIMED.has(key) ? { ...r, last: { key, text: a.text } } : r;
  }
  return {
    kind: "answer", lang: a.lang, mood: MOOD[e.kind], key, text: (e.text as Text)[a.lang],
    steps: e.steps ? steps(e.steps, a.lang) : undefined, link: e.page, see: seeAlso([...more, ...(e.see ?? [])], a.lang, a.user, key),
  };
}

function denied(e: Entry, l: Lang): Reply {
  return {
    kind: "denied", lang: l, mood: "surprised", key: e.key,
    text: say(l, `هذا يحتاج إلى صلاحية ليست في حسابك (${e.title.ar}). اطلبها من مسؤول المستخدمين.`, `That needs a permission your account doesn't have (${e.title.en}). Ask whoever manages users to add it.`),
  };
}

/** What about a product can be read off its card; anything else needs its own answer. */
const ON_CARD = new Set("=price =size =stock =low =category =status =visible =image =name =description =is_off =on =menu =store =product =item =revenue =sell =best =order =missing =compare =website =latest =customer".split(" "));
const DOING = new Set("=add =edit =delete =off =sort =upload =approve =cancel".split(" "));

const FIND_ORDER = /\bha[-\s]?\d{6}[-\s]?[0-9a-f]{0,8}\b/i;

function moneyless(raw: string): string {
  return raw.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

/** Words of a question that mean nothing to him: most likely somebody's name. */
function strange(text: string): string[] {
  return text.split(/[\s,.;:!؟?،"'«»()]+/).filter((w) => {
    if (w.length < 3) return false;
    const [x] = tokens(w);
    return x && !x.startsWith("=") && !isKnown(x) && !/^\d+$/.test(x);
  });
}

/** Reads a question and answers it, as far as this person may know. */
export async function answer(raw: string, user: Person, site: Lang, last?: { key: string; text: string } | null): Promise<Reply> {
  const lang = languageOf(raw, site);
  const chat = smallTalk(raw);
  if (chat) return { kind: "chat", lang, mood: chat.mood, text: chat.text[lang] };

  const asked = withoutHello(moneyless(raw));
  const now = await trueNow();
  const { period, rest } = takePeriod(asked, now);
  const q = words(rest);
  const a: Ask = { lang, text: rest, q, period, now, user };

  // An order, by its number or the end of it.
  const orderNo = asked.match(FIND_ORDER)?.[0].replace(/\s/g, "-") ?? (q.includes("=order") ? asked.match(/(?:^|[\s#])((?=[0-9a-f]*\d)[0-9a-f]{4,8})(?=$|[\s؟?])/i)?.[1] : undefined);
  if (orderNo && !/^20\d\d$/.test(orderNo)) {
    if (!can(a, "orders.view")) return denied(entryOf("p:orders")!, lang);
    const r = await orderCard(a, orderNo);
    if (r) return fromLive(r, lang, user);
    if (FIND_ORDER.test(asked) || orderNo.length >= 6) return { kind: "answer", lang, mood: "sad", text: say(lang, `لم أجد طلبًا برقم ${orderNo.toUpperCase()}. راجع الرقم وحاول من جديد.`, `I found no order numbered ${orderNo.toUpperCase()}. Check the number and try again.`), link: "/admin/orders" };
  }
  // A customer, by phone or email.
  const contact = asked.match(/[^\s@]+@[^\s@]+\.[^\s@]+/)?.[0] ?? asked.match(/\+?\d[\d\s-]{7,15}\d/)?.[0].replace(/[\s-]/g, "");
  if (contact && can(a, "customers.view")) {
    const r = await findCustomer(a, [contact]);
    return r ? fromLive(r, lang, user) : { kind: "answer", lang, mood: "sad", text: say(lang, `لم أجد عميلًا ببيانات ${contact}.`, `I found no customer with ${contact}.`), link: "/admin/customers" };
  }

  // «وامبارح؟» after an answer about today asks the same thing of another day.
  if (last && TIMED.has(last.key) && period && !q.length) {
    const again = await tell(last.key, { ...a, text: last.text, q: words(last.text) });
    if (again) return again;
  }
  // Only days and nothing else: how did they go?
  if (period && !q.length) {
    const m = match(rest, asked);
    return m[0]?.score >= SURE ? settle(m, a) : (await tell(can(a, "dashboard.view") ? "live:summary" : "live:orders-count", a))!;
  }

  // Something they sell, by name.
  if (can(a, "store.view") || can(a, "menu.view")) {
    const hit = named(rest, await things());
    if (hit) {
      const about = words(hit.rest);
      const doing = about.some((w) => DOING.has(w));
      const intent = intentOf(asked);
      const whole = match(rest, asked)[0];
      const better = !hit.exact && whole && whole.score >= SURE + 0.2 && about.length > 0;
      if (!doing && !better && about.every((w) => ON_CARD.has(w) || !w.startsWith("="))) {
        const r = await thingCard({ ...a, q: about }, hit.found, !!hit.category);
        if (r) {
          const reply = fromLive(r, lang, user);
          if (intent === "why" && about.includes("=visible")) reply.see = seeAlso(["x:product-missing", ...(r.see ?? [])], lang, user);
          return reply;
        }
      } else if (!better) {
        // «ازاي اغير سعر اللاتيه» is «ازاي اغير سعر صنف».
        const kind = hit.found.some((x) => x.kind === "product") && !(about.includes("=menu") || about.includes("=item")) ? say("ar", "منتج", "") : "صنف منيو";
        const m = match(`${hit.rest} ${kind}`, asked).filter((x) => x.entry.kind !== "live");
        if (m[0]?.score >= MAYBE + 0.1) return settle(m, a);
      }
    }
  }

  const m = match(rest, asked);
  // Prices and stock are on pages this person cannot open; «التوصيل بكام» and «بعنا بكام» are about something else.
  const catalogue = !m[0] || m[0].score < SURE || !!m[0].entry.needs?.some((p) => p.startsWith("store.") || p.startsWith("menu."));
  if (catalogue && !can(a, "store.view") && !can(a, "menu.view") && intentOf(asked) !== "how" && q.some((w) => ["=price", "=stock", "=item", "=menu", "=product"].includes(w)))
    return denied(entryOf(q.includes("=product") || q.includes("=stock") ? "p:store" : "p:menu")!, lang);

  // A person's name: «طلبات احمد علي»، "customer Sara".
  const names = strange(rest);
  if (names.length && can(a, "customers.view") && (q.includes("=customer") || q.includes("=order") || q.includes("=phone") || q.includes("=user") || !m[0] || m[0].score < SURE)) {
    const r = await findCustomer(a, names.slice(0, 4));
    if (r) return fromLive(r, lang, user);
  }
  return settle(m, a);
}

async function settle(m: { entry: Entry; score: number }[], a: Ask): Promise<Reply> {
  const { lang, user } = a;
  const mine = m.filter((x) => mayUse(x.entry, user.permissions));
  const [best] = mine;
  // The right answer is one this person may not see: say so, instead of offering something else.
  if (m[0] && m[0].score >= SURE && (!best || m[0].score - best.score > (m[0].entry.kind === "live" ? 0.05 : 0.12))) return denied(m[0].entry, lang);
  if (best && best.score >= SURE) {
    const close = mine.slice(1, 4).filter((x) => best.score - x.score < 0.12).map((x) => x.entry.key);
    return (await tell(best.entry.key, a, close.slice(0, 2)))!;
  }
  if (best && best.score >= MAYBE) {
    return { kind: "choose", lang, mood: "unsure", text: say(lang, "أريد أن أتأكد أنني فهمتك. هل تقصد:", "Let me make sure I understood. Did you mean:"), choices: mine.slice(0, 4).filter((x) => x.score >= MAYBE - 0.1).map((x) => choice(x.entry, lang)) };
  }
  return {
    kind: "unknown", lang, mood: "sad",
    text: say(lang, "لم أفهم هذا السؤال. جرّب كلمات أخرى، أو اسألني عن شيء في لوحة التحكم مثل:", "I didn't understand that one. Try other words, or ask me about something in the dashboard, such as:"),
    choices: (mine.length ? mine.slice(0, 2).map((x) => x.entry) : []).concat(popular(user)).filter((e, i, all) => all.indexOf(e) === i).slice(0, 4).map((e) => choice(e, lang)),
  };
}

const popular = (user: Person) => ENTRIES.filter((e) => e.popular && mayUse(e, user.permissions)).sort((x, y) => y.popular! - x.popular!);

/** Questions to offer before anything is asked: what this screen is for, then what people ask most. */
export function suggest(path: string, lang: Lang, user: Person): Choice[] {
  const here = ENTRIES.filter((e) => e.page && e.page !== "/admin" && (path === e.page || path.startsWith(e.page + "/")) && mayUse(e, user.permissions));
  const area = path.split("/").slice(0, 3).join("/");
  const near = area === "/admin" ? [] : ENTRIES.filter((e) => e.page?.startsWith(area) && mayUse(e, user.permissions));
  const rank = (x: Entry, y: Entry) => (y.popular ?? 0) - (x.popular ?? 0);
  const list = [...here.filter((e) => e.kind === "page").slice(0, 1), ...here.filter((e) => e.kind !== "page").sort(rank).slice(0, 3), ...near.sort(rank), ...popular(user).filter((e) => e.kind === "live")];
  return [...new Set(list)].slice(0, 4).map((e) => choice(e, lang));
}

export const plainAsk = async (lang: Lang, user: Person): Promise<Ask> => ({ lang, text: "", q: [], period: null, now: await trueNow(), user });
