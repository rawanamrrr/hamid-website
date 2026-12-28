import type { Metadata } from "next";
import { getDict, getLocale } from "@/lib/i18n";
import { LoginForm } from "@/components/auth/login-form";
import { buildMetadata } from "@/lib/site";
import { META } from "@/lib/content/pages";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return { ...buildMetadata({ locale, path: "/login", ...META.login[locale] }), robots: { index: false } };
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const [dict, params] = await Promise.all([getDict(), searchParams]);
  return <LoginForm dict={{ auth: dict.auth }} callbackUrl={params.callbackUrl} />;
}
