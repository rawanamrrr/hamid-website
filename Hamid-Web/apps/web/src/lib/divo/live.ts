import { sql, type SQL } from "drizzle-orm";
import { db } from "@hamid/db";
import { formatMoney, toCents, type PermissionSlug } from "@hamid/core";
import type { Text } from "./content";
import { dayOf, when, type Period } from "./period";
import { near, normalize, tokens } from "./text";

/**
 * The answers that come from the shop's own data, asked for at the moment of the question.
 * Reading only: nothing here changes anything. Who may see what is decided per answer, by the
 * same permissions as the pages (`needs` in content.ts, and `can` for anything beyond it).
 *
 * Times: stored timestamps are always compared and shown through UNIX_TIMESTAMP, so no server's
 * own time zone matters, and days are Cairo days (period.ts).
 */
export interface Row { title: string; detail?: string; href?: string }
export interface Live { text: Text; rows?: Row[]; mood?: string; link?: string; see?: string[] }
export interface Ask {
  lang: "ar" | "en";
  /** The question with the days taken out. */
  text: string;
  /** Its ideas. */
  q: string[];
  period: Period | null;
  /** True time in ms, from the database's clock. */
  now: number;
  user: { id: number; name: string; email: string; roles: string[]; permissions: string[] };
}
type Handler = (a: Ask) => Promise<Live>;

type Raw = Record<string, unknown>;
async function rows<T = Raw>(query: SQL): Promise<T[]> {
  const [result] = (await db.execute(query)) as unknown as [T[]];
  return result;
}
const num = (v: unknown) => Number(v ?? 0);
const str = (v: unknown) => (v == null ? "" : String(v));
const t = (ar: string, en: string): Text => ({ ar, en });
export const can = (a: Ask, p: PermissionSlug) => a.user.permissions.includes(p);
const money = (v: unknown, lang: "ar" | "en", currency = "EGP") => formatMoney(toCents(str(v) || "0"), currency, lang);
const both = (f: (l: "ar" | "en") => string): Text => ({ ar: f("ar"), en: f("en") });
const like = (s: string) => `%${s.replace(/[\\%_]/g, (c) => "\\" + c)}%`;

/** «3 طلبات»، «11 طلبًا»: Arabic counts change the noun. */
function arCount(n: number, one: string, two: string, few: string, many: string): string {
  if (n === 0) return `لا ${few}`;
  if (n === 1) return one;
  if (n === 2) return two;
  const r = n % 100;
  return `${n} ${r >= 3 && r <= 10 ? few : r >= 11 ? many : one.split(" ")[0]}`;
}
const arOrders = (n: number) => (n === 0 ? "لا طلبات" : arCount(n, "طلب واحد", "طلبان", "طلبات", "طلبًا"));
const enCount = (n: number, noun: string) => `${n === 0 ? "no" : n} ${noun}${n === 1 ? "" : "s"}`;

let skew: { ms: number; at: number } | null = null;
/** The computer running the site can have a wrong clock; the database's is the one orders are stamped with. */
export async function trueNow(): Promise<number> {
  if (!skew || Date.now() - skew.at > 600_000) {
    const [r] = await rows(sql`select unix_timestamp() n`);
    skew = { ms: num(r.n) * 1000 - Date.now(), at: Date.now() };
  }
  return Date.now() + skew.ms;
}

export const STATUS: Record<string, Text> = {
  pending: t("بانتظار التأكيد", "Pending"),
  confirmed: t("مؤكد", "Confirmed"),
  preparing: t("قيد التحضير", "Preparing"),
  out_for_delivery: t("خرج للتوصيل", "Out for delivery"),
  ready_for_pickup: t("جاهز للاستلام", "Ready for pickup"),
  completed: t("مكتمل", "Completed"),
  cancelled: t("ملغي", "Cancelled"),
};
const PAY: Record<string, Text> = {
  pending: t("لم يُدفع بعد", "not paid yet"), submitted: t("ينتظر المراجعة", "awaiting review"), approved: t("مقبول", "approved"),
  rejected: t("مرفوض", "rejected"), refunded: t("مسترد", "refunded"),
};
const statusText = (s: string, l: "ar" | "en") => STATUS[s]?.[l] ?? s;

function statusIn(q: string[]): string | null {
  const map: Record<string, string> = {
    "=st_pending": "pending", "=st_confirmed": "confirmed", "=st_preparing": "preparing", "=st_out": "out_for_delivery",
    "=st_ready": "ready_for_pickup", "=st_completed": "completed", "=st_cancelled": "cancelled", "=cancel": "cancelled",
  };
  for (const w of q) if (map[w]) return map[w];
  return null;
}

const during = (column: string, p: Period | null) =>
  p ? sql`unix_timestamp(${sql.raw(column)}) >= ${p.from} and unix_timestamp(${sql.raw(column)}) < ${p.to}` : sql`1 = 1`;
const span = (p: Period | null) => ({ ar: p ? ` ${p.ar}` : "", en: p ? ` ${p.en}` : "" });

// ─── Orders ────────────────────────────────────────────────────────────────

const ORDER = sql.raw(`select o.id, o.order_number no, o.status, o.grand_total total, o.currency cur, o.fulfillment_type how,
  unix_timestamp(o.placed_at) at, coalesce(u.full_name, json_unquote(json_extract(o.guest_contact, '$.name'))) who
  from orders o left join customers c on c.id = o.customer_id left join users u on u.id = c.user_id`);

function orderRow(o: Raw, l: "ar" | "en"): Row {
  return {
    title: `${str(o.no)} · ${money(o.total, l, str(o.cur))}`,
    detail: [statusText(str(o.status), l), str(o.who), when(num(o.at), l)].filter(Boolean).join(" · "),
    href: `/admin/orders/${num(o.id)}`,
  };
}

/** «طلبات اكتر من 500», "orders under 300". */
function amountIn(a: Ask): { where: SQL; ar: string; en: string } {
  const n = normalize(a.text);
  const over = n.match(/(?:اكتر من|اكثر من|اعلي من|اكبر من|فوق|over|above|more than) (?:ال )?(\d+)/);
  const under = n.match(/(?:اقل من|تحت|under|below|less than) (?:ال )?(\d+)/);
  if (!over && !under) return { where: sql``, ar: "", en: "" };
  return {
    where: sql`${over ? sql`and o.grand_total > ${+over[1]}` : sql``} ${under ? sql`and o.grand_total < ${+under[1]}` : sql``}`,
    ar: `${over ? ` بأكثر من ${money(over[1], "ar")}` : ""}${under ? ` بأقل من ${money(under[1], "ar")}` : ""}`,
    en: `${over ? ` over ${money(over[1], "en")}` : ""}${under ? ` under ${money(under[1], "en")}` : ""}`,
  };
}

const ordersCount: Handler = async (a) => {
  const status = statusIn(a.q);
  const how = a.q.includes("=pickup") ? "pickup" : a.q.includes("=delivery") ? "delivery" : null;
  const amount = amountIn(a);
  const where = sql`o.deleted_at is null and ${during("o.placed_at", a.period)}
    ${status ? sql`and o.status = ${status}` : sql``} ${how ? sql`and o.fulfillment_type = ${how}` : sql``} ${amount.where}`;
  const [groups, latest] = await Promise.all([
    rows(sql`select o.status, count(*) c from orders o where ${where} group by o.status`),
    rows(sql`${ORDER} where ${where} order by o.placed_at desc limit 5`),
  ]);
  const n = groups.reduce((s, g) => s + num(g.c), 0);
  const days = span(a.period);
  const p = { ar: amount.ar + days.ar, en: amount.en + days.en };
  const had = a.period && a.period.to * 1000 <= a.now ? t("كان لديك", "You had") : t("لديك", "You have");
  const howAr = how === "pickup" ? " استلام من الفرع" : how ? " توصيل" : "";
  const howEn = how ? ` ${how}` : "";
  const head = status
    ? t(`${n === 0 ? "لا توجد طلبات" : `${had.ar} ${arOrders(n)}`}${howAr} بحالة «${STATUS[status].ar}»${p.ar}.`, `${had.en} ${n === 0 ? "no" : n}${howEn} ${STATUS[status].en.toLowerCase()} order${n === 1 ? "" : "s"}${p.en}.`)
    : t(n === 0 ? `لا توجد طلبات${howAr}${p.ar}.` : `${had.ar} ${arOrders(n)}${howAr}${p.ar}.`, `${had.en} ${n === 0 ? "no" : n}${howEn} order${n === 1 ? "" : "s"}${p.en}.`);
  if (!status && groups.length > 1) {
    head.ar += "\n" + groups.map((g) => `- ${statusText(str(g.status), "ar")}: ${num(g.c)}`).join("\n");
    head.en += "\n" + groups.map((g) => `- ${statusText(str(g.status), "en")}: ${num(g.c)}`).join("\n");
  }
  return { text: head, rows: latest.map((o) => orderRow(o, a.lang)), link: status ? `/admin/orders?status=${status}` : "/admin/orders" };
};

