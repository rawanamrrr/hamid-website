import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/site";

/** Makes the site installable: one icon on the home screen, opened without the browser's bars. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: BRAND.en,
    short_name: BRAND.en,
    description: "Hamid Afandi café, menu and coffee store.",
    // Staff land on the dashboard, everyone else on the site (see proxy.ts).
    start_url: "/app",
    scope: "/",
    display: "standalone",
    background_color: "#EEE5D4",
    theme_color: "#EEE5D4",
    icons: [
      { src: "/brand/app-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/app-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/app-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
