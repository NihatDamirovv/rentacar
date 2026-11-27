import { headers } from "next/headers";
import type { Lang } from "@/lib/i18n/types";
import type { Metadata, Viewport } from "next";
import '@fontsource/anton/400.css';
import '@fontsource-variable/oswald';
import '@fontsource-variable/archivo';
import '@fontsource-variable/inter';
import '@fontsource-variable/noto-sans-mono';
import '@fontsource/noto-nastaliq-urdu/400.css';
import { SiteNotify } from "@/components/rentacardost/site-notify";
import { LanguageProvider } from "@/lib/i18n";
import "./globals.css";

// Fonts are bundled from locked local packages; builds require no Google Fonts request.

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  /* Locked zoom: iOS/Android stop auto-zooming on input focus and
     page transitions keep the exact full-screen scale (no drift to
     a slightly zoomed-in viewport). viewport-fit=cover → edge-to-
     edge behind the notch once launched from the home screen. */
  maximumScale: 5,
  userScalable: true,
  viewportFit: "cover",
  themeColor: "#0a0a0a",
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  manifest: "/manifest.webmanifest",
  /* Search-engine ownership tags: set the codes from Google Search Console,
     Bing Webmaster Tools and Yandex Webmaster in /etc/rentacardost/runtime.env */
  verification: {
    ...(process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
    ...(process.env.YANDEX_VERIFICATION ? { yandex: process.env.YANDEX_VERIFICATION } : {}),
    ...(process.env.BING_SITE_VERIFICATION ? { other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION } } : {}),
  },
  /* iOS "Add to Home Screen": opens standalone (no Safari UI) and,
     with black-translucent, the app paints UNDER the status bar —
     true fullscreen on the obsidian background. */
  appleWebApp: {
    capable: true,
    title: "RentacarDost RENT A CAR",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/icon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  title: "RentacarDost RENT A CAR — Premium Car Rental in Baku, Azerbaijan",
  description:
    "Luxury car rental in Baku. Daily, weekly and monthly rates — 43 vehicles, full insurance, 250 km per day, delivery to any address. Book in one WhatsApp message.",
  keywords: [
    "car rental Baku",
    "luxury car rental Azerbaijan",
    "rent Mercedes G63 Baku",
    "icarə avtomobil Bakı",
    "avtomobil icarəsi Bakı",
    "аренда авто Баку",
  ],
  authors: [{ name: "RentacarDost Rent A Car — Baku" }],
  openGraph: {
    title: "RentacarDost RENT A CAR — Premium Car Rental, Baku",
    description:
      "43 vehicles from 59 ₼/day. Full insurance, 250 km/day, delivery to any address. Reserve via WhatsApp.",
    siteName: "RentacarDost RENT A CAR",
    type: "website",
    locale: "en_US",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale=((await headers()).get("x-locale")||"az") as Lang;
  return (
    <html lang={locale} dir={locale === "ur" || locale === "ar" ? "rtl" : "ltr"} suppressHydrationWarning>
      <body
        className="antialiased"
      >
        {children}
        {/* reservation status alerts (cancelled/confirmed) for
            logged-in customers — listens on every route; own provider
            so routes without one (e.g. /_not-found) still render */}
        <LanguageProvider initialLang={locale}>
          <SiteNotify />
        </LanguageProvider>
      </body>
    </html>
  );
}