const ordersLatest: Handler = async (a) => {
  const status = statusIn(a.q);
  const amount = amountIn(a);
  const wanted = amount.ar ? undefined : a.q.map(Number).find((x) => x > 0 && x <= 20);
  const list = await rows(sql`${ORDER} where o.deleted_at is null and ${during("o.placed_at", a.period)} ${status ? sql`and o.status = ${status}` : sql``} ${amount.where} order by o.placed_at desc limit ${wanted ?? 5}`);
  const s = status ? t(` بحالة «${STATUS[status].ar}»`, ` ${STATUS[status].en.toLowerCase()}`) : t("", "");
  const days = span(a.period);
  const p = { ar: amount.ar + days.ar, en: amount.en + days.en };
  return {
    text: list.length ? t(`أحدث الطلبات${s.ar}${p.ar}:`, `The latest${s.en} orders${p.en}:`) : t(`لا توجد طلبات${s.ar}${p.ar}.`, `There are no${s.en} orders${p.en}.`),
    rows: list.map((o) => orderRow(o, a.lang)),
    link: status ? `/admin/orders?status=${status}` : "/admin/orders",
  };
};

const ordersSplit: Handler = async (a) => {
  const g = await rows(sql`select o.fulfillment_type how, count(*) c from orders o where o.deleted_at is null and ${during("o.placed_at", a.period)} group by 1`);
  const of = (h: string) => num(g.find((x) => x.how === h)?.c);
  const p = span(a.period);
  return { text: t(`الطلبات${p.ar}:\n- توصيل: ${of("delivery")}\n- استلام من الفرع: ${of("pickup")}`, `Orders${p.en}:\n- Delivery: ${of("delivery")}\n- Pickup: ${of("pickup")}`), link: "/admin/orders" };
};

const ordersAverage: Handler = async (a) => {
  const where = sql`o.deleted_at is null and o.status <> 'cancelled' and ${during("o.placed_at", a.period)}`;
  const [[r], top] = await Promise.all([
    rows(sql`select count(*) c, avg(o.grand_total) v from orders o where ${where}`),
    rows(sql`${ORDER} where ${where} order by o.grand_total desc limit 1`),
  ]);
  const p = span(a.period);
  if (!num(r.c)) return { text: t(`لا توجد طلبات${p.ar} لحساب المتوسط.`, `There are no orders${p.en} to average.`) };
  const v = Math.round(num(r.v) * 100) / 100;
  return {
    text: both((l) => l === "ar" ? `متوسط قيمة الطلب${p.ar} ${money(v, l)}، من ${arOrders(num(r.c))} غير ملغي. وهذا أكبر طلب:` : `The average order${p.en} is ${money(v, l)}, across ${enCount(num(r.c), "order")} not cancelled. This is the largest:`),
    rows: top.map((o) => orderRow(o, a.lang)),
  };
};

export async function orderCard(a: Ask, fragment: string): Promise<Live | null> {
  const found = await rows(sql`${ORDER} where o.deleted_at is null and o.order_number like ${like(fragment)} order by o.placed_at desc limit 5`);
  if (!found.length) return null;
  if (found.length > 1) return { text: t("وجدت أكثر من طلب:", "I found more than one order:"), rows: found.map((o) => orderRow(o, a.lang)) };
  const o = found[0];
  const [items, pays] = await Promise.all([
    rows(sql`select name_snapshot name, quantity qty, line_total total from order_items where order_id = ${num(o.id)}`),
    rows(sql`select m.code, p.status from payments p join payment_methods m on m.id = p.method_id where p.order_id = ${num(o.id)} order by p.id desc limit 1`),
  ]);
  const pay = pays[0];
  const method = (l: "ar" | "en") => pay?.code === "instapay" ? (l === "ar" ? "إنستاباي" : "InstaPay") : l === "ar" ? "الدفع عند الاستلام" : "Cash on delivery";
  return {
    text: both((l) => [
      l === "ar" ? `الطلب ${str(o.no)}: ${statusText(str(o.status), l)}.` : `Order ${str(o.no)} is ${statusText(str(o.status), l).toLowerCase()}.`,
      `- ${l === "ar" ? "الإجمالي" : "Total"}: ${money(o.total, l, str(o.cur))}`,
      o.who ? `- ${l === "ar" ? "العميل" : "Customer"}: ${str(o.who)}` : "",
      `- ${l === "ar" ? "الاستلام" : "Fulfilment"}: ${o.how === "pickup" ? (l === "ar" ? "من الفرع" : "pickup") : l === "ar" ? "توصيل" : "delivery"}`,
      pay ? `- ${l === "ar" ? "الدفع" : "Payment"}: ${method(l)}${pay.code === "instapay" ? `, ${PAY[str(pay.status)]?.[l] ?? str(pay.status)}` : ""}`.replace(", ", l === "ar" ? "، " : ", ") : "",
      `- ${l === "ar" ? "التاريخ" : "Placed"}: ${when(num(o.at), l)}`,
      `- ${l === "ar" ? "المنتجات" : "Items"}: ${items.map((i) => `${str(i.name)} × ${num(i.qty)}`).join(l === "ar" ? "، " : ", ")}`,
    ].filter(Boolean).join("\n")),
    link: `/admin/orders/${num(o.id)}`,
    see: ["l:order-status", "f:order-statuses"],
  };
}

// ─── Money ─────────────────────────────────────────────────────────────────

const revenue: Handler = async (a) => {
  const [r] = await rows(sql`select
      coalesce(sum(case when o.status = 'completed' then o.grand_total end), 0) done, sum(o.status = 'completed') doneN,
      coalesce(sum(case when o.status not in ('completed','cancelled') then o.grand_total end), 0) open, sum(o.status not in ('completed','cancelled')) openN
    from orders o where o.deleted_at is null and ${during("o.placed_at", a.period)}`);
  const p = span(a.period);
  const openN = num(r.openN);
  return {
    text: both((l) => l === "ar"
      ? `${num(r.doneN) ? `إيراد الطلبات المكتملة${p.ar}: ${money(r.done, l)} من ${arOrders(num(r.doneN))}.` : `لا يوجد إيراد من طلبات مكتملة${p.ar}.`}${openN ? `\nوهناك ${arOrders(openN)} لم تكتمل بعد بقيمة ${money(r.open, l)}، تُحسب عند تحويلها إلى «Completed».` : ""}`
      : `${num(r.doneN) ? `Revenue from completed orders${p.en}: ${money(r.done, l)} from ${enCount(num(r.doneN), "order")}.` : `No revenue from completed orders${p.en}.`}${openN ? `\nAnother ${enCount(openN, "order")} worth ${money(r.open, l)} will count once marked Completed.` : ""}`),
    mood: num(r.done) > 0 ? "happy" : "confident",
    see: ["f:revenue"],
  };
};

