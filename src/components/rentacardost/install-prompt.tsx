"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Download, MonitorDown, Plus, Share, X } from "lucide-react";
import { EASE } from "@/lib/motion";
import { useLang } from "@/lib/i18n";

/* ------------------------------------------------------------------ *
 * Add-to-Home-Screen / install prompt.
 *
 * While the user scrolls out of the 3D hero into the fleet section, a
 * system-style "install the app" notification slides in from the
 * bottom of the viewport:
 *  - Chrome / Edge (desktop AND Android) — the native install prompt
 *    (beforeinstallprompt → prompt()), which installs to the PC
 *    desktop or the phone home screen respectively.
 *  - iOS Safari has no install API, so the button opens a short
 *    share-sheet walkthrough ("Share → Add to Home Screen").
 *
 * The banner NEVER appears when the site is already installed:
 * launched in standalone display-mode, the "appinstalled" event /
 * localStorage flag, or a dismissal earlier in the session.
 * ------------------------------------------------------------------ */

interface BipEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

type Mode = "idle" | "promptable" | "ios" | "off";

const INSTALLED_KEY = "rentacardost-installed";
const DISMISSED_KEY = "rentacardost-install-dismissed";

function inStandaloneMode(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  if (nav.standalone === true) return true; // iOS Safari home-screen launch
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    window.matchMedia("(display-mode: minimal-ui)").matches
  );
}

function isIOS(): boolean {
  const iosUA = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const iPadDesktop = // modern iPad masquerades as desktop Safari
    navigator.platform === "MacIntel" && (navigator.maxTouchPoints ?? 0) > 1;
  return iosUA || iPadDesktop;
}

