"use client";

import { useEffect } from "react";

/** Registers the service worker (production only) so the site is a
 *  fully installable PWA — "Add to Home Screen" then opens it in
 *  fullscreen standalone mode with no browser UI. */
export function SWRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      /* installability is a bonus — never break the page over it */
    });
  }, []);

  return null;
}
