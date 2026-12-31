import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";
import { formatMoney, toCents } from "@hamid/core";
import type { OrderStatus } from "@hamid/db";
import { getOrderDetail } from "@/lib/orders/queries";
import { getDict, getLocale, type Locale } from "@/lib/i18n";
import { InstapayUpload } from "@/components/checkout/instapay-upload";
import { buildMetadata } from "@/lib/site";
import { UI } from "@/lib/i18n/ui";
import { META } from "@/lib/content/pages";
import { whatsappUrl } from "@/lib/contact-info";
import { WhatsAppIcon } from "@/components/site/whatsapp-icon";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return { ...buildMetadata({ locale, path: "", ...META.order[locale] }), robots: { index: false } };
}

const DELIVERY_FLOW: OrderStatus[] = ["pending", "confirmed", "preparing", "out_for_delivery", "completed"];
const PICKUP_FLOW: OrderStatus[] = ["pending", "confirmed", "preparing", "ready_for_pickup", "completed"];

function StatusTimeline({ status, fulfillmentType, locale }: { status: OrderStatus; fulfillmentType: string; locale: Locale }) {
  const ui = UI[locale];
  const labels: Record<string, string> = {
    ...ui.status,
    pending: ui.order.placed,
    out_for_delivery: ui.order.onWay,
    completed: fulfillmentType === "pickup" ? ui.order.pickedUp : ui.order.delivered,
  };
  if (status === "cancelled") {
    return (
      <div className="mt-8 flex items-center justify-center gap-2 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 text-sm font-semibold text-error">
        <XCircle size={18} /> {ui.order.cancelled}
      </div>
    );
  }

  const flow = fulfillmentType === "pickup" ? PICKUP_FLOW : DELIVERY_FLOW;
  const currentIndex = Math.max(0, flow.indexOf(status));

  return (
    <div className="mt-8 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5">
      <ol className="flex items-start">
        {flow.map((step, i) => {
          const reached = i <= currentIndex;
          const isCurrent = i === currentIndex;
          return (
            <li key={step} className="relative flex-1">
              {i > 0 && (
                <span
                  aria-hidden="true"
                  className={`absolute top-3 h-0.5 w-full -translate-x-1/2 rtl:translate-x-1/2 ${i <= currentIndex ? "bg-primary" : "bg-outline-variant/60"}`}
                />
              )}
              <div className="relative flex flex-col items-center gap-1.5">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${
                    reached ? "bg-primary text-on-primary" : "border border-outline-variant bg-surface text-on-surface-variant"
                  } ${isCurrent ? "ring-4 ring-primary/20" : ""}`}
                >
                  {reached ? "✓" : i + 1}
                </span>
                <span className={`text-center text-[11px] leading-tight ${reached ? "font-semibold text-on-surface" : "text-on-surface-variant"}`}>
                  {labels[step]}
                </span>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default async function OrderConfirmationPage({ params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await params;
  const [detail, dict, locale] = await Promise.all([getOrderDetail(orderNumber), getDict(), getLocale()]);
  if (!detail) notFound();

  const { order, items, payment } = detail;
  const ui = UI[locale].order;
  const money = (v: string) => formatMoney(toCents(v), "EGP", locale);

  return (
    <div className="mx-auto max-w-2xl px-5 py-16 text-center md:px-0">
      <CheckCircle2 size={48} className="mx-auto mb-4 text-secondary" />
      <h1 className="font-display text-2xl font-bold text-on-surface">{ui.thanks}</h1>
      <p className="mt-2 text-on-surface-variant">
        {ui.number} <span className="font-mono font-semibold">{order.orderNumber}</span>
      </p>

      <StatusTimeline status={order.status} fulfillmentType={order.fulfillmentType} locale={locale} />

      <div className="mt-6 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-6 text-start">
        <div className="space-y-2 text-sm">
          {items.map((item) => (
            <div key={item.id} className="flex justify-between text-on-surface-variant">
              <span>
                {item.nameSnapshot} × {item.quantity}
              </span>
              <span>{money(item.lineTotal)}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 space-y-1 border-t border-outline-variant/60 pt-4 text-sm">
          <div className="flex justify-between text-on-surface-variant">
            <span>{dict.checkout.deliveryFee}</span>
            <span>{money(order.deliveryFee)}</span>
          </div>
          {Number(order.discountTotal) > 0 && (
            <div className="flex justify-between text-on-surface-variant">
              <span>{dict.checkout.discount}</span>
              <span>-{money(order.discountTotal)}</span>
            </div>
          )}
          <div className="flex justify-between font-semibold text-on-surface">
            <span>{dict.checkout.total}</span>
            <span>{money(order.grandTotal)}</span>
          </div>
          {payment && (
            <div className="flex justify-between text-on-surface-variant">
              <span>{dict.checkout.paymentMethod}</span>
              <span>{UI[locale].checkout.methods[payment.methodCode] ?? payment.methodName}</span>
            </div>
          )}
        </div>
      </div>

      {payment?.methodCode === "instapay" && payment.status === "pending" && (
        <div className="mt-6">
          <InstapayUpload orderNumber={order.orderNumber} hint={dict.checkout.instapayUploadHint} />
        </div>
      )}
      {payment?.methodCode === "instapay" && payment.status === "submitted" && (
        <p className="mt-6 text-sm text-on-surface-variant">
          {ui.proofSubmitted}
        </p>
      )}
      {payment?.methodCode === "cash_on_delivery" && payment.status === "pending" && order.status !== "cancelled" && (
        <p className="mt-6 text-sm text-on-surface-variant">
          {ui.payCash} <span className="font-semibold text-on-surface">{money(order.grandTotal)}</span>
        </p>
      )}

      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <a
          href={whatsappUrl(`السلام عليكم، بسأل عن طلبي رقم ${order.orderNumber}.`)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#57392D] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#412B22]"
        >
          <WhatsAppIcon className="h-5 w-5" /> {ui.askWhatsapp}
        </a>
        <Link href="/store" className="flex h-12 items-center justify-center rounded-full border border-[#57392D] px-6 text-sm font-semibold text-[#57392D] transition-colors hover:bg-[#FAECD2]">
          {ui.keepShopping}
        </Link>
      </div>
    </div>
  );
}