export function InstallPrompt() {
  const { t } = useLang();
  const [mode, setMode] = useState<Mode>("idle");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [desktop, setDesktop] = useState(false);
  const [fleetSeen, setFleetSeen] = useState(false);
  const bipRef = useRef<BipEvent | null>(null);

  /* ---- resolve the install state once, on mount ---- */
  useEffect(() => {
    // ?pwa=ios / ?pwa=desktop — preview overrides for the banner
    const demo = new URLSearchParams(window.location.search).get("pwa");

    let already = false;
    let dismissed = false;
    try {
      already = window.localStorage.getItem(INSTALLED_KEY) === "1";
      dismissed = window.sessionStorage.getItem(DISMISSED_KEY) === "1";
    } catch {
      /* private mode — treat as a fresh visitor */
    }

    // Already installed (or dismissed this session) and not previewing →
    // never show the notification again.
    if (!demo && (inStandaloneMode() || already || dismissed)) {
      Promise.resolve().then(() => setMode("off"));
      return;
    }

    const onBip = (e: Event) => {
      e.preventDefault();
      bipRef.current = e as BipEvent;
      setMode("promptable");
    };
    const onInstalled = () => {
      try {
        window.localStorage.setItem(INSTALLED_KEY, "1");
      } catch {
        /* ignore */
      }
      bipRef.current = null;
      setMode("off");
      setSheetOpen(false);
    };

    // Real install events are suppressed in preview modes so the demo
    // mode cannot be overridden by the browser's own heuristics.
    if (demo !== "ios" && demo !== "desktop") {
      window.addEventListener("beforeinstallprompt", onBip);
    }
    window.addEventListener("appinstalled", onInstalled);

    let timer = 0;
    if (demo === "ios") {
      Promise.resolve().then(() => setMode("ios"));
    } else if (demo === "desktop") {
      // synthetic deferred prompt so the desktop flow can be previewed
      const fake = new Event("beforeinstallprompt") as BipEvent;
      Object.assign(fake, {
        prompt: () => Promise.resolve(),
        userChoice: Promise.resolve({ outcome: "accepted", platform: "demo" }),
      });
      bipRef.current = fake;
      Promise.resolve().then(() => setMode("promptable"));
    } else {
      // iOS Safari never fires beforeinstallprompt — fall back after a
      // short grace period so a late REAL event still wins.
      timer = window.setTimeout(() => {
        setMode((m) => (m === "idle" && isIOS() ? "ios" : m));
      }, 1500);
    }

    return () => {
      if (timer) window.clearTimeout(timer);
      if (demo !== "ios" && demo !== "desktop") {
        window.removeEventListener("beforeinstallprompt", onBip);
      }
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  /* ---- arm the banner when the fleet section scrolls into view ---- */
  useEffect(() => {
    const el = document.getElementById("fleet");
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((en) => en.isIntersecting)) {
          setFleetSeen(true);
          io.disconnect();
        }
      },
      // fleet is a very tall section — ratio thresholds are unreliable.
      // Instead: any part of it entering the top 60% of the viewport
      // counts as "arrived at the cars section".
      { threshold: 0, rootMargin: "0px 0px -40% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  /* ---- show once the fleet is reached AND install is possible ----
     visibility is DERIVED (fleetSeen × install mode), so no state
     is set inside the effect — and the banner tells the wheel toast
     to step aside the moment it takes over the top slot. */
  useEffect(() => {
    if (fleetSeen && (mode === "promptable" || mode === "ios")) {
      window.dispatchEvent(new Event("rentacardost-install-show"));
    }
  }, [fleetSeen, mode]);

  /* ---- desktop / phone copy switch ---- */
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  /* ---- lock page scroll while the iOS sheet is open ---- */
  useEffect(() => {
    document.body.style.overflow = sheetOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [sheetOpen]);

  /* ---- Escape closes the iOS sheet ---- */
  useEffect(() => {
    if (!sheetOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSheetOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sheetOpen]);

  const install = useCallback(async () => {
    if (mode === "promptable" && bipRef.current) {
      const ev = bipRef.current;
      bipRef.current = null;
      setMode("off");
      try {
        await ev.prompt();
        const choice = await ev.userChoice;
        if (choice?.outcome === "accepted") {
          try {
            window.localStorage.setItem(INSTALLED_KEY, "1");
          } catch {
            /* ignore */
          }
          setMode("off"); // accepted → never ask again
        } else {
          try {
            window.sessionStorage.setItem(DISMISSED_KEY, "1");
          } catch {
            /* ignore */
          }
          setMode("off"); // declined the native dialog → stay quiet
        }
      } catch {
        /* browser refused to prompt — stay quiet */
        setMode("off");
      }
      return;
    }
    if (mode === "ios") setSheetOpen(true);
  }, [mode]);

  const dismiss = useCallback(() => {
    try {
      window.sessionStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      /* ignore */
    }
    setMode("off");
  }, []);

  const closeSheet = useCallback(() => setSheetOpen(false), []);

  /* derived: the fleet was reached AND this browser can install */
  const show = fleetSeen && (mode === "promptable" || mode === "ios");
  const headline = desktop ? t.install.titleDesktop : t.install.titleMobile;
  const body = desktop ? t.install.bodyDesktop : t.install.bodyMobile;
  const action = desktop ? t.install.actionDesktop : t.install.actionMobile;

  return (
    <>
      {/* ---------- top install notification (mobile-app style) ---------- */}
      <AnimatePresence>
        {show && (
          <motion.div
            initial={{ opacity: 0, y: -30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -30 }}
            transition={{ duration: 0.45, ease: EASE }}
            aria-label={headline}
            className="pointer-events-none fixed inset-x-0 z-[55] mx-auto flex w-full max-w-lg justify-center px-3"
            style={{ top: "calc(env(safe-area-inset-top) + 4.5rem)" }}
          >
            <div className="pointer-events-auto relative flex w-full items-center gap-2 border border-steel bg-charcoal p-2 shadow-lg sm:gap-3 sm:p-3">
              {/* app icon + copy */}
              <span className="flex min-w-0 flex-1 items-center gap-2">
                <span className="relative block h-8 w-8 shrink-0 overflow-hidden border border-steel bg-obsidian">
                  <Image
                    unoptimized
                    src="/icon-192.png"
                    alt=""
                    fill
                    sizes="32px"
                    className="object-cover"
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="hidden items-center gap-2 font-mono text-[9px] uppercase tracking-[0.08em] text-fog sm:flex">
                    <Download
                      className="h-3 w-3 shrink-0"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    RentacarDost · {t.install.tag}
                  </span>
                  <span className="block font-head text-[10px] font-semibold leading-snug text-paper sm:mt-1 sm:text-[11px]">
                    {headline}
                  </span>
                  <span className="hidden">
                    {body}
                  </span>
                </span>
              </span>

              {/* primary action — installs on PC / adds to phone home screen */}
              <button
                type="button"
                onClick={install}
                data-install-cta
                className="flex min-h-10 shrink-0 items-center justify-center gap-1 border border-paper bg-paper px-2 font-head text-[9px] font-bold text-obsidian transition-colors hover:bg-obsidian hover:text-paper sm:px-3 sm:text-[10px]"
                style={{ transitionTimingFunction: "linear" }}
              >
                {desktop ? (
                  <MonitorDown
                    className="hidden h-3 w-3 shrink-0 sm:block"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                ) : (
                  <Plus
                    className="hidden h-3 w-3 shrink-0 sm:block"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                )}
                {action}
              </button>

              {/* dismiss */}
              <button
                type="button"
                onClick={dismiss}
                data-install-dismiss
                aria-label={t.install.dismiss}
                className="flex h-10 w-8 shrink-0 items-center justify-center text-fog transition-colors duration-200 hover:text-paper"
                style={{ transitionTimingFunction: "linear" }}
              >
                <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ---------- iOS Safari manual-install sheet ---------- */}
      <AnimatePresence>
        {sheetOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: "linear" }}
            onClick={closeSheet}
            role="dialog"
            aria-modal="true"
            aria-label={t.install.iosTitle}
            data-install-sheet
            className="fixed inset-0 z-[70] flex items-center justify-center bg-obsidian/85 p-5 backdrop-blur-sm"
            style={{
              paddingTop: "max(1.25rem, env(safe-area-inset-top))",
              paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))",
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 22 }}
              transition={{ duration: 0.4, ease: EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm border border-steel bg-charcoal p-5 shadow-[0_24px_60px_rgba(0,0,0,0.7)] sm:p-6"
            >
              <div className="flex items-center justify-between gap-4 border-b border-steel pb-4">
                <span className="font-head text-[12px] font-semibold uppercase tracking-[0.18em] text-paper">
                  {t.install.iosTitle}
                </span>
                <button
                  type="button"
                  onClick={closeSheet}
                  aria-label={t.install.dismiss}
                  className="flex h-8 w-8 shrink-0 items-center justify-center border border-steel text-ash transition-colors duration-200 hover:text-paper"
                  style={{ transitionTimingFunction: "linear" }}
                >
                  <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>

              <ol className="mt-5 space-y-4">
                {t.install.iosSteps.map((step, i) => (
                  <li key={i} className="flex items-center gap-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center border border-steel bg-obsidian">
                      {i === 0 ? (
                        <Share
                          className="h-4 w-4 text-paper"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      ) : (
                        <span className="font-mono text-[10px] tracking-[0.12em] text-fog">
                          {`0${i + 1}`}
                        </span>
                      )}
                    </span>
                    <span className="font-head text-[12px] font-semibold leading-snug tracking-[0.04em] text-paper sm:text-[13px]">
                      {step}
                    </span>
                  </li>
                ))}
              </ol>

              <p className="mt-5 border-t border-steel pt-4 font-mono text-[10px] leading-relaxed tracking-[0.04em] text-fog">
                {t.install.iosNote}
              </p>

              <button
                type="button"
                onClick={closeSheet}
                className="mt-5 flex h-11 w-full items-center justify-center border border-steel font-head text-[10px] font-bold uppercase tracking-[0.2em] text-ash transition-colors duration-200 hover:border-paper hover:text-paper"
                style={{ transitionTimingFunction: "linear" }}
              >
                {t.install.dismiss}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