const paymentsPending: Handler = async (a) => {
  const rejected = a.q.includes("=reject");
  const approved = a.q.includes("=approve") && !a.q.includes("=st_pending") && /accepted|approved|مقبول|اتقبل/.test(normalize(a.text));
  const state = rejected ? sql`p.status = 'rejected'` : approved ? sql`p.status = 'approved'` : sql`p.status in ('pending','submitted')`;
  const where = sql`m.code <> 'cash_on_delivery' and ${state} and ${during("p.created_at", a.period)}`;
  const from = sql`from payments p join payment_methods m on m.id = p.method_id join orders o on o.id = p.order_id`;
  const [[c], list] = await Promise.all([
    rows(sql`select count(*) c, coalesce(sum(p.amount), 0) v ${from} where ${where}`),
    rows(sql`select o.id, o.order_number no, p.amount, unix_timestamp(p.created_at) at ${from} where ${where} order by p.created_at desc limit 5`),
  ]);
  const n = num(c.c);
  const kind = rejected ? t("مرفوض", "rejected") : approved ? t("مقبول", "approved") : t("ينتظر المراجعة", "waiting for review");
  const p = span(a.period);
  return {
    text: both((l) => l === "ar"
      ? n ? `تحويلات إنستاباي (${kind.ar})${p.ar}: ${n}، بقيمة ${money(c.v, l)}.` : rejected || approved ? `لا توجد تحويلات (${kind.ar})${p.ar}.` : `لا توجد تحويلات تنتظر المراجعة${p.ar}. كل شيء مُراجع!`
      : n ? `InstaPay payments ${kind.en}${p.en}: ${n}, worth ${money(c.v, l)}.` : rejected || approved ? `There are no ${kind.en} payments${p.en}.` : `No payments are waiting for review${p.en}. You're all caught up!`),
    rows: list.map((x) => ({ title: `${str(x.no)} · ${money(x.amount, a.lang)}`, detail: when(num(x.at), a.lang), href: can(a, "orders.view") ? `/admin/orders/${num(x.id)}` : "/admin/payments" })),
    mood: n || rejected ? "confident" : "celebrating",
    link: "/admin/payments",
    see: n && !rejected ? ["l:review-payment"] : ["f:approve-effect"],
  };
};

// ─── Catalogue ─────────────────────────────────────────────────────────────

export interface Thing {
  kind: "product" | "item";
  id: number; en: string; ar: string; catEn: string; catAr: string; active: boolean; catActive: boolean; hasImage: boolean;
  /** Products: price, before price and stock. Items: their sizes. */
  price?: string; compare?: string | null; stock?: number; best?: boolean; sku?: string;
  sizes?: { size: string; price: string }[];
}
const label = (x: Thing, l: "ar" | "en") => (l === "ar" ? x.ar || x.en : x.en || x.ar);
const category = (x: Thing, l: "ar" | "en") => (l === "ar" ? x.catAr || x.catEn : x.catEn || x.catAr);
const editHref = (x: Thing) => (x.kind === "product" ? `/admin/store/products/${x.id}/edit` : `/admin/menu/items/${x.id}/edit`);

let catalogue: { at: number; things: Promise<Thing[]> } | null = null;

/** Names are looked up on every question, so the catalogue is kept for half a minute. */
export function things(): Promise<Thing[]> {
  if (catalogue && Date.now() - catalogue.at < 30_000) return catalogue.things;
  const load = async (): Promise<Thing[]> => {
    const [products, items, sizes] = await Promise.all([
      rows(sql`select p.id, p.price, p.compare_at_price cmp, p.stock_qty stock, p.is_active act, p.is_best_seller best, p.sku, c.is_active catAct,
          max(case when x.locale = 'en' then x.name end) en, max(case when x.locale = 'ar' then x.name end) ar,
          (select name from store_category_translations where category_id = c.id and locale = 'en' limit 1) catEn,
          (select name from store_category_translations where category_id = c.id and locale = 'ar' limit 1) catAr,
          exists(select 1 from store_product_media m where m.product_id = p.id) img
        from store_products p join store_categories c on c.id = p.category_id left join store_product_translations x on x.product_id = p.id
        where p.deleted_at is null group by p.id, c.id order by p.sort_order, p.id`),
      rows(sql`select p.id, p.is_active act, p.image_media_id is not null img, c.is_active catAct,
          max(case when x.locale = 'en' then x.name end) en, max(case when x.locale = 'ar' then x.name end) ar,
          (select name from menu_category_translations where category_id = c.id and locale = 'en' limit 1) catEn,
          (select name from menu_category_translations where category_id = c.id and locale = 'ar' limit 1) catAr
        from menu_items p join menu_categories c on c.id = p.category_id left join menu_item_translations x on x.item_id = p.id
        where p.deleted_at is null group by p.id, c.id order by p.sort_order, p.id`),
      rows(sql`select item_id id, size, price from menu_item_sizes order by item_id, sort_order, id`),
    ]);
    const bySize = new Map<number, { size: string; price: string }[]>();
    for (const s of sizes) bySize.set(num(s.id), [...(bySize.get(num(s.id)) ?? []), { size: str(s.size), price: str(s.price) }]);
    const base = (r: Raw) => ({ id: num(r.id), en: str(r.en), ar: str(r.ar), catEn: str(r.catEn), catAr: str(r.catAr), active: !!num(r.act), catActive: !!num(r.catAct), hasImage: !!num(r.img) });
    return [
      ...products.map((r): Thing => ({ kind: "product", ...base(r), price: str(r.price), compare: r.cmp == null ? null : str(r.cmp), stock: num(r.stock), best: !!num(r.best), sku: str(r.sku) })),
      ...items.map((r): Thing => ({ kind: "item", ...base(r), sizes: bySize.get(num(r.id)) ?? [] })),
    ];
  };
  const pending = load();
  catalogue = { at: Date.now(), things: pending };
  pending.catch(() => (catalogue = null));
  return pending;
}

const bare = (w: string) => (/^(وال|بال|لل|ال)/.test(w) && w.length > 4 ? w.replace(/^(وال|بال|لل|ال)/, "") : w);
const nameWords = (s: string) => normalize(s.replace(/\(.*?\)/g, " ")).split(" ").map(bare).filter((w) => w.length > 1);
/** The first letter is rarely the slip: "reach" is not a mistyped "peach". */
const same = (a: string, b: string) => a === b || (Math.min(a.length, b.length) >= 4 && a[0] === b[0] && near(a, b));

/** The products, items or categories a question names, and the question without the name. */
export function named(text: string, all: Thing[]): { found: Thing[]; exact: boolean; category?: boolean; rest: string } | null {
  const said = normalize(text).split(" ").filter(Boolean);
  const words = said.map(bare);
  const at = (name: string[]): number[] | null => {
    const hit: number[] = [];
    for (const n of name) {
      const i = words.findIndex((w, k) => !hit.includes(k) && (same(w, n) || (/^[وبل]/.test(w) && w.slice(1) === n)));
      if (i < 0) return null;
      hit.push(i);
    }
    return hit;
  };
  // Words that already mean something to him («المنتجات», "offers") do not make a name by themselves.
  const plain = (i: number) => { const x = tokens(said[i]); return x.length > 0 && !x[0].startsWith("=") && !/^\d+$/.test(x[0]); };
  const without = (hit: number[]) => said.filter((_, i) => !hit.includes(i)).join(" ");

  let best: { hit: number[]; found: Thing[]; category: boolean } | null = null;
  const offer = (hit: number[] | null, x: Thing, isCategory: boolean) => {
    if (!hit || !hit.length || !hit.some(plain)) return;
    if (!best || hit.length > best.hit.length || (hit.length === best.hit.length && best.category && !isCategory)) best = { hit, found: [x], category: isCategory };
    else if (hit.length === best.hit.length && isCategory === best.category && !best.found.includes(x)) best.found.push(x);
  };
  for (const x of all) {
    for (const n of [x.en, x.ar]) if (n) offer(at(nameWords(n)), x, false);
    for (const n of [x.catEn, x.catAr]) if (n) offer(at(nameWords(n)), x, true);
  }
  const b = best as { hit: number[]; found: Thing[]; category: boolean } | null;
  // «اصناف الماتشا» asks for the section when the word is both a drink and a section.
  if (b && !b.category && tokens(text).includes("=category")) {
    const section = all.filter((x) => [x.catEn, x.catAr].some((n) => n && at(nameWords(n))?.length === b.hit.length));
    if (section.length) return { found: section, exact: true, category: true, rest: without(b.hit) };
  }
  if (b) return { found: b.found, exact: true, category: b.category, rest: without(b.hit) };

  // Part of a name: «سعر اللاتيه» means every latte.
  const partial = words.map((w, i) => ({ w, i })).filter(({ w, i }) => w.length >= 3 && plain(i) && all.some((x) => [...nameWords(x.en), ...nameWords(x.ar)].some((n) => same(w, n))));
  if (!partial.length) return null;
  const found = all.filter((x) => { const n = [...nameWords(x.en), ...nameWords(x.ar)]; return partial.every(({ w }) => n.some((y) => same(w, y))); });
  return found.length ? { found, exact: false, rest: without(partial.map((p) => p.i)) } : null;
}

