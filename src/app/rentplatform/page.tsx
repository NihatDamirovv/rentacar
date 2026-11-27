import type { Metadata, Viewport } from "next";
import { LanguageProvider } from "@/lib/i18n";
import { AdminApp } from "@/components/rentacardost/admin-app";
import { SWRegister } from "@/components/rentacardost/sw-register";

/* Per-route metadata: while the browser sits on /rentplatform the page head
   carries the ADMIN app identity instead of the customer one —
   a nested metadata export REPLACES the root layout's keys for this
   subtree. Chrome/Edge therefore offer a separate "RentacarDost ADMIN"
   install (own manifest id "/rentplatform" — served from the static
   public/rentplatform-manifest.webmanifest, since manifest routes are
   app-root-only in Next), and iOS Safari's "Add to Home Screen"
   picks up the admin icon + title from here. */
export const metadata: Metadata = {
  manifest: "/rentplatform-manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "RentacarDost ADMIN",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [{ url: "/admin-icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/admin-apple-touch-icon.png", sizes: "180x180" }],
  },
  title: "RentacarDost ADMIN — Rent A Car Console",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  /* admin app window chrome (Chrome WebAPK title bar) — obsidian,
     identical base tone as the customer app, inherited scale/zoom
     rules from the root viewport */
  themeColor: "#0a0a0a",
};

export default function AdminPage() {
  return (
    <LanguageProvider>
      {/* register the service worker on /rentplatform too, so the console is
          installable even when the operator never visits the customer
          site on this device (registration is idempotent) */}
      <SWRegister />
      <AdminApp />
    </LanguageProvider>
  );
}
