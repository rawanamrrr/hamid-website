/**
 * Dates as the shop sees them. The server and the visitor's computer can each be in another
 * time zone, so every date shown to people goes through here and is written in Cairo time.
 */
export const SHOP_ZONE = "Africa/Cairo";

type When = Date | string | number;

export const shopDate = (d: When, locale = "en-US", options: Intl.DateTimeFormatOptions = {}) =>
  new Date(d).toLocaleDateString(locale, { ...options, timeZone: SHOP_ZONE });

export const shopDateTime = (d: When, locale = "en-US") => new Date(d).toLocaleString(locale, { timeZone: SHOP_ZONE });

function parts(ms: number) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: SHOP_ZONE, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
    })
      .formatToParts(ms)
      .map((x) => [x.type, x.value]),
  );
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour, min: +p.minute };
}

/** The moment a clock in Cairo shows this. Days and months out of range roll over, as in Date.UTC. */
function fromCairo(y: number, m: number, d: number, h = 0, min = 0): Date {
  const wall = Date.UTC(y, m - 1, d, h, min);
  // Cairo is 2 or 3 hours ahead, depending on summer time.
  for (const ahead of [3, 2]) {
    const at = wall - ahead * 3_600_000;
    const c = parts(at);
    if (Date.UTC(c.y, c.m - 1, c.d, c.h, c.min) === wall) return new Date(at);
  }
  // The hour skipped when summer time starts.
  return new Date(wall - 2 * 3_600_000);
}

/** When the Cairo day that is `back` days before `now` began. */
export function shopDayStart(now: When, back = 0): Date {
  const c = parts(new Date(now).getTime());
  return fromCairo(c.y, c.m, c.d - back);
}

/** For a datetime-local box: "YYYY-MM-DDTHH:mm" on a Cairo clock. */
export function toShopInput(d: When): string {
  const c = parts(new Date(d).getTime());
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${c.y}-${pad(c.m)}-${pad(c.d)}T${pad(c.h)}:${pad(c.min)}`;
}

/** What was typed in such a box is read by the browser on its own clock; this reads the same digits on a Cairo clock. */
export const typedAsShopTime = (d: Date) => fromCairo(d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes());