const priceOf = (x: Thing, l: "ar" | "en") => x.kind === "product" ? money(x.price, l) : (x.sizes ?? []).map((s) => (x.sizes!.length > 1 ? `${s.size} ${money(s.price, l)}` : money(s.price, l))).join(" · ");
const visible = (x: Thing) => x.active && x.catActive;

function thingRow(x: Thing, l: "ar" | "en"): Row {
  const bits = [priceOf(x, l), category(x, l)];
  if (x.kind === "product") bits.push(l === "ar" ? `المخزون ${x.stock}` : `${x.stock} in stock`);
  if (!visible(x)) bits.push(l === "ar" ? "مخفي" : "hidden");
  return { title: label(x, l), detail: bits.filter(Boolean).join(" · "), href: editHref(x) };
}

export async function thingCard(a: Ask, found: Thing[], isCategory: boolean): Promise<Live | null> {
  const seen = found.filter((x) => can(a, x.kind === "product" ? "store.view" : "menu.view"));
  if (!seen.length) return null;
  if (isCategory) {
    return {
      text: both((l) => l === "ar" ? `في قسم «${category(seen[0], l)}» ${seen.length} ${seen[0].kind === "product" ? "من المنتجات" : "من الأصناف"}:` : `“${category(seen[0], l)}” has ${enCount(seen.length, seen[0].kind === "product" ? "product" : "item")}:`),
      rows: seen.slice(0, 20).map((x) => thingRow(x, a.lang)),
      link: seen[0].kind === "product" ? "/admin/store/products" : "/admin/menu/items",
    };
  }
  if (seen.length > 1) return { text: t(`وجدت ${seen.length} بهذا الاسم:`, `I found ${seen.length} with that name:`), rows: seen.slice(0, 10).map((x) => thingRow(x, a.lang)) };
  const x = seen[0];
  let sold: Raw | null = null;
  const asksSales = a.q.some((w) => ["=revenue", "=sell", "=order", "=best"].includes(w));
  if (x.kind === "product" && asksSales && can(a, "orders.view"))
    [sold] = await rows(sql`select coalesce(sum(i.quantity), 0) n, coalesce(sum(i.line_total), 0) v from order_items i join orders o on o.id = i.order_id
      where i.store_product_id = ${x.id} and o.status <> 'cancelled' and o.deleted_at is null and ${during("o.placed_at", a.period)}`);
  const p = span(a.period);
  return {
    text: both((l) => {
      const lines = [label(x, l) + (l === "ar" ? ":" : ":")];
      if (sold) lines.push(l === "ar" ? `- بيع منه${p.ar}: ${num(sold.n)} بقيمة ${money(sold.v, l)}` : `- Sold${p.en}: ${num(sold.n)}, worth ${money(sold.v, l)}`);
      if (x.kind === "product") {
        lines.push(`- ${l === "ar" ? "السعر" : "Price"}: ${money(x.price, l)}${num(x.compare) > num(x.price) ? (l === "ar" ? ` (قبل الخصم ${money(x.compare, l)})` : ` (was ${money(x.compare, l)})`) : ""}`);
        lines.push(`- ${l === "ar" ? "المخزون" : "Stock"}: ${x.stock}${x.stock === 0 ? (l === "ar" ? "، نفد" : ", sold out") : num(x.stock) < 10 ? (l === "ar" ? "، قليل" : ", low") : ""}`);
      } else for (const s of x.sizes ?? []) lines.push(`- ${(x.sizes?.length ?? 0) > 1 ? s.size : l === "ar" ? "السعر" : "Price"}: ${money(s.price, l)}`);
      lines.push(`- ${l === "ar" ? "القسم" : "Category"}: ${category(x, l)} (${x.kind === "product" ? (l === "ar" ? "المتجر" : "Store") : l === "ar" ? "المنيو" : "Menu"})`);
      lines.push(!x.active ? (l === "ar" ? "- مخفي عن العملاء، لأن «Active» غير مفعّل" : "- Hidden from customers: Active is unticked") : !x.catActive ? (l === "ar" ? "- مخفي عن العملاء، لأن قسمه مخفي" : "- Hidden from customers: its category is hidden") : l === "ar" ? "- ظاهر للعملاء" : "- Visible to customers");
      return lines.join("\n");
    }),
    link: editHref(x),
    see: x.kind === "product" ? ["l:edit-product-price", "l:edit-stock"] : ["l:edit-item-price", "l:hide-item"],
  };
}

const lowStock: Handler = async (a) => {
  const all = (await things()).filter((x) => x.kind === "product");
  const low = all.filter((x) => x.active && num(x.stock) < 10).sort((x, y) => num(x.stock) - num(y.stock));
  const out = low.filter((x) => x.stock === 0).length;
  return {
    text: low.length
      ? t(`منتجات قلّ مخزونها عن 10: ${low.length}${out ? (out === low.length ? "، وقد نفدت تمامًا" : `، منها ${out} نفد تمامًا`) : ""}.`, `${enCount(low.length, "product")} with fewer than 10 left${out ? (out === low.length ? `, ${out === 1 ? "now" : "all"} sold out` : `, ${out} of them sold out`) : ""}.`)
      : t("مخزون كل المنتجات جيد؛ لا يوجد منتج نشط أقل من 10. وهذا هو المخزون الآن:", "Stock looks good: no active product has fewer than 10 left. Current levels:"),
    rows: (low.length ? low : [...all].sort((x, y) => num(x.stock) - num(y.stock))).slice(0, 12).map((x) => thingRow(x, a.lang)),
    mood: low.length ? "surprised" : "happy",
    link: "/admin/store/products",
    see: ["l:edit-stock"],
  };
};

const listThings = (kind: Thing["kind"]): Handler => async (a) => {
  const all = (await things()).filter((x) => x.kind === kind);
  const n = normalize(a.text);
  const cents = (x: Thing) => kind === "product" ? num(x.price) : Math.min(...(x.sizes?.length ? x.sizes.map((s) => num(s.price)) : [Infinity]));
  const cheap = /ارخص|اقل سعر|cheap|lowest/.test(n);
  const dear = /اغلي|اعلي سعر|expensive|highest|priciest/.test(n);
  const hidden = all.filter((x) => !visible(x)).length;
  if (cheap || dear) {
    const sorted = all.filter((x) => visible(x) && cents(x) > 0 && cents(x) < Infinity).sort((x, y) => (cheap ? cents(x) - cents(y) : cents(y) - cents(x)));
    return { text: cheap ? t("الأرخص الآن:", "The cheapest now:") : t("الأغلى الآن:", "The most expensive now:"), rows: sorted.slice(0, 5).map((x) => thingRow(x, a.lang)) };
  }
  const where = kind === "product" ? t("المتجر", "the store") : t("المنيو", "the menu");
  const noun = kind === "product" ? "product" : "item";
  return {
    text: t(`في ${where.ar} ${all.length} ${kind === "product" ? "من المنتجات" : "من الأصناف"}${hidden ? `، منها ${hidden} مخفي عن العملاء` : ""}.${kind === "item" ? "\nاكتب اسم أي صنف لأخبرك بسعره وأحجامه." : ""}`,
      `There ${all.length === 1 ? "is" : "are"} ${enCount(all.length, noun)} in ${where.en}${hidden ? `, ${hidden} hidden from customers` : ""}.${kind === "item" ? "\nType any item's name and I'll tell you its price and sizes." : ""}`),
    rows: kind === "product" ? all.slice(0, 12).map((x) => thingRow(x, a.lang)) : undefined,
    link: kind === "product" ? "/admin/store/products" : "/admin/menu/items",
  };
};

