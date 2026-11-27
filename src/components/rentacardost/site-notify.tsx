"use client";
import { apiFetch } from "@/lib/api-client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Check, Flag, X } from "lucide-react";
import { EASE } from "@/lib/motion";
import { useLang } from "@/lib/i18n";
import { localizeReason } from "@/lib/reasons";

/* ============================================================
   SITE NOTIFICATION TOAST — slides down from under the navbar
   when a logged-in customer has unseen reservation status
   events (admin cancelled / confirmed / completed their
   booking). Mobile-notification style: icon + title + car +
   VIEW button → /profile?tab=resv.

   • on page entry (except /profile) with unseen events
   • LIVE while browsing: the navbar's 20s notification poll
     dispatches "rentacardost-notif-new" the moment the admin acts —
     the toast slides in over whatever page the customer is
     on, cabinet included, with NO page refresh
   • click VIEW (or the toast body) → mark seen + cabinet resv
   • X → hide for this session only (bell keeps the count)
   • everything renders through i18n — the toast speaks the
     language the site is in (AZ / EN / RU / UR), including the
     two standard cancellation reasons; free-text admin reasons
     pass through exactly as written
   ============================================================ */

const SESSION_KEY = "rentacardost-notify-toast";

interface EventView {
  id: string;
  type: "CANCELLED" | "ACTIVE" | "COMPLETED";
  carName: string;
  code: string;
  reason: string | null;
  at: string;
}

export function SiteNotify() {
  const { t } = useLang();
  const router = useRouter();
  const pathname = usePathname();
  const [event, setEvent] = useState<EventView | null>(null);

  useEffect(() => {
    /* the cabinet already surfaces the info — no ENTRY toast there
       (the live toast below still fires on /profile when the admin
       acts while the customer is inside the cabinet) */
    if (pathname === "/profile") return;
    let alive = true;
    let sessionDismissed = false;
    try {
      sessionDismissed = sessionStorage.getItem(SESSION_KEY) === "1";
    } catch {
      /* private mode */
    }

    apiFetch("/api/me/notifications")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!alive) return;
        const latest: EventView | null = d?.events?.[0] ?? null;
        if (!latest || sessionDismissed) return;
        setEvent(latest);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [pathname]);

  useEffect(() => {
    /* LIVE mode — the navbar poll detected fresh events (admin
       just confirmed / cancelled / completed). Show the newest
       one immediately, even if an earlier toast was dismissed:
       this is genuinely new information. */
    const onNew = (e: Event) => {
      const evs = (e as CustomEvent).detail as EventView[] | undefined;
      const latest = Array.isArray(evs) && evs.length > 0 ? evs[0] : null;
      if (latest) setEvent(latest);
    };
    /* events surfaced via the cabinet / bell → toast redundant */
    const onSeen = () => setEvent(null);
    window.addEventListener("rentacardost-notif-new", onNew);
    window.addEventListener("rentacardost-notif-seen", onSeen);
    return () => {
      window.removeEventListener("rentacardost-notif-new", onNew);
      window.removeEventListener("rentacardost-notif-seen", onSeen);
    };
  }, []);

  const markSeen = () => {
    apiFetch("/api/me/notifications", { method: "POST" }).catch(() => {});
    window.dispatchEvent(new Event("rentacardost-notif-seen"));
  };

  const view = () => {
    markSeen();
    setEvent(null);
    /* from the cabinet a client-side push wouldn't remount the
       profile — hard navigation so the resv tab actually opens */
    if (window.location.pathname === "/profile") {
      window.location.href = "/profile?tab=resv";
    } else {
      router.push("/profile?tab=resv");
    }
  };

  const hide = () => {
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      /* ignore */
    }
    setEvent(null);
  };

  const cancelled = event?.type === "CANCELLED";
  const completed = event?.type === "COMPLETED";
  /* standard cancellation presets render in the customer's
     language; free-text admin reasons pass through unchanged */
  const reasonText = localizeReason(
    event?.reason ?? null,
    t.notify.reason1,
    t.notify.reason2,
  );

  return (
    <AnimatePresence>
      {event && (
        <motion.div
          initial={{ opacity: 0, y: -28 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -28 }}
          transition={{ duration: 0.4, ease: EASE }}
          role="status"
          aria-live="polite"
          className="fixed inset-x-0 z-[58] mx-auto mt-16 flex w-full max-w-[560px] justify-center px-4"
          style={{ top: "calc(env(safe-area-inset-top) + 4rem)" }}
        >
          <div
            className={`pointer-events-auto flex w-full items-start gap-4 border border-steel bg-charcoal/97 p-4 shadow-[0_18px_60px_rgba(0,0,0,0.55)] backdrop-blur-sm sm:p-5 ${
              cancelled ? "border-t-tickdown" : "border-t-tickup"
            }`}
          >
            {/* status icon */}
            <span
              className={`flex h-11 w-11 shrink-0 items-center justify-center border ${
                cancelled
                  ? "border-tickdown/40 text-tickdown"
                  : completed
                    ? "border-fog/40 text-fog"
                    : "border-tickup/40 text-tickup"
              }`}
            >
              {cancelled ? (
                <AlertTriangle className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
              ) : completed ? (
                <Flag className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <Check className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
              )}
            </span>

            <button type="button" onClick={view} className="min-w-0 flex-1 text-start">
              <p className={`label-mono ${cancelled ? "text-tickdown!" : "text-tickup!"}`}>
                {t.notify.tag}
              </p>
              <p className="mt-1 font-head text-[14px] font-bold uppercase leading-tight tracking-[0.06em] text-paper">
                {cancelled
                  ? t.notify.cancelled
                  : completed
                    ? t.notify.completed
                    : t.notify.confirmed}
              </p>
              <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.12em] text-fog">
                {event.carName} · <span dir="ltr">{event.code}</span>
              </p>
              {cancelled && reasonText && (
                <p className="mt-1 font-sans text-[12px] leading-relaxed text-ash">
                  {reasonText}
                </p>
              )}
              <span className="mt-2.5 inline-flex h-9 items-center border border-paper px-4 font-head text-[10px] font-bold uppercase tracking-[0.18em] text-paper">
                {t.notify.view}
              </span>
            </button>

            <button
              type="button"
              onClick={hide}
              aria-label={t.notify.close}
              className="flex h-9 w-9 shrink-0 items-center justify-center border border-steel text-fog transition-colors duration-200 hover:text-paper"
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
