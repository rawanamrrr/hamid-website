import { normalize } from "./text";

/** A stretch of days in Cairo, as [from, to) in epoch seconds. */
export interface Period {
  from: number;
  to: number;
  ar: string;
  en: string;
}

const ZONE = "Africa/Cairo";

/** Year, month (1-12), day and weekday (0 = Sunday) in Cairo at a moment. */
function cairo(ms: number) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: ZONE, year: "numeric", month: "numeric", day: "numeric", weekday: "short" })
      .formatToParts(ms)
      .map((x) => [x.type, x.value]),
  );
  return { y: +p.year, m: +p.month, d: +p.day, w: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday) };
}

/** The moment a Cairo day begins. Out-of-range months and days roll over, as in Date.UTC. */
function midnight(y: number, m: number, d: number): number {
  const utc = Date.UTC(y, m - 1, d);
  const want = new Date(utc).getUTCDate();
  // Cairo is 2 or 3 hours ahead, depending on summer time.
  for (const h of [3, 2]) if (cairo(utc - h * 3_600_000).d === want) return (utc - h * 3_600_000) / 1000;
  return (utc - 2 * 3_600_000) / 1000;
}

const MONTHS = [
  "يناير|january|jan", "فبراير|february|feb", "مارس|march|mar", "ابريل|april|apr", "مايو|may", "يونيو|يونيه|june|jun",
  "يوليو|يوليه|july|jul", "اغسطس|august|aug", "سبتمبر|september|sep|sept", "اكتوبر|october|oct", "نوفمبر|november|nov", "ديسمبر|december|dec",
];
const MONTH_AR = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const MONTH_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// Several names are ordinary words too («الاتنين» is "both"), so those need «يوم» before them.
const WEEKDAYS: [string, string, string, string][] = [
  ["يوم الاحد|يوم الحد", "sunday", "الأحد", "Sunday"], ["يوم الاتنين|يوم الاثنين", "monday", "الاثنين", "Monday"], ["يوم التلات|يوم الثلاثاء|يوم التلاتاء", "tuesday", "الثلاثاء", "Tuesday"],
  ["يوم الاربع|يوم الاربعاء|الاربعاء", "wednesday", "الأربعاء", "Wednesday"], ["يوم الخميس|الخميس", "thursday", "الخميس", "Thursday"], ["يوم الجمعه|الجمعه", "friday", "الجمعة", "Friday"], ["يوم السبت|السبت", "saturday", "السبت", "Saturday"],
];

const DAY_BEFORE = "اول امبارح|اول امس|قبل امبارح|day before yesterday";
const YESTERDAY = "امبارح|مبارح|البارح|البارحه|امس|yesterday|yday|embare7|embareh|mbare7|imbare7";
const TODAY = "النهارده|انهارده|النهاردا|انهاردا|النهرده|اليوم|today|2day|elnaharda|enaharda|ennaharda|elnahrda|enharda|tonight|so far today";
const WEEK = "الاسبوع|اسبوع|week|weekly|esbo3|elesbo3";
const MONTH = "الشهر|شهر|month|monthly|elshahr|shahr";
const YEAR = "السنه|سنه|العام|year|yearly|annual";
const LAST = "اللي فات|اللي فاتت|الماضي|الماضيه|السابق|السابقه|الفايت|الفايته|last|previous|past|elly fat";
const THIS = "ده|دي|دا|هذا|هذه|الحالي|الحاليه|this|current";

const word = (alternatives: string) => new RegExp(`(?:^| )(?:و|ف|ل|ب)?(?:${alternatives})(?= |$)`);

/**
 * Finds the days a question is about and gives back the question without them, so
 * «مبيعات امبارح» and «مبيعات الشهر» are the same question about different days.
 */