const categories: Handler = async (a) => {
  const side = async (kind: "menu" | "store") => {
    if (!can(a, kind === "menu" ? "menu.view" : "store.view")) return [];
    const [T, X, P] = kind === "menu" ? ["menu_categories", "menu_category_translations", "menu_items"] : ["store_categories", "store_category_translations", "store_products"];
    return rows(sql.raw(`select c.id, c.is_active act, max(case when x.locale = 'en' then x.name end) en, max(case when x.locale = 'ar' then x.name end) ar,
      (select count(*) from ${P} p where p.category_id = c.id and p.deleted_at is null) n from ${T} c left join ${X} x on x.category_id = c.id group by c.id order by c.sort_order, c.id`));
  };
  const onlyStore = a.q.includes("=store") || a.q.includes("=product");
  const onlyMenu = a.q.includes("=menu") || a.q.includes("=item");
  const [menu, store] = await Promise.all([onlyStore && !onlyMenu ? [] : side("menu"), onlyMenu && !onlyStore ? [] : side("store")]);
  const row = (kind: "menu" | "store") => (c: Raw): Row => ({
    title: (a.lang === "ar" ? str(c.ar) || str(c.en) : str(c.en) || str(c.ar)),
    detail: `${kind === "menu" ? (a.lang === "ar" ? "المنيو" : "Menu") : a.lang === "ar" ? "المتجر" : "Store"} · ${num(c.n)}${num(c.act) ? "" : a.lang === "ar" ? " · مخفي" : " · hidden"}`,
    href: `/admin/${kind}/categories/${num(c.id)}/edit`,
  });
  const parts = t([menu.length ? `أقسام المنيو: ${menu.length}` : "", store.length ? `أقسام المتجر: ${store.length}` : ""].filter(Boolean).join("، "), [menu.length ? `Menu categories: ${menu.length}` : "", store.length ? `Store categories: ${store.length}` : ""].filter(Boolean).join(", "));
  return { text: t((parts.ar || "لا توجد أقسام") + ".", (parts.en || "There are no categories") + "."), rows: [...store.map(row("store")), ...menu.map(row("menu"))], link: menu.length ? "/admin/menu" : "/admin/store" };
};

const topProducts: Handler = async (a) => {
  const list = await rows(sql`select i.store_product_id id, max(i.name_snapshot) name, sum(i.quantity) n, sum(i.line_total) v from order_items i join orders o on o.id = i.order_id
    where o.status <> 'cancelled' and o.deleted_at is null and ${during("o.placed_at", a.period)} group by i.store_product_id, i.name_snapshot order by n desc, v desc limit 5`);
  const p = span(a.period);
  return {
    text: list.length ? t(`الأكثر مبيعًا${p.ar}، من الطلبات غير الملغية:`, `Top sellers${p.en}, from orders not cancelled:`) : t(`لا توجد مبيعات${p.ar} بعد.`, `There are no sales${p.en} yet.`),
    rows: list.map((x) => ({ title: str(x.name), detail: `${a.lang === "ar" ? `بيع ${num(x.n)}` : `${num(x.n)} sold`} · ${money(x.v, a.lang)}`, href: x.id && can(a, "store.manage") ? `/admin/store/products/${num(x.id)}/edit` : undefined })),
    see: ["l:best-seller"],
  };
};

const hidden: Handler = async (a) => {
  const list = (await things()).filter((x) => !visible(x) && can(a, x.kind === "product" ? "store.view" : "menu.view"));
  return {
    text: list.length ? t(`مخفي عن العملاء الآن: ${list.length}.`, `Hidden from customers now: ${list.length}.`) : t("لا يوجد شيء مخفي؛ كل الأصناف والمنتجات ظاهرة للعملاء.", "Nothing is hidden; customers can see every item and product."),
    rows: list.slice(0, 20).map((x) => ({ title: label(x, a.lang), detail: `${category(x, a.lang)} · ${!x.active ? (a.lang === "ar" ? "الصنف نفسه مخفي" : "hidden itself") : a.lang === "ar" ? "قسمه مخفي" : "its category is hidden"}`, href: editHref(x) })),
    see: ["l:hide-item", "l:hide-product"],
  };
};

const incomplete: Handler = async (a) => {
  const mine = (await things()).filter((x) => can(a, x.kind === "product" ? "store.view" : "menu.view"));
  const noImage = mine.filter((x) => !x.hasImage);
  const noArabic = mine.filter((x) => !x.ar);
  const wantsArabic = a.q.some((w) => ["=language", "=arabic_missing", "=name"].includes(w));
  const wantsImage = a.q.includes("=image");
  const list = wantsArabic && !wantsImage ? noArabic : wantsImage ? noImage : [...new Set([...noImage, ...noArabic])];
  return {
    text: t(`- بدون صورة: ${noImage.length}\n- بدون اسم عربي: ${noArabic.length}`, `- Without a picture: ${noImage.length}\n- Without an Arabic name: ${noArabic.length}`),
    rows: list.slice(0, 15).map((x) => thingRow(x, a.lang)),
    mood: list.length ? "working" : "celebrating",
    see: ["l:upload-image", "f:arabic"],
  };
};

// ─── People ────────────────────────────────────────────────────────────────

const CUSTOMER = sql.raw(`select c.id, u.full_name name, u.phone, u.email, u.status, unix_timestamp(c.created_at) at,
  count(o.id) n, coalesce(sum(case when o.status = 'completed' then o.grand_total end), 0) spent, max(unix_timestamp(o.placed_at)) lastAt
  from customers c join users u on u.id = c.user_id left join orders o on o.customer_id = c.id and o.deleted_at is null`);
const customerRow = (c: Raw, l: "ar" | "en"): Row => ({
  title: str(c.name),
  detail: [str(c.phone) || str(c.email), l === "ar" ? arOrders(num(c.n)) : enCount(num(c.n), "order"), money(c.spent, l)].filter(Boolean).join(" · "),
  href: `/admin/customers/${num(c.id)}`,
});

const customersCount: Handler = async (a) => {
  const [[c], list] = await Promise.all([
    rows(sql`select count(*) n from customers c where ${during("c.created_at", a.period)}`),
    rows(sql`${CUSTOMER} where ${during("c.created_at", a.period)} group by c.id, u.id order by c.created_at desc limit 5`),
  ]);
  const n = num(c.n);
  const p = span(a.period);
  return {
    text: a.period
      ? t(n ? `عملاء جدد${p.ar}: ${n}.` : `لا يوجد عملاء جدد${p.ar}.`, n ? `New customers${p.en}: ${n}.` : `No new customers${p.en}.`)
      : t(`لديك ${arCount(n, "عميل واحد", "عميلان", "عملاء", "عميلًا")}. والأحدث:`, `You have ${enCount(n, "customer")}. The newest:`),
    rows: list.map((x) => customerRow(x, a.lang)),
    link: "/admin/customers",
  };
};

const customersTop: Handler = async (a) => {
  const list = await rows(sql`${CUSTOMER} group by c.id, u.id having n > 0 order by spent desc, n desc limit 5`);
  return {
    text: list.length ? t("العملاء الأكثر شراءً، حسب قيمة طلباتهم المكتملة:", "Your best customers, by the value of their completed orders:") : t("لم يطلب أي عميل مسجل بعد. الطلبات التي تمت بدون حساب لا تُحسب هنا.", "No registered customer has ordered yet. Orders placed without an account are not counted here."),
    rows: list.map((x) => customerRow(x, a.lang)),
    link: "/admin/customers",
  };
};

/** A customer by part of the name, phone or email. */
export async function findCustomer(a: Ask, words: string[]): Promise<Live | null> {
  if (!words.length) return null;
  const every = sql.join(words.map((w) => {
    // 010… and +2010… are the same phone.
    const digits = w.replace(/\D/g, "").replace(/^(0020|20|0)/, "");
    return sql`(u.full_name like ${like(w)} or u.email like ${like(w)} ${digits.length >= 6 ? sql`or u.phone like ${like(digits)}` : sql``})`;
  }), sql` and `);
  const list = await rows(sql`${CUSTOMER} where ${every} group by c.id, u.id order by n desc limit 6`);
  if (!list.length) return null;
  if (list.length > 1) return { text: t("وجدت هؤلاء العملاء:", "I found these customers:"), rows: list.map((x) => customerRow(x, a.lang)) };
  const c = list[0];
  return {
    text: both((l) => [
      `${str(c.name)}:`,
      c.phone ? `- ${l === "ar" ? "الهاتف" : "Phone"}: ${str(c.phone)}` : "",
      c.email ? `- ${l === "ar" ? "البريد" : "Email"}: ${str(c.email)}` : "",
      `- ${l === "ar" ? "الطلبات" : "Orders"}: ${num(c.n)}`,
      `- ${l === "ar" ? "إجمالي الطلبات المكتملة" : "Spent on completed orders"}: ${money(c.spent, l)}`,
      c.lastAt ? `- ${l === "ar" ? "آخر طلب" : "Last order"}: ${when(num(c.lastAt), l)}` : "",
      c.status === "suspended" ? (l === "ar" ? "- الحساب موقوف" : "- The account is suspended") : "",
    ].filter(Boolean).join("\n")),
    link: `/admin/customers/${num(c.id)}`,
  };
}

