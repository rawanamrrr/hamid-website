"use client";

import Image from "next/image";
import { unstable_rethrow } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useForm, type FieldErrors, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Banknote, Check, ChevronDown, ChevronUp, Copy, Smartphone, Store, Tag, Truck, type LucideIcon } from "lucide-react";
import { checkoutSchema, formatMoney, type CheckoutInput } from "@hamid/core";
import { placeOrderAction, previewOrderTotalsAction, type CheckoutTotalsPreview } from "@/lib/checkout/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormError } from "@/components/ui/card";
import { InstapayProofUpload } from "@/components/checkout/instapay-proof-upload";
import { useErrorText, useUi } from "@/components/site/locale-provider";
import { governorateLabel } from "@/lib/governorates";
import type { CartLineView } from "@/lib/cart/queries";
import type { SavedAddressView } from "@/lib/addresses/queries";
import type { Dictionary, Locale } from "@/lib/i18n";

const FORM_ID = "checkout-form";
const isRedirect = (e: unknown) => String((e as { digest?: unknown } | null)?.digest ?? "").startsWith("NEXT_REDIRECT");
const validate = zodResolver(checkoutSchema) as unknown as Resolver<CheckoutInput>;

const METHOD_ICONS: Record<string, LucideIcon> = { cash_on_delivery: Banknote, instapay: Smartphone };

