import type { Locale } from "@hamid/core";

/** Arabic names for the places an admin may type in Settings → Delivery fees. */
const AR: Record<string, string> = {
  mansoura: "المنصورة", dakahlia: "الدقهلية", cairo: "القاهرة", giza: "الجيزة", alexandria: "الإسكندرية",
  qalyubia: "القليوبية", sharqia: "الشرقية", gharbia: "الغربية", monufia: "المنوفية", beheira: "البحيرة",
  "kafr el sheikh": "كفر الشيخ", damietta: "دمياط", "port said": "بورسعيد", ismailia: "الإسماعيلية", suez: "السويس",
  fayoum: "الفيوم", "beni suef": "بني سويف", minya: "المنيا", assiut: "أسيوط", sohag: "سوهاج", qena: "قنا",
  luxor: "الأقصر", aswan: "أسوان", "red sea": "البحر الأحمر", matrouh: "مطروح", "new valley": "الوادي الجديد",
  "north sinai": "شمال سيناء", "south sinai": "جنوب سيناء",
};

export function governorateLabel(name: string, locale: Locale): string {
  return locale === "ar" ? (AR[name.trim().toLowerCase()] ?? name) : name;
}
