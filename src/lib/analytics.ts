import type { NextRequest } from "next/server";
import { createHash } from "node:crypto";
import { db } from "./db";

/* ============================================================
   SITE ANALYTICS — first-party, privacy-friendly page views.
   • No cookies, no third-party scripts.
   • Raw IP is never stored: the visitor id is a hash of
     (secret + day + IP + user-agent) that changes every day, so
     visitors are counted per day and cannot be tracked across days.
   • Bots, prefetches, API/asset requests and the admin panel are
     not counted.
   ============================================================ */

const BOT_RE =
  /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|whatsapp|telegram|preview|curl|wget|python|httpclient|okhttp|java\/|go-http|headless|lighthouse|pingdom|uptime|monitor|scan/i;

export function bakuDay(d = new Date()): string {
  return d.toLocaleDateString("en-CA", { timeZone: "Asia/Baku" }); // YYYY-MM-DD
}

function deviceOf(ua: string): string {
  if (/ipad|tablet|(android(?!.*mobile))/i.test(ua)) return "tablet";
  if (/mobi|iphone|android/i.test(ua)) return "mobile";
  return "desktop";
}

function isPageRequest(req: NextRequest): boolean {
  if (req.method !== "GET") return false;
  const p = req.nextUrl.pathname;
  if (p.startsWith("/api/") || p.startsWith("/_next/") || /\.[a-z0-9]+$/i.test(p)) return false;
  if (p === "/rentplatform" || p.startsWith("/rentplatform/")) return false;
  const h = req.headers;
  // skip router prefetches (they are not real visits)
  if (h.get("next-router-prefetch") || h.get("next-router-segment-prefetch")) return false;
  const purpose = (h.get("sec-purpose") || h.get("purpose") || "").toLowerCase();
  if (purpose.includes("prefetch")) return false;
  const dest = h.get("sec-fetch-dest");
  const isDocument = dest === "document" || (!dest && (h.get("accept") || "").includes("text/html"));
  const isClientNav = h.get("rsc") === "1"; // in-app navigation (Next.js router)
  return isDocument || isClientNav;
}

export function trackPageView(req: NextRequest): void {
  try {
    if (!isPageRequest(req)) return;
    const ua = req.headers.get("user-agent") || "";
    if (!ua || BOT_RE.test(ua)) return;

    const ip =
      (process.env.TRUST_PROXY === "1" ? req.headers.get("x-real-ip") : null) ||
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "unknown";
    const day = bakuDay();
    const secret = process.env.CSRF_SECRET || "rentacardost-analytics";
    const visitor = createHash("sha256").update(`${secret}|${day}|${ip}|${ua}`).digest("hex").slice(0, 32);

    let referrer: string | null = null;
    const ref = req.headers.get("referer");
    if (ref && req.headers.get("rsc") !== "1") {
      try {
        const host = new URL(ref).hostname.replace(/^www\./, "");
        const own = new URL(process.env.SITE_URL || req.url).hostname.replace(/^www\./, "");
        if (host && host !== own) referrer = host.slice(0, 120);
      } catch {
        /* ignore bad referrer */
      }
    }

    const path = (req.nextUrl.pathname || "/").slice(0, 200);
    const lang = ["en", "ru", "ur", "ar", "tr"].includes(path.split("/")[1]) ? path.split("/")[1] : "az";

    void db.pageView
      .create({ data: { day, path, visitor, referrer, device: deviceOf(ua), lang } })
      .catch(() => {});
  } catch {
    /* analytics must never break the site */
  }
}
