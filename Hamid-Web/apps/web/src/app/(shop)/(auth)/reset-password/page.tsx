import type { Metadata } from "next";
import { getDict, getLocale } from "@/lib/i18n";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { buildMetadata } from "@/lib/site";
import { META } from "@/lib/content/pages";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return { ...buildMetadata({ locale, path: "/reset-password", ...META.password[locale] }), robots: { index: false } };
}

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const [dict, params] = await Promise.all([getDict(), searchParams]);
  return <ResetPasswordForm dict={{ auth: dict.auth }} token={params.token ?? ""} />;
}
