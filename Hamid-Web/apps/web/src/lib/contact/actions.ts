"use server";

import { z } from "zod";
import { sendEmail } from "@/lib/email/mailer";
import { getNotificationEmail } from "@/lib/settings/queries";
import { enforceRateLimit } from "@/lib/rate-limit";
import { CONTACT_EMAIL } from "@/lib/contact-info";

export type FormState =
  | { success: true }
  | { error: string; fields?: Record<string, string>; values?: Record<string, string> }
  | null;

const email = z.string().trim().max(191).email("Please enter a valid email address.");
const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(120),
  email,
  // Line breaks here could inject extra email headers.
  subject: z.string().trim().min(3, "Please enter a subject.").max(150).transform((s) => s.replace(/[\r\n]+/g, " ")),
  message: z.string().trim().min(10, "Please write a message (at least 10 characters).").max(5000),
});

const isBot = (formData: FormData) => Boolean(formData.get("website"));

export async function sendContactMessageAction(_prev: FormState, formData: FormData): Promise<FormState> {
  // Bots get the normal success reply so they don't learn to skip the trap field.
  if (isBot(formData)) return { success: true };

  const parsed = contactSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) fields[String(issue.path[0])] ??= issue.message;
    const values = Object.fromEntries(["name", "email", "subject", "message"].map((k) => [k, String(formData.get(k) ?? "")]));
    return { error: parsed.error.issues[0].message, fields, values };
  }
  const { name, email: from, subject, message } = parsed.data;
  const values = { name, email: from, subject, message };

  // 5 messages / 10 min per IP keeps the inbox usable if a bot finds the form.
  const limited = await enforceRateLimit("contact", 5, 10 * 60 * 1000);
  if (!limited.ok) return { error: limited.error, values };

  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  try {
    await sendEmail({
      to: CONTACT_EMAIL,
      subject: `Contact form: ${subject}`,
      text: `From: ${name} <${from}>\n\n${message}`,
      html: `<p><strong>From:</strong> ${esc(name)} &lt;${esc(from)}&gt;</p><p style="white-space:pre-wrap">${esc(message)}</p>`,
    });
  } catch (err) {
    console.error("Contact form send failed:", err);
    return { error: "We couldn't send your message right now — please try again shortly.", values };
  }
  return { success: true };
}

/** Newsletter sign-ups are forwarded to the notification inbox (Admin → Settings). */
export async function subscribeNewsletterAction(_prev: FormState, formData: FormData): Promise<FormState> {
  if (isBot(formData)) return { success: true };
  const parsed = email.safeParse(formData.get("email") ?? "");
  if (!parsed.success) return { error: "Please enter a valid email address." };

  const limited = await enforceRateLimit("newsletter", 5, 10 * 60 * 1000);
  if (!limited.ok) return { error: limited.error };

  try {
    await sendEmail({
      to: await getNotificationEmail(),
      subject: "New newsletter subscriber",
      text: `New newsletter subscriber: ${parsed.data}`,
      html: `<p>New newsletter subscriber: ${parsed.data.replace(/[<>&]/g, "")}</p>`,
    });
  } catch (err) {
    console.error("Newsletter sign-up failed:", err);
    return { error: "We couldn't send your message right now — please try again shortly." };
  }
  return { success: true };
}
