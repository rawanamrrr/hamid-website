import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { BRANCHES_TAG } from "@/lib/cache-tags";
import { asc } from "drizzle-orm";
import { db, branchLocations } from "@hamid/db";
import type { Locale } from "@hamid/core";
import { MAP_URL, PHONE_DISPLAY } from "@/lib/contact-info";

/** Raw bilingual row — both languages are always present so admin editing and locale switching never lose data. */
export interface BranchView {
  id: number;
  name: string;
  nameAr: string | null;
  address: string | null;
  addressAr: string | null;
  phone: string | null;
  hours: string | null;
  mapUrl: string | null;
}

/** Fields resolved to a single display language, for public-facing rendering. */
export interface LocalizedBranch {
  id: number;
  name: string;
  address: string | null;
  phone: string | null;
  hours: string | null;
  mapUrl: string | null;
}

/** Shown wherever branches render if none are configured yet (or the DB is briefly unreachable). Main branch first. */
export const FALLBACK_BRANCHES: BranchView[] = [
  {
    id: -1,
    name: "Mansoura Branch",
    nameAr: "فرع المنصورة",
    address: "Taksem Khattab, Mansoura",
    addressAr: "تقسيم خطاب، المنصورة",
    phone: PHONE_DISPLAY,
    hours: null,
    mapUrl: MAP_URL,
  },
  {
    id: -2,
    name: "Nabaroh Branch",
    nameAr: "فرع نبروه",
    address: "Nabaroh, Dakahlia",
    addressAr: "نبروه، الدقهلية",
    phone: "01008858587",
    hours: null,
    mapUrl: "https://maps.app.goo.gl/NZVsqzpPcRy5NicT9",
  },
  {
    id: -3,
    name: "Kafr El Sheikh Branch",
    nameAr: "فرع كفر الشيخ",
    address: "Port Said St., Bella, Kafr El Sheikh",
    addressAr: "شارع بورسعيد، بيلا، كفر الشيخ",
    phone: "01011822600",
    hours: null,
    mapUrl: "https://maps.app.goo.gl/LqKEwBZG7facwuRr5",
  },
];

/**
 * Branches configured in Admin → Branches — used by the homepage locations
 * section, the footer, and the /branches page. The homepage renders both the
 * layout's footer AND the Locations section in the same request, each
 * independently calling this — React's cache() memoizes it per-request so
 * that's one DB round-trip instead of two, not a second identical query to
 * the remote host. Between requests it is cached too: the footer needs it on
 * every page of the site.
 */
const getCachedBranches = unstable_cache(async (): Promise<BranchView[]> => {
  return db
    .select({
      id: branchLocations.id,
      name: branchLocations.name,
      nameAr: branchLocations.nameAr,
      address: branchLocations.address,
      addressAr: branchLocations.addressAr,
      phone: branchLocations.phone,
      hours: branchLocations.hours,
      mapUrl: branchLocations.mapUrl,
    })
    .from(branchLocations)
    .orderBy(asc(branchLocations.id));
}, ["branches"], { revalidate: 300, tags: [BRANCHES_TAG] });
export const getBranches = cache(() => getCachedBranches());

/** Picks the Arabic name/address when the site is in Arabic and one was set, falling back to English otherwise. */
export function localizeBranch(branch: BranchView, locale: Locale): LocalizedBranch {
  return {
    id: branch.id,
    name: (locale === "ar" && branch.nameAr) || branch.name,
    address: (locale === "ar" && branch.addressAr) || branch.address,
    phone: branch.phone,
    // The stock English "Open Daily" is dropped so pages show their own translated label.
    hours: branch.hours === "Open Daily" ? null : branch.hours,
    mapUrl: branch.mapUrl,
  };
}
