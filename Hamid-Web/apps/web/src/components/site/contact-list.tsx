import { CONTACT_EMAIL, PHONE_DISPLAY, PHONE_HREF, whatsappUrl } from "@/lib/contact-info";
import { WhatsAppIcon } from "./whatsapp-icon";

/** Phone, WhatsApp and email links. Digits and addresses stay left-to-right in Arabic. */
export function ContactList({ whatsappLabel, className = "", linkClassName = "", iconClassName = "" }: { whatsappLabel: string; className?: string; linkClassName?: string; iconClassName?: string }) {
  const link = `inline-flex min-h-11 items-center gap-3 transition-colors ${linkClassName}`;
  return (
    <ul className={className}>
      <li>
        <a href={PHONE_HREF} className={link}>
          <span aria-hidden="true" className={`material-symbols-outlined text-xl ${iconClassName}`}>call</span>
          <span dir="ltr">{PHONE_DISPLAY}</span>
        </a>
      </li>
      <li>
        <a href={whatsappUrl("السلام عليكم، ")} target="_blank" rel="noopener noreferrer" className={link}>
          <WhatsAppIcon className={`h-5 w-5 shrink-0 ${iconClassName}`} />
          <span>{whatsappLabel}</span>
        </a>
      </li>
      <li>
        <a href={`mailto:${CONTACT_EMAIL}`} className={link}>
          <span aria-hidden="true" className={`material-symbols-outlined text-xl ${iconClassName}`}>mail</span>
          <span dir="ltr" className="break-all">{CONTACT_EMAIL}</span>
        </a>
      </li>
    </ul>
  );
}
