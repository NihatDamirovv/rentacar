"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  Download,
  MonitorDown,
  MoreVertical,
  Plus,
  Share,
  X,
} from "lucide-react";
import { EASE } from "@/lib/motion";
import { useLang } from "@/lib/i18n";

/* ------------------------------------------------------------------ *
 * ADMIN install notification — "RentacarDost ADMIN" as its own app.
 *
 * The moment the operator logs into the admin console, a
 * mobile-notification-style banner slides in from the top offering
 * "Add to Home Screen" / "Install" — identical behaviour on PC,
 * Android and iOS:
 *
 *  - Chrome / Edge (desktop AND Android) — the native install prompt
 *    (beforeinstallprompt → prompt()) which installs RentacarDost ADMIN
 *    as a SEPARATE app from the customer site (own manifest id
 *    "/rentplatform" — see src/app/rentplatform/manifest.ts).
 *  - iOS Safari has no install API — the button opens the
 *    share-sheet walkthrough ("Share → Add to Home Screen"); iOS
 *    reads the app name/icon from the /rentplatform page metadata.
 *  - any browser without the install API gets a manual-install
 *    sheet (browser-menu route).
 *
 * The banner never appears when the console is already installed
 * (standalone display-mode / "appinstalled" / localStorage flag) or
 * was dismissed earlier in this browser session — it re-arms on the
 * next login.
 * ------------------------------------------------------------------ */

interface BipEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const INSTALLED_KEY = "rentacardost-admin-installed";
const DISMISSED_KEY = "rentacardost-admin-install-dismissed";

/* ---- module-level capture store --------------------------------- *
 * beforeinstallprompt usually fires seconds after the page loads —
 * long BEFORE the operator finishes typing the password. So the
 * capture listener is armed at AdminApp mount (login gate included)
 * and the deferred event lives here; the notice (mounted only after
 * a successful login) picks it up. */
let armed = false;
let capturedBip: BipEvent | null = null;
let capturedInstalled = false;
const subs = new Set<() => void>();
const notifyStore = () => subs.forEach((fn) => fn());

/** Arm the global capture (safe to call from the app root; once).
 *  Preview modes (?adminpwa=…) suppress the real events so a demo
 *  flow cannot be overridden by the browser's own heuristics. */
export function useAdminInstallCapture() {
  useEffect(() => {
    if (armed) return;
    const demo = new URLSearchParams(window.location.search).get("adminpwa");
    if (demo) return; // preview mode — synthetic events only
    armed = true;
    const onBip = (e: Event) => {
      e.preventDefault();
      capturedBip = e as BipEvent;
      notifyStore();
    };
    const onInstalled = () => {
      capturedBip = null;
      capturedInstalled = true;
      try {
        window.localStorage.setItem(INSTALLED_KEY, "1");
      } catch {
        /* ignore */
      }
      notifyStore();
    };
    window.addEventListener("beforeinstallprompt", onBip);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBip);
      window.removeEventListener("appinstalled", onInstalled);
      armed = false;
      capturedBip = null;
    };
  }, []);
}

function useAdminInstallStore() {
  const [, force] = useState(0);
  useEffect(() => {
    const fn = () => force((x) => x + 1);
    subs.add(fn);
    return () => {
      subs.delete(fn);
    };
  }, []);
  return { deferred: capturedBip, installed: capturedInstalled };
}

/** Take ownership of the captured prompt (one prompt() call per
 *  event — the store drops it so a later click can't retry a dead
 *  event object). */
function consumeAdminBip(): BipEvent | null {
  const ev = capturedBip;
  capturedBip = null;
  notifyStore();
  return ev;
}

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

type Mode = "waiting" | "promptable" | "ios" | "manual" | "off";
type Sheet = "none" | "ios" | "fallback";

