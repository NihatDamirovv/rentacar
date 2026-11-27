"use client";
import { apiFetch } from "@/lib/api-client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Check, Copy, Gift, LogOut, Plus } from "lucide-react";
import { EASE } from "@/lib/motion";
import { useLang } from "@/lib/i18n";
import { SpinWheel, type WheelPrizeView } from "./spin-wheel";
import { Countdown } from "./countdown";
import { FreeCarModal, type FreeCodeView } from "./free-car-modal";
import { bakuDateTime } from "@/lib/dates";
import { localizeReason } from "@/lib/reasons";

/* ============================================================
   PROFILE APP — the customer dashboard:
   header (points + promo code) and four tabs:
   • ÇARX       — the server-authoritative spin wheel
   • MARKET     — points → reward codes
   • KODLARIM   — active codes w/ live countdown + history
   • REZERVLƏRİM — reservations w/ countdown + cancel reason.
     Rental extensions are admin-only: the customer asks (WhatsApp /
     phone) and the operator extends from the admin panel.
   ============================================================ */

interface Me {
  id: string; name: string; surname: string; phone: string;
  promoCode: string; points: number; lastSpinAt: string | null;
}
interface WheelState {
  enabled: boolean; periodHours: number;
  prizes: WheelPrizeView[];
  loggedIn: boolean; nextSpinAt: string | null; canSpin: boolean;
}
interface MarketItemView {
  id: string; title: string; description: string | null;
  pointsCost: number; rewardType: string; discountPercent: number | null;
  freeDays: number | null; image: string | null;
}
interface CodeView {
  id: string; code: string; source: string; rewardLabel: string;
  rewardType: string; freeCarSlug: string | null; freeDays: number | null;
  status: string; expiresAt: string; usedAt: string | null; createdAt: string;
}
interface ResvView {
  id: string; code: string; status: string; source: string;
  cancelReason: string | null;
  carName: string; carImage: string | null;
  pickupAt: string; returnAt: string; days: number;
  totalPrice: number | null; delivery: boolean;
}

type Tab = "wheel" | "market" | "codes" | "resv";

const STATUS_STYLE: Record<string, string> = {
  PENDING: "text-fog",
  ACTIVE: "text-tickup",
  COMPLETED: "text-ash",
  CANCELLED: "text-tickdown",
};

