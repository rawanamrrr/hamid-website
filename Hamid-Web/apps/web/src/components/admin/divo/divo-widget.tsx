"use client";

import "./divo.css";
import Image from "next/image";
import Link from "@/components/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, ChevronLeft, ChevronRight, Footprints, RotateCcw, X } from "lucide-react";
import { stripLocalePrefix } from "@/lib/i18n/client";
import type { Locale } from "@/lib/i18n";
import { restore, snapshot, update, useDivo, type Choice, type Lang, type Message, type Mood, type Reply } from "./store";
import { DivoTour } from "./tour";

const FACES: Mood[] = ["greeting", "happy", "thinking", "unsure", "explaining", "confident", "working", "wink", "sad", "surprised", "sleepy", "celebrating", "error"];
/** Long enough to be seen thinking, so his face does not flicker. */
const THINKING_MS = 450;
const SLEEPY_MS = 180_000;

const UI = {
  ar: {
    name: "ديڤو", role: "مساعدك الذكي", ask: "اسأل ديڤو", placeholder: "اسألني عن أي شيء…", send: "إرسال", close: "إغلاق", clear: "محادثة جديدة",
    hello: "أنا ديڤو، مساعدك الذكي من Digitiva. اسألني بطريقتك عن أي شيء في لوحة التحكم.", ideas: "جرّب أن تسأل", show: "أرني على الشاشة", page: "افتح الصفحة",
    see: "قد يفيدك أيضًا", none: "ليس أيًّا من هذه", missed: "لم تفدني الإجابة", reported: "شكرًا، سجّلت سؤالك ليراجعه المسؤول.",
    failed: "تعذّر الاتصال. تأكد من الإنترنت وحاول من جديد.", broken: "لم أستطع قراءة البيانات الآن. انتظر دقيقة ثم أعد المحاولة.", busy: "أسئلة كثيرة دفعة واحدة! انتظر لحظة ثم أعد المحاولة.", out: "انتهت جلستك. سجّل الدخول من جديد لنكمل.", retry: "إعادة المحاولة",
    status: { greeting: "أهلًا بك!", happy: "جاهز لمساعدتك", thinking: "أفكّر…", unsure: "أيّها تقصد؟", explaining: "إليك الخطوات", confident: "تفضّل الإجابة", working: "هذه هي التفاصيل", wink: "في خدمتك دائمًا", sad: "لم أجدها هذه المرة", surprised: "يحتاج إلى انتباهك", sleepy: "أغفو قليلًا… أيقظني بسؤال", celebrating: "خبر جميل!", error: "حدث خطأ" } satisfies Record<Mood, string>,
  },
  en: {
    name: "Divo", role: "Your smart assistant", ask: "Ask Divo", placeholder: "Ask me anything…", send: "Send", close: "Close", clear: "New chat",
    hello: "I'm Divo, your smart assistant from Digitiva. Ask me anything about the dashboard, in your own words.", ideas: "Try asking about", show: "Show me on screen", page: "Open the page",
    see: "This may help too", none: "None of these", missed: "That didn't help", reported: "Thanks, I've noted your question for the admin to review.",
    failed: "I couldn't connect. Check the internet and try again.", broken: "I couldn't read the data just now. Wait a minute, then try again.", busy: "That's a lot of questions at once! Wait a moment, then try again.", out: "Your session ended. Sign in again to continue.", retry: "Try again",
    status: { greeting: "Welcome!", happy: "Ready to help", thinking: "Thinking…", unsure: "Which one do you mean?", explaining: "Here are the steps", confident: "Here's your answer", working: "Here are the details", wink: "Always here for you", sad: "I didn't find it this time", surprised: "This needs your attention", sleepy: "Dozing off… wake me with a question", celebrating: "Good news!", error: "Something went wrong" } satisfies Record<Mood, string>,
  },
};

