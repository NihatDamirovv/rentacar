"use client";
import { apiFetch } from "@/lib/api-client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Gift, X, ArrowUpRight } from "lucide-react";
import { EASE } from "@/lib/motion";
import { useLang } from "@/lib/i18n";

/* ============================================================
   WHEEL TOAST — after a bit of scroll (or when the fleet enters
   view), GUESTS see the sign-up invitation for the lucky wheel.
   Mobile-notification style: slides down from under the navbar.
   • suppressed for logged-in users
   • suppressed after dismissal for the session
   • auto-dismissed when the install banner appears (they stack in
     the same top slot)
   • reads the LIVE wheel config — prizes / period / status all
     come from the admin panel, so every admin change reflects
     here instantly on the next visit
   ============================================================ */

const DISMISS_KEY = "rentacardost-wheel-toast-off";

export function WheelToast() {
  const { t } = useLang();
  /* session dismissal folds into the initial state (lazy init —
     sessionStorage only exists in the browser) */
  const [mode, setMode] = useState<"loading" | "show" | "off">(() => {
    try {
      return typeof window !== "undefined" && sessionStorage.getItem(DISMISS_KEY)
        ? "off"
        : "loading";
    } catch {
      return "loading";
    }
  });

  useEffect(() => {
    let alive = true;

    /* the install banner takes over the top slot → step aside */
    const onInstallShow = () => setMode("off");
    window.addEventListener("rentacardost-install-show", onInstallShow);

    /* live wheel state — drives copy AND suppression */
    apiFetch("/api/wheel")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!alive) return;
        if (!d || d.loggedIn || !d.enabled) {
          setMode("off");
          return;
        }

      })
      .catch(() => alive && setMode("off"));

    /* trigger: a bit of scroll (guest has engaged with the ride) OR
       the fleet section entering view — whichever comes first */
    const onScroll = () => {
      if (window.scrollY > window.innerHeight * 0.6) {
        setMode((m) => (m === "loading" ? "show" : m));
        window.removeEventListener("scroll", onScroll);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    const target = document.getElementById("fleet");
    let io: IntersectionObserver | null = null;
    if (target) {
      io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (e.isIntersecting) {
              setMode((m) => (m === "loading" ? "show" : m));
            }
          }
        },
        { threshold: 0, rootMargin: "-35% 0px -35% 0px" },
      );
      io.observe(target);
    } else {
      /* no fleet anchor on this page — bail out asynchronously so
         no setState runs in the effect body */
      Promise.resolve().then(() => alive && setMode("off"));
    }
    return () => {
      alive = false;
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("rentacardost-install-show", onInstallShow);
      io?.disconnect();
    };
  }, []);

  const dismiss = () => {
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* ignore */
    }
    setMode("off");
  };

  return (
    <AnimatePresence>
      {mode === "show" && (
        <motion.div
          initial={{ opacity: 0, y: -28 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -28 }}
          transition={{ duration: 0.45, ease: EASE }}
          role="status"
          className="fixed inset-x-4 z-[55] mx-auto max-w-[420px] border border-steel bg-charcoal shadow-lg"
          style={{ top: "calc(env(safe-area-inset-top) + 4.5rem)" }}
        >
          <div className="flex items-center gap-2 p-2">
            <Link href="/register" className="flex min-h-10 min-w-0 flex-1 items-center gap-2 text-paper hover:text-white">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-steel bg-obsidian text-tickup"><Gift className="h-4 w-4" aria-hidden="true"/></span>
              <h2 className="min-w-0 flex-1 font-head text-[10px] font-bold leading-snug sm:text-xs">{t.wheelToast.title}</h2>
              <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true"/>
            </Link>
            <button
              type="button"
              onClick={dismiss}
              aria-label={t.wheelToast.dismiss}
              className="flex h-10 w-8 shrink-0 items-center justify-center border border-steel text-fog transition-colors duration-200 hover:text-paper"
              style={{ transitionTimingFunction: "linear" }}
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
