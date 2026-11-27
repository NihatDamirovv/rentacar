"use client";
import { apiFetch } from "@/lib/api-client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, Menu, Phone, User, X, ArrowUpRight } from "lucide-react";
import { EASE } from "@/lib/motion";
import { LANGS, useLang } from "@/lib/i18n";
import { waHref, PHONE_TEL, PHONE_DISPLAY } from "@/lib/whatsapp";
import { WhatsAppIcon } from "./whatsapp-icon";

function LangSwitcher({ onPick }: { onPick?: () => void }) {
  const { lang, setLang } = useLang();

  return (
    <div
      className="flex items-stretch border-l border-steel"
      role="group"
      aria-label="Language / Dil / Язык / زبان"
    >
      {LANGS.map((l) => {
        const active = lang === l.code;
        return (
          <button
            key={l.code}
            type="button"
            lang={l.code}
            aria-pressed={active}
            title={l.label}
            onClick={() => {
              setLang(l.code);
              onPick?.();
            }}
            className={`relative flex h-full min-w-[44px] items-center justify-center border-l border-steel px-2 font-mono text-[11px] tracking-[0.1em] transition-colors duration-200 first:border-l-0 ${
              active
                ? "text-paper"
                : "text-fog hover:text-ash"
            }`}
            style={{ transitionTimingFunction: "linear" }}
          >
            {active && (
              <span className="absolute bottom-0 start-0 h-[2px] w-full bg-paper" />
            )}
            {l.short}
          </button>
        );
      })}
    </div>
  );
}

