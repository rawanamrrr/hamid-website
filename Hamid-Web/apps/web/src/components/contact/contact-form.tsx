"use client";

import { useActionState } from "react";
import { sendContactMessageAction, type FormState } from "@/lib/contact/actions";
import { Honeypot } from "@/components/site/honeypot";
import { useErrorText, useUi } from "@/components/site/locale-provider";

const inputClasses =
  "w-full rounded-xl border border-[#8E7B6A] bg-white px-4 py-3 text-base text-black placeholder:text-[#7D6B5D] focus:border-[#57392D] md:text-sm aria-invalid:border-[#ba1a1a]";

export function ContactForm() {
  const ui = useUi();
  const t = ui.contact;
  const err = useErrorText();
  const [state, formAction, pending] = useActionState<FormState, FormData>(sendContactMessageAction, null);

  if (state && "success" in state) {
    return (
      <div role="status" className="rounded-2xl border border-[#57392D]/15 bg-[#FAECD2] p-8 text-center">
        <span aria-hidden="true" className="material-symbols-outlined text-4xl text-[#57392D]">mark_email_read</span>
        <h3 className="mt-3 font-[family-name:var(--font-plus-jakarta)] text-xl font-bold text-black">{t.sentTitle}</h3>
        <p className="mt-2 text-sm text-[#4A3026]">{t.sentBody}</p>
      </div>
    );
  }

  const failed = state && "error" in state ? state : null;
  const field = (name: "name" | "email" | "subject" | "message") => ({
    id: `contact-${name}`,
    name,
    defaultValue: failed?.values?.[name],
    "aria-invalid": failed?.fields?.[name] ? true : undefined,
    "aria-describedby": failed?.fields?.[name] ? `contact-${name}-error` : undefined,
  });
  const fieldError = (name: string) =>
    failed?.fields?.[name] && (
      <p id={`contact-${name}-error`} className="mt-1 text-xs font-medium text-[#ba1a1a]">
        {err(failed.fields[name])}
      </p>
    );
  const label = "mb-1.5 block text-sm font-semibold text-[#4A3026]";

  return (
    <form action={formAction} className="space-y-4">
      {failed && !failed.fields && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {err(failed.error)}
        </p>
      )}
      <Honeypot />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className={label}>{t.name}</label>
          <input {...field("name")} required minLength={2} maxLength={120} autoComplete="name" className={inputClasses} placeholder={t.namePh} />
          {fieldError("name")}
        </div>
        <div>
          <label htmlFor="contact-email" className={label}>{t.email}</label>
          <input {...field("email")} type="email" dir="ltr" required autoComplete="email" className={inputClasses} placeholder="you@example.com" />
          {fieldError("email")}
        </div>
      </div>
      <div>
        <label htmlFor="contact-subject" className={label}>{t.subject}</label>
        <input {...field("subject")} required minLength={3} maxLength={150} className={inputClasses} placeholder={t.subjectPh} />
        {fieldError("subject")}
      </div>
      <div>
        <label htmlFor="contact-message" className={label}>
          {t.message} <span className="font-normal text-[#6F5D4E]">({t.messageHint})</span>
        </label>
        <textarea {...field("message")} required minLength={10} maxLength={5000} rows={6} className={`${inputClasses} resize-y`} placeholder={t.messagePh} />
        {fieldError("message")}
      </div>
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-full bg-[#57392D] py-4 text-sm font-semibold text-white transition-colors hover:bg-[#412B22] disabled:opacity-60 sm:w-auto sm:px-10"
      >
        {pending ? ui.sending : t.send}
      </button>
    </form>
  );
}