export function ProfileApp() {
  const { t } = useLang();
  const router = useRouter();

  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("wheel");
  const [copied, setCopied] = useState(false);

  /* free-car prize code currently being redeemed (KODLARIM →
     İSTİFADƏ ET opens the dedicated 0 ₼ reservation screen) */
  const [freeCode, setFreeCode] = useState<FreeCodeView | null>(null);

  /* wheel state */
  const [wheel, setWheel] = useState<WheelState | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [targetIndex, setTargetIndex] = useState<number | null>(null);
  const [spinResult, setSpinResult] = useState<{ won: boolean; label: string; code: string | null; expiresAt: string | null } | null>(null);
  const [spinError, setSpinError] = useState<string | null>(null);
  const [spinHistory, setSpinHistory] = useState<Array<{ id: string; prizeLabel: string; won: boolean; createdAt: string }> | null>(null);

  /* market */
  const [items, setItems] = useState<MarketItemView[] | null>(null);
  const [marketError, setMarketError] = useState(false);
  const [redeemBusy, setRedeemBusy] = useState<string | null>(null);
  const [redeemResult, setRedeemResult] = useState<{ code: string; rewardLabel: string; expiresAt: string } | null>(null);
  const [redeemError, setRedeemError] = useState<string | null>(null);

  /* codes */
  const [codes, setCodes] = useState<CodeView[] | null>(null);

  /* reservations */
  const [resvs, setResvs] = useState<ResvView[] | null>(null);

  const loadMe = useCallback(async () => {
    const res = await apiFetch("/api/auth/me");
    const data = await res.json();
    if (!data.user) {
      router.replace("/login");
      return;
    }
    setMe(data.user);
    setLoading(false);
  }, [router]);

  const loadWheel = useCallback(async () => {
    const res = await apiFetch("/api/wheel");
    setWheel(await res.json());
  }, []);

  useEffect(() => {
    loadMe();
    loadWheel();
  }, [loadMe, loadWheel]);

  /* deep-link ?tab=resv — navbar bell / top toast land here.
     window.location (not useSearchParams) keeps the page static. */
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("tab");
    if (q === "resv" || q === "codes" || q === "market") setTab(q);
  }, []);

  /* tab data loaders */
  const loadMarket = useCallback(() => {
    setMarketError(false);
    apiFetch("/api/market")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((d) => setItems(Array.isArray(d?.items) ? d.items : []))
      .catch(() => {
        setItems([]);
        setMarketError(true);
      });
  }, []);
  useEffect(() => {
    if (tab === "market" && items == null) loadMarket();
    if (tab === "codes" && codes == null) {
      apiFetch("/api/me/codes").then((r) => r.json()).then((d) => setCodes(Array.isArray(d?.codes) ? d.codes : [])).catch(() => setCodes([]));
    }
    if (tab === "resv" && resvs == null) {
      apiFetch("/api/reservations").then((r) => r.json()).then((d) => setResvs(Array.isArray(d?.reservations) ? d.reservations : [])).catch(() => setResvs([]));
    }
    if (tab === "wheel" && spinHistory == null) {
      apiFetch("/api/wheel/history").then((r) => (r.ok ? r.json() : { spins: [] })).then((d) => setSpinHistory(Array.isArray(d?.spins) ? d.spins : [])).catch(() => setSpinHistory([]));
    }
  }, [tab, items, codes, resvs, spinHistory, loadMarket]);

  /* opening REZERVLƏRİM = the user SAW their reservation statuses
     → mark notification events seen (clears the navbar bell). Skips
     while the list is still loading so events aren't cleared too
     early. */
  const seenMarked = useRef(false);
  useEffect(() => {
    if (tab !== "resv" || seenMarked.current || resvs == null) return;
    seenMarked.current = true;
    apiFetch("/api/me/notifications", { method: "POST" })
      .then(() => window.dispatchEvent(new Event("rentacardost-notif-seen")))
      .catch(() => {});
  }, [tab, resvs]);

  /* ---- actions ---- */
  const doSpin = async () => {
    if (spinning) return;
    setSpinning(true);
    setSpinError(null);
    setSpinResult(null);
    setTargetIndex(null);
    try {
      const res = await apiFetch("/api/wheel/spin", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setSpinError(t.apiErrors[data?.error] ?? t.apiErrors.reservation_failed);
        setSpinning(false);
        return;
      }
      if(Array.isArray(data.prizes))setWheel(previous=>previous?{...previous,prizes:data.prizes}:previous);
      setTargetIndex(data.index);
      /* wait for the wheel animation (~4.3s) before revealing */
      setTimeout(() => {
        setSpinResult({ won: data.won, label: data.label, code: data.code, expiresAt: data.expiresAt });
        setSpinning(false);
        loadWheel();
        setSpinHistory(null);
        loadMe();
      }, 4500);
    } catch {
      setSpinError(t.apiErrors.reservation_failed);
      setSpinning(false);
    }
  };

  const doRedeem = async (item: MarketItemView) => {
    if (redeemBusy) return;
    setRedeemBusy(item.id);
    setRedeemError(null);
    setRedeemResult(null);
    try {
      const res = await apiFetch("/api/market/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId: item.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRedeemError(t.apiErrors[data?.error] ?? t.apiErrors.reservation_failed);
        return;
      }
      setRedeemResult(data);
      loadMe();
      setCodes(null);
    } finally {
      setRedeemBusy(null);
    }
  };

  const logout = async () => {
    await apiFetch("/api/auth/logout", { method: "POST" });
    router.push("/");
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-obsidian">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-fog">...</p>
      </main>
    );
  }

  const tabs: Array<{ key: Tab; label: string }> = [
    { key: "wheel", label: t.profile.tabWheel },
    { key: "market", label: t.profile.tabMarket },
    { key: "codes", label: t.profile.tabCodes },
    { key: "resv", label: t.profile.tabResv },
  ];

  return (
    <main className="min-h-screen bg-obsidian px-5 pb-24 pt-28 sm:px-8 lg:px-16">
      <div className="mx-auto max-w-[1100px]">
        {/* ---- header ---- */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="border border-steel bg-charcoal"
        >
          <div className="flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:justify-between lg:p-8">
            <div>
              <p className="label-mono">RentacarDost RENT A CAR</p>
              <h1 className="mt-3 font-display text-4xl leading-[0.95] tracking-[0.01em] text-paper sm:text-5xl">
                {t.profile.title}
              </h1>
              <p className="mt-2 font-mono text-[12px] uppercase tracking-[0.14em] text-fog" dir="ltr">
                {me?.name} {me?.surname}
              </p>
            </div>
            <div className="flex flex-col items-stretch gap-4 sm:items-end">
              <div className="flex items-baseline gap-3" dir="ltr">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-fog">
                  {t.profile.pointsLabel}
                </span>
                <span className="font-display text-5xl leading-none text-paper">
                  {me?.points}
                </span>
              </div>
              <button
                type="button"
                onClick={() => me && copy(me.promoCode)}
                className="flex items-center justify-between gap-4 border border-steel bg-obsidian px-4 py-3 transition-colors duration-200 hover:border-fog"
                style={{ transitionTimingFunction: "linear" }}
                dir="ltr"
                title={t.profile.promoHint}
              >
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-fog">
                  {t.profile.promoLabel}
                </span>
                <span className="font-mono text-sm tracking-[0.12em] text-paper">
                  {me?.promoCode}
                </span>
                {copied ? (
                  <Check className="h-4 w-4 text-tickup" strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4 text-fog" strokeWidth={1.5} aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={logout}
                className="flex items-center justify-center gap-2 border border-steel px-4 py-3 font-mono text-[10px] uppercase tracking-[0.2em] text-fog transition-colors duration-200 hover:border-tickdown hover:text-tickdown"
                style={{ transitionTimingFunction: "linear" }}
              >
                <LogOut className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                {t.auth.logout}
              </button>
            </div>
          </div>
          <p className="border-t border-steel bg-obsidian px-6 py-3 font-sans text-[12px] leading-relaxed text-fog lg:px-8">
            {t.profile.promoHint}
          </p>
        </motion.div>

        {/* ---- prominent way back to the site fleet ---- */}
        <motion.a
          href="/#fleet"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE, delay: 0.08 }}
          className="group mt-6 flex h-16 items-center justify-between bg-paper px-6 font-head text-[13px] font-bold uppercase tracking-[0.2em] text-obsidian transition-colors duration-200 hover:bg-white"
          style={{ transitionTimingFunction: "linear" }}
        >
          {t.profile.backToFleet}
          <Plus className="h-5 w-5 rotate-45 transition-transform duration-200 group-hover:rotate-90" strokeWidth={2} aria-hidden="true" />
        </motion.a>

        {/* ---- tabs ---- */}
        <nav className="mt-8 flex flex-wrap border-b border-steel" aria-label="Profile sections">
          {tabs.map((tb) => (
            <button
              key={tb.key}
              type="button"
              aria-pressed={tab === tb.key}
              onClick={() => setTab(tb.key)}
              className={`relative -mb-px border-b-2 px-5 py-4 font-head text-[12px] font-bold uppercase tracking-[0.2em] transition-colors duration-200 ${
                tab === tb.key ? "border-paper text-paper" : "border-transparent text-fog hover:text-ash"
              }`}
              style={{ transitionTimingFunction: "linear" }}
            >
              {tb.label}
            </button>
          ))}
        </nav>

        {/* ---- WHEEL ---- */}
        {tab === "wheel" && (
          <section className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2">
            <div className="border border-steel bg-charcoal p-6 lg:p-8">
              <h2 className="font-display text-3xl leading-none text-paper">{t.wheel.title}</h2>
              <p className="mt-3 font-sans text-[13px] leading-relaxed text-ash">{t.wheel.sub}</p>

              <div className="mt-8">
                {!wheel ? (
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-fog">...</p>
                ) : !wheel.enabled ? (
                  <p className="border-s-2 border-steel bg-obsidian px-4 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-fog">
                    {t.wheel.disabled}
                  </p>
                ) : (
                  <>
                    <SpinWheel
                      prizes={wheel.prizes}
                      spinning={spinning}
                      targetIndex={targetIndex}
                      onSpin={doSpin}
                      disabled={!wheel.canSpin}
                      label={t.wheel.spin}
                    />
                    <div className="mt-5 text-center">
                      {wheel.canSpin ? (
                        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-tickup">
                          ● {t.wheel.spin}
                        </p>
                      ) : wheel.nextSpinAt ? (
                        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-fog">
                          {t.wheel.nextIn}{" "}
                          <Countdown to={wheel.nextSpinAt} className="text-paper" />
                        </p>
                      ) : null}
                    </div>
                    {spinError && (
                      <p role="alert" className="mt-4 border-s-2 border-tickdown bg-gunmetal px-4 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-tickdown">
                        {spinError}
                      </p>
                    )}
                  </>
                )}
              </div>

              {/* result reveal */}
              {spinResult && (
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, ease: EASE }}
                  className={`mt-8 border p-6 ${spinResult.won ? "border-tickup" : "border-steel"}`}
                >
                  <h3 className={`font-display text-3xl leading-none ${spinResult.won ? "text-tickup" : "text-paper"}`}>
                    {spinResult.won ? t.wheel.won : t.wheel.empty}
                  </h3>
                  {spinResult.won && spinResult.code && (
                    <>
                      <p className="label-mono mt-5">{t.wheel.yourCode}</p>
                      <button
                        type="button"
                        onClick={() => copy(spinResult.code!)}
                        className="mt-2 flex w-full items-center justify-between border border-paper bg-obsidian px-5 py-4 transition-colors duration-200 hover:bg-gunmetal"
                        style={{ transitionTimingFunction: "linear" }}
                        dir="ltr"
                      >
                        <span className="font-mono text-2xl tracking-[0.14em] text-paper">
                          {spinResult.code}
                        </span>
                        <Copy className="h-5 w-5 text-fog" strokeWidth={1.5} aria-hidden="true" />
                      </button>
                      <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-fog">
                        {t.wheel.validFor}{" "}
                        <Countdown to={spinResult.expiresAt!} className="text-paper" />
                      </p>
                    </>
                  )}
                  {spinResult.won && !spinResult.code && (
                    <p className="mt-3 font-sans text-[13px] text-ash">{spinResult.label}</p>
                  )}
                </motion.div>
              )}
            </div>

            {/* history */}
            <div className="border border-steel bg-charcoal">
              <div className="border-b border-steel p-6">
                <p className="label-mono">{t.wheel.history}</p>
              </div>
              <div className="max-h-[420px] overflow-y-auto">
                {spinHistory == null ? (
                  <p className="p-6 font-mono text-[11px] uppercase tracking-[0.2em] text-fog">...</p>
                ) : spinHistory.length === 0 ? (
                  <p className="p-6 font-sans text-[13px] text-fog">{t.wheel.noHistory}</p>
                ) : (
                  spinHistory.map((s) => (
                    <div key={s.id} className="flex items-center justify-between gap-4 border-b border-gunmetal px-6 py-3.5 last:border-b-0">
                      <span className={`font-mono text-[12px] tracking-[0.06em] ${s.won ? "text-paper" : "text-fog"}`}>
                        {s.prizeLabel}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-fog" dir="ltr">
                        {bakuDateTime(s.createdAt)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        )}

        {/* ---- MARKET ---- */}
        {tab === "market" && (
          <section className="mt-8">
            <div className="border border-steel bg-charcoal p-6 lg:p-8">
              <h2 className="font-display text-3xl leading-none text-paper">{t.market.title}</h2>
              <p className="mt-3 font-sans text-[13px] leading-relaxed text-ash">
                {t.market.sub} — <span className="font-mono text-paper" dir="ltr">{me?.points}</span>{" "}
                {t.profile.pointsLabel}
              </p>
            </div>

            {redeemResult && (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, ease: EASE }}
                className="mt-6 border border-tickup bg-charcoal p-6"
              >
                <h3 className="font-display text-3xl leading-none text-tickup">{t.market.redeemedTitle}</h3>
                <p className="mt-3 font-sans text-[13px] leading-relaxed text-ash">{t.market.redeemedBody}</p>
                <button
                  type="button"
                  onClick={() => copy(redeemResult.code)}
                  className="mt-4 flex w-full items-center justify-between border border-paper bg-obsidian px-5 py-4 transition-colors duration-200 hover:bg-gunmetal"
                  style={{ transitionTimingFunction: "linear" }}
                  dir="ltr"
                >
                  <span className="font-mono text-2xl tracking-[0.14em] text-paper">{redeemResult.code}</span>
                  <Copy className="h-5 w-5 text-fog" strokeWidth={1.5} aria-hidden="true" />
                </button>
                <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-fog">
                  {t.wheel.validFor}{" "}
                  <Countdown to={redeemResult.expiresAt} className="text-paper" />
                </p>
              </motion.div>
            )}

            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
              {items == null ? (
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-fog">...</p>
              ) : (
                items.map((item) => {
                  const affordable = (me?.points ?? 0) >= item.pointsCost;
                  return (
                    <div key={item.id} className="flex flex-col border border-steel bg-charcoal">
                      <div className="flex items-baseline justify-between border-b border-steel p-5">
                        <h3 className="font-head text-[15px] font-bold uppercase leading-tight tracking-[0.08em] text-paper">
                          {item.title}
                        </h3>
                        <span className="ms-4 shrink-0 font-mono text-[13px] tracking-[0.08em] text-tickup" dir="ltr">
                          {item.pointsCost} {t.market.cost}
                        </span>
                      </div>
                      {item.description && (
                        <p className="p-5 font-sans text-[12.5px] leading-relaxed text-ash">
                          {item.description}
                        </p>
                      )}
                      <div className="mt-auto p-5 pt-0">
                        <button
                          type="button"
                          onClick={() => doRedeem(item)}
                          disabled={!affordable || redeemBusy !== null}
                          className="flex h-12 w-full items-center justify-center gap-2 bg-paper font-head text-[11px] font-bold uppercase tracking-[0.2em] text-obsidian transition-colors duration-200 hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                          style={{ transitionTimingFunction: "linear" }}
                        >
                          {affordable ? t.market.redeem : `${t.market.notEnough} (${item.pointsCost})`}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            {redeemError && (
              <p role="alert" className="mt-6 border-s-2 border-tickdown bg-gunmetal px-4 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-tickdown">
                {redeemError}
              </p>
            )}
            {marketError && (
              <div className="mt-6 border border-tickdown bg-gunmetal p-5" role="alert">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-tickdown">{t.market.loadError}</p>
                <button
                  type="button"
                  onClick={() => { setItems(null); loadMarket(); }}
                  className="mt-4 h-10 w-full bg-paper font-head text-[11px] font-bold uppercase tracking-[0.2em] text-obsidian transition-colors duration-200 hover:bg-white"
                  style={{ transitionTimingFunction: "linear" }}
                >
                  {t.market.retry}
                </button>
              </div>
            )}
          </section>
        )}

        {/* ---- CODES ---- */}
        {tab === "codes" && (
          <section className="mt-8 border border-steel bg-charcoal">
            <div className="border-b border-steel p-6">
              <p className="label-mono">{t.codes.title}</p>
            </div>
            {codes == null ? (
              <p className="p-6 font-mono text-[11px] uppercase tracking-[0.2em] text-fog">...</p>
            ) : codes.length === 0 ? (
              <p className="p-6 font-sans text-[13px] text-fog">{t.codes.empty}</p>
            ) : (
              codes.map((c) => (
                <div key={c.id} className="border-b border-gunmetal p-5 last:border-b-0 sm:flex sm:items-center sm:justify-between sm:gap-6">
                  <div className="min-w-0">
                    <p className="font-mono text-lg tracking-[0.12em] text-paper" dir="ltr">
                      {c.code}
                    </p>
                    <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-fog">
                      {c.source === "WHEEL" ? t.codes.sourceWheel : t.codes.sourceMarket} — {c.rewardLabel}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center gap-4 sm:mt-0 sm:shrink-0">
                    {c.status === "ACTIVE" ? (
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-tickup">
                        {t.codes.statusActive} · {t.codes.expiresIn}{" "}
                        <Countdown to={c.expiresAt} className="text-paper" />
                      </span>
                    ) : (
                      <span className={`font-mono text-[10px] uppercase tracking-[0.14em] ${c.status === "USED" ? "text-ash" : "text-tickdown"}`}>
                        {c.status === "USED" ? t.codes.statusUsed : t.codes.statusExpired}
                        {c.usedAt ? ` · ${bakuDateTime(c.usedAt)}` : ""}
                      </span>
                    )}
                    {c.status === "ACTIVE" && (
                      <button
                        type="button"
                        onClick={() => copy(c.code)}
                        aria-label={t.profile.copy}
                        className="flex h-9 w-9 items-center justify-center border border-steel text-fog transition-colors duration-200 hover:border-fog hover:text-paper"
                        style={{ transitionTimingFunction: "linear" }}
                      >
                        <Copy className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                      </button>
                    )}
                    {c.status === "ACTIVE" && c.rewardType === "FREE_CAR" && c.freeCarSlug && (
                      <button
                        type="button"
                        onClick={() =>
                          setFreeCode({
                            id: c.id,
                            code: c.code,
                            rewardLabel: c.rewardLabel,
                            freeCarSlug: c.freeCarSlug,
                            freeDays: c.freeDays,
                            expiresAt: c.expiresAt,
                          })
                        }
                        className="flex h-9 items-center gap-2 bg-paper px-4 font-head text-[10px] font-bold uppercase tracking-[0.16em] text-obsidian transition-colors duration-200 hover:bg-white"
                        style={{ transitionTimingFunction: "linear" }}
                      >
                        <Gift className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                        {t.codes.use}
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </section>
        )}

        {/* ---- RESERVATIONS ---- */}
        {tab === "resv" && (
          <section className="mt-8 space-y-6">
            {resvs == null ? (
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-fog">...</p>
            ) : resvs.length === 0 ? (
              <div className="border border-steel bg-charcoal p-10 text-center">
                <p className="font-sans text-[13px] text-fog">{t.resv.none}</p>
                <Link
                  href="/#fleet"
                  className="mt-4 inline-flex h-12 items-center bg-paper px-6 font-head text-[11px] font-bold uppercase tracking-[0.2em] text-obsidian transition-colors duration-200 hover:bg-white"
                  style={{ transitionTimingFunction: "linear" }}
                >
                  {t.nav.fleet}
                </Link>
              </div>
            ) : (
              resvs.map((r) => {
                const overdue = r.status === "ACTIVE" && new Date(r.returnAt).getTime() < Date.now();
                const activeLeft = r.status === "ACTIVE";
                return (
                  <div key={r.id} className="border border-steel bg-charcoal">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-steel p-5">
                      <div className="flex items-center gap-4">
                        <span className={`font-mono text-[10px] uppercase tracking-[0.2em] ${STATUS_STYLE[r.status]}`}>
                          ● {t.resv[`status${r.status.charAt(0)}${r.status.slice(1).toLowerCase()}` as keyof typeof t.resv] as string}
                        </span>
                        <span className="font-mono text-[11px] tracking-[0.1em] text-fog" dir="ltr">
                          {t.resv.codeLabel}: {r.code}
                        </span>
                      </div>
                      {activeLeft && (
                        <span className={`font-mono text-[11px] uppercase tracking-[0.14em] ${overdue ? "text-tickdown" : "text-paper"}`}>
                          {overdue ? `⚠ ${t.resv.overdue}` : `${t.resv.timeLeft} `}
                          {!overdue && <Countdown to={r.returnAt} />}
                        </span>
                      )}
                    </div>
                    {/* admin's cancellation reason — the two standard
                        presets render in the customer's language; custom
                        free text shows exactly as the operator wrote it */}
                    {r.status === "CANCELLED" && r.cancelReason && (
                      <div className="border-b border-tickdown/30 bg-gunmetal/60 px-5 py-3">
                        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-tickdown">
                          {t.resv.cancelReason}
                        </p>
                        <p className="mt-1 font-sans text-[12.5px] leading-relaxed text-ash">
                          {localizeReason(
                            r.cancelReason,
                            t.notify.reason1,
                            t.notify.reason2,
                          )}
                        </p>
                      </div>
                    )}
                    <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-3">
                      <div>
                        <p className="label-mono">{t.resv.car}</p>
                        <p className="mt-1.5 font-head text-[14px] font-bold uppercase tracking-[0.06em] text-paper">
                          {r.carName}
                        </p>
                      </div>
                      <div>
                        <p className="label-mono">{t.resv.pickup}</p>
                        <p className="mt-1.5 font-mono text-[12px] text-paper" dir="ltr">
                          {bakuDateTime(r.pickupAt)}
                        </p>
                        <p className="mt-1 font-mono text-[11px] text-fog" dir="ltr">
                          {t.resv.return}: {bakuDateTime(r.returnAt)}
                        </p>
                      </div>
                      <div>
                        <p className="label-mono">{t.resv.total}</p>
                        <p className="mt-1.5 whitespace-nowrap font-mono text-[14px] text-paper" dir="ltr">
                          {r.totalPrice != null ? `${r.totalPrice.toLocaleString("en-US").replace(/,/g, " ")} ₼` : "—"}
                        </p>
                        <p className="mt-1 font-mono text-[11px] text-fog" dir="ltr">
                          {r.days} {t.resv.daysUnit}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </section>
        )}
      </div>

      {/* free-car prize code → dedicated 0 ₼ reservation screen */}
      {freeCode && (
        <FreeCarModal
          freeCode={freeCode}
          onClose={() => setFreeCode(null)}
          onUsed={() => {
            /* refresh both lists: the code flips to USED, a new
               PENDING reservation appears */
            setCodes(null);
            setResvs(null);
            seenMarked.current = true; /* resv reload must not re-mark */
          }}
        />
      )}
    </main>
  );
}