const dirOf = (l: Lang) => (l === "ar" ? "rtl" : "ltr");
const post = (data: unknown) => fetch("/api/admin/divo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });

/** The button in the top bar. */
export function DivoButton({ locale }: { locale: Locale }) {
  const { open } = useDivo();
  const ui = UI[locale];
  return (
    <button
      type="button"
      onClick={() => update((s) => ({ open: !s.open, tour: null }))}
      aria-expanded={open}
      aria-label={ui.ask}
      lang={locale}
      className="flex h-10 shrink-0 items-center gap-2 rounded-full bg-[#010a24] p-1.5 text-white transition-colors hover:bg-[#0b2350] sm:pe-4"
    >
      <Image src="/divo/head.webp" alt="" width={28} height={28} unoptimized className="size-7 rounded-full" />
      <span className="hidden whitespace-nowrap text-sm font-semibold sm:inline">{ui.ask}</span>
    </button>
  );
}

/** Answers come as plain lines; those starting with "- " are a list. */
function Lines({ text }: { text: string }) {
  const parts: { list: boolean; lines: string[] }[] = [];
  for (const line of text.split("\n")) {
    const list = line.startsWith("- ");
    if (parts.at(-1)?.list !== list) parts.push({ list, lines: [] });
    parts.at(-1)!.lines.push(list ? line.slice(2) : line);
  }
  return parts.map((p, i) =>
    p.list ? (
      <ul key={i} className="my-1 list-disc space-y-1 ps-5 marker:text-[#11A2EB]">
        {p.lines.map((l, j) => <li key={j}>{l}</li>)}
      </ul>
    ) : (
      p.lines.map((l, j) => <p key={`${i}-${j}`}>{l}</p>)
    ),
  );
}

function Chips({ list, onPick }: { list: Choice[]; onPick: (c: Choice) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {list.map((c) => (
        <button key={c.key} type="button" onClick={() => onPick(c)} className="rounded-full border border-[#156FAC]/30 bg-white px-3 py-1.5 text-start text-[13px] font-medium text-[#156FAC] transition-colors hover:border-[#156FAC] hover:bg-[#156FAC]/5">
          {c.label}
        </button>
      ))}
    </div>
  );
}

export function DivoWidget({ user, locale }: { user: string; locale: Locale }) {
  const { open, messages, tour } = useDivo();
  const path = stripLocalePrefix(usePathname());
  const router = useRouter();
  const ui = UI[locale];
  const [mood, setMood] = useState<Mood>("greeting");
  const [text, setText] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [problem, setProblem] = useState<{ text: string; retry: () => void } | null>(null);
  const [ideas, setIdeas] = useState<Choice[]>([]);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => restore(user), [user]);

  // The first time he opens, fetch every face, so changing it later is instant.
  const loaded = useRef(false);
  useEffect(() => {
    if (!open || loaded.current) return;
    loaded.current = true;
    for (const f of FACES) new window.Image().src = `/divo/${f}.webp`;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    // Not on phones: the keyboard would cover the answers.
    if (window.matchMedia("(min-width: 768px)").matches) input.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && update({ open: false });
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);

  useEffect(() => {
    if (!open || messages.length) return;
    let current = true;
    post({ do: "suggest", lang: locale, path })
      .then((r) => (r.ok ? r.json() : { choices: [] }))
      .then((r: { choices: Choice[] }) => current && setIdeas(r.choices))
      .catch(() => {});
    return () => { current = false; };
  }, [open, path, locale, messages.length]);

  // He nods off when left alone.
  useEffect(() => {
    if (!open || waiting) return;
    const timer = setTimeout(() => setMood("sleepy"), SLEEPY_MS);
    return () => clearTimeout(timer);
  }, [open, waiting, messages.length, text]);

  // A new answer is read from its beginning; a new question from the end.
  useEffect(() => {
    const box = log.current;
    if (!box) return;
    const last = box.querySelector<HTMLElement>("[data-last]");
    if (last && last.offsetHeight > box.clientHeight - 40) box.scrollTop = last.offsetTop - 12;
    else box.scrollTop = box.scrollHeight;
  }, [messages, waiting, problem, open]);

  async function send(request: { do: "ask"; question: string } | { do: "tell"; key: string; label: string }, again = false) {
    const question = request.do === "ask" ? request.question : request.label;
    if (!again) update((s) => ({ messages: [...s.messages, { id: Date.now(), from: "me", text: question }] }));
    setProblem(null);
    setWaiting(true);
    setMood("thinking");
    const started = Date.now();
    let reply: Reply | null = null;
    let failed = ui.failed;
    try {
      const last = snapshot().messages.findLast((m) => m.reply)?.reply?.last ?? null;
      const r = await post(request.do === "ask" ? { do: "ask", lang: locale, question, last } : { do: "tell", lang: locale, key: request.key });
      if (r.ok) reply = (await r.json()) as Reply;
      else failed = r.status === 401 ? ui.out : r.status === 429 ? ui.busy : ui.broken;
    } catch {}
    await new Promise((ok) => setTimeout(ok, Math.max(0, THINKING_MS - (Date.now() - started))));
    setWaiting(false);
    if (!reply) {
      setMood("error");
      setProblem({ text: failed, retry: () => void send(request, true) });
      return;
    }
    const answer = reply;
    setMood(answer.mood as Mood);
    update((s) => ({ messages: [...s.messages, { id: Date.now(), from: "divo", text: answer.text, reply: answer, question }] }));
  }

  const ask = () => {
    const question = text.trim();
    if (!question || waiting) return;
    setText("");
    void send({ do: "ask", question });
  };
  const pick = (c: Choice) => !waiting && void send({ do: "tell", key: c.key, label: c.label });

  const report = (m: Message) => {
    update((s) => ({ messages: s.messages.map((x) => (x.id === m.id ? { ...x, reported: true } : x)) }));
    void post({ do: "report", lang: locale, question: m.question }).catch(() => {});
  };

  const show = (m: Message) => {
    const steps = m.reply!.steps!;
    update({ open: false, done: null, tour: { title: m.question ?? "", lang: m.reply!.lang, steps, at: 0 } });
    if (path !== steps[0].page) router.push(steps[0].page);
  };
  /** On a phone the panel covers the page it is leading to. */
  const leave = () => window.matchMedia("(max-width: 767px)").matches && update({ open: false });

  const Forward = locale === "ar" ? ChevronLeft : ChevronRight;

  return (
    <>
      <DivoTour />
      {open && !tour && (
        <section
          role="dialog"
          aria-label={ui.ask}
          lang={locale}
          dir={dirOf(locale)}
          className="divo-panel fixed inset-0 z-[70] flex flex-col overflow-hidden bg-[#FBFBFB] text-[#0D1426] md:inset-auto md:bottom-4 md:right-4 md:top-20 md:w-[400px] md:rounded-2xl md:shadow-2xl md:ring-1 md:ring-black/10"
        >
          <header className="divo-stage relative flex shrink-0 items-center gap-2 px-4 py-2 text-white">
            <div className="divo-face size-[148px] shrink-0 [@media(max-height:640px)]:size-24">
              <Image key={mood} src={`/divo/${mood}.webp`} alt="" width={148} height={148} unoptimized className="size-full" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-xl font-bold">{ui.name}</h2>
              <p className="text-sm text-white/75">{ui.role}</p>
              <p aria-live="polite" className="mt-2 text-sm font-medium text-[#6fcbf7]">{ui.status[mood]}</p>
            </div>
            <div className="absolute end-2 top-2 flex">
              {messages.length > 0 && (
                <button type="button" onClick={() => { update({ messages: [] }); setProblem(null); setMood("greeting"); }} title={ui.clear} aria-label={ui.clear} className="flex size-10 items-center justify-center rounded-full text-white/80 hover:bg-white/10 hover:text-white">
                  <RotateCcw size={17} />
                </button>
              )}
              <button type="button" onClick={() => update({ open: false })} title={ui.close} aria-label={ui.close} className="flex size-10 items-center justify-center rounded-full text-white/80 hover:bg-white/10 hover:text-white">
                <X size={20} />
              </button>
            </div>
          </header>

          <div ref={log} role="log" className="relative flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 text-sm leading-relaxed">
            {messages.length === 0 && (
              <>
                <p>{ui.hello}</p>
                {ideas.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-slate-500">{ui.ideas}</p>
                    <Chips list={ideas} onPick={pick} />
                  </div>
                )}
              </>
            )}
            {messages.map((m, i) => {
              const last = i === messages.length - 1;
              if (m.from === "me")
                return <p key={m.id} dir="auto" className="ms-auto w-fit max-w-[85%] break-words rounded-2xl rounded-ee-md bg-[#156FAC] px-3.5 py-2 text-white">{m.text}</p>;
              const r = m.reply!;
              const words = UI[r.lang];
              return (
                <div key={m.id} data-last={last || undefined} lang={r.lang} dir={dirOf(r.lang)} className="space-y-3">
                  {r.steps && (
                    <ol className="list-decimal space-y-1.5 ps-5 marker:font-semibold marker:text-[#156FAC]">
                      {r.steps.map((s, j) => <li key={j}>{s.note}</li>)}
                    </ol>
                  )}
                  {/* After steps, the text is the thing to know about them. */}
                  <div className="space-y-2 break-words"><Lines text={r.text} /></div>
                  {r.rows && (
                    <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                      {r.rows.map((row, j) => {
                        const inside = (
                          <>
                            <span className="min-w-0 flex-1">
                              <bdi className="block break-words font-semibold">{row.title}</bdi>
                              {row.detail && <span className="block break-words text-xs text-slate-600">{row.detail}</span>}
                            </span>
                            {row.href && <Forward size={16} className={`shrink-0 text-slate-400 ${r.lang !== locale ? "rotate-180" : ""}`} />}
                          </>
                        );
                        const shape = "flex items-center gap-2 px-3 py-2.5";
                        return <li key={j}>{row.href ? <Link href={row.href} onClick={leave} className={`${shape} hover:bg-slate-50`}>{inside}</Link> : <div className={shape}>{inside}</div>}</li>;
                      })}
                    </ul>
                  )}
                  {(r.steps || r.link) && (
                    <div className="flex flex-wrap gap-2">
                      {r.steps && (
                        <button type="button" onClick={() => show(m)} className="flex items-center gap-1.5 rounded-lg bg-[#156FAC] px-3.5 py-2 font-semibold text-white hover:bg-[#115a8c]">
                          <Footprints size={16} />{words.show}
                        </button>
                      )}
                      {r.link && !r.steps && r.link !== path && (
                        <Link href={r.link} onClick={leave} className="rounded-lg border border-[#156FAC]/40 px-3.5 py-2 font-semibold text-[#156FAC] hover:bg-[#156FAC]/5">{words.page}</Link>
                      )}
                    </div>
                  )}
                  {r.choices && <Chips list={r.choices} onPick={pick} />}
                  {last && !!r.see?.length && (
                    <div className="space-y-2 border-t border-slate-200 pt-3">
                      <p className="text-xs font-semibold text-slate-500">{words.see}</p>
                      <Chips list={r.see} onPick={pick} />
                    </div>
                  )}
                  {last && m.question && r.kind !== "chat" && r.kind !== "denied" && (
                    m.reported ? <p className="text-xs text-[#157a42]">{words.reported}</p> : (
                      <button type="button" onClick={() => report(m)} className="-m-1 p-1 text-xs text-slate-500 underline underline-offset-2 hover:text-[#0D1426]">
                        {r.choices ? words.none : words.missed}
                      </button>
                    )
                  )}
                </div>
              );
            })}
            {waiting && (
              <div role="status" aria-label={ui.status.thinking} className="flex gap-1.5 py-1">
                {[0, 1, 2].map((d) => <span key={d} className="divo-dot size-2 rounded-full bg-[#11A2EB]" style={{ animationDelay: `${d * 0.18}s` }} />)}
              </div>
            )}
            {problem && (
              <div role="alert" className="space-y-2 rounded-xl border border-red-200 bg-red-50 p-3 text-red-800">
                <p>{problem.text}</p>
                <button type="button" onClick={problem.retry} className="font-semibold underline underline-offset-2">{ui.retry}</button>
              </div>
            )}
          </div>

          <form onSubmit={(e) => { e.preventDefault(); ask(); }} className="flex shrink-0 items-center gap-2 border-t border-slate-200 bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <input
              ref={input}
              dir={text ? "auto" : dirOf(locale)}
              value={text}
              onChange={(e) => { setText(e.target.value); if (mood === "sleepy") setMood("happy"); }}
              maxLength={300}
              enterKeyHint="send"
              autoComplete="off"
              placeholder={ui.placeholder}
              aria-label={ui.placeholder}
              className="h-11 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 text-base !outline-none placeholder:text-slate-500 focus:border-[#156FAC] focus:ring-2 focus:ring-[#156FAC]/20 md:text-sm"
            />
            <button type="submit" disabled={!text.trim() || waiting} aria-label={ui.send} className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#156FAC] text-white transition-colors hover:bg-[#115a8c] disabled:bg-slate-200 disabled:text-slate-500">
              <ArrowUp size={20} />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
