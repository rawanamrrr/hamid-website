/** Public contact details: single source for the footer, contact page, home page and WhatsApp button. */
export const PHONE_DISPLAY = "01095525555";
export const PHONE_HREF = "tel:+201095525555";
export const CONTACT_EMAIL = "hamedelsonyy@gmail.com";
/** The Mansoura branch's own Google Maps listing ("حميد افندى 2"), which carries the phone number above. */
export const MAP_URL = "https://maps.google.com/?cid=12078065152437886619";

export function whatsappUrl(message?: string): string {
  return `https://wa.me/201095525555${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}
