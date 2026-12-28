import type { Metadata } from "next";
import { getDict, getLocale } from "@/lib/i18n";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { buildMetadata } from "@/lib/site";
import { META } from "@/lib/content/pages";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return { ...buildMetadata({ locale, path: "/forgot-password", ...META.password[locale] }), robots: { index: false } };
}

export default async function ForgotPasswordPage() {
  const dict = await getDict();
  return <ForgotPasswordForm dict={{ auth: dict.auth }} />;
}
