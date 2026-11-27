"use client";
import { apiFetch } from "@/lib/api-client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, Minus, Plus, Truck, X } from "lucide-react";
import { EASE } from "@/lib/motion";
import { formatPrice, type FleetCar } from "@/lib/fleet-data";
import { useRentStore } from "@/lib/rent-store";
import { useLang } from "@/lib/i18n";
import { waHref, PHONE_TEL, PHONE_DISPLAY } from "@/lib/whatsapp";
import { WhatsAppIcon } from "./whatsapp-icon";

/** Flat delivery fee, ₼ — any address in Baku */
const DELIVERY_FEE = 20;

const todayISO = () => isoOf(new Date());

/** Default pickup date — TODAY, unless local time is already past
    the default noon pickup slot, in which case tomorrow (the
    server rejects past pickup times, so the default must always
    be bookable). */
const defaultPickupISO = () => {
  const d = new Date();
  if (d.getHours() >= 12) d.setDate(d.getDate() + 1);
  return isoOf(d);
};

const isoOf = (d: Date) => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

function formatRentDate(iso: string): string {
  // Manual DD.MM.YYYY — stable across environments (no ICU-locale
  // fallbacks like "2026 M08 31") and the conventional Baku format.
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

/* ---------------- Panel (remounts per car via key) ---------------- */
function RentPanel({ car, close }: { car: FleetCar; close: () => void }) {
  const { t, lang } = useLang();

  const [days, setDays] = useState(3);
  const [date, setDate] = useState<string>(defaultPickupISO());
  const [delivery, setDelivery] = useState(false);
  const [shot, setShot] = useState(0);

  /* site reservation flow state */
  const [via, setVia] = useState<"wa" | "site">("wa");
  const [me, setMe] = useState<{ name: string; surname: string; phone: string; promoCode: string } | null>(null);
  const [name, setName] = useState("");
  const [website,setWebsite]=useState("");
  const [surname, setSurname] = useState("");
  const [phone, setPhone] = useState("");
  const [hour, setHour] = useState("12");
  const [promoCode, setPromoCode] = useState("");
  const [discountCode, setDiscountCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ code: string; total: number } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    apiFetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (d.user) {
          setMe(d.user);
          setName(d.user.name);
          setSurname(d.user.surname);
          setPhone(d.user.phone);
        }
      })
      .catch(() => {});
  }, []);

  const gallery = car.images.slice(0, 4);
  const mainImg = gallery[Math.min(shot, gallery.length - 1)] ?? car.images[0];

  // Body scroll lock + Escape key (external-system sync only)
  useEffect(() => {
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [close]);

  const subtotal = car.daily * days;
  const total = subtotal + (delivery ? DELIVERY_FEE : 0);

  const message = useMemo(
    () =>
      t.wa.rentMessage({
        car: car.name,
        days,
        date: formatRentDate(date),
        delivery: delivery ? t.modal.deliveryMsg : "",
        total: formatPrice(total),
      }),
    [t, car, days, date, delivery, total]
  );

  const href = waHref(message);

  /* ---- site reservation submit ---- */
  const submitSite = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          carId: car.id, website,
          date,
          hour: Number(hour),
          days,
          delivery,
          name: me ? undefined : name,
          surname: me ? undefined : surname,
          phone: me ? undefined : phone,
          promoCode: promoCode.trim() || undefined,
          discountCode: discountCode.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(t.apiErrors[data?.error] ?? t.apiErrors.reservation_failed);
        return;
      }
      setSuccess({ code: data.code, total: data.totalPrice });
    } catch {
      setError(t.apiErrors.reservation_failed);
    } finally {
      setSubmitting(false);
    }
  };

  const copyRzv = async () => {
    if (!success) return;
    try {
      await navigator.clipboard.writeText(success.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* ignore */ }
  };

  /* ---- success screen replaces the form body ---- */
  if (success) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25, ease: "linear" }}
        className="fixed inset-0 z-[70] flex items-end justify-center bg-obsidian/90 sm:items-center"
        onClick={close}
        role="dialog"
        aria-modal="true"
        aria-label={t.siteResv.successTitle}
      >
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.35, ease: EASE }}
          onClick={(e) => e.stopPropagation()}
          className="w-full border border-tickup bg-charcoal sm:max-w-[480px]"
        >
          <div className="border-b border-steel p-6">
            <p className="label-mono">{t.modal.title}</p>
            <h3 className="mt-2 font-display text-4xl leading-[0.95] text-tickup">
              {t.siteResv.successTitle}
            </h3>
          </div>
          <div className="p-6">
            <p className="font-sans text-[13px] leading-relaxed text-ash">
              {t.siteResv.successBody}
            </p>
            <p className="label-mono mt-6">{t.siteResv.successCode}</p>
            <button
              type="button"
              onClick={copyRzv}
              dir="ltr"
              className="mt-2 flex w-full items-center justify-between border border-paper bg-obsidian px-5 py-4 transition-colors duration-200 hover:bg-gunmetal"
              style={{ transitionTimingFunction: "linear" }}
            >
              <span className="font-mono text-2xl tracking-[0.14em] text-paper">{success.code}</span>
              {copied ? (
                <Check className="h-5 w-5 text-tickup" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Copy className="h-5 w-5 text-fog" strokeWidth={1.5} aria-hidden="true" />
              )}
            </button>
            <p className="mt-4 font-mono text-[12px] tracking-[0.06em] text-fog" dir="ltr">
              {car.name} · {days} {t.modal.daysUnit} ·{" "}
              <span className="whitespace-nowrap">{formatPrice(success.total)} ₼</span>
            </p>
            <button
              type="button"
              onClick={close}
              className="mt-6 flex h-14 w-full items-center justify-center bg-paper font-head text-[12px] font-bold uppercase tracking-[0.24em] text-obsidian transition-colors duration-200 hover:bg-white"
              style={{ transitionTimingFunction: "linear" }}
            >
              {t.siteResv.ok}
            </button>
          </div>
        </motion.div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, ease: "linear" }}
      className="fixed inset-0 z-[70] flex items-end justify-center bg-obsidian/90 sm:items-center"
      onClick={close}
      role="dialog"
      aria-modal="true"
      aria-label={t.modal.title}
    >
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 24 }}
        transition={{ duration: 0.35, ease: EASE }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full flex-col overflow-y-auto border border-steel bg-charcoal sm:max-w-[580px]"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-steel p-5 lg:p-6">
          <div>
            <p className="label-mono">{t.modal.title}</p>
            <h3 className="mt-2 font-head text-xl font-black uppercase leading-tight tracking-[0.04em] text-paper">
              {car.name}
            </h3>
            <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.16em] text-fog" dir="ltr">
              {t.fleet.classes[car.category]} — <span className="whitespace-nowrap">{formatPrice(car.daily)} ₼</span> {t.fleet.perDay}
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label={t.modal.close}
            className="flex h-10 w-10 shrink-0 items-center justify-center border border-steel text-ash transition-colors duration-200 hover:border-fog hover:text-paper"
            style={{ transitionTimingFunction: "linear" }}
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* Gallery */}
        <div className="border-b border-steel p-5 lg:px-6">
          <div className="relative aspect-[16/9] border border-gunmetal">
            <Image
              key={mainImg}
              src={mainImg}
              alt={t.fleet.imgAlt(car.name)}
              fill
              sizes="(max-width: 640px) 100vw, 532px"
              className="object-cover"
            />
            {gallery.length > 1 && (
              <div className="absolute bottom-2 end-2 flex gap-1.5">
                {gallery.map((g, i) => (
                  <button
                    key={g}
                    type="button"
                    aria-label={`Photo ${i + 1}`}
                    onClick={() => setShot(i)}
                    className={`h-1.5 w-6 transition-colors duration-200 ${
                      i === shot ? "bg-paper" : "bg-steel hover:bg-fog"
                    }`}
                    style={{ transitionTimingFunction: "linear" }}
                  />
                ))}
              </div>
            )}
          </div>
          {gallery.length > 1 && (
            <div className="mt-2 grid grid-cols-4 gap-2">
              {gallery.map((g, i) => (
                <button
                  key={g}
                  type="button"
                  aria-label={`Photo ${i + 1}`}
                  onClick={() => setShot(i)}
                  className={`relative aspect-[16/10] border transition-colors duration-200 ${
                    i === shot ? "border-paper" : "border-gunmetal hover:border-steel"
                  }`}
                  style={{ transitionTimingFunction: "linear" }}
                >
                  <Image src={g} alt="" fill sizes="120px" className="object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="p-5 lg:p-6">
          {/* Duration stepper */}
          <p className="label-mono">{t.modal.duration}</p>
          <div className="mt-3 flex items-stretch border border-steel">
            <button
              type="button"
              aria-label={t.modal.decAria}
              onClick={() => setDays((d) => Math.max(1, d - 1))}
              disabled={days <= 1}
              className="flex h-14 w-14 items-center justify-center text-ash transition-colors duration-200 enabled:hover:bg-gunmetal enabled:hover:text-paper disabled:opacity-30"
              style={{ transitionTimingFunction: "linear" }}
            >
              <Minus className="h-4 w-4" strokeWidth={1.5} />
            </button>
            <div className="flex flex-1 flex-col items-center justify-center border-x border-steel bg-obsidian py-2">
              <span className="font-mono text-3xl leading-none text-paper">{days}</span>
              <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.24em] text-fog">
                {t.modal.daysUnit}
              </span>
            </div>
            <button
              type="button"
              aria-label={t.modal.incAria}
              onClick={() => setDays((d) => Math.min(30, d + 1))}
              disabled={days >= 30}
              className="flex h-14 w-14 items-center justify-center text-ash transition-colors duration-200 enabled:hover:bg-gunmetal enabled:hover:text-paper disabled:opacity-30"
              style={{ transitionTimingFunction: "linear" }}
            >
              <Plus className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>

          {/* Quick day chips */}
          <div className="mt-3 flex flex-wrap gap-2">
            {t.modal.quick.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setDays(q)}
                className={`h-9 border px-4 font-mono text-[11px] tracking-[0.1em] transition-colors duration-200 ${
                  days === q
                    ? "border-paper bg-paper text-obsidian"
                    : "border-gunmetal text-fog hover:border-steel hover:text-paper"
                }`}
                style={{ transitionTimingFunction: "linear" }}
              >
                {q} {t.modal.daysUnit}
              </button>
            ))}
          </div>

          {/* Start date */}
          <div className="mt-6">
            <label htmlFor="rent-start-date" className="label-mono">
              {t.modal.date}
            </label>
            <input
              id="rent-start-date"
              type="date"
              value={date}
              min={todayISO()}
              onChange={(e) => setDate(e.target.value)}
              dir="ltr"
              className="mt-2 h-12 w-full border border-steel bg-obsidian px-4 font-mono text-sm tracking-[0.06em] text-paper outline-none transition-colors duration-200 focus-visible:border-fog"
              style={{ transitionTimingFunction: "linear" }}
            />
          </div>

          {/* Delivery toggle */}
          <div className="mt-6">
            <p className="label-mono">{t.modal.deliveryTitle}</p>
            <button
              type="button"
              role="switch"
              aria-checked={delivery}
              onClick={() => setDelivery((v) => !v)}
              className={`mt-2 flex w-full items-center gap-4 border p-4 text-start transition-colors duration-200 ${
                delivery
                  ? "border-tickup bg-gunmetal text-paper"
                  : "border-steel bg-obsidian text-ash hover:border-fog hover:text-paper"
              }`}
              style={{ transitionTimingFunction: "linear" }}
            >
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center border transition-colors duration-200 ${
                  delivery ? "border-tickup bg-tickup text-obsidian" : "border-steel text-fog"
                }`}
                style={{ transitionTimingFunction: "linear" }}
              >
                {delivery ? (
                  <Check className="h-5 w-5" strokeWidth={2} />
                ) : (
                  <Truck className="h-5 w-5" strokeWidth={1.5} />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-head text-[13px] font-bold uppercase tracking-[0.12em]">
                  {t.modal.deliveryLabel}
                </span>
              </span>
              <span
                aria-hidden="true"
                className={`flex h-6 w-11 shrink-0 items-center border transition-colors duration-200 ${
                  delivery ? "border-tickup bg-tickup" : "border-steel bg-obsidian"
                }`}
                style={{ transitionTimingFunction: "linear" }}
              >
                <motion.span
                  animate={{ x: delivery ? 20 : 2 }}
                  transition={{ duration: 0.18, ease: "linear" }}
                  className={`h-4 w-4 ${delivery ? "bg-obsidian" : "bg-fog"}`}
                />
              </span>
            </button>

            {/* Delivery notice — visible ONLY while the option is on */}
            <AnimatePresence initial={false}>
              {delivery && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.25, ease: EASE }}
                  className="overflow-hidden"
                >
                  <p className="mt-2 border-s-2 border-tickup bg-gunmetal px-4 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-tickup">
                    {t.modal.deliveryNotice}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Total — the price column is shrink-0 + nowrap so 4-5 digit
              totals ("1 050", "59 990") always stay on ONE line side by
              side; the left calc/note column shrinks instead (min-w-0) */}
          <div className="mt-6 flex items-end justify-between gap-4 border border-steel bg-obsidian p-5">
            <div className="min-w-0">
              <p className="label-mono">{t.modal.total}</p>
              <p className="mt-2 font-mono text-[12px] tracking-[0.06em] text-fog" dir="ltr">
                {t.modal.calc(formatPrice(car.daily), days)}
              </p>
              {delivery && (
                <p className="mt-1 font-mono text-[12px] tracking-[0.06em] text-tickup" dir="ltr">
                  {t.modal.deliveryRow(formatPrice(DELIVERY_FEE))}
                </p>
              )}
              <p className="mt-2 font-mono text-[9px] uppercase leading-relaxed tracking-[0.18em] text-fog">
                {t.modal.totalNote}
              </p>
            </div>
            <div className="shrink-0 text-end" dir="ltr">
              <p className="whitespace-nowrap font-mono text-4xl leading-none text-paper">
                {formatPrice(total)}
              </p>
              <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.24em] text-fog">
                ₼
              </p>
            </div>
          </div>

          {/* ===== Reservation method ===== */}
          <div className="mt-6">
            <p className="label-mono">{t.siteResv.method}</p>
            <div className="mt-2 grid grid-cols-2 gap-0 border border-steel">
              <button
                type="button"
                onClick={() => setVia("wa")}
                aria-pressed={via === "wa"}
                className={`flex h-12 items-center justify-center gap-2 font-head text-[11px] font-bold uppercase tracking-[0.16em] transition-colors duration-200 ${
                  via === "wa" ? "bg-wa text-obsidian" : "bg-obsidian text-fog hover:text-paper"
                }`}
                style={{ transitionTimingFunction: "linear" }}
              >
                <WhatsAppIcon className="h-4 w-4" />
                {t.siteResv.viaWhatsapp}
              </button>
              <button
                type="button"
                onClick={() => setVia("site")}
                aria-pressed={via === "site"}
                className={`h-12 border-s border-steel font-head text-[11px] font-bold uppercase tracking-[0.16em] transition-colors duration-200 ${
                  via === "site" ? "bg-paper text-obsidian" : "bg-obsidian text-fog hover:text-paper"
                }`}
                style={{ transitionTimingFunction: "linear" }}
              >
                {t.siteResv.viaSite}
              </button>
            </div>
          </div>

          {via === "wa" ? (
            <>
              {/* Message preview */}
              <div className="mt-4">
                <p className="label-mono">{t.modal.preview}</p>
                <pre className="mt-2 max-h-28 overflow-y-auto whitespace-pre-wrap border border-gunmetal bg-obsidian p-3 font-mono text-[10.5px] leading-relaxed tracking-[0.02em] text-ash">
                  {message}
                </pre>
              </div>

              {/* WhatsApp CTA — primary action, full-width, 64px tall */}
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 flex h-16 w-full items-center justify-center gap-3.5 bg-wa font-head text-[14px] font-bold uppercase tracking-[0.18em] text-obsidian transition-colors duration-200 hover:bg-wa-deep"
                style={{ transitionTimingFunction: "linear" }}
              >
                <WhatsAppIcon className="h-6 w-6" />
                {t.modal.send}
              </a>

              <div className="mt-4 flex items-center justify-center">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-fog">
                  {t.modal.orCall} —{" "}
                </span>
                <a
                  href={`tel:${PHONE_TEL}`}
                  dir="ltr"
                  className="ms-1 font-mono text-[11px] tracking-[0.08em] text-paper underline decoration-steel underline-offset-4 transition-colors duration-200 hover:decoration-paper"
                  style={{ transitionTimingFunction: "linear" }}
                >
                  {PHONE_DISPLAY}
                </a>
              </div>
            </>
          ) : (
            <>
              {/* site reservation flow */}
              <p className="mt-4 border-s-2 border-steel bg-obsidian px-4 py-3 font-sans text-[12px] leading-relaxed text-ash">
                {t.siteResv.siteHint}
              </p>

              {/* guest identity — logged-in users see their account
                  data auto-filled in locked fields (server also
                  ignores any client-sent values for them) */}
              <div className="mt-5">
                <p className="label-mono">{t.siteResv.yourInfo}</p>
                {me ? (
                  <div className="mt-2">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label className="block">
                        <span className="mb-1.5 block font-mono text-[9px] uppercase tracking-[0.2em] text-fog">{t.siteResv.name}</span>
                        <input value={me.name} readOnly dir="ltr" tabIndex={-1} aria-readonly="true" className="h-11 w-full cursor-not-allowed border border-steel bg-gunmetal px-3 font-mono text-[13px] text-paper opacity-80" />
                      </label>
                      <label className="block">
                        <span className="mb-1.5 block font-mono text-[9px] uppercase tracking-[0.2em] text-fog">{t.siteResv.surname}</span>
                        <input value={me.surname} readOnly dir="ltr" tabIndex={-1} aria-readonly="true" className="h-11 w-full cursor-not-allowed border border-steel bg-gunmetal px-3 font-mono text-[13px] text-paper opacity-80" />
                      </label>
                      <label className="block sm:col-span-2">
                        <span className="mb-1.5 block font-mono text-[9px] uppercase tracking-[0.2em] text-fog">{t.siteResv.phone}</span>
                        <input value={me.phone} readOnly dir="ltr" type="tel" tabIndex={-1} aria-readonly="true" className="h-11 w-full cursor-not-allowed border border-steel bg-gunmetal px-3 font-mono text-[13px] text-paper opacity-80" />
                      </label>
                    </div>
                    <p className="mt-2 flex items-center gap-2 border-s-2 border-tickup bg-gunmetal px-4 py-2.5 font-mono text-[9px] uppercase tracking-[0.18em] text-tickup">
                      <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                      {t.siteResv.autoFilled}
                    </p>
                  </div>
                ) : (
                  <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1.5 block font-mono text-[9px] uppercase tracking-[0.2em] text-fog">{t.siteResv.name}</span>
                      <input aria-hidden="true" tabIndex={-1} autoComplete="off" name="website" value={website} onChange={e=>setWebsite(e.target.value)} style={{position:"absolute",left:"-10000px"}}/>
            <input value={name} onChange={(e) => setName(e.target.value)} dir="ltr" autoComplete="given-name" className="h-11 w-full border border-steel bg-obsidian px-3 font-mono text-[13px] text-paper outline-none focus-visible:border-fog" />
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block font-mono text-[9px] uppercase tracking-[0.2em] text-fog">{t.siteResv.surname}</span>
                      <input value={surname} onChange={(e) => setSurname(e.target.value)} dir="ltr" autoComplete="family-name" className="h-11 w-full border border-steel bg-obsidian px-3 font-mono text-[13px] text-paper outline-none focus-visible:border-fog" />
                    </label>
                    <label className="block sm:col-span-2">
                      <span className="mb-1.5 block font-mono text-[9px] uppercase tracking-[0.2em] text-fog">{t.siteResv.phone}</span>
                      <input value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" type="tel" autoComplete="tel" placeholder="+994 50 000 00 00" className="h-11 w-full border border-steel bg-obsidian px-3 font-mono text-[13px] text-paper outline-none focus-visible:border-fog" />
                    </label>
                  </div>
                )}
              </div>

              {/* pickup hour */}
              <div className="mt-5">
                <label htmlFor="rent-hour" className="label-mono">
                  {t.siteResv.hour}
                </label>
                <select
                  id="rent-hour"
                  value={hour}
                  onChange={(e) => setHour(e.target.value)}
                  dir="ltr"
                  className="mt-2 h-11 w-full border border-steel bg-obsidian px-3 font-mono text-sm text-paper outline-none focus-visible:border-fog"
                >
                  {Array.from({ length: 24 }, (_, h) => (
                    <option key={h} value={String(h)}>
                      {String(h).padStart(2, "0")}:00
                    </option>
                  ))}
                </select>
              </div>

              {/* promo code */}
              <div className="mt-5">
                <label htmlFor="rent-promo" className="label-mono">
                  {t.siteResv.promoOptional}
                </label>
                <input
                  id="rent-promo"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  dir="ltr"
                  placeholder="RD-XXXXXX"
                  className="mt-2 h-11 w-full border border-steel bg-obsidian px-3 font-mono text-[13px] tracking-[0.1em] text-paper outline-none focus-visible:border-fog"
                />
                <p className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-fog">
                  {t.siteResv.promoHint}
                </p>
              </div>

              {/* discount code (logged in only) */}
              <div className="mt-5">
                <label htmlFor="rent-discount" className="label-mono">
                  {t.siteResv.discountOptional}
                </label>
                {me ? (
                  <>
                    <input
                      id="rent-discount"
                      value={discountCode}
                      onChange={(e) => setDiscountCode(e.target.value.toUpperCase())}
                      dir="ltr"
                      placeholder="RDD-XXXXXXXX"
                      className="mt-2 h-11 w-full border border-steel bg-obsidian px-3 font-mono text-[13px] tracking-[0.1em] text-paper outline-none focus-visible:border-fog"
                    />
                    <p className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-fog">
                      {t.siteResv.discountHint}
                    </p>
                  </>
                ) : (
                  <p className="mt-2 border-s-2 border-gunmetal bg-obsidian px-4 py-3 font-mono text-[10px] uppercase tracking-[0.12em] text-fog">
                    {t.siteResv.loginHint}
                  </p>
                )}
              </div>

              {error && (
                <p role="alert" className="mt-4 border-s-2 border-tickdown bg-gunmetal px-4 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-tickdown">
                  {error}
                </p>
              )}

              {/* submit */}
              <button
                type="button"
                onClick={submitSite}
                disabled={submitting}
                className="mt-5 flex h-16 w-full items-center justify-center bg-paper font-head text-[13px] font-bold uppercase tracking-[0.18em] text-obsidian transition-colors duration-200 hover:bg-white disabled:opacity-50"
                style={{ transitionTimingFunction: "linear" }}
              >
                {submitting ? t.siteResv.submitting : t.siteResv.submit}
              </button>
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ---------------- Root modal — the store holds the full live car ---------------- */
export function RentModal() {
  const car = useRentStore((s) => s.car);
  const close = useRentStore((s) => s.close);

  return (
    <AnimatePresence>
      {car && <RentPanel key={car.id} car={car} close={close} />}
    </AnimatePresence>
  );
}
