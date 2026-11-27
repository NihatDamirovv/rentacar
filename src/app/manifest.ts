import type { MetadataRoute } from "next";

/**
 * Web App Manifest — powers "Add to Home Screen".
 *
 * display: "standalone"  → opened from the home screen the site runs
 * edge-to-edge with ZERO browser UI (no address bar, no tabs). On iOS
 * this pairs with appleWebApp.statusBarStyle "black-translucent" in
 * layout.tsx so the app draws under the status bar = true fullscreen
 * look on the obsidian background.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "RentacarDost RENT A CAR — Baku",
    short_name: "RentacarDost",
    description:
      "Luxury car rental in Baku. 43 vehicles, full insurance, 250 km/day, delivery to any address. Reserve via WhatsApp.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#0a0a0a",
    theme_color: "#0a0a0a",
    lang: "az",
    dir: "ltr",
    categories: ["travel", "automotive", "shopping"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-maskable-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