const staff: Handler = async (a) => {
  const n = normalize(a.text);
  const all = await rows(sql`select u.id, u.full_name name, u.status, group_concat(distinct r.name order by r.id separator ', ') roles, group_concat(distinct r.slug) slugs, unix_timestamp(u.last_login_at) seen
    from users u join user_roles ur on ur.user_id = u.id join roles r on r.id = ur.role_id where r.slug <> 'customer' and u.deleted_at is null group by u.id order by min(r.id), u.full_name`);
  const slug = /سوبر|super|owner|الاساسي/.test(n) ? "super_admin" : /ادمن|admin/.test(n) ? "admin" : /مانجر|مدير|مدراء|manager/.test(n) ? "manager" : null;
  let list = slug ? all.filter((u) => str(u.slugs).split(",").some((s) => s === slug || (slug === "admin" && s === "super_admin"))) : all;
  const off = a.q.includes("=is_off");
  if (off) list = list.filter((u) => u.status === "suspended");
  const roleName = slug === "super_admin" ? "Super Admin" : slug === "admin" ? "Admin / Super Admin" : "Manager";
  return {
    text: off
      ? t(list.length ? `حسابات الفريق الموقوفة: ${list.length}.` : "لا توجد حسابات موقوفة في الفريق.", list.length ? `Suspended staff accounts: ${list.length}.` : "No staff account is suspended.")
      : slug
        ? t(list.length ? `أصحاب دور «${roleName}»: ${list.length}.` : `لا أحد لديه دور «${roleName}» حاليًا.`, list.length ? `People with the ${roleName} role: ${list.length}.` : `Nobody has the ${roleName} role at the moment.`)
        : t(`لوحة التحكم مفتوحة لعدد ${list.length} من فريق العمل:`, `${list.length === 1 ? "1 person has" : `${list.length} people have`} access to the dashboard:`),
    rows: list.slice(0, 15).map((u) => ({ title: str(u.name), detail: `${str(u.roles)}${u.status === "suspended" ? (a.lang === "ar" ? " · موقوف" : " · suspended") : ""}`, href: `/admin/users/${num(u.id)}` })),
    link: "/admin/users",
    see: ["l:add-staff", "f:roles"],
  };
};

const roles: Handler = async (a) => {
  const list = await rows(sql`select r.id, r.name, r.is_system sys, (select count(distinct ur.user_id) from user_roles ur where ur.role_id = r.id) n, (select count(*) from role_permissions rp where rp.role_id = r.id) p from roles r order by r.id`);
  return {
    text: t(`الأدوار الموجودة: ${list.length}.`, `There are ${enCount(list.length, "role")}.`),
    rows: list.map((r) => ({ title: str(r.name), detail: a.lang === "ar" ? `الأعضاء ${num(r.n)} · الصلاحيات ${num(r.p)}${num(r.sys) ? "" : " · مخصص"}` : `${enCount(num(r.n), "member")} · ${enCount(num(r.p), "permission")}${num(r.sys) ? "" : " · custom"}`, href: num(r.sys) ? undefined : `/admin/roles/${num(r.id)}` })),
    link: "/admin/roles",
    see: ["f:roles", "l:add-role"],
  };
};

const AREAS: Record<string, Text> = {
  dashboard: t("لوحة التحكم", "Dashboard"), menu: t("المنيو", "Menu"), store: t("المتجر", "Store"), discounts: t("الخصومات", "Discounts"), orders: t("الطلبات", "Orders"),
  payments: t("المدفوعات", "Payments"), customers: t("العملاء", "Customers"), media: t("مكتبة الوسائط", "Media Library"), content: t("محتوى الموقع", "Website content"),
  users: t("المستخدمون", "Users"), roles: t("الأدوار", "Roles"), branches: t("الفروع", "Branches"), settings: t("الإعدادات", "Settings"), activity: t("سجل النشاطات", "Activity Logs"),
};
const me: Handler = async (a) => {
  const areas = Object.keys(AREAS).map((k) => {
    const mine = a.user.permissions.filter((p) => p.startsWith(k + "."));
    return mine.length ? { k, edit: mine.some((p) => /manage|review/.test(p)) } : null;
  }).filter((x) => x !== null);
  return {
    text: both((l) => [
      l === "ar" ? `أنت ${a.user.name}، ودورك: ${a.user.roles.join("، ")}.` : `You are ${a.user.name}, with the role: ${a.user.roles.join(", ")}.`,
      `- ${l === "ar" ? "البريد" : "Email"}: ${a.user.email}`,
      areas.some((x) => x.edit) ? `- ${l === "ar" ? "ترى وتعدّل" : "You can view and change"}: ${areas.filter((x) => x.edit).map((x) => AREAS[x.k][l]).join(l === "ar" ? "، " : ", ")}` : "",
      areas.some((x) => !x.edit) ? `- ${l === "ar" ? "ترى فقط" : "You can view"}: ${areas.filter((x) => !x.edit).map((x) => AREAS[x.k][l]).join(l === "ar" ? "، " : ", ")}` : "",
    ].filter(Boolean).join("\n")),
    link: "/admin/account",
    see: ["l:change-password", "x:no-access"],
  };
};

// ─── Offers, branches, settings ────────────────────────────────────────────

const discountsNow: Handler = async (a) => {
  // These two dates are written by the site itself, in UTC, so they are read back the same way.
  const list = await rows(sql`select id, name, type, value, scope, code, used_count used, max_uses lim, is_active act, date_format(starts_at, '%Y-%m-%dT%H:%i:%sZ') s, date_format(ends_at, '%Y-%m-%dT%H:%i:%sZ') e from discounts order by ends_at desc limit 100`);
  const state = (d: Raw) => Date.parse(str(d.e)) < a.now ? "expired" : !num(d.act) ? "off" : Date.parse(str(d.s)) > a.now ? "soon" : "on";
  const STATE = { expired: t("منتهٍ", "expired"), off: t("متوقف", "inactive"), soon: t("لم يبدأ بعد", "not started"), on: t("نشط", "active") };
  const words = normalize(a.text).split(" ");
  const byName = list.filter((d) => [str(d.code), str(d.name)].some((x) => x && normalize(x).split(" ").every((w) => words.includes(w))));
  const wantExpired = a.q.includes("=time_limit") || /منتهي|خلص|قديم|old/.test(normalize(a.text));
  const codes = a.q.includes("=code");
  let pick = byName.length ? byName : list.filter((d) => (wantExpired ? state(d) === "expired" : state(d) === "on"));
  if (codes && !byName.length) pick = pick.filter((d) => d.code);
  const row = (d: Raw): Row => {
    const l = a.lang;
    const value = d.type === "percent" ? `${num(d.value)}%` : money(d.value, l);
    const uses = d.lim ? `${num(d.used)}/${num(d.lim)}` : String(num(d.used));
    return {
      title: `${str(d.name)} · ${value}`,
      detail: [d.code ? (l === "ar" ? `الكود ${str(d.code)}` : `code ${str(d.code)}`) : l === "ar" ? "تلقائي" : "automatic", STATE[state(d)][l], l === "ar" ? `استُخدم ${uses}` : `used ${uses}`, (l === "ar" ? "حتى " : "until ") + dayOf(Date.parse(str(d.e)), l)].join(" · "),
      href: can(a, "discounts.manage") ? `/admin/discounts/${num(d.id)}/edit` : "/admin/discounts",
    };
  };
  const kind = wantExpired ? t("منتهية", "expired") : t("نشطة", "active");
  const noun = codes ? t("أكواد خصم", "discount codes") : t("خصومات", "discounts");
  const text = pick.length
    ? byName.length ? t("هذا ما وجدته:", "Here it is:") : t(`${noun.ar} ${kind.ar} الآن: ${pick.length}.`, `${kind.en === "active" ? "Active" : "Expired"} ${noun.en}: ${pick.length}.`)
    : t(`لا توجد ${noun.ar} ${kind.ar} الآن${list.length ? `، وعدد كل الخصومات المسجلة ${list.length}` : ""}.`, `There are no ${kind.en} ${noun.en} right now${list.length ? `, out of ${list.length} recorded` : ""}.`);
  return { text, rows: pick.slice(0, 10).map(row), link: "/admin/discounts", see: pick.length ? ["l:stop-discount", "x:discount"] : ["l:add-discount", "l:add-code"] };
};