export function Navbar() {
  const { t, lang } = useLang();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [me, setMe] = useState<{ name: string; surname: string } | null>(null);
  /* notification bell — count of unseen reservation status events
     (cancelled / confirmed / completed). Polled every 20s; cleared by
     the bell click, the resv tab visit or the top toast. */
  const [notifCount, setNotifCount] = useState(0);

  useEffect(() => {
    /* re-probe on every navigation: after login (client-side push)
     the bell + live notifications must appear without a hard
     reload, and after logout they must disappear */
    apiFetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setMe(d?.user ?? null))
      .catch(() => {});
  }, [pathname]);

  useEffect(() => {
    if (!me) return;
    let alive = true;
    let first = true; /* first poll = baseline, no toast */
    let lastCount = 0; /* unseen count of the previous poll */
    const load = () =>
      apiFetch("/api/me/notifications")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (!alive) return;
          const count = d?.count ?? 0;
          const events = Array.isArray(d?.events) ? d.events : [];
          /* fresh events while the customer is browsing (admin just
             confirmed / cancelled / completed) → live slide-down
             toast without any page refresh */
          if (!first && count > lastCount && events.length > 0) {
            window.dispatchEvent(
              new CustomEvent("rentacardost-notif-new", { detail: events })
            );
          }
          first = false;
          lastCount = count;
          setNotifCount(count);
        })
        .catch(() => {});
    load();
    const timer = window.setInterval(load, 20_000);
    /* other components mark events seen → clear the badge here */
    const onSeen = () => {
      lastCount = 0;
      setNotifCount(0);
    };
    window.addEventListener("rentacardost-notif-seen", onSeen);
    return () => {
      alive = false;
      window.clearInterval(timer);
      window.removeEventListener("rentacardost-notif-seen", onSeen);
    };
  }, [me]);

  const openNotifications = () => {
    apiFetch("/api/me/notifications", { method: "POST" }).catch(() => {});
    setNotifCount(0);
  };

  /* anchors only exist on the homepage — from login/register/profile
     the same nav items must jump back to the homepage section */
  const local = (path:string) => `${lang==='az'?'':'/'+lang}${path}`;
  const LINKS = [
    { label: t.nav.fleet, href: local("/cars") },
    { label: t.nav.how, href: local("/how-it-works") },
    { label: t.nav.quality, href: local("/quality") },
    { label: t.nav.contact, href: local("/contact") },
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 border-b bg-obsidian transition-colors duration-300 ${
          scrolled ? "border-steel" : "border-b-transparent"
        }`}
        style={{
          transitionTimingFunction: "linear",
          /* standalone fullscreen: keep the row clear of the notch /
             status bar (env() is 0 in normal browsers) */
          paddingTop: "env(safe-area-inset-top)",
          paddingLeft: "env(safe-area-inset-left)",
          paddingRight: "env(safe-area-inset-right)",
        }}
      >
        <div className="flex h-16 items-stretch justify-between">
          {/* Logo — back to the homepage from any page */}
          <Link
            href={local('/')}
            className="flex items-center gap-3 border-r border-steel px-5 lg:px-8"
          >
            <span className="font-display text-lg leading-none tracking-wide text-paper sm:text-xl">
              RentacarDost
            </span>
            <span className="hidden border-l border-steel ps-3 font-mono text-[9px] uppercase leading-relaxed tracking-[0.24em] text-fog sm:inline">
              Rent a Car
              <br />
              {t.brandTag}
            </span>
          </Link>

          {/* Desktop links */}
          <nav className="hidden items-stretch lg:flex" aria-label="Primary">
            {LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="group relative flex items-center border-l border-steel px-6 font-head text-[11px] font-semibold uppercase tracking-[0.24em] text-ash transition-colors duration-200 hover:text-paper"
                style={{ transitionTimingFunction: "linear" }}
              >
                <span
                  className="absolute bottom-0 start-0 h-[2px] w-0 bg-paper transition-all duration-200 group-hover:w-full"
                  style={{ transitionTimingFunction: "linear" }}
                />
                {link.label}
              </a>
            ))}
          </nav>

          {/* Right block */}
          <div className="flex items-stretch">
            {/* Notification bell — unseen reservation events (logged-in
                only). Click → cabinet reservations tab + mark seen. */}
            {me && (
              <Link
                href="/profile?tab=resv"
                onClick={openNotifications}
                aria-label={`${t.notify.bell}${notifCount > 0 ? ` (${notifCount})` : ""}`}
                title={t.notify.bell}
                className="relative flex min-w-[44px] shrink-0 items-center justify-center border-l border-steel text-ash transition-colors duration-200 hover:text-paper"
                style={{ transitionTimingFunction: "linear" }}
              >
                <Bell className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                {notifCount > 0 && (
                  <span
                    dir="ltr"
                    className="absolute end-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center bg-tickdown px-1 font-mono text-[9px] font-bold leading-none text-paper"
                  >
                    {notifCount > 9 ? "9+" : notifCount}
                  </span>
                )}
              </Link>
            )}

            {/* Account — login / profile (all sizes) */}
            <Link
              href={me ? "/profile" : "/login"}
              className="flex min-w-0 items-center gap-2 border-l border-steel px-3 font-head text-[11px] font-semibold uppercase tracking-[0.2em] text-ash transition-colors duration-200 hover:text-paper sm:px-4"
              style={{ transitionTimingFunction: "linear" }}
              title={me ? `${me.name} ${me.surname}` : t.auth.loginNav}
            >
              <User className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span className="hidden whitespace-nowrap md:inline">
                {me ? t.auth.profileNav : t.auth.loginNav}
              </span>
            </Link>

            {/* Language switcher — desktop */}
            <div className="hidden lg:flex">
              <LangSwitcher />
            </div>

            {/* Phone — call icon + number, one tap to call. Below sm
                (phones / fullscreen PWA) the row is too narrow for the
                full number + the menu button, so only the call icon
                shows (tap = call; the full number lives in the menu
                bottom row, footer and WhatsApp). */}
            <a
              href={`tel:${PHONE_TEL}`}
              dir="ltr"
              title={PHONE_DISPLAY}
              aria-label={PHONE_DISPLAY}
              className="flex min-w-0 items-center gap-2 border-l border-steel px-3 font-mono text-[11px] tracking-[0.05em] text-ash transition-colors duration-200 hover:text-paper sm:px-4 md:px-6 md:text-xs md:tracking-[0.08em]"
              style={{ transitionTimingFunction: "linear" }}
            >
              <Phone className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span className="hidden whitespace-nowrap sm:inline">{PHONE_DISPLAY}</span>
            </a>

            {/* WhatsApp booking — icon always visible */}
            <a
              href={waHref(t.wa.generic())}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-2.5 border-l border-steel bg-wa px-4 font-head text-[11px] font-bold uppercase tracking-[0.2em] text-obsidian transition-colors duration-200 hover:bg-wa-deep md:flex lg:px-8"
              style={{ transitionTimingFunction: "linear" }}
            >
              <WhatsAppIcon className="h-[18px] w-[18px] shrink-0" />
              {t.nav.book}
            </a>

            {/* Menu (3 lines) — always fully visible on phones, also in
                fullscreen PWA standalone mode. shrink-0 guarantees the
                button can never be squeezed off-screen by long content
                (bell / account / phone) on narrow viewports. */}
            <button
              type="button"
              aria-label="Menu"
              aria-expanded={open}
              onClick={() => setOpen(true)}
              className="flex w-14 shrink-0 items-center justify-center border-l border-steel text-ash transition-colors duration-200 hover:text-paper lg:hidden"
              style={{ transitionTimingFunction: "linear" }}
            >
              <Menu className="h-5 w-5" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile overlay menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: "linear" }}
            className="fixed inset-0 z-[60] flex flex-col bg-obsidian"
            style={{
              paddingTop: "env(safe-area-inset-top)",
              paddingBottom: "env(safe-area-inset-bottom)",
              paddingLeft: "env(safe-area-inset-left)",
              paddingRight: "env(safe-area-inset-right)",
            }}
          >
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-steel px-5">
              <span className="font-display text-xl tracking-wide text-paper">
                RentacarDost
              </span>
              <div className="flex items-stretch h-10">
                <button
                  type="button"
                  aria-label={t.nav.close}
                  onClick={() => setOpen(false)}
                  className="flex h-10 w-10 items-center justify-center border border-steel text-ash hover:text-paper"
                >
                  <X className="h-5 w-5" strokeWidth={1.5} />
                </button>
              </div>
            </div>
            {/* six languages need their own row: next to the logo they overflowed a 375px screen */}
            <div className="flex h-11 shrink-0 justify-center overflow-x-auto border-b border-steel">
              <LangSwitcher onPick={() => setOpen(false)} />
            </div>
            <nav className="flex flex-1 flex-col overflow-y-auto" aria-label="Mobile">
              {LINKS.map((link, i) => (
                <motion.a
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  initial={{ opacity: 0, z: -40, transformPerspective: 800 }}
                  animate={{ opacity: 1, z: 0, transformPerspective: 800 }}
                  transition={{ duration: 0.4, ease: EASE, delay: 0.05 * i }}
                  className="flex items-baseline gap-4 border-b border-steel px-6 py-7"
                >
                  <span className="h-2 w-2 shrink-0 bg-fog" aria-hidden="true" />
                  <span className="font-display text-3xl tracking-wide text-paper">
                    {link.label}
                  </span>
                </motion.a>
              ))}
              <Link
                href={me ? "/profile" : "/login"}
                onClick={() => setOpen(false)}
                className="flex items-baseline gap-4 border-b border-steel px-6 py-7"
              >
                <span className="h-2 w-2 shrink-0 bg-fog" aria-hidden="true" />
                <span className="font-display text-3xl tracking-wide text-paper">
                  {me ? t.auth.profileNav : t.auth.loginNav}
                </span>
              </Link>
            </nav>
            <div className="border-t border-steel">
              {/* WhatsApp booking — prominent green row */}
              <a
                href={waHref(t.wa.generic())}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between bg-wa px-6 py-5 font-head text-[12px] font-bold uppercase tracking-[0.24em] text-obsidian transition-colors duration-200 hover:bg-wa-deep"
                style={{ transitionTimingFunction: "linear" }}
              >
                <span className="flex items-center gap-3">
                  <WhatsAppIcon className="h-5 w-5 shrink-0" />
                  {t.nav.book}
                </span>
                <ArrowUpRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              </a>
              {/* Phone — one tap to call */}
              <a
                href={`tel:${PHONE_TEL}`}
                dir="ltr"
                className="flex items-center gap-4 border-t border-steel px-6 py-5"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-steel text-paper">
                  <Phone className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                </span>
                <span className="flex flex-col">
                  <span className="font-mono text-sm tracking-[0.08em] text-paper">
                    {PHONE_DISPLAY}
                  </span>
                  <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.24em] text-fog">
                    24 / 7
                  </span>
                </span>
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