export function CheckoutForm({
  isLoggedIn,
  accountContact,
  savedAddresses = [],
  instapayDetails,
  paymentMethods,
  dict,
  locale,
  cartLines,
  initialSubtotalCents,
  governorates = [],
}: {
  isLoggedIn: boolean;
  /** Logged-in account's contact details, to prefill the form without forcing a re-type. */
  accountContact?: { name: string; phone: string; email: string } | null;
  /** Logged-in customer's previously-saved delivery addresses. */
  savedAddresses?: SavedAddressView[];
  /** InstaPay account to send payment to (Admin → Settings). */
  instapayDetails: { number: string; name: string };
  paymentMethods: { code: string; name: string }[];
  dict: Dictionary;
  locale: Locale;
  cartLines: CartLineView[];
  initialSubtotalCents: number;
  /** Governorates with a configured delivery fee (Admin → Settings). Empty = free-text input. */
  governorates?: string[];
}) {
  const ui = useUi();
  const t = ui.checkout;
  const err = useErrorText();
  const formRef = useRef<HTMLFormElement>(null);
  const money = (cents: number) => formatMoney(cents, "EGP", locale);

  // Stays on after the action answers, until the order page replaces this one.
  const [placed, setPlaced] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [preview, setPreview] = useState<CheckoutTotalsPreview>({
    subtotalCents: initialSubtotalCents,
    discountTotalCents: 0,
    deliveryFeeCents: 0,
    taxTotalCents: 0,
    grandTotalCents: initialSubtotalCents,
  });
  const [previewPending, setPreviewPending] = useState(true);
  const [summaryOpen, setSummaryOpen] = useState(false);

  // Only a click on "Apply" (or Enter in the field) commits a code to pricing.
  const [code, setCode] = useState("");
  const [appliedCode, setAppliedCode] = useState<string | undefined>(undefined);

  // The saved address and the payment screenshot have no text input of their own, so they
  // live here and join the form values in the resolver below.
  const defaultSaved = savedAddresses.find((a) => a.isDefault) ?? savedAddresses[0];
  const [savedAddressId, setSavedAddressId] = useState<number | null>(defaultSaved?.id ?? null);
  const [proofId, setProofId] = useState<number | null>(null);

  const resolver: Resolver<CheckoutInput> = async (values, context, options) => {
    const delivery = values.fulfillmentType === "delivery";
    const useSaved = delivery && savedAddressId != null;
    const contact = values.guestContact;
    const merged = {
      ...values,
      addressId: useSaved ? savedAddressId : undefined,
      newAddress:
        delivery && !useSaved
          ? {
              ...values.newAddress,
              // Guests type their name and phone once; the parcel goes to them.
              ...(isLoggedIn ? {} : { recipientName: contact?.name, phone: contact?.phone, isDefault: true }),
            }
          : undefined,
      paymentProofMediaId: values.paymentMethodCode === "instapay" ? (proofId ?? undefined) : undefined,
    } as CheckoutInput;
    const result = await validate(merged, context, options);
    const address = result.errors.newAddress as Record<string, unknown> | undefined;
    if (!isLoggedIn && address) {
      // Already reported on the contact fields they were copied from.
      delete address.recipientName;
      delete address.phone;
      if (Object.keys(address).length === 0) delete result.errors.newAddress;
    }
    return result;
  };

  const {
    register,
    handleSubmit,
    watch,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutInput>({
    mode: "onTouched",
    resolver,
    // Fields of the option that isn't chosen are unmounted and must not block the order.
    shouldUnregister: true,
    defaultValues: {
      fulfillmentType: "delivery",
      paymentMethodCode: (paymentMethods[0]?.code as CheckoutInput["paymentMethodCode"]) ?? "cash_on_delivery",
      guestContact: accountContact ?? undefined,
      newAddress: {
        recipientName: accountContact?.name ?? "",
        phone: accountContact?.phone ?? "",
        governorate: governorates.length === 1 ? governorates[0] : "",
        isDefault: true,
      },
    },
  });

  const fulfillmentType = watch("fulfillmentType");
  const paymentMethodCode = watch("paymentMethodCode");
  const typedGovernorate = watch("newAddress.governorate");
  const governorate = savedAddressId != null ? savedAddresses.find((a) => a.id === savedAddressId)?.governorate : typedGovernorate;

  // Same pricing logic placeOrderAction commits with, so what's shown here
  // can't drift from what's actually charged.
  useEffect(() => {
    let stale = false;
    setPreviewPending(true);
    previewOrderTotalsAction(fulfillmentType, appliedCode, governorate)
      .then((result) => {
        if (!stale && "data" in result && result.data) setPreview(result.data);
      })
      .catch(() => {})
      .finally(() => {
        if (!stale) setPreviewPending(false);
      });
    return () => {
      stale = true;
    };
  }, [fulfillmentType, appliedCode, governorate]);

  async function onSubmit(values: CheckoutInput) {
    setServerError(null);
    try {
      // On success the action redirects to the order page and never returns.
      const result = await placeOrderAction({ ...values, discountCode: appliedCode });
      if (result?.error) showServerError(err(result.error));
      else setPlaced(true);
    } catch (e) {
      if (isRedirect(e)) setPlaced(true);
      unstable_rethrow(e);
      showServerError(t.connection);
    }
  }

  function showServerError(message: string | null) {
    setServerError(message);
    formRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  function onInvalid(found: FieldErrors<CheckoutInput>) {
    // Text fields are focused by the form library; the upload box has to be brought into view here.
    if (Object.keys(found).length === 1 && found.paymentProofMediaId) {
      document.getElementById("payment-proof")?.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }

  const itemCount = cartLines.reduce((n, l) => n + l.quantity, 0);
  const hasErrors = Object.keys(errors).length > 0;
  const blocked = paymentMethods.length === 0;
  const placing = isSubmitting || placed;
  const optional = <span className="font-normal text-on-surface-variant">({ui.optional})</span>;

  const summary = (
    <>
      <ul className="space-y-3">
        {cartLines.map((l) => (
          <li key={l.id} className="flex items-center gap-3 text-sm">
            <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[#FCE8CD]">
              {l.image && <Image src={l.image} alt="" fill sizes="56px" className="object-cover" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 font-medium leading-snug text-on-surface">{l.name}</span>
              <span className="text-xs text-on-surface-variant" dir="ltr">
                {l.quantity} × {money(l.unitPriceCents)}
              </span>
            </span>
            <span className="shrink-0 font-semibold text-on-surface">{money(l.lineTotalCents)}</span>
          </li>
        ))}
      </ul>
      <dl className={`mt-4 space-y-2 border-t border-outline-variant/60 pt-4 text-sm transition-opacity ${previewPending ? "opacity-60" : ""}`}>
        <div className="flex justify-between text-on-surface-variant">
          <dt>{dict.cart.subtotal}</dt>
          <dd>{money(preview.subtotalCents)}</dd>
        </div>
        {preview.discountTotalCents > 0 && (
          <div className="flex justify-between font-semibold text-[#2e7d32]">
            <dt>{dict.checkout.discount}</dt>
            <dd dir="ltr">-{money(preview.discountTotalCents)}</dd>
          </div>
        )}
        <div className="flex justify-between text-on-surface-variant">
          <dt>{dict.checkout.deliveryFee}</dt>
          <dd>{preview.deliveryFeeCents > 0 ? money(preview.deliveryFeeCents) : t.free}</dd>
        </div>
        <div className="flex items-baseline justify-between border-t border-outline-variant/60 pt-3 text-on-surface">
          <dt className="font-semibold">{dict.checkout.total}</dt>
          <dd className="text-xl font-bold">{money(preview.grandTotalCents)}</dd>
        </div>
      </dl>
    </>
  );

  const submitButton = (className: string) => (
    <button
      type="submit"
      form={FORM_ID}
      disabled={placing || blocked}
      className={`flex h-12 items-center justify-center rounded-2xl bg-[#57392D] px-6 text-base font-semibold text-white transition-colors hover:bg-[#412B22] disabled:opacity-60 ${className}`}
    >
      {placing ? t.placing : dict.checkout.placeOrder}
    </button>
  );

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-8">
      <form ref={formRef} id={FORM_ID} noValidate onSubmit={handleSubmit(onSubmit, onInvalid)} className="scroll-mt-28 space-y-4 md:space-y-5">
        <FormError>{serverError}</FormError>

        <Section step={1} title={dict.checkout.fulfillment}>
          <div className="grid grid-cols-2 gap-3">
            {(["delivery", "pickup"] as const).map((value) => (
              <OptionCard
                key={value}
                icon={value === "delivery" ? Truck : Store}
                title={dict.checkout[value]}
                hint={t.fulfillmentHints[value]}
                input={<input type="radio" value={value} className="sr-only" {...register("fulfillmentType")} />}
              />
            ))}
          </div>
        </Section>

        <Section step={2} title={fulfillmentType === "delivery" ? dict.checkout.deliveryAddress : dict.checkout.contactInfo}>
          {(!isLoggedIn || fulfillmentType === "pickup") && (
            <div className="space-y-4">
              <p className="text-sm text-on-surface-variant">{isLoggedIn ? t.pickupWho : t.contactHint}</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="guestContact.name" label={t.fullName} error={err(errors.guestContact?.name?.message)}>
                  <Input id="guestContact.name" autoComplete="name" aria-invalid={!!errors.guestContact?.name} {...register("guestContact.name")} />
                </Field>
                <Field id="guestContact.phone" label={t.phone} error={err(errors.guestContact?.phone?.message)}>
                  <Input id="guestContact.phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" placeholder="01012345678" aria-invalid={!!errors.guestContact?.phone} {...register("guestContact.phone")} />
                </Field>
              </div>
              <Field id="guestContact.email" label={<>{t.email} {optional}</>} error={err(errors.guestContact?.email?.message)}>
                <Input id="guestContact.email" type="email" autoComplete="email" dir="ltr" aria-invalid={!!errors.guestContact?.email} {...register("guestContact.email")} />
              </Field>
            </div>
          )}

          {fulfillmentType === "delivery" && (
            <div className={`space-y-4 ${isLoggedIn ? "" : "mt-4"}`}>
              {savedAddresses.length > 0 && (
                <div className="space-y-2">
                  {savedAddresses.map((a) => (
                    <OptionCard
                      key={a.id}
                      title={`${a.label || a.recipientName}${a.isDefault ? ` (${t.default})` : ""}`}
                      hint={[a.street, a.building, a.area, a.city, governorateLabel(a.governorate, locale), a.phone].filter(Boolean).join("، ")}
                      input={<input type="radio" name="addressPicker" className="sr-only" checked={savedAddressId === a.id} onChange={() => setSavedAddressId(a.id)} />}
                    />
                  ))}
                  <OptionCard
                    title={t.different}
                    input={<input type="radio" name="addressPicker" className="sr-only" checked={savedAddressId === null} onChange={() => setSavedAddressId(null)} />}
                  />
                </div>
              )}

              {savedAddressId === null && (
                <>
                  {isLoggedIn && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field id="newAddress.recipientName" label={t.recipient} error={err(errors.newAddress?.recipientName?.message)}>
                        <Input id="newAddress.recipientName" autoComplete="name" aria-invalid={!!errors.newAddress?.recipientName} {...register("newAddress.recipientName")} />
                      </Field>
                      <Field id="newAddress.phone" label={t.phone} error={err(errors.newAddress?.phone?.message)}>
                        <Input id="newAddress.phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" placeholder="01012345678" aria-invalid={!!errors.newAddress?.phone} {...register("newAddress.phone")} />
                      </Field>
                    </div>
                  )}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field id="newAddress.governorate" label={t.governorate} error={err(errors.newAddress?.governorate?.message)}>
                      {governorates.length > 0 ? (
                        <select
                          id="newAddress.governorate"
                          aria-invalid={!!errors.newAddress?.governorate}
                          {...register("newAddress.governorate")}
                          className="flex h-11 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3 text-base text-on-surface focus:outline-none focus:ring-2 focus:ring-[#57392D]/60 md:text-sm"
                        >
                          <option value="" disabled>
                            {t.select}
                          </option>
                          {governorates.map((g) => (
                            <option key={g} value={g}>
                              {governorateLabel(g, locale)}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <Input id="newAddress.governorate" autoComplete="address-level1" aria-invalid={!!errors.newAddress?.governorate} {...register("newAddress.governorate")} />
                      )}
                    </Field>
                    <Field id="newAddress.area" label={<>{t.area} {optional}</>}>
                      <Input id="newAddress.area" {...register("newAddress.area")} />
                    </Field>
                  </div>
                  <Field id="newAddress.street" label={t.street} error={err(errors.newAddress?.street?.message)}>
                    <Input id="newAddress.street" autoComplete="street-address" aria-invalid={!!errors.newAddress?.street} {...register("newAddress.street")} />
                  </Field>
                  <div className="grid grid-cols-3 gap-3 sm:gap-4">
                    {(["building", "floor", "apartment"] as const).map((name) => (
                      <Field key={name} id={`newAddress.${name}`} label={t[name]}>
                        <Input id={`newAddress.${name}`} {...register(`newAddress.${name}`)} />
                      </Field>
                    ))}
                  </div>
                  <Field id="newAddress.landmark" label={<>{t.landmark} {optional}</>}>
                    <Input id="newAddress.landmark" {...register("newAddress.landmark")} />
                  </Field>
                  {isLoggedIn && (
                    <label className="flex min-h-11 items-center gap-2 text-sm text-on-surface">
                      <input type="checkbox" {...register("newAddress.isDefault")} className="h-5 w-5 accent-[#57392D]" />
                      {t.saveAddress}
                    </label>
                  )}
                </>
              )}
            </div>
          )}
        </Section>

        <Section step={3} title={dict.checkout.paymentMethod}>
          {blocked && <p role="alert" className="text-sm text-error">{t.noMethods}</p>}
          <div className="space-y-3">
            {paymentMethods.map((m) => (
              <OptionCard
                key={m.code}
                icon={METHOD_ICONS[m.code]}
                title={t.methods[m.code] ?? m.name}
                hint={t.methodHints[m.code]}
                input={<input type="radio" value={m.code} className="sr-only" {...register("paymentMethodCode")} />}
              />
            ))}
          </div>

          {paymentMethodCode === "instapay" && !blocked && (
            <ol className="mt-4 space-y-5 rounded-2xl bg-[#FAECD2] p-4 text-sm text-[#3A261E] sm:p-5">
              <li>
                <p className="font-semibold">
                  1. {t.step1} <span className="whitespace-nowrap font-bold text-black">{money(preview.grandTotalCents)}</span> {t.step1To}
                </p>
                <InstapayNumber number={instapayDetails.number} name={instapayDetails.name} />
              </li>
              <li>
                <p className="mb-2 font-semibold">2. {t.step2}</p>
                <InstapayProofUpload
                  invalid={!!errors.paymentProofMediaId}
                  onUploaded={(id) => {
                    setProofId(id);
                    if (id) clearErrors("paymentProofMediaId");
                  }}
                />
                {errors.paymentProofMediaId && <p role="alert" className="mt-2 text-xs text-error">{err(errors.paymentProofMediaId.message)}</p>}
                <p className="mt-2 text-xs text-[#6F5D4E]">{t.proofRequired}</p>
              </li>
            </ol>
          )}
        </Section>

        <details className="group rounded-2xl border border-outline-variant/60 bg-surface-container-lowest">
          <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-5 text-sm font-semibold text-on-surface sm:px-6 [&::-webkit-details-marker]:hidden">
            <Tag size={18} className="text-[#57392D]" aria-hidden="true" />
            {t.haveCode}
            <ChevronDown size={18} className="ms-auto transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="px-5 pb-5 sm:px-6">
            <div className="flex gap-2">
              <Input
                aria-label={dict.checkout.discountCode}
                placeholder={t.codeExample}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  setAppliedCode(code.trim() || undefined);
                }}
                className="flex-1"
              />
              <Button type="button" variant="outline" onClick={() => setAppliedCode(code.trim() || undefined)} disabled={previewPending || (!code.trim() && !appliedCode)}>
                {t.apply}
              </Button>
            </div>
            <p aria-live="polite" className="text-xs">
              {appliedCode && !previewPending && preview.discountError && <span className="mt-2 block text-error">{err(preview.discountError)}</span>}
              {appliedCode && !previewPending && !preview.discountError && preview.discountTotalCents > 0 && (
                <span className="mt-2 block text-[#2e7d32]">{t.applied} {appliedCode}</span>
              )}
            </p>
          </div>
        </details>

        {hasErrors && <p role="alert" className="text-sm font-semibold text-error">{t.check}</p>}
      </form>

      {/* Desktop: summary and the order button stay beside the form. */}
      <aside className="hidden rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-6 lg:sticky lg:top-[calc(var(--nav-offset,60px)+16px)] lg:block lg:max-h-[calc(100vh-var(--nav-offset,60px)-32px)] lg:overflow-y-auto">
        <h2 className="mb-4 font-display text-lg font-bold text-on-surface">{dict.checkout.orderSummary}</h2>
        {summary}
        {submitButton("mt-5 w-full")}
      </aside>

      {/* Phones and tablets: total and order button pinned to the bottom, opening up into the summary. */}
      <div data-dock="lg" className={`fixed inset-x-0 bottom-0 border-t border-[#57392D]/15 bg-white shadow-[0_-8px_24px_-8px_rgba(28,18,14,0.25)] lg:hidden ${summaryOpen ? "z-[45]" : "z-40"}`}>
        {summaryOpen && (
          <div id="checkout-summary" className="max-h-[55vh] overflow-y-auto border-b border-outline-variant/60 p-4">
            {summary}
          </div>
        )}
        <div className="mx-auto flex h-[4.75rem] max-w-3xl items-center gap-4 px-4">
          <button type="button" onClick={() => setSummaryOpen((v) => !v)} aria-expanded={summaryOpen} aria-controls="checkout-summary" className="min-w-0 shrink-0 text-start">
            <span className="flex items-center gap-1 text-xs text-on-surface-variant">
              {t.itemsCount} {itemCount}
              {summaryOpen ? <ChevronDown size={14} aria-hidden="true" /> : <ChevronUp size={14} aria-hidden="true" />}
            </span>
            <span className={`block whitespace-nowrap text-lg font-bold text-on-surface ${previewPending ? "opacity-60" : ""}`}>{money(preview.grandTotalCents)}</span>
          </button>
          {submitButton("min-w-0 flex-1")}
        </div>
      </div>
    </div>
  );
}

function Section({ step, title, children }: { step: number; title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 sm:p-6">
      <h2 className="mb-4 flex items-center gap-3 font-display text-lg font-bold text-on-surface">
        <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#57392D] text-sm font-semibold text-white">
          {step}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Field({ id, label, error, children }: { id: string; label: React.ReactNode; error?: string | null; children: React.ReactNode }) {
  return (
    <div className="min-w-0 [&_[aria-invalid=true]]:border-error">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && <p className="mt-1 text-xs text-error">{error}</p>}
    </div>
  );
}

/** A radio shown as a card; the input itself is visually hidden but keeps keyboard and screen-reader behaviour. */
function OptionCard({ icon: Icon, title, hint, input }: { icon?: LucideIcon; title: string; hint?: string; input: React.ReactElement }) {
  return (
    <label className="group relative flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-outline-variant/60 p-3 transition-colors has-[:checked]:border-[#57392D] has-[:checked]:bg-[#FFF3E4] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#57392D]/50 sm:p-4">
      {input}
      {Icon && (
        <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFE2C6] text-[#57392D] min-[420px]:flex">
          <Icon size={22} aria-hidden="true" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-on-surface sm:text-base">{title}</span>
        {hint && <span className="mt-0.5 block text-xs leading-relaxed text-on-surface-variant">{hint}</span>}
      </span>
      <span aria-hidden="true" className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-outline-variant text-transparent group-has-[:checked]:border-[#57392D] group-has-[:checked]:bg-[#57392D] group-has-[:checked]:text-white">
        <Check size={12} strokeWidth={3} />
      </span>
    </label>
  );
}

function InstapayNumber({ number, name }: { number: string; name: string }) {
  const t = useUi().checkout;
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(number);
    } catch {
      // The clipboard API needs https; this older way also works on a plain http address.
      const field = document.createElement("textarea");
      field.value = number;
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.append(field);
      field.select();
      const done = document.execCommand("copy");
      field.remove();
      if (!done) return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="mt-2 flex items-center justify-between gap-3 rounded-2xl bg-white p-3">
      <span className="min-w-0">
        <span dir="ltr" className="block select-all text-lg font-bold tracking-wide text-black">{number}</span>
        {name && <span className="block truncate text-xs text-[#6F5D4E]">{name}</span>}
      </span>
      <button type="button" onClick={copy} className="flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-[#57392D] px-4 text-sm font-semibold text-[#57392D] hover:bg-[#FFF3E4]">
        {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
        <span aria-live="polite">{copied ? t.copied : t.copy}</span>
      </button>
    </div>
  );
}