const branches: Handler = async (a) => {
  const list = await rows(sql`select id, name, name_ar ar, address, address_ar aar, phone, hours from branch_locations order by id`);
  const words = normalize(a.text).split(" ").map(bare);
  const one = list.filter((b) => [str(b.name), str(b.ar)].some((n) => nameWords(n).some((w) => tokens(w)[0]?.startsWith("=") !== true && words.some((x) => same(x, w)))));
  const pick = one.length ? one : list;
  const missing = a.lang === "ar" ? "غير مسجل" : "not set";
  return {
    text: one.length ? t("تفضل:", "Here you go:") : t(`لديك ${arCount(list.length, "فرع واحد", "فرعان", "فروع", "فرعًا")} على الموقع:`, `You have ${list.length} branch${list.length === 1 ? "" : "es"} on the website:`),
    rows: pick.map((b) => ({
      title: a.lang === "ar" ? str(b.ar) || str(b.name) : str(b.name),
      detail: [(a.lang === "ar" ? str(b.aar) || str(b.address) : str(b.address) || str(b.aar)), (a.lang === "ar" ? "الهاتف: " : "Phone: ") + (str(b.phone) || missing), (a.lang === "ar" ? "المواعيد: " : "Hours: ") + (str(b.hours) || missing)].filter(Boolean).join(" · "),
    })),
    link: "/admin/branches",
    see: ["l:edit-branch", "l:add-branch"],
  };
};

async function setting(): Promise<Map<string, unknown>> {
  const list = await rows(sql`select \`group\` g, \`key\` k, value v from settings`);
  return new Map(list.map((r) => {
    // JSON columns arrive parsed from some servers and as text from others.
    let v = r.v;
    if (typeof v === "string") try { v = JSON.parse(v); } catch {}
    return [`${str(r.g)}.${str(r.k)}`, v];
  }));
}

/** Governorates and the big cities people say instead, in both languages. */
const PLACES = `cairo مصر القاهره القاهرة|giza الجيزه الجيزة|alexandria alex اسكندريه الاسكندريه الاسكندرية|dakahlia الدقهليه الدقهلية|mansoura المنصوره المنصورة|sharqia الشرقيه الشرقية|zagazig الزقازيق|gharbia الغربيه الغربية|tanta طنطا|monufia menoufia المنوفيه المنوفية|qalyubia القليوبيه القليوبية|kafr-el-sheikh كفر-الشيخ|beheira البحيره البحيرة|damietta دمياط|port-said بور-سعيد بورسعيد|ismailia الاسماعيليه الإسماعيلية|suez السويس|fayoum الفيوم|beni-suef بني-سويف|minya المنيا|asyut assiut اسيوط أسيوط|sohag سوهاج|qena قنا|luxor الاقصر الأقصر|aswan اسوان أسوان|red-sea البحر-الاحمر|hurghada الغردقه الغردقة|matrouh مطروح|north-sinai شمال-سيناء|south-sinai جنوب-سيناء|new-valley الوادي-الجديد|nabaroh نبروه`
  .split("|").map((l) => l.split(" ").map((w) => ({ shown: w.replace(/-/g, " "), key: normalize(w.replace(/-/g, " ")).split(" ").map(bare).join(" ") })));

const delivery: Handler = async (a) => {
  const s = await setting();
  const fees = (Array.isArray(s.get("checkout.governorate_fees")) ? s.get("checkout.governorate_fees") : []) as { name: string; fee: string }[];
  const base = str(s.get("checkout.delivery_fee") ?? "0");
  const said = ` ${normalize(a.text).split(" ").map((w) => bare(w.replace(/^ل(?=ل)/, "ا").replace(/^[بل](?=ال)/, ""))).join(" ")} `;
  const heard = (k: string) => said.includes(` ${k} `) || said.includes(` ل${k} `) || (!k.includes(" ") && k.length >= 5 && said.trim().split(" ").some((w) => near(w, k)));
  const place = PLACES.find((p) => p.some((x) => heard(x.key)));
  const configured = fees.find((f) => { const k = normalize(f.name).split(" ").map(bare).join(" "); return heard(k) || place?.some((x) => x.key === k); });
  if (configured) return { text: both((l) => l === "ar" ? `التوصيل إلى ${configured.name}: ${money(configured.fee, l)}.` : `Delivery to ${configured.name}: ${money(configured.fee, l)}.`), link: "/admin/settings", see: ["l:delivery-fee"] };
  if (place) {
    const en = place[0].shown.replace(/\b\w/g, (c) => c.toUpperCase());
    const ar = place.at(-1)!.shown;
    return { text: both((l) => l === "ar" ? `ليس لـ«${ar}» رسوم خاصة، فتُطبَّق الرسوم الأساسية: ${money(base, l)}.` : `${en} has no fee of its own, so the default applies: ${money(base, l)}.`), link: "/admin/settings", see: ["l:delivery-fee"] };
  }
  return {
    text: both((l) => l === "ar" ? `الرسوم الأساسية للتوصيل: ${money(base, l)}، لأي محافظة ليس لها رسوم خاصة.${fees.length ? " والمحافظات المسجلة:" : ""}` : `The default delivery fee is ${money(base, l)}, for any governorate without its own.${fees.length ? " Those with their own:" : ""}`),
    rows: fees.map((f) => ({ title: f.name, detail: money(f.fee, a.lang) })),
    link: "/admin/settings",
    see: ["l:delivery-fee"],
  };
};

const paymentMethods: Handler = async () => {
  const [list, s] = await Promise.all([rows(sql`select code, is_active act from payment_methods`), setting()]);
  const on = (code: string) => !!num(list.find((m) => m.code === code)?.act);
  const number = str(s.get("checkout.instapay_number"));
  const name = str(s.get("checkout.instapay_name"));
  return {
    text: both((l) => l === "ar"
      ? `- الدفع عند الاستلام: ${on("cash_on_delivery") ? "يعمل" : "متوقف"}\n- إنستاباي: ${on("instapay") ? "يعمل" : "متوقف"}${number ? `\n- رقم إنستاباي: ${number}${name ? ` (${name})` : ""}` : "\n- لم يُسجَّل رقم إنستاباي بعد"}`
      : `- Cash on delivery: ${on("cash_on_delivery") ? "on" : "off"}\n- InstaPay: ${on("instapay") ? "on" : "off"}${number ? `\n- InstaPay number: ${number}${name ? ` (${name})` : ""}` : "\n- No InstaPay number is set yet"}`),
    mood: on("cash_on_delivery") || on("instapay") ? "confident" : "surprised",
    link: "/admin/settings",
    see: ["l:instapay"],
  };
};

const settingsNow: Handler = async () => {
  const s = await setting();
  const site = (s.get("site.name") ?? {}) as { en?: string; ar?: string };
  const guest = s.get("checkout.guest_checkout_enabled") !== false;
  const email = str(s.get("notifications.email"));
  return {
    text: both((l) => l === "ar"
      ? `- اسم الموقع: ${site.en || "Hamid Afandi"}${site.ar ? ` / ${site.ar}` : ""}\n- العملة: ${str(s.get("site.currency")) || "EGP"}\n- بريد الإشعارات: ${email || "غير مسجل"}\n- الشراء بدون حساب: ${guest ? "مسموح" : "غير مسموح"}`
      : `- Site name: ${site.en || "Hamid Afandi"}${site.ar ? ` / ${site.ar}` : ""}\n- Currency: ${str(s.get("site.currency")) || "EGP"}\n- Notification email: ${email || "not set"}\n- Guest checkout: ${guest ? "allowed" : "not allowed"}`),
    link: "/admin/settings",
    see: ["l:notification-email", "live:delivery", "live:payment-methods"],
  };
};

