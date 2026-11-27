"use client";
import { apiFetch } from "@/lib/api-client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, Gift, X } from "lucide-react";
import { EASE } from "@/lib/motion";
import { useLang } from "@/lib/i18n";
import type { FleetCar } from "@/lib/fleet-data";

/* ============================================================
   FREE-CAR PRIZE CODE REDEMPTION — opened from the profile
   KODLARIM tab ("İSTİFADƏ ET" on an active FREE_CAR code).

   A dedicated reservation screen for the WON car:
   • shows the exact car + prize the code carries
   • day 1 (or freeDays) is FREE — 0 ₼; extra days are priced at
     the normal daily rate (server recomputes identically)
   • identity comes from the session (read-only, anti-spoof)
   • NO WhatsApp mode here — site reservation only
   • single-use: the server consumes the code atomically
   ============================================================ */

const isoOf = (d: Date) => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const defaultPickupISO = () => {
  const d = new Date();
  if (d.getHours() >= 12) d.setDate(d.getDate() + 1);
  return isoOf(d);
};

const formatRentDate = (iso: string) => {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
};

export interface FreeCodeView {
  id: string;
  code: string;
  rewardLabel: string;
  freeCarSlug: string | null;
  freeDays: number | null;
  expiresAt: string;
}

export function FreeCarModal({
  freeCode,
  onClose,
  onUsed,
}: {
  freeCode: FreeCodeView;
  onClose: () => void;
  onUsed: () => void;
}) {
  const { t } = useLang();
  const [car, setCar] = useState<FleetCar | null>(null);
  const [date, setDate] = useState<string>(defaultPickupISO());
  const [hour, setHour] = useState("12");
  const [days, setDays] = useState(1);
  const [delivery, setDelivery] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ code: string; total: number } | null>(null);
  const [copied, setCopied] = useState(false);

  /* resolve the won car from the live catalog (the code knows the
     slug; the API object carries current name/price/image) */
  useEffect(() => {
    let alive = true;
    apiFetch("/api/cars")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!alive) return;
        const found = (d?.cars as FleetCar[] | undefined)?.find(
          (c) => c.id === freeCode.freeCarSlug,
        );
        if (!found) {
          setError("car_not_found");
          return;
        }
        setCar(found);
      })
      .catch(() => alive && setError("car_not_found"));
    return () => {
      alive = false;
    };
  }, [freeCode.freeCarSlug]);

  /* body scroll lock + Escape */
  useEffect(() => {
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, submitting]);

  const free = Math.max(0, freeCode.freeDays ?? 1);
  const price = useMemo(() => {
    if (!car) return 0;
    const paidDays = Math.max(0, days - free);
    return paidDays * car.daily + (delivery ? 20 : 0);
  }, [car, days, free, delivery]);

  const submit = async () => {
    if (submitting || !car) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          carId: car.id,
          date,
          hour: Number(hour),
          days,
          delivery,
          discountCode: freeCode.code,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(t.apiErrors[data?.error] ?? t.apiErrors.reservation_failed);
        return;
      }
      setSuccess({ code: data.code, total: data.totalPrice });
      onUsed();
    } catch {
      setError(t.apiErrors.reservation_failed);
    } finally {
      setSubmitting(false);
    }
  };

  const copyCode = async () => {
    if (!success) return;
    try {
      await navigator.clipboard.writeText(success.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked — code is visible anyway */
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25, ease: "linear" }}
        role="dialog"
        aria-modal="true"
        aria-label={t.freeCar.title}
        onClick={() => !submitting && !success && onClose()}
        className="fixed inset-0 z-[75] flex items-center justify-center overflow-y-auto bg-obsidian/90 p-4 backdrop-blur-sm"
        style={{ paddingTop: "max(1rem, env(safe-area-inset-top))", paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
      >
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.4, ease: EASE }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-[520px] border border-steel bg-charcoal shadow-[0_24px_60px_rgba(0,0,0,0.7)]"
        >
          {!success ? (
            <>
              {/* header */}
              <div className="flex items-start justify-between gap-4 border-b border-steel p-5">
                <div>
                  <p className="label-mono text-tickup!">{t.freeCar.tag}</p>
                  <h3 className="mt-1.5 font-display text-2xl leading-none text-paper">
                    {t.freeCar.title}
                  </h3>
                  <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.12em] text-fog" dir="ltr">
                    {freeCode.code} · {freeCode.rewardLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  aria-label={t.modal.close}
                  className="flex h-9 w-9 shrink-0 items-center justify-center border border-steel text-fog transition-colors duration-200 hover:text-paper disabled:opacity-40"
                  style={{ transitionTimingFunction: "linear" }}
                >
                  <X className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>

              {/* won car */}
              {car && (
                <div className="flex items-stretch border-b border-steel">
                  <div className="relative h-28 w-44 shrink-0 border-e border-steel">
                    <Image src={car.images[0]} alt={car.name} fill sizes="176px" className="object-cover" />
                  </div>
                  <div className="min-w-0 flex-1 p-5">
                    <p className="label-mono">{t.freeCar.prizeLabel}</p>
                    <p className="mt-1 font-head text-[16px] font-bold uppercase leading-tight tracking-[0.04em] text-paper">
                      {car.name}
                    </p>
                    <p className="mt-1.5 flex items-center gap-2 font-mono text-[12px] text-tickup">
                      <Gift className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      <span dir="ltr">{free} {t.freeCar.freeDays}</span>
                    </p>
                  </div>
                </div>
              )}

              {/* form */}
              <div className="space-y-5 p-5">
                {car ? (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="free-date" className="label-mono">
                          {t.freeCar.date}
                        </label>
                        <input
                          id="free-date"
                          type="date"
                          value={date}
                          min={defaultPickupISO()}
                          onChange={(e) => setDate(e.target.value)}
                          dir="ltr"
                          className="h-11 w-full border border-steel bg-obsidian px-3 font-mono text-[13px] text-paper outline-none focus-visible:border-fog"
                        />
                      </div>
                      <div>
                        <label htmlFor="free-hour" className="label-mono">
                          {t.freeCar.hour}
                        </label>
                        <select
                          id="free-hour"
                          value={hour}
                          onChange={(e) => setHour(e.target.value)}
                          className="h-11 w-full border border-steel bg-obsidian px-3 font-mono text-[13px] text-paper outline-none focus-visible:border-fog"
                        >
                          {Array.from({ length: 24 }, (_, h) => (
                            <option key={h} value={String(h)}>
                              {String(h).padStart(2, "0")}:00
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* days stepper */}
                    <div>
                      <span className="label-mono">{t.freeCar.days}</span>
                      <div className="flex items-stretch border border-steel">
                        <button
                          type="button"
                          onClick={() => setDays((d) => Math.max(1, d - 1))}
                          className="h-12 w-14 font-mono text-lg text-ash transition-colors duration-200 hover:bg-gunmetal hover:text-paper"
                        >
                          −
                        </button>
                        <div className="flex flex-1 items-center justify-center border-x border-steel bg-obsidian font-mono text-xl text-paper" dir="ltr">
                          {days}
                        </div>
                        <button
                          type="button"
                          onClick={() => setDays((d) => Math.min(30, d + 1))}
                          className="h-12 w-14 font-mono text-lg text-ash transition-colors duration-200 hover:bg-gunmetal hover:text-paper"
                        >
                          +
                        </button>
                      </div>
                      <p className="mt-2 font-sans text-[11.5px] leading-relaxed text-fog">
                        {t.freeCar.extraNote}
                      </p>
                    </div>

                    {/* delivery */}
                    <label className="flex cursor-pointer items-center justify-between border border-steel bg-obsidian p-4">
                      <span className="font-head text-[11px] font-bold uppercase tracking-[0.16em] text-ash">
                        {t.modal.deliveryLabel} (+20 ₼)
                      </span>
                      <input
                        type="checkbox"
                        checked={delivery}
                        onChange={(e) => setDelivery(e.target.checked)}
                        className="h-4 w-4 accent-white"
                      />
                    </label>

                    {/* price breakdown */}
                    <div className="border border-steel bg-obsidian p-4">
                      <div className="flex items-baseline justify-between gap-3 font-mono text-[12px]">
                        <span className="min-w-0 text-fog">
                          <span dir="ltr" className="text-tickup">{Math.min(free, days)}</span> × {t.freeCar.freeDays}
                        </span>
                        <span className="shrink-0 whitespace-nowrap text-tickup" dir="ltr">0 ₼</span>
                      </div>
                      {days > free && (
                        <div className="mt-2 flex items-baseline justify-between gap-3 font-mono text-[12px]">
                          <span className="min-w-0 text-fog">
                            {t.freeCar.extraDays} × <span dir="ltr">{days - free}</span>
                          </span>
                          <span className="shrink-0 whitespace-nowrap text-paper" dir="ltr">{(days - free) * car.daily} ₼</span>
                        </div>
                      )}
                      {delivery && (
                        <div className="mt-2 flex items-baseline justify-between gap-3 font-mono text-[12px]">
                          <span className="min-w-0 text-fog">{t.modal.deliveryLabel}</span>
                          <span className="shrink-0 whitespace-nowrap text-paper" dir="ltr">20 ₼</span>
                        </div>
                      )}
                      <div className="mt-3 flex items-baseline justify-between gap-3 border-t border-gunmetal pt-3">
                        <span className="min-w-0 font-head text-[12px] font-bold uppercase tracking-[0.16em] text-paper">
                          {t.freeCar.total}
                        </span>
                        <span className="shrink-0 whitespace-nowrap font-mono text-2xl text-tickup" dir="ltr">{price} ₼</span>
                      </div>
                    </div>

                    {error && (
                      <p role="alert" className="border-s-2 border-tickdown bg-gunmetal px-4 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-tickdown">
                        {error}
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={submit}
                      disabled={submitting}
                      className="flex w-full items-center justify-center gap-2 bg-paper py-4 font-head text-[12px] font-bold uppercase tracking-[0.24em] text-obsidian transition-colors duration-200 hover:bg-white disabled:opacity-40"
                      style={{ transitionTimingFunction: "linear" }}
                    >
                      {submitting ? t.freeCar.submitting : t.freeCar.submit}
                    </button>
                    <p className="font-sans text-[11.5px] leading-relaxed text-fog">
                      {t.freeCar.pendingNote}
                    </p>
                  </>
                ) : !error ? (
                  <p className="p-4 text-center font-mono text-[11px] uppercase tracking-[0.2em] text-fog">...</p>
                ) : (
                  <p role="alert" className="border-s-2 border-tickdown bg-gunmetal px-4 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-tickdown">
                    {t.apiErrors[error] ?? t.apiErrors.car_not_found}
                  </p>
                )}
              </div>
            </>
          ) : (
            /* ---------- success ---------- */
            <div className="p-6">
              <p className="label-mono text-tickup!">{t.freeCar.successTitle}</p>
              <p className="mt-2 font-sans text-[13px] leading-relaxed text-ash">
                {t.freeCar.pendingNote}
              </p>
              <button
                type="button"
                onClick={copyCode}
                className="mt-5 flex w-full items-center justify-between border border-paper bg-obsidian px-5 py-4 transition-colors duration-200 hover:bg-gunmetal"
                style={{ transitionTimingFunction: "linear" }}
                dir="ltr"
              >
                <span className="font-mono text-2xl tracking-[0.14em] text-paper">{success.code}</span>
                {copied ? <Check className="h-5 w-5 text-tickup" strokeWidth={1.5} /> : <Copy className="h-5 w-5 text-fog" strokeWidth={1.5} />}
              </button>
              <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-fog" dir="ltr">
                {t.freeCar.codeLabel} · {t.freeCar.total}: {success.total} ₼
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 flex h-12 w-full items-center justify-center bg-paper font-head text-[11px] font-bold uppercase tracking-[0.2em] text-obsidian transition-colors duration-200 hover:bg-white"
                style={{ transitionTimingFunction: "linear" }}
              >
                {t.siteResv.ok}
              </button>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