export function AdminInstallNotice() {
  const { t } = useLang();
  const [mode, setMode] = useState<Mode>("waiting");
  const [demoBip, setDemoBip] = useState<BipEvent | null>(null);
  const [sheet, setSheet] = useState<Sheet>("none");
  const [desktop, setDesktop] = useState(false);
  const { deferred, installed } = useAdminInstallStore();

  /* derived — the store (a captured prompt / "appinstalled")
     resolves the mode at RENDER time: no state mirroring, no sync
     setState in effects. "off" always wins; a live deferred prompt
     upgrades any waiting/manual/ios mode to "promptable". */
  const effMode: Mode =
    mode === "off" || installed
      ? "off"
      : deferred || demoBip
        ? "promptable"
        : mode;
  const sheetNow: Sheet = installed ? "none" : sheet;

  /* ---- resolve the mode once, on mount ---- */
  useEffect(() => {
    // ?adminpwa=ios|desktop|manual — preview overrides (E2E / demo)
    const demo = new URLSearchParams(window.location.search).get("adminpwa");

    let already = false;
    let dismissed = false;
    try {
      already = window.localStorage.getItem(INSTALLED_KEY) === "1";
      dismissed = window.sessionStorage.getItem(DISMISSED_KEY) === "1";
    } catch {
      /* private mode — treat as a fresh console visit */
    }

    if (!demo && (inStandaloneMode() || already || dismissed)) {
      Promise.resolve().then(() => setMode("off"));
      return;
    }

    if (demo === "ios") {
      Promise.resolve().then(() => setMode("ios"));
      return; // synthetic mode — no real listeners
    }
    if (demo === "desktop") {
      // synthetic deferred prompt so the PC install flow can be previewed
      const fake = new Event("beforeinstallprompt") as BipEvent;
      Object.assign(fake, {
        prompt: () => Promise.resolve(),
        userChoice: Promise.resolve({ outcome: "accepted", platform: "demo" }),
      });
      Promise.resolve().then(() => setDemoBip(fake));
      return;
    }
    if (demo === "manual") {
      Promise.resolve().then(() => setMode("manual"));
      return;
    }

    // real flow — a late real beforeinstallprompt event always wins:
    // fall back to iOS/manual sheets only after a short grace period.
    const timer = window.setTimeout(() => {
      setMode((m) => (m === "waiting" ? (isIOS() ? "ios" : "manual") : m));
    }, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  /* ---- desktop / phone copy switch ---- */
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  /* ---- auto-hide: a notification, not furniture — gone in 16s
     (a dismissed X stays quiet for the whole browser session; the
     auto-hide merely cycles so it re-arms at the next login) ---- */
  useEffect(() => {
    if (effMode !== "promptable" && effMode !== "ios" && effMode !== "manual")
      return;
    const timer = window.setTimeout(() => setMode("off"), 16_000);
    return () => window.clearTimeout(timer);
  }, [effMode]);

  /* ---- lock page scroll while a sheet is open ---- */
  useEffect(() => {
    document.body.style.overflow = sheetNow !== "none" ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [sheetNow]);

  /* ---- Escape closes the open sheet ---- */
  useEffect(() => {
    if (sheetNow === "none") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSheet("none");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sheetNow]);

  const install = useCallback(async () => {
    const ev = effMode === "promptable" ? consumeAdminBip() : null;
    if (effMode === "promptable" && (ev ?? demoBip)) {
      const promptEv = ev ?? demoBip;
      if (!promptEv) return;
      setMode("off");
      try {
        await promptEv.prompt();
        const choice = await promptEv.userChoice;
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
    if (effMode === "ios") setSheet("ios");
    else if (effMode === "manual") setSheet("fallback");
  }, [effMode, demoBip]);

  const dismiss = useCallback(() => {
    try {
      window.sessionStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      /* ignore */
    }
    setMode("off");
  }, []);

  const show = effMode === "promptable" || effMode === "ios" || effMode === "manual";
  const ia = t.installAdmin;
  const headline = desktop ? ia.titleDesktop : ia.titleMobile;
  const body = desktop ? ia.bodyDesktop : ia.bodyMobile;
  const action = desktop ? ia.actionDesktop : ia.actionMobile;

  const sheetOpen = sheetNow !== "none";
  const sheetData =
    sheetNow === "ios"
      ? {
          title: ia.iosSheetTitle,
          steps: ia.iosSteps,
          note: ia.iosNote,
          firstIcon: "share" as const,
        }
      : {
          title: ia.fallbackSheetTitle,
          steps: ia.fallbackSteps,
          note: ia.fallbackNote,
          firstIcon: "menu" as const,
        };

  return (
    <>
      {/* ---------- top install notification (mobile-app style) ---------- */}
      <AnimatePresence>
        {show && (
          <motion.div
            initial={{ opacity: 0, y: -30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -30 }}
            transition={{ duration: 0.45, ease: EASE, delay: 0.55 }}
            aria-label={headline}
            data-admin-install-banner
            className="pointer-events-none fixed inset-x-0 z-[60] mx-auto flex w-full max-w-lg justify-center px-3"
            style={{ top: "calc(env(safe-area-inset-top) + 1rem)" }}
          >
            <div className="pointer-events-auto relative flex w-full items-center gap-2 border border-steel bg-charcoal p-2 shadow-lg sm:gap-3 sm:p-3">
              {/* app icon + copy — the ADMIN mark, not the customer H */}
              <span className="flex min-w-0 flex-1 items-center gap-2">
                <span className="relative block h-8 w-8 shrink-0 overflow-hidden border border-steel bg-obsidian">
                  <Image
                    unoptimized
                    src="/admin-icon-192.png"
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
                    RentacarDost · {ia.tag}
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
                data-admin-install-cta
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
                data-admin-install-dismiss
                aria-label={ia.dismiss}
                className="flex h-10 w-8 shrink-0 items-center justify-center text-fog transition-colors duration-200 hover:text-paper"
                style={{ transitionTimingFunction: "linear" }}
              >
                <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ---------- manual-install sheet (iOS share route / menu route) ---------- */}
      <AnimatePresence>
        {sheetOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: "linear" }}
            onClick={() => setSheet("none")}
            role="dialog"
            aria-modal="true"
            aria-label={sheetData.title}
            data-admin-install-sheet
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
                <span className="flex min-w-0 items-center gap-3">
                  <span className="relative block h-9 w-9 shrink-0 overflow-hidden border border-steel bg-obsidian">
                    <Image
                    unoptimized
                      src="/admin-icon-192.png"
                      alt=""
                      fill
                      sizes="36px"
                      className="object-cover"
                    />
                  </span>
                  <span className="font-head text-[12px] font-semibold uppercase tracking-[0.18em] text-paper">
                    {sheetData.title}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setSheet("none")}
                  aria-label={ia.dismiss}
                  className="flex h-8 w-8 shrink-0 items-center justify-center border border-steel text-ash transition-colors duration-200 hover:text-paper"
                  style={{ transitionTimingFunction: "linear" }}
                >
                  <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>

              <ol className="mt-5 space-y-4">
                {sheetData.steps.map((step, i) => (
                  <li key={i} className="flex items-center gap-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center border border-steel bg-obsidian">
                      {i === 0 && sheetData.firstIcon === "share" ? (
                        <Share
                          className="h-4 w-4 text-paper"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      ) : i === 0 && sheetData.firstIcon === "menu" ? (
                        <MoreVertical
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
                {sheetData.note}
              </p>

              <button
                type="button"
                onClick={() => setSheet("none")}
                className="mt-5 flex h-11 w-full items-center justify-center border border-steel font-head text-[10px] font-bold uppercase tracking-[0.2em] text-ash transition-colors duration-200 hover:border-paper hover:text-paper"
                style={{ transitionTimingFunction: "linear" }}
              >
                {ia.dismiss}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
