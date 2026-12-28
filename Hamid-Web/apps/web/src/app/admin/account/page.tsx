import { getSessionUser, hasPermission } from "@/lib/auth/rbac";
import { getDict, getLocale } from "@/lib/i18n";
import { getPushPublicKey } from "@/lib/push/send";
import { OrderAlertsCard } from "@/components/admin/order-alerts";
import { ChangePasswordForm } from "@/components/admin/account/change-password-form";

export default async function AdminAccountPage() {
  const [user, locale, dict] = await Promise.all([getSessionUser(), getLocale(), getDict()]);
  const pushKey = hasPermission(user, "orders.view") ? getPushPublicKey() : null;

  return (
    <div>
      <h1 className="mb-1 font-display text-2xl font-bold text-on-surface">My Account</h1>
      <p className="mb-6 text-sm text-on-surface-variant">
        Signed in as {user?.name ?? user?.email}
        {user?.email && user?.name ? ` · ${user.email}` : ""}
      </p>
      {pushKey && <OrderAlertsCard pushKey={pushKey} owner={user?.email ?? ""} locale={locale} dict={dict.admin.alerts} />}
      <ChangePasswordForm />
    </div>
  );
}
