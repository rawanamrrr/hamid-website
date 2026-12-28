import type { Metadata } from "next";
import { getDict, getLocale } from "@/lib/i18n";
import { RegisterForm } from "@/components/auth/register-form";
import { buildMetadata } from "@/lib/site";
import { META } from "@/lib/content/pages";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return { ...buildMetadata({ locale, path: "/register", ...META.register[locale] }), robots: { index: false } };
}

export default async function RegisterPage() {
  const dict = await getDict();
  return <RegisterForm dict={{ auth: dict.auth }} />;
}
