/** Folds case, accents and the Arabic letters people type interchangeably (أ/ا, ة/ه, ى/ي), and drops spaces. */
export function normalizeSearch(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f\u064b-\u0655\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function withinOneEdit(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const [ra, rb] = [a.slice(i), b.slice(i)];
  return ra.slice(1) === rb.slice(1) || ra.slice(1) === rb || ra === rb.slice(1);
}

/** Every word of the query must appear in the text, allowing one typo in words of four letters or more. */
export function matchesSearch(text: string, query: string): boolean {
  const t = normalizeSearch(text);
  const q = normalizeSearch(query);
  if (!q || t.replace(/ /g, "").includes(q.replace(/ /g, ""))) return true;
  const words = t.split(" ");
  return q.split(" ").every((w) => t.includes(w) || (w.length >= 4 && words.some((x) => withinOneEdit(x, w))));
}