export function takePeriod(text: string, nowMs: number): { period: Period | null; rest: string } {
  const { y, m, d, w } = cairo(nowMs);
  // «25/12» or «25/12/2026», before the slashes are lost.
  const written = text.replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c))).match(/(?<![\d/])(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?(?![\d/])/);
  let n = normalize(text);
  const cut = (re: RegExp) => {
    n = n.replace(re, " ").replace(/\s+/g, " ").trim();
  };
  const days = (from: number, to: number, ar: string, en: string): { period: Period; rest: string } => ({
    period: { from: midnight(y, m, d + from), to: midnight(y, m, d + to), ar, en },
    rest: n,
  });

  /** One day of the calendar; without a year, the latest one that has come. */
  const calendar = (dd: number, mm: number, year?: number): { period: Period; rest: string } | null => {
    if (mm < 1 || mm > 12 || dd < 1 || dd > new Date(Date.UTC(year ?? 2024, mm, 0)).getUTCDate()) return null;
    const yy = year ?? (mm > m || (mm === m && dd > d) ? y - 1 : y);
    return { period: { from: midnight(yy, mm, dd), to: midnight(yy, mm, dd + 1), ar: `يوم ${dd} ${MONTH_AR[mm - 1]} ${yy}`, en: `on ${dd} ${MONTH_EN[mm - 1]} ${yy}` }, rest: n };
  };
  if (written) {
    const year = written[3] ? (written[3].length === 2 ? 2000 + +written[3] : +written[3]) : undefined;
    const before = n;
    cut(new RegExp(`(?:^| )(?:(?:يوم|on) )?${written.slice(1).filter(Boolean).join(" ")}(?= |$)`));
    const day = calendar(+written[1], +written[2], year);
    if (day) return day;
    n = before;
  }

  if (word(DAY_BEFORE).test(n)) { cut(word(DAY_BEFORE)); return days(-2, -1, "أول أمس", "the day before yesterday"); }
  if (word(YESTERDAY).test(n)) { cut(word(YESTERDAY)); return days(-1, 0, "أمس", "yesterday"); }

  const lastN = n.match(/(?:^| )(?:اخر|خلال|last|past|in the last)(?: ال)? ?(\d{1,3}) ?(?:يوم|ايام|days?)(?= |$)/);
  if (lastN) {
    const c = Math.min(366, Math.max(1, +lastN[1]));
    cut(new RegExp(lastN[0]));
    if (c === 1) return days(0, 1, "اليوم", "today");
    return days(-c + 1, 1, c === 2 ? "آخر يومين" : `آخر ${c} ${c <= 10 ? "أيام" : "يومًا"}`, `in the last ${c} days`);
  }

  const lastUnits = n.match(/(?:^| )(?:اخر|خلال|last|past|in the last) (?:(\d{1,2}) (اسابيع|اسبوع|weeks?|شهور|اشهر|شهر|months?)|(اسبوعين|شهرين))(?= |$)/);
  if (lastUnits) {
    const c = lastUnits[1] ? Math.max(1, +lastUnits[1]) : 2;
    const weeks = /سب|week/.test(lastUnits[2] ?? lastUnits[3]);
    cut(new RegExp(lastUnits[0]));
    const from = weeks ? midnight(y, m, d - 7 * c + 1) : midnight(y, m - c, d + 1);
    const ar = c === 1 ? (weeks ? "آخر أسبوع" : "آخر شهر") : c === 2 ? (weeks ? "آخر أسبوعين" : "آخر شهرين") : `آخر ${c} ${weeks ? (c <= 10 ? "أسابيع" : "أسبوعًا") : c <= 10 ? "أشهر" : "شهرًا"}`;
    return { period: { from, to: midnight(y, m, d + 1), ar, en: `in the last ${c === 1 ? "" : `${c} `}${weeks ? "week" : "month"}${c === 1 ? "" : "s"}` }, rest: n };
  }
  for (let i = 0; i < 7; i++) {
    const re = word(`${WEEKDAYS[i][0]}|(?:on |last )?${WEEKDAYS[i][1]}`);
    if (!re.test(n)) continue;
    cut(re);
    const ago = (w - i + 7) % 7;
    return days(-ago, -ago + 1, `يوم ${WEEKDAYS[i][2]}`, `on ${WEEKDAYS[i][3]}`);
  }

  const unit = (kind: string): "this" | "last" | null => {
    if (!word(kind).test(n)) return null;
    const around = new RegExp(`(?:^| )(?:(?:${LAST}) (?:${kind})|(?:${kind}) (?:${LAST}))(?= |$)`);
    if (around.test(n)) { cut(around); return "last"; }
    cut(new RegExp(`(?:^| )(?:(?:${THIS}) )?(?:و|ف|ل|ب)?(?:${kind})(?: (?:${THIS}))?(?= |$)`));
    return "this";
  };
  // The week starts on Saturday in Egypt.
  const sinceSaturday = (w + 1) % 7;
  const week = unit(WEEK);
  if (week === "this") return days(-sinceSaturday, 1, "هذا الأسبوع", "this week");
  if (week === "last") return days(-sinceSaturday - 7, -sinceSaturday, "الأسبوع الماضي", "last week");
  const wholeMonth = (yy: number, mm: number, ar: string, en: string) => ({ period: { from: midnight(yy, mm, 1), to: midnight(yy, mm + 1, 1), ar, en }, rest: n });
  const month = unit(MONTH);
  if (month === "this") return wholeMonth(y, m, "هذا الشهر", "this month");
  if (month === "last") return wholeMonth(y, m - 1, "الشهر الماضي", "last month");
  const year = unit(YEAR);
  if (year) {
    const yy = year === "this" ? y : y - 1;
    return { period: { from: midnight(yy, 1, 1), to: midnight(yy + 1, 1, 1), ar: `عام ${yy}`, en: `in ${yy}` }, rest: n };
  }

  // "may" and "mar" are also ordinary words, so a month needs "in" before it or to be unmistakable.
  for (let i = 0; i < 12; i++) {
    const plain = MONTHS[i].split("|").filter((x) => x.length > 3 || !/^[a-z]/.test(x)).join("|");
    const dated = n.match(new RegExp(`(?:^| )(?:يوم |on )?(?:the )?(?:(\\d{1,2})(?:st|nd|rd|th)? (?:من |of )?(?:${MONTHS[i]})|(?:${MONTHS[i]}) (\\d{1,2})(?:st|nd|rd|th)?)(?: (20\\d\\d))?(?= |$)`));
    const day = dated && calendar(+(dated[1] ?? dated[2]), i + 1, dated[3] ? +dated[3] : undefined);
    if (day) { cut(new RegExp(dated[0])); return { ...day, rest: n }; }
    const re = new RegExp(`(?:^| )(?:(?:في|شهر|in|of|during|since) (?:${MONTHS[i]})|(?:ف|ب|ل)?(?:${plain}))(?= |$)`);
    if (re.test(n)) {
      cut(re);
      const yy = i + 1 > m ? y - 1 : y;
      return wholeMonth(yy, i + 1, `في ${MONTH_AR[i]} ${yy}`, `in ${MONTH_EN[i]} ${yy}`);
    }
  }
  if (word(TODAY).test(n)) { cut(word(TODAY)); return days(0, 1, "اليوم", "today"); }
  return { period: null, rest: n };
}

/** A moment as people in Cairo read it: "28 Dec, 9:40 pm". */
export function when(epochSeconds: number, lang: "ar" | "en"): string {
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en-GB", {
    timeZone: ZONE, numberingSystem: "latn", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true,
  }).format(epochSeconds * 1000);
}

export function dayOf(ms: number, lang: "ar" | "en"): string {
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en-GB", { timeZone: ZONE, numberingSystem: "latn", day: "numeric", month: "short", year: "numeric" }).format(ms);
}