// ─── Dashboard ─────────────────────────────────────────────────────────────

const summary: Handler = async (a) => {
  const [o, all] = await Promise.all([
    rows(sql`select count(*) n, coalesce(sum(o.status = 'completed'), 0) done, coalesce(sum(case when o.status = 'completed' then o.grand_total end), 0) v from orders o where o.deleted_at is null and ${during("o.placed_at", a.period)}`),
    rows(sql`select (select count(*) from orders where status = 'pending' and deleted_at is null) pending,
      (select count(*) from orders where status in ('confirmed','preparing','out_for_delivery','ready_for_pickup') and deleted_at is null) moving,
      (select count(*) from payments p join payment_methods m on m.id = p.method_id where m.code <> 'cash_on_delivery' and p.status in ('pending','submitted')) pays,
      (select count(*) from store_products where is_active and stock_qty < 10 and deleted_at is null) low, (select count(*) from customers) people`),
  ]);
  const r = o[0], s = all[0];
  const p = a.period ? { ar: a.period.ar, en: a.period.en } : { ar: "منذ البداية", en: "since the start" };
  const todo = num(s.pending) + num(s.pays) + num(s.low);
  const list: Row[] = [];
  const add = (n: unknown, text: Text, href: string, ok: boolean) => { if (num(n) && ok) list.push({ title: `${num(n)} · ${text[a.lang]}`, href }); };
  add(s.pending, t("طلبات تنتظر التأكيد", "orders to confirm"), "/admin/orders?status=pending", can(a, "orders.view"));
  add(s.moving, t("طلبات قيد التنفيذ", "orders in progress"), "/admin/orders", can(a, "orders.view"));
  add(s.pays, t("تحويلات تنتظر المراجعة", "payments to review"), "/admin/payments", can(a, "payments.view"));
  add(s.low, t("منتجات قلّ مخزونها", "products running low"), "/admin/store/products", can(a, "store.view"));
  return {
    text: both((l) => l === "ar"
      ? `ملخص العمل (${p.ar}):\n- الطلبات: ${num(r.n)}، المكتمل منها ${num(r.done)}\n- إيراد الطلبات المكتملة: ${money(r.v, l)}\n- إجمالي العملاء: ${num(s.people)}\n${list.length ? "وهذا ما يحتاج إلى انتباهك الآن:" : "ولا شيء ينتظرك الآن. عمل رائع!"}`
      : `Your business (${p.en}):\n- Orders: ${num(r.n)}, ${num(r.done)} completed\n- Revenue from completed orders: ${money(r.v, l)}\n- Total customers: ${num(s.people)}\n${list.length ? "What needs you now:" : "Nothing is waiting for you. Great work!"}`),
    rows: list,
    mood: todo ? "working" : "celebrating",
    link: "/admin",
  };
};

const ACTION: [RegExp, Text][] = [
  [/created|added/, t("أضاف", "added")], [/uploaded/, t("رفع", "uploaded")], [/deleted|removed/, t("حذف", "deleted")], [/status/, t("غيّر حالة", "changed the status of")], [/toggled/, t("أظهر أو أخفى", "showed or hid")],
  [/reordered/, t("غيّر ترتيب", "reordered")], [/approved/, t("قبل", "approved")], [/rejected/, t("رفض", "rejected")], [/password/, t("غيّر كلمة مرور", "reset the password of")], [/updated|changed/, t("عدّل", "edited")],
];
const ENTITY: Record<string, Text> = {
  media: t("صورة", "a picture"), settings: t("الإعدادات", "the settings"), store_category: t("قسمًا في المتجر", "a store category"), store_product: t("منتجًا", "a product"), menu_category: t("قسمًا في المنيو", "a menu category"),
  menu_item: t("صنفًا", "a menu item"), order: t("طلبًا", "an order"), payment: t("تحويلًا", "a payment"), user: t("مستخدمًا", "a user"), role: t("دورًا", "a role"), discount: t("خصمًا", "a discount"),
};
const activity: Handler = async (a) => {
  const list = await rows(sql`select l.action, l.entity_type e, l.entity_id id, unix_timestamp(l.created_at) at, u.full_name who from activity_logs l left join users u on u.id = l.actor_user_id
    where l.action not like 'divo.%' and ${during("l.created_at", a.period)} order by l.created_at desc, l.id desc limit 8`);
  const p = span(a.period);
  const phrase = (x: Raw) => {
    const verb = ACTION.find(([re]) => re.test(str(x.action)))?.[1][a.lang] ?? str(x.action);
    const thing = ENTITY[str(x.e)]?.[a.lang] ?? str(x.e).replace(/_/g, " ");
    // «غيّر حالة طلب»، لا «حالة طلبًا».
    return `${verb} ${/ (حالة|ترتيب|مرور)$/.test(verb) ? thing.replace("ًا", "") : thing}`;
  };
  return {
    text: list.length ? t(`أحدث ما فعله الفريق${p.ar}:`, `The team's latest actions${p.en}:`) : t(`لا يوجد نشاط مسجل${p.ar}.`, `No activity is recorded${p.en}.`),
    rows: list.map((x) => ({ title: `${str(x.who) || (a.lang === "ar" ? "النظام" : "System")} ${phrase(x)}`, detail: when(num(x.at), a.lang) })),
    link: "/admin/activity",
  };
};

const unanswered: Handler = async (a) => {
  const list = await rows(sql`select json_unquote(json_extract(l.changes, '$.question')) q, unix_timestamp(l.created_at) at, u.full_name who from activity_logs l left join users u on u.id = l.actor_user_id where l.action = 'divo.unanswered' order by l.created_at desc limit 15`);
  return {
    text: list.length ? t("أسئلة أبلغني الفريق أنني لم أجب عنها:", "Questions the team told me I didn't answer:") : t("لم يبلغني أحد عن سؤال بلا إجابة.", "Nobody has reported an unanswered question."),
    rows: list.map((x) => ({ title: str(x.q), detail: [str(x.who), when(num(x.at), a.lang)].filter(Boolean).join(" · ") })),
    mood: list.length ? "thinking" : "happy",
  };
};

const mediaCount: Handler = async () => {
  const [r] = await rows(sql`select count(*) n, coalesce(sum(size_bytes), 0) b from media where deleted_at is null and is_private = 0`);
  const mb = Math.round(num(r.b) / 104_857.6) / 10;
  return { text: t(`في المكتبة ${num(r.n)} من الصور، بحجم ${mb} ميجابايت.`, `The library holds ${enCount(num(r.n), "picture")}, ${mb} MB in all.`), link: "/admin/media", see: ["l:upload-image"] };
};

export const LIVE_ANSWERS: Record<string, Handler> = {
  "live:summary": summary, "live:orders-count": ordersCount, "live:orders-latest": ordersLatest, "live:orders-split": ordersSplit, "live:orders-average": ordersAverage,
  "live:revenue": revenue, "live:payments-pending": paymentsPending, "live:low-stock": lowStock, "live:products-count": listThings("product"), "live:menu-count": listThings("item"),
  "live:categories": categories, "live:top-products": topProducts, "live:customers-count": customersCount, "live:customers-top": customersTop, "live:discounts": discountsNow,
  "live:branches": branches, "live:delivery": delivery, "live:payment-methods": paymentMethods, "live:settings": settingsNow, "live:staff": staff, "live:roles": roles, "live:me": me,
  "live:activity": activity, "live:media": mediaCount, "live:hidden": hidden, "live:incomplete": incomplete, "live:unanswered": unanswered,
};
/** Answers that change with the days asked about, so «وامبارح؟» can follow them. */
export const TIMED = new Set(["live:summary", "live:orders-count", "live:orders-latest", "live:orders-split", "live:orders-average", "live:revenue", "live:payments-pending", "live:top-products", "live:customers-count", "live:activity"]);
