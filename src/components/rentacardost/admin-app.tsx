"use client";
import { apiFetch } from "@/lib/api-client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EASE } from "@/lib/motion";
import { bakuDateTime } from "@/lib/dates";
import {
  loadSoundSettings,
  playReservationChime,
  playWheelWinFanfare,
  saveSoundSettings,
  unlockAdminAudio,
  type SoundSettings,
} from "@/lib/admin-sound";
import { CANCEL_PRESET_1, CANCEL_PRESET_2 } from "@/lib/reasons";
import {
  AdminInstallNotice,
  useAdminInstallCapture,
} from "@/components/rentacardost/admin-install";
import Image from "next/image";
import { WheelAdmin as WheelSection } from "./wheel-admin";

/* ============================================================
   ADMIN APP — the operator console. Single page, seven sections.
   Session: POST /api/rentplatform/login sets the httpOnly admin cookie;
   every section re-checks server-side (403 → back to the gate).
   ============================================================ */

import { SeoAdmin, AuditAdmin } from "./seo-admin";
import { VisitorsAdmin } from "./visitors-admin";

type Section = "visitors" | "seo" | "audit" | "resv" | "cars" | "users" | "wheel" | "codes" | "market" | "settings";

interface AdminCar {
  id: string; slug: string; name: string; make: string; model: string;
  category: string; tags: string[]; daily: number; weekly: number | null;
  monthly: number | null; status: string; seats: number; doors: number;
  transmission: string; ac: boolean; images: string[]; active: boolean;
  sortOrder: number;
}

interface AdminResv {
  id: string; code: string; userId: string | null; name: string; surname: string;
  phone: string; pickupAt: string; returnAt: string; days: number;
  delivery: boolean; totalPrice: number | null; promoCodeUsed: string | null;
  promoPointsAwarded: boolean; discountCode: string | null; status: string;
  source: string; notes: string | null; cancelReason: string | null;
  createdAt: string;
  carSlug: string; carName: string; carImage: string | null;
  extensions: Array<{ id: string; oldReturnAt: string; newReturnAt: string; days: number; priceAdded: number; byAdmin: boolean; createdAt: string }>;
}

/* ---------- tiny shared primitives ---------- */

const inputCls =
  "h-11 w-full border border-steel bg-obsidian px-3 font-mono text-[13px] tracking-[0.04em] text-paper outline-none transition-colors duration-200 focus-visible:border-fog";

function Label({ children }: { children: React.ReactNode }) {
  return <span className="mb-1.5 block font-mono text-[9px] uppercase tracking-[0.2em] text-fog">{children}</span>;
}

function Btn({
  children, onClick, kind = "paper", disabled, className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  kind?: "paper" | "ghost" | "danger";
  disabled?: boolean;
  className?: string;
}) {
  const base = "flex h-10 items-center justify-center gap-2 px-4 font-head text-[10px] font-bold uppercase tracking-[0.18em] transition-colors duration-200 disabled:opacity-40 disabled:cursor-not-allowed";
  const style =
    kind === "paper"
      ? "bg-paper text-obsidian hover:bg-white"
      : kind === "danger"
        ? "border border-tickdown text-tickdown hover:bg-gunmetal"
        : "border border-steel text-fog hover:text-paper hover:border-fog";
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={`${base} ${style} ${className}`} style={{ transitionTimingFunction: "linear" }}>
      {children}
    </button>
  );
}

/* ============================================================
   GATE — login
   ============================================================ */
function Gate({ onOk }: { onOk: () => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch("/api/rentplatform/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (!res.ok) {
        setError("İstifadəçi adı və ya parol yanlışdır.");
        return;
      }
      onOk();
    } catch {
      setError("Şəbəkə xətası — yenidən sınayın.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-obsidian px-5">
      <motion.form
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE }}
        onSubmit={submit}
        className="w-full max-w-[400px] border border-steel bg-charcoal"
      >
        <div className="flex items-center gap-4 border-b border-steel p-6">
          {/* the ADMIN app mark — own icon, distinct from the customer H */}
          <span className="relative block h-14 w-14 shrink-0 overflow-hidden border border-steel bg-obsidian">
            <Image unoptimized src="/admin-icon-192.png" alt="RentacarDost ADMIN" fill sizes="56px" className="object-cover" />
          </span>
          <div className="min-w-0">
            <p className="label-mono">RentacarDost RENT A CAR</p>
            <h1 className="mt-2 font-display text-4xl leading-none text-paper">ADMIN</h1>
          </div>
        </div>
        <div className="space-y-4 p-6">
          <label className="block">
            <Label>İSTİFADƏÇİ ADI</Label>
            <input value={username} onChange={(e) => setUsername(e.target.value)} className={inputCls} dir="ltr" autoComplete="username" required />
          </label>
          <label className="block">
            <Label>PAROL</Label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} dir="ltr" autoComplete="current-password" required />
          </label>
          {error && (
            <p role="alert" className="border-s-2 border-tickdown bg-gunmetal px-3 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-tickdown">
              {error}
            </p>
          )}
          <button type="submit" disabled={busy} className="flex h-12 w-full items-center justify-center bg-paper font-head text-[11px] font-bold uppercase tracking-[0.22em] text-obsidian transition-colors duration-200 hover:bg-white disabled:opacity-50" style={{ transitionTimingFunction: "linear" }}>
            {busy ? "..." : "DAXİL OL"}
          </button>
        </div>
      </motion.form>
    </main>
  );
}

/* ============================================================
   MAIN SHELL
   ============================================================ */
export function AdminApp() {
  /* capture beforeinstallprompt from the very first paint (login
     gate included) — the event usually fires long before the
     operator finishes logging in */
  useAdminInstallCapture();

  const [authed, setAuthed] = useState<boolean | null>(null);
  const [section, setSection] = useState<Section>("resv");
  const [stats, setStats] = useState<Record<string, number> | null>(null);
  /* notification badges for the section tabs — NOT totals, but
     "new since this browser last viewed the section". Clicking a
     tab re-stamps (clears) its badge; new arrivals grow it again. */
  const [badges, setBadges] = useState({ resv: 0, users: 0 });
  const sectionRef = useRef<Section>("resv");
  useEffect(() => {
    sectionRef.current = section;
  }, [section]);

  /* per-browser "viewed" stamps — same pattern as the sound
     settings (admin machines are independent operators). */
  const VIEWED: Record<"resv" | "users", string> = {
    resv: "rentacardost-admin-viewed-resv",
    users: "rentacardost-admin-viewed-users",
  };
  const stampOrInit = (key: string): string => {
    const now = new Date().toISOString();
    try {
      let v = window.localStorage.getItem(key);
      if (!v) {
        window.localStorage.setItem(key, now);
        v = now;
      }
      return v;
    } catch {
      return now; /* private mode → fresh baseline each session */
    }
  };
  const stampNow = (key: string) => {
    try {
      window.localStorage.setItem(key, new Date().toISOString());
    } catch {
      /* ignore */
    }
  };

  const checkAuth = useCallback(async () => {
    try {
      const p = new URLSearchParams({
        sinceResv: stampOrInit(VIEWED.resv),
        sinceUsers: stampOrInit(VIEWED.users),
      });
      const res = await apiFetch(`/api/rentplatform/stats?${p.toString()}`);
      setAuthed(res.ok);
      if (res.ok) {
        const d = await res.json();
        setStats(d);
        let nResv = d.newResv ?? 0;
        let nUsers = d.newUsers ?? 0;
        /* the operator is looking at an open section → its news
           are seen: re-stamp so the badge clears while viewing */
        if (sectionRef.current === "resv" && nResv > 0) {
          stampNow(VIEWED.resv);
          nResv = 0;
        }
        if (sectionRef.current === "users" && nUsers > 0) {
          stampNow(VIEWED.users);
          nUsers = 0;
        }
        setBadges({ resv: nResv, users: nUsers });
      }
    } catch {
      setAuthed(false);
    }
  }, []);

  useEffect(() => {
    /* initial auth probe (also baselines the badge stamps) —
       microtask → no sync setState in the effect body */
    Promise.resolve().then(() => checkAuth());
  }, [checkAuth]);

  const logout = async () => {
    await apiFetch("/api/rentplatform/logout", { method: "POST" });
    setAuthed(false);
  };

  /* ---- ACTIVITY POLL (20s): notification sounds + live counters.
     Baseline is captured on the first poll (no sound), then any
     increase plays the matching chime. "rentacardost-admin-activity" also
     tells the open section to refresh its list. ---- */
  const activitySeen = useRef(false);
  useEffect(() => {
    if (!authed) {
      activitySeen.current = false;
      return;
    }
    let alive = true;
    let since: string;
    try {
      since = window.localStorage.getItem("rentacardost-admin-activity-since") ?? "";
    } catch {
      since = "";
    }
    const poll = async () => {
      try {
        const res = await apiFetch(`/api/rentplatform/activity${since ? `?since=${encodeURIComponent(since)}` : ""}`);
        if (!res.ok) return;
        const d = await res.json() as {
          newReservations: number;
          newWheelWins: number;
          newUsers: number;
        };
        if (!alive) return;
        const now = new Date().toISOString();
        try {
          window.localStorage.setItem("rentacardost-admin-activity-since", now);
        } catch {
          /* ignore */
        }
        since = now;
        if (!activitySeen.current) {
          /* first poll after login → baseline only */
          activitySeen.current = true;
          return;
        }
        const sounds = loadSoundSettings();
        if (d.newReservations > 0 && sounds.reservation) playReservationChime();
        if (d.newWheelWins > 0 && sounds.wheelWin) playWheelWinFanfare();
        if (d.newReservations > 0 || d.newWheelWins > 0 || d.newUsers > 0) {
          /* let the open section reload its data (detail tells
             İSTİFADƏÇİLƏR whether the change concerns users) */
          window.dispatchEvent(
            new CustomEvent("rentacardost-admin-activity", {
              detail: {
                newReservations: d.newReservations,
                newWheelWins: d.newWheelWins,
                newUsers: d.newUsers,
              },
            })
          );
        }
        /* always refresh the counters — tab badges (new-since-viewed)
           and the top-bar stats stay live even when counts drop
           (other admin session, cancel, confirm…), not only when
           new events arrive */
        checkAuth();
      } catch {
        /* offline — retry on next tick */
      }
    };
    poll();
    const timer = window.setInterval(poll, 20_000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [authed, checkAuth]);

  if (authed === null) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-obsidian">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-fog">...</p>
      </main>
    );
  }

  if (!authed) return <Gate onOk={() => { setAuthed(true); checkAuth(); }} />;

  /* Tab badges — notification counters pinned to the labels, in the
     site's notification look (red square, mono digits). REZERVLƏR →
     pending reservations created since this browser last VIEWED the
     section; İSTİFADƏÇİLƏR → users registered since last view.
     Clicking the tab clears it; new arrivals grow it again; a badge
     never shows while its section is open. 0–99 as-is, above → 99+. */
  const badgeText = (n: number) => (n > 99 ? "99+" : String(n));

  const goSection = (key: Section) => {
    setSection(key);
    /* viewing a section = its news are seen → clear the badge */
    if (key === "resv" || key === "users") {
      stampNow(VIEWED[key]);
      setBadges((b) => ({ ...b, [key]: 0 }));
    }
  };

  const NAV: Array<{ key: Section; label: string; badge?: number }> = [
    { key: "resv", label: "REZERVLƏR", badge: badges.resv },
    { key: "cars", label: "MAŞINLAR" },
    { key: "users", label: "İSTİFADƏÇİLƏR", badge: badges.users },
    { key: "wheel", label: "ÇARX" },
    { key: "codes", label: "KODLAR" },
    { key: "market", label: "MARKET" },
    { key: "visitors", label: "ZİYARƏTÇİLƏR" },
    { key: "settings", label: "AYARLAR" },
  ];

  return (
    <main className="min-h-screen bg-obsidian px-4 pb-24 pt-6 sm:px-6 lg:px-10">
      {/* install notification — slides in from the top once the
          operator is in: adds RentacarDost ADMIN as a SEPARATE app on
          PC / iOS / Android home screens (own manifest + icon) */}
      <AdminInstallNotice />
      <div className="mx-auto max-w-[1500px]">
        {/* top bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border border-steel bg-charcoal p-5">
          <div className="flex items-center gap-4">
            <span className="relative hidden h-11 w-11 shrink-0 overflow-hidden border border-steel bg-obsidian sm:block">
              <Image unoptimized src="/admin-icon-192.png" alt="RentacarDost ADMIN" fill sizes="44px" className="object-cover" />
            </span>
            <div>
              <p className="label-mono">RentacarDost ADMIN</p>
              <h1 className="mt-2 font-display text-3xl leading-none text-paper sm:text-4xl">
                ADMIN PANEL
              </h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {stats && (
              <div className="flex flex-wrap gap-2 font-mono text-[10px] uppercase tracking-[0.14em]">
                <span className="border border-steel px-3 py-2 text-fog">Maşın <b className="ms-1 text-paper">{stats.cars}</b></span>
                <span className="border border-steel px-3 py-2 text-fog">Gözləyən <b className="ms-1 text-paper">{stats.pending}</b></span>
                <span className="border border-steel px-3 py-2 text-fog">Aktiv <b className="ms-1 text-tickup">{stats.active}</b></span>
                <span className="border border-steel px-3 py-2 text-fog">İstifadəçi <b className="ms-1 text-paper">{stats.users}</b></span>
                <span className="border border-steel px-3 py-2 text-fog">Aktiv kod <b className="ms-1 text-paper">{stats.activeCodes}</b></span>
              </div>
            )}
            <Btn kind="ghost" onClick={logout}>ÇIXIŞ</Btn>
          </div>
        </div>

        {/* nav */}
        <nav className="mt-6 flex flex-wrap border-b border-steel" aria-label="Admin sections">
          {NAV.map((n) => (
            <button
              key={n.key}
              type="button"
              aria-pressed={section === n.key}
              onClick={() => goSection(n.key)}
              className={`relative -mb-px inline-flex items-center gap-x-2 border-b-2 px-5 py-4 font-head text-[12px] font-bold uppercase tracking-[0.18em] transition-colors duration-200 ${
                section === n.key ? "border-paper text-paper" : "border-transparent text-fog hover:text-ash"
              }`}
              style={{ transitionTimingFunction: "linear" }}
            >
              {n.label}
              {typeof n.badge === "number" && n.badge > 0 && (
                <span
                  dir="ltr"
                  title={n.key === "resv" ? `Gözləyən rezerv: ${n.badge}` : `İstifadəçi: ${n.badge}`}
                  className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center bg-tickdown px-1.5 font-mono text-[10px] font-bold leading-none text-paper"
                >
                  {badgeText(n.badge)}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="mt-6">
          <div className="mb-6 flex gap-4"><Btn onClick={()=>setSection("seo")}>SEO</Btn><Btn onClick={()=>setSection("audit")}>AUDİT JURNALI</Btn></div>
          {section === "resv" && <ResvSection onChange={checkAuth} />}
          {section === "cars" && <CarsSection />}
          {section === "users" && <UsersSection />}
          {section === "wheel" && <WheelSection />}
          {section === "codes" && <CodesSection />}
          {section === "market" && <MarketSection />}
          {section === "settings" && <SettingsSection />}
          {section === "visitors" && <VisitorsAdmin />}
          {section === "seo" && <SeoAdmin />}
          {section === "audit" && <AuditAdmin />}
        </div>
      </div>
    </main>
  );
}

/* ============================================================
   SECTION: RESERVATIONS
   ============================================================ */
function ResvSection({ onChange }: { onChange: () => void }) {
  const [tab, setTab] = useState<"PENDING" | "ACTIVE" | "ARCHIVE">("PENDING");
  const [sort, setSort] = useState<"pickup_asc" | "return_asc" | "created_desc">("pickup_asc");
  const [q, setQ] = useState("");
  const [list, setList] = useState<AdminResv[] | null>(null);
  const [page,setPage]=useState(0);
  const [hasMore,setHasMore]=useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [extendFor, setExtendFor] = useState<AdminResv | null>(null);
  const [extDays, setExtDays] = useState(1);
  const [manualOpen, setManualOpen] = useState(false);
  /* cancel flow — reason dialog (presets + custom text) */
  const [cancelFor, setCancelFor] = useState<AdminResv | null>(null);
  const [cancelReason, setCancelReason] = useState<string>("preset1");
  const [customReason, setCustomReason] = useState("");

  const CANCEL_PRESETS: Array<{ key: string; text: string }> = [
    { key: "preset1", text: CANCEL_PRESET_1 },
    { key: "preset2", text: CANCEL_PRESET_2 },
    { key: "custom", text: "Öz səbəbinizi yazın:" },
  ];

  const resolveCancelReason = () =>
    cancelReason === "preset1"
      ? CANCEL_PRESETS[0].text
      : cancelReason === "preset2"
        ? CANCEL_PRESETS[1].text
        : customReason.trim() || null;

  const load = useCallback(async () => {
    const res = await apiFetch(`/api/rentplatform/reservations?status=${tab}&sort=${sort}&q=${encodeURIComponent(q)}&page=${page}`);
    if (res.ok) {
      const data = await res.json();
      setList(data.reservations);
      setHasMore(!!data.hasMore);
    } else setList([]);
  }, [tab, sort, q, page]);
  useEffect(()=>setPage(0),[tab,sort,q]);

  useEffect(() => {
    load();
  }, [load]);

  /* new reservation arrived (activity poll sound) → refresh the
     open list so the operator sees it without clicking */
  useEffect(() => {
    const onActivity = () => load();
    window.addEventListener("rentacardost-admin-activity", onActivity);
    return () => window.removeEventListener("rentacardost-admin-activity", onActivity);
  }, [load]);

  const act = async (id: string, action: string, days?: number, reason?: string) => {
    setBusyId(id + action);
    setActionError(null);
    try {
      const res = await apiFetch("/api/rentplatform/reservations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action, days, reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data?.error === "car_busy" ? "Bu tarixlərdə maşın məşğuddur." : data?.error === "not_pending" ? "Artıq təsdiqlənib." : data?.error === "not_active" ? "Rezerv aktiv deyil." : "Əməliyyat alınmadı.");
        return;
      }
      setExtendFor(null);
      setCancelFor(null);
      await load();
      onChange();
    } finally {
      setBusyId(null);
    }
  };

  const statusChip = (s: string) =>
    s === "PENDING" ? "text-fog" : s === "ACTIVE" ? "text-tickup" : s === "CANCELLED" ? "text-tickdown" : "text-ash";
  const statusText = (s: string) =>
    s === "PENDING" ? "GÖZLƏYİR" : s === "ACTIVE" ? "AKTİV" : s === "COMPLETED" ? "TAMAMLANDI" : "LƏĞV";

  return (
    <div>
      {/* controls */}
      <div className="mb-4 flex gap-3"><Btn disabled={page===0} onClick={()=>setPage(p=>p-1)}>Əvvəlki</Btn><span>{page+1}</span><Btn disabled={!hasMore} onClick={()=>setPage(p=>p+1)}>Növbəti</Btn></div>
      <div className="flex flex-wrap items-center gap-2 border border-steel bg-charcoal p-4">
        {(["PENDING", "ACTIVE", "ARCHIVE"] as const).map((tb) => (
          <button key={tb} type="button" onClick={() => setTab(tb)}
            className={`h-9 border px-4 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors duration-200 ${tab === tb ? "border-paper bg-paper text-obsidian" : "border-gunmetal text-fog hover:border-steel hover:text-paper"}`}
            style={{ transitionTimingFunction: "linear" }}>
            {tb === "PENDING" ? "GÖZLƏYƏNLƏR" : tb === "ACTIVE" ? "AKTİV REZERVLƏR" : "ARXİV"}
          </button>
        ))}
        <span className="mx-2 hidden h-6 w-px bg-steel sm:block" />
        <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="h-9 border border-gunmetal bg-obsidian px-3 font-mono text-[10px] uppercase tracking-[0.12em] text-paper outline-none">
          <option value="pickup_asc">GÖTÜRMƏ TARİXİ ↑</option>
          <option value="return_asc">QAYTARMA TARİXİ ↑</option>
          <option value="created_desc">ƏN YENİ ↓</option>
        </select>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ad / telefon / kod axtar..." className="h-9 min-w-[200px] flex-1 border border-gunmetal bg-obsidian px-3 font-mono text-[12px] text-paper outline-none focus-visible:border-fog" dir="ltr" />
        <Btn onClick={() => setManualOpen(true)}>+ MANUAL REZERV</Btn>
      </div>

      {actionError && (
        <p role="alert" className="mt-3 border-s-2 border-tickdown bg-gunmetal px-4 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-tickdown">{actionError}</p>
      )}

      {/* list */}
      {list == null ? (
        <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.2em] text-fog">...</p>
      ) : list.length === 0 ? (
        <div className="mt-4 border border-steel bg-charcoal p-10 text-center">
          <p className="font-mono text-[12px] uppercase tracking-[0.2em] text-fog">— 0 —</p>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {list.map((r) => (
            <div key={r.id} className="border border-steel bg-charcoal">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-steel px-5 py-3.5">
                <div className="flex flex-wrap items-center gap-4">
                  <span className={`font-mono text-[10px] uppercase tracking-[0.2em] ${statusChip(r.status)}`}>● {statusText(r.status)}</span>
                  <span className="font-mono text-[11px] tracking-[0.1em] text-fog" dir="ltr">{r.code}</span>
                  <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-fog">{r.source === "SITE" ? "SAYTDAN" : r.source === "WHATSAPP" ? "WHATSAPP" : "MANUAL"}</span>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-fog" dir="ltr">{bakuDateTime(r.createdAt)}</span>
              </div>

              <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-4">
                <div>
                  <Label>MÜŞTƏRİ</Label>
                  <p className="font-head text-[14px] font-bold uppercase tracking-[0.04em] text-paper">{r.name} {r.surname}</p>
                  <a href={`tel:${r.phone}`} dir="ltr" className="mt-1 inline-block font-mono text-[12px] text-fog underline decoration-steel underline-offset-4 hover:text-paper">{r.phone}</a>
                </div>
                <div>
                  <Label>MAŞIN</Label>
                  <p className="font-head text-[14px] font-bold uppercase tracking-[0.04em] text-paper">{r.carName}</p>
                  {r.delivery && <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-tickup">ÇATDIRILMA</p>}
                </div>
                <div>
                  <Label>GÖTÜRMƏ / QAYTARMA</Label>
                  <p className="font-mono text-[12px] text-paper" dir="ltr">{bakuDateTime(r.pickupAt)}</p>
                  <p className="font-mono text-[12px] text-ash" dir="ltr">{bakuDateTime(r.returnAt)} ({r.days} gün)</p>
                </div>
                <div>
                  <Label>CƏMİ</Label>
                  <p className="whitespace-nowrap font-mono text-[16px] text-paper" dir="ltr">{r.totalPrice != null ? `${r.totalPrice.toLocaleString("en-US").replace(/,/g, " ")} ₼` : "—"}</p>
                  {r.promoCodeUsed && (
                    <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-fog" dir="ltr">
                      PROMO: {r.promoCodeUsed} {r.promoPointsAwarded ? "✓ +10 xal" : ""}
                    </p>
                  )}
                  {r.discountCode && (
                    <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-fog" dir="ltr">KOD: {r.discountCode}</p>
                  )}
                </div>
              </div>

              {/* extensions trail */}
              {r.extensions.length > 0 && (
                <div className="border-t border-steel px-5 py-3">
                  <Label>UZATMALAR</Label>
                  {r.extensions.map((e) => (
                    <p key={e.id} className="font-mono text-[10.5px] text-ash" dir="ltr">
                      +{e.days} gün · {bakuDateOnly(e.oldReturnAt)} → {bakuDateOnly(e.newReturnAt)} · +{e.priceAdded} ₼ · {e.byAdmin ? "ADMIN" : "MÜŞTƏRİ"} · {bakuDateTime(e.createdAt)}
                    </p>
                  ))}
                </div>
              )}

              {/* cancellation reason — exactly what the customer sees */}
              {r.status === "CANCELLED" && (
                <div className="border-t border-tickdown/40 bg-gunmetal/50 px-5 py-3">
                  <Label>LƏĞV SƏBƏBİ</Label>
                  <p className="font-sans text-[12.5px] leading-relaxed text-ash">
                    {r.cancelReason ?? "—"}
                  </p>
                </div>
              )}

              {/* actions */}
              <div className="flex flex-wrap gap-3 border-t border-steel p-5">
                {r.status === "PENDING" && (
                  <>
                    <Btn onClick={() => act(r.id, "confirm")} disabled={busyId === r.id + "confirm"}>✓ TƏSDİQLƏ</Btn>
                    <Btn kind="danger" onClick={() => { setCancelFor(r); setCancelReason("preset1"); }} disabled={busyId === r.id + "cancel"}>LƏĞV ET</Btn>
                  </>
                )}
                {r.status === "ACTIVE" && (
                  <>
                    <Btn onClick={() => act(r.id, "complete")} disabled={busyId === r.id + "complete"}>TAMAMLA</Btn>
                    <Btn kind="ghost" onClick={() => { setExtendFor(r); setExtDays(1); }}>UZAT</Btn>
                    <Btn kind="danger" onClick={() => { setCancelFor(r); setCancelReason("preset1"); }} disabled={busyId === r.id + "cancel"}>LƏĞV ET</Btn>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* extend dialog */}
      <AnimatePresence>
        {extendFor && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[80] flex items-center justify-center bg-obsidian/90 p-5" onClick={() => setExtendFor(null)}>
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} transition={{ duration: 0.25, ease: EASE }} className="w-full max-w-[400px] border border-steel bg-charcoal" onClick={(e) => e.stopPropagation()}>
              <div className="border-b border-steel p-5">
                <p className="label-mono">UZATMA</p>
                <h3 className="mt-2 font-head text-base font-bold uppercase text-paper">{extendFor.carName} — {extendFor.code}</h3>
                <p className="mt-1 font-mono text-[11px] text-fog" dir="ltr">Qaytarma: {bakuDateTime(extendFor.returnAt)}</p>
              </div>
              <div className="p-5">
                <Label>NEÇƏ GÜN ƏLAVƏ?</Label>
                <div className="flex items-stretch border border-steel">
                  <button type="button" onClick={() => setExtDays((d) => Math.max(1, d - 1))} className="h-11 w-12 font-mono text-lg text-ash hover:bg-gunmetal hover:text-paper">−</button>
                  <div className="flex flex-1 items-center justify-center border-x border-steel bg-obsidian font-mono text-xl text-paper" dir="ltr">{extDays}</div>
                  <button type="button" onClick={() => setExtDays((d) => Math.min(90, d + 1))} className="h-11 w-12 font-mono text-lg text-ash hover:bg-gunmetal hover:text-paper">+</button>
                </div>
                <div className="mt-5 flex gap-3">
                  <Btn className="flex-1" onClick={() => act(extendFor.id, "extend", extDays)} disabled={busyId === extendFor.id + "extend"}>UZAT</Btn>
                  <Btn kind="ghost" className="flex-1" onClick={() => setExtendFor(null)}>LƏĞV</Btn>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* cancel reason dialog — the picked/written text is stored on
          the reservation and shown to the customer in their cabinet */}
      <AnimatePresence>
        {cancelFor && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[80] flex items-center justify-center bg-obsidian/90 p-5" onClick={() => setCancelFor(null)}>
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} transition={{ duration: 0.25, ease: EASE }} className="w-full max-w-[440px] border border-steel bg-charcoal" onClick={(e) => e.stopPropagation()}>
              <div className="border-b border-steel p-5">
                <p className="label-mono text-tickdown!">REZERVİN LƏĞVİ</p>
                <h3 className="mt-2 font-head text-base font-bold uppercase text-paper">{cancelFor.carName} — {cancelFor.code}</h3>
                <p className="mt-1 font-mono text-[11px] text-fog" dir="ltr">{cancelFor.name} {cancelFor.surname} · {cancelFor.phone}</p>
              </div>
              <div className="p-5">
                <Label>SƏBƏB SEÇİN (MÜŞTƏRİ GÖRƏCƏK)</Label>
                <div className="space-y-2.5">
                  {CANCEL_PRESETS.map((p) => (
                    <label key={p.key} className="flex cursor-pointer items-start gap-3 border border-gunmetal p-3.5 transition-colors duration-200 hover:border-steel">
                      <input
                        type="radio"
                        name="cancel-reason"
                        checked={cancelReason === p.key}
                        onChange={() => setCancelReason(p.key)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-white"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block font-sans text-[12.5px] leading-relaxed text-ash">{p.text}</span>
                        {p.key === "custom" && (
                          <textarea
                            value={customReason}
                            onChange={(e) => setCustomReason(e.target.value)}
                            onClick={() => setCancelReason("custom")}
                            placeholder="Səbəbi buraya yazın..."
                            rows={3}
                            maxLength={500}
                            className="mt-2 w-full border border-steel bg-obsidian p-2.5 font-sans text-[12.5px] text-paper outline-none focus-visible:border-fog"
                          />
                        )}
                      </span>
                    </label>
                  ))}
                </div>
                <p className="mt-3 font-mono text-[9px] uppercase tracking-[0.14em] text-fog">
                  Səbəbsiz də ləğv etmək olar — boş buraxın.
                </p>
                <div className="mt-5 flex gap-3">
                  <Btn
                    kind="danger"
                    className="flex-1"
                    onClick={() => act(cancelFor.id, "cancel", undefined, resolveCancelReason() ?? undefined)}
                    disabled={busyId === cancelFor.id + "cancel"}
                  >
                    LƏĞV ET
                  </Btn>
                  <Btn kind="ghost" className="flex-1" onClick={() => setCancelFor(null)}>GERİ</Btn>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {manualOpen && <ManualResvModal cars={null} onClose={() => setManualOpen(false)} onDone={() => { setManualOpen(false); load(); }} />}
    </div>
  );
}

/* manual reservation modal (fetches its own car list) */
function ManualResvModal({ cars, onClose, onDone }: { cars: AdminCar[] | null; onClose: () => void; onDone: () => void }) {
  const [list, setList] = useState<AdminCar[] | null>(cars);
  const [carId, setCarId] = useState("");
  const [name, setName] = useState("");
  const [surname, setSurname] = useState("");
  const [phone, setPhone] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [hour, setHour] = useState("12");
  const [days, setDays] = useState(3);
  const [source, setSource] = useState<"WHATSAPP" | "MANUAL">("WHATSAPP");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!list) {
      apiFetch("/api/rentplatform/cars").then((r) => r.json()).then((d) => setList(d.cars)).catch(() => setList([]));
    }
  }, [list]);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch("/api/rentplatform/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ carId, name, surname, phone, date, hour: Number(hour), days, source, notes }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error === "car_busy" ? "Bu tarixlərdə maşın məşğuddur." : data?.error === "invalid_date" ? "Tarix yanlışdır." : "Yaradılmadı — sahələri yoxlayın.");
        return;
      }
      onDone();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-[80] flex items-center justify-center bg-obsidian/90 p-5" onClick={onClose}>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: EASE }} className="max-h-[90vh] w-full max-w-[440px] overflow-y-auto border border-steel bg-charcoal" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-steel p-5">
          <p className="label-mono">MANUAL REZERV</p>
          <button type="button" onClick={onClose} className="h-8 w-8 border border-steel text-fog hover:text-paper">✕</button>
        </div>
        <div className="space-y-4 p-5">
          <label className="block">
            <Label>MAŞIN</Label>
            <select value={carId} onChange={(e) => setCarId(e.target.value)} className={inputCls}>
              <option value="">— seçin —</option>
              {(list ?? []).map((c) => (
                <option key={c.slug} value={c.slug}>{c.name}</option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><Label>AD</Label><input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} /></label>
            <label className="block"><Label>SOYAD</Label><input value={surname} onChange={(e) => setSurname(e.target.value)} className={inputCls} /></label>
          </div>
          <label className="block"><Label>TELEFON</Label><input value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} dir="ltr" placeholder="+994..." /></label>
          <div className="grid grid-cols-3 gap-3">
            <label className="block"><Label>TARİX</Label><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} dir="ltr" /></label>
            <label className="block"><Label>SAAT</Label><input type="number" min={0} max={23} value={hour} onChange={(e) => setHour(e.target.value)} className={inputCls} dir="ltr" /></label>
            <label className="block"><Label>GÜN</Label><input type="number" min={1} max={90} value={days} onChange={(e) => setDays(Number(e.target.value))} className={inputCls} dir="ltr" /></label>
          </div>
          <label className="block"><Label>MƏNBƏ</Label>
            <select value={source} onChange={(e) => setSource(e.target.value as "WHATSAPP" | "MANUAL")} className={inputCls}>
              <option value="WHATSAPP">WHATSAPP</option>
              <option value="MANUAL">MANUAL</option>
            </select>
          </label>
          <label className="block"><Label>QEYD</Label><input value={notes} onChange={(e) => setNotes(e.target.value)} className={inputCls} /></label>
          {error && <p role="alert" className="border-s-2 border-tickdown bg-gunmetal px-3 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-tickdown">{error}</p>}
          <Btn className="w-full" onClick={submit} disabled={busy || !carId}>{busy ? "..." : "YARAT"}</Btn>
        </div>
      </motion.div>
    </div>
  );
}

function bakuDateOnly(iso: string) {
  const t = new Date(iso).getTime() + 4 * 3600_000;
  const d = new Date(t);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getUTCDate())}.${pad(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`;
}

/* ============================================================
   SECTION: CARS — fleet manager (list / create / edit / toggle)
   ============================================================ */
function CarsSection() {
  const [list, setList] = useState<AdminCar[] | null>(null);
  const [editing, setEditing] = useState<AdminCar | null>(null);
  const [creating, setCreating] = useState(false);
  const [q, setQ] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await apiFetch("/api/rentplatform/cars");
    if (res.ok) {
      const data = await res.json();
      setList(data.cars);
    } else setList([]);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleStatus = async (car: AdminCar) => {
    setBusyId(car.id);
    try {
      await apiFetch("/api/rentplatform/cars", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: car.id, statusOnly: true, status: car.status === "available" ? "rented" : "available" }),
      });
      await load();
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (car: AdminCar) => {
    if (!confirm(`"${car.name}" silinsin?`)) return;
    setBusyId(car.id);
    try {
      await apiFetch(`/api/rentplatform/cars?id=${car.id}`, { method: "DELETE" });
      await load();
    } finally {
      setBusyId(null);
    }
  };

  const filtered = (list ?? []).filter(
    (c) => !q || c.name.toLowerCase().includes(q.toLowerCase()) || c.make.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 border border-steel bg-charcoal p-4">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Maşın axtar..." className="h-9 min-w-[200px] flex-1 border border-gunmetal bg-obsidian px-3 font-mono text-[12px] text-paper outline-none focus-visible:border-fog" dir="ltr" />
        <Btn onClick={() => setCreating(true)}>+ MAŞIN ƏLAVƏ ET</Btn>
      </div>

      {list == null ? (
        <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.2em] text-fog">...</p>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((c) => (
            <div key={c.id} className={`border bg-charcoal ${c.active ? "border-steel" : "border-gunmetal opacity-60"}`}>
              <div className="relative aspect-[16/9] border-b border-steel bg-obsidian">
                {c.images[0] ? (
                  <img src={c.images[0]} alt={c.name} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center font-mono text-[10px] uppercase tracking-[0.2em] text-fog">ŞƏKİL YOXDUR</div>
                )}
                <button
                  type="button"
                  onClick={() => toggleStatus(c)}
                  disabled={busyId === c.id}
                  className={`absolute end-0 top-0 border-b border-s border-e-0 border-steel px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] ${c.status === "available" ? "text-tickup" : "text-fog"}`}
                >
                  ● {c.status === "available" ? "BOŞDA" : "MÜŞTƏRİDƏ"}
                </button>
              </div>
              <div className="p-4">
                <p className="label-mono">{c.make} · {c.tags.join(" / ")}</p>
                <h3 className="mt-1 font-head text-[15px] font-bold uppercase tracking-[0.04em] text-paper">{c.name}</h3>
                <div className="mt-3 grid grid-cols-3 border border-gunmetal">
                  <div className="px-2 py-2 text-center">
                    <p className="font-mono text-[8px] uppercase tracking-[0.14em] text-fog">GÜNLÜK</p>
                    <p className="mt-0.5 whitespace-nowrap font-mono text-[13px] text-paper" dir="ltr">{c.daily} ₼</p>
                  </div>
                  <div className="border-s border-gunmetal px-2 py-2 text-center">
                    <p className="font-mono text-[8px] uppercase tracking-[0.14em] text-fog">HƏFTƏLİK</p>
                    <p className="mt-0.5 whitespace-nowrap font-mono text-[12px] text-ash" dir="ltr">{c.weekly ?? "—"}</p>
                  </div>
                  <div className="border-s border-gunmetal px-2 py-2 text-center">
                    <p className="font-mono text-[8px] uppercase tracking-[0.14em] text-fog">AYLIQ</p>
                    <p className="mt-0.5 whitespace-nowrap font-mono text-[12px] text-ash" dir="ltr">{c.monthly ?? "—"}</p>
                  </div>
                </div>
                <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.12em] text-fog" dir="ltr">
                  {c.seats} oturacaq · {c.doors} qapı · {c.transmission} · {c.ac ? "AC" : "—"} · {c.images.length} şəkil
                </p>
                <div className="mt-4 flex gap-2">
                  <Btn kind="ghost" className="flex-1" onClick={() => setEditing(c)}>REDAKTƏ</Btn>
                  <Btn kind="danger" onClick={() => remove(c)} disabled={busyId === c.id}>SİL</Btn>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {(creating || editing) && (
        <CarEditor
          car={editing}
          onClose={() => { setCreating(false); setEditing(null); }}
          onDone={() => { setCreating(false); setEditing(null); load(); }}
        />
      )}
    </div>
  );
}

/* ---------- car create / edit modal ---------- */
function CarEditor({ car, onClose, onDone }: { car: AdminCar | null; onClose: () => void; onDone: () => void }) {
  const CATS = ["SUV", "SEDAN", "LUX", "OFFROAD", "COUPE", "ECONOM"];
  const CAT_LABEL: Record<string, string> = { SUV: "SUV", SEDAN: "SEDAN", LUX: "LUX", OFFROAD: "OFFROAD", COUPE: "COUPE", ECONOM: "EKONOM" };

  const [name, setName] = useState(car?.name ?? "");
  const [make, setMake] = useState(car?.make ?? "");
  const [model, setModel] = useState(car?.model ?? "");
  const [category, setCategory] = useState(car?.category ?? "SUV");
  const [tags, setTags] = useState<string[]>(car?.tags ?? ["SUV"]);
  const [daily, setDaily] = useState(String(car?.daily ?? ""));
  const [weekly, setWeekly] = useState(car?.weekly != null ? String(car.weekly) : "");
  const [monthly, setMonthly] = useState(car?.monthly != null ? String(car.monthly) : "");
  const [seats, setSeats] = useState(String(car?.seats ?? 5));
  const [doors, setDoors] = useState(String(car?.doors ?? 4));
  const [transmission, setTransmission] = useState(car?.transmission ?? "AUTOMATIC");
  const [ac, setAc] = useState(car?.ac ?? true);
  const [status, setStatus] = useState(car?.status ?? "available");
  const [images, setImages] = useState<string[]>(car?.images ?? []);
  const [sortOrder, setSortOrder] = useState(String(car?.sortOrder ?? 500));
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const toggleTag = (tg: string) => {
    setTags((prev) => (prev.includes(tg) ? prev.filter((x) => x !== tg) : [...prev, tg]));
  };

  const upload = async (file: File) => {
    setUploading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await apiFetch("/api/rentplatform/upload", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) {
        setError("Şəkil yüklənmədi.");
        return;
      }
      setImages((prev) => [...prev, data.url]);
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const payload = {
        id: car?.id,
        name, make, model, category, tags, daily: Number(daily), weekly: weekly === "" ? null : Number(weekly), monthly: monthly === "" ? null : Number(monthly),
        seats: Number(seats), doors: Number(doors), transmission, ac, status, images, sortOrder: Number(sortOrder),
        active: true,
      };
      const res = await apiFetch("/api/rentplatform/cars", {
        method: car ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error === "name_required" ? "Ad tələb olunur." : data?.error === "price_required" ? "Günlük qiymət tələb olunur." : "Yadda saxlanılmadı.");
        return;
      }
      onDone();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-[80] flex items-center justify-center bg-obsidian/90 p-5" onClick={onClose}>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: EASE }} className="max-h-[90vh] w-full max-w-[560px] overflow-y-auto border border-steel bg-charcoal" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-steel p-5">
          <p className="label-mono">{car ? "MAŞINI REDAKTƏ ET" : "YENİ MAŞIN"}</p>
          <button type="button" onClick={onClose} className="h-8 w-8 border border-steel text-fog hover:text-paper">✕</button>
        </div>
        <div className="space-y-4 p-5">
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><Label>AD *</Label><input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} /></label>
            <label className="block"><Label>MARKA</Label><input value={make} onChange={(e) => setMake(e.target.value)} className={inputCls} /></label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><Label>MODEL</Label><input value={model} onChange={(e) => setModel(e.target.value)} className={inputCls} /></label>
            <label className="block"><Label>ƏSAS KATEQORİYA</Label>
              <select value={category} onChange={(e) => { setCategory(e.target.value); if (!tags.includes(e.target.value)) toggleTag(e.target.value); }} className={inputCls}>
                {CATS.map((c) => <option key={c} value={c}>{CAT_LABEL[c]}</option>)}
              </select>
            </label>
          </div>
          <div>
            <Label>KATEQORİYALAR (SAYTDAKI FILTRLƏR)</Label>
            <div className="flex flex-wrap gap-2">
              {CATS.map((c) => (
                <button key={c} type="button" onClick={() => toggleTag(c)}
                  className={`h-9 border px-3 font-mono text-[10px] uppercase tracking-[0.12em] transition-colors duration-200 ${tags.includes(c) ? "border-paper bg-paper text-obsidian" : "border-gunmetal text-fog hover:border-steel"}`}
                  style={{ transitionTimingFunction: "linear" }}>
                  {CAT_LABEL[c]}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <label className="block"><Label>GÜNLÜK ₼ *</Label><input type="number" min={0} value={daily} onChange={(e) => setDaily(e.target.value)} className={inputCls} dir="ltr" /></label>
            <label className="block"><Label>HƏFTƏLİK ₼</Label><input type="number" min={0} value={weekly} onChange={(e) => setWeekly(e.target.value)} className={inputCls} dir="ltr" /></label>
            <label className="block"><Label>AYLIQ ₼</Label><input type="number" min={0} value={monthly} onChange={(e) => setMonthly(e.target.value)} className={inputCls} dir="ltr" /></label>
          </div>
          <div className="grid grid-cols-4 gap-3">
            <label className="block"><Label>OTURACAQ</Label><input type="number" min={1} max={20} value={seats} onChange={(e) => setSeats(e.target.value)} className={inputCls} dir="ltr" /></label>
            <label className="block"><Label>QAPI</Label><input type="number" min={1} max={8} value={doors} onChange={(e) => setDoors(e.target.value)} className={inputCls} dir="ltr" /></label>
            <label className="block"><Label>SÜRÜTÜŞÜ</Label>
              <select value={transmission} onChange={(e) => setTransmission(e.target.value)} className={inputCls}>
                <option value="AUTOMATIC">AVTOMAT</option>
                <option value="MANUAL">MEXANİKİ</option>
              </select>
            </label>
            <label className="block"><Label>VEZİD</Label>
              <select value={ac ? "1" : "0"} onChange={(e) => setAc(e.target.value === "1")} className={inputCls}>
                <option value="1">VAR</option>
                <option value="0">YOXDUR</option>
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><Label>STATUS</Label>
              <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputCls}>
                <option value="available">BOŞDA</option>
                <option value="rented">MÜŞTƏRİDƏ</option>
              </select>
            </label>
            <label className="block"><Label>SIRA</Label><input type="number" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} className={inputCls} dir="ltr" /></label>
          </div>

          {/* images */}
          <div>
            <Label>ŞƏKİLLƏR</Label>
            <div className="flex flex-wrap gap-2">
              {images.map((img, i) => (
                <div key={img + i} className="relative h-16 w-24 border border-gunmetal">
                  <img src={img} alt="" className="h-full w-full object-cover" />
                  <button type="button" onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))} className="absolute end-0 top-0 bg-obsidian/85 px-1.5 py-0.5 font-mono text-[9px] text-tickdown">✕</button>
                </div>
              ))}
              <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}
                className="flex h-16 w-24 items-center justify-center border border-dashed border-steel font-mono text-[10px] text-fog hover:border-fog hover:text-paper disabled:opacity-50">
                {uploading ? "..." : "+ ŞƏKİL"}
              </button>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} />
            </div>
            <p className="mt-2 font-mono text-[9px] uppercase tracking-[0.12em] text-fog">JPG/PNG/WEBP — avtomatik sıxılır (max 8MB)</p>
          </div>

          {error && <p role="alert" className="border-s-2 border-tickdown bg-gunmetal px-3 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-tickdown">{error}</p>}
          <Btn className="w-full" onClick={submit} disabled={busy || uploading}>{busy ? "..." : "YADDA SAXLA"}</Btn>
        </div>
      </motion.div>
    </div>
  );
}

/* ============================================================
   SECTION: USERS
   ============================================================ */
interface AdminUserRow {
  id: string; name: string; surname: string; phone: string;
  promoCode: string; points: number; spins: number;
  lastSpinAt: string | null; createdAt: string;
}

function UsersSection() {
  const [list, setList] = useState<AdminUserRow[] | null>(null);
  const [q, setQ] = useState("");
  const [detail, setDetail] = useState<{ user: AdminUserRow & { createdAt: string }; spins: Array<{ id: string; prizeLabel: string; won: boolean; createdAt: string }>; codes: Array<{ id: string; code: string; source: string; rewardLabel: string; status: string; createdAt: string }>; ownReservations: Array<{ id: string; code: string; status: string; carName: string; pickupAt: string; returnAt: string; totalPrice: number | null }>; promoUsages: Array<{ id: string; code: string; status: string; carName: string; byName: string; byPhone: string; promoPointsAwarded: boolean; createdAt: string }> } | null>(null);

  const load = useCallback(async () => {
    const res = await apiFetch(`/api/rentplatform/users?q=${encodeURIComponent(q)}`);
    if (res.ok) {
      const data = await res.json();
      setList(data.users);
    } else setList([]);
  }, [q]);

  useEffect(() => {
    const id = setTimeout(load, 250);
    return () => clearTimeout(id);
  }, [load]);

  /* new customers registered (activity poll) → the open list
     refreshes itself so the operator sees them without clicking */
  useEffect(() => {
    const onActivity = (e: Event) => {
      const d = (e as CustomEvent).detail as
        | { newUsers?: number }
        | undefined;
      if (!d || (d.newUsers ?? 0) > 0) load();
    };
    window.addEventListener("rentacardost-admin-activity", onActivity);
    return () =>
      window.removeEventListener("rentacardost-admin-activity", onActivity);
  }, [load]);

  const openDetail = async (id: string) => {
    const res = await apiFetch(`/api/rentplatform/users?id=${id}`);
    if (res.ok) setDetail(await res.json());
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 border border-steel bg-charcoal p-4">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ad / telefon / promo kod axtar..." className="h-9 min-w-[220px] flex-1 border border-gunmetal bg-obsidian px-3 font-mono text-[12px] text-paper outline-none focus-visible:border-fog" dir="ltr" />
      </div>

      {list == null ? (
        <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.2em] text-fog">...</p>
      ) : (
        <div className="mt-4 border border-steel bg-charcoal">
          {list.map((u) => (
            <button key={u.id} type="button" onClick={() => openDetail(u.id)} className="flex w-full flex-wrap items-center justify-between gap-3 border-b border-gunmetal px-5 py-4 text-start transition-colors duration-200 last:border-b-0 hover:bg-gunmetal/40" style={{ transitionTimingFunction: "linear" }}>
              <div className="min-w-0">
                <p className="font-head text-[14px] font-bold uppercase tracking-[0.04em] text-paper">{u.name} {u.surname}</p>
                <p className="mt-0.5 font-mono text-[11px] text-fog" dir="ltr">{u.phone} · {u.promoCode}</p>
              </div>
              <div className="flex items-center gap-4 font-mono text-[11px]" dir="ltr">
                <span className="text-tickup">{u.points} xal</span>
                <span className="text-fog">{u.spins} fırlatma</span>
                <span className="text-fog">{bakuDateOnly(u.createdAt)}</span>
              </div>
            </button>
          ))}
          {list.length === 0 && <p className="p-8 text-center font-mono text-[12px] uppercase tracking-[0.2em] text-fog">— 0 —</p>}
        </div>
      )}

      {/* user detail drawer */}
      <AnimatePresence>
        {detail && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[80] flex items-center justify-center bg-obsidian/90 p-5" onClick={() => setDetail(null)}>
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} transition={{ duration: 0.25, ease: EASE }} className="max-h-[88vh] w-full max-w-[640px] overflow-y-auto border border-steel bg-charcoal" onClick={(e) => e.stopPropagation()}>
              <div className="sticky top-0 flex items-center justify-between border-b border-steel bg-charcoal p-5">
                <div>
                  <p className="label-mono">İSTİFADƏÇİ</p>
                  <h3 className="mt-1 font-head text-lg font-bold uppercase text-paper">{detail.user.name} {detail.user.surname}</h3>
                  <p className="mt-1 font-mono text-[11px] text-fog" dir="ltr">{detail.user.phone} · {detail.user.promoCode} · {detail.user.points} xal</p>
                </div>
                <button type="button" onClick={() => setDetail(null)} className="h-8 w-8 border border-steel text-fog hover:text-paper">✕</button>
              </div>

              <div className="space-y-6 p-5">
                <div>
                  <Label>ÇARX KEÇMİŞİ ({detail.spins.length})</Label>
                  {detail.spins.length === 0 ? <p className="font-mono text-[11px] text-fog">—</p> : detail.spins.map((s) => (
                    <p key={s.id} className="border-b border-gunmetal py-2 font-mono text-[11px] text-ash" dir="ltr">
                      {s.won ? "●" : "○"} {s.prizeLabel} · {bakuDateTime(s.createdAt)}
                    </p>
                  ))}
                </div>

                <div>
                  <Label>KODLARI ({detail.codes.length})</Label>
                  {detail.codes.length === 0 ? <p className="font-mono text-[11px] text-fog">—</p> : detail.codes.map((c) => (
                    <p key={c.id} className="border-b border-gunmetal py-2 font-mono text-[11px] text-ash" dir="ltr">
                      {c.code} · {c.rewardLabel} · {c.status} · {bakuDateOnly(c.createdAt)}
                    </p>
                  ))}
                </div>

                <div>
                  <Label>REZERVLƏRİ ({detail.ownReservations.length})</Label>
                  {detail.ownReservations.length === 0 ? <p className="font-mono text-[11px] text-fog">—</p> : detail.ownReservations.map((r) => (
                    <p key={r.id} className="border-b border-gunmetal py-2 font-mono text-[11px] text-ash" dir="ltr">
                      {r.code} · {r.carName} · {r.status} · {bakuDateOnly(r.pickupAt)} → {bakuDateOnly(r.returnAt)} · {r.totalPrice ?? "—"} ₼
                    </p>
                  ))}
                </div>

                <div>
                  <Label>PROMO KODUNDAN İSTİFADƏ EDƏNLƏR ({detail.promoUsages.length})</Label>
                  {detail.promoUsages.length === 0 ? <p className="font-mono text-[11px] text-fog">—</p> : detail.promoUsages.map((p) => (
                    <p key={p.id} className="border-b border-gunmetal py-2 font-mono text-[11px] text-ash" dir="ltr">
                      {p.byName} ({p.byPhone}) · {p.carName} · {p.status} · {p.promoPointsAwarded ? "+10 xal verilib" : "xal gözləyir"} · {bakuDateOnly(p.createdAt)}
                    </p>
                  ))}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ============================================================
   SECTION: WHEEL — config + prizes + spin history
   ============================================================ */
/* ============================================================
   SECTION: CODES — active / used / expired + verify
   ============================================================ */
function CodesSection() {
  const [tab, setTab] = useState<"active" | "used" | "expired">("active");
  const [list, setList] = useState<Array<{ id: string; code: string; owner: string; ownerPhone: string; source: string; rewardLabel: string; status: string; expiresAt: string; usedAt: string | null; createdAt: string }> | null>(null);
  const [verifyInput, setVerifyInput] = useState("");
  const [verifyResult, setVerifyResult] = useState<{ found: boolean; code?: { code: string; owner: string; ownerPhone: string; source: string; rewardLabel: string; status: string; expiresAt: string; usedAt: string | null; createdAt: string } } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await apiFetch(`/api/rentplatform/codes?tab=${tab}`);
    if (res.ok) {
      const data = await res.json();
      setList(data.codes);
    } else setList([]);
  }, [tab]);

  useEffect(() => {
    load();
  }, [load]);

  const verify = async () => {
    if (!verifyInput.trim()) return;
    setBusy(true);
    setVerifyResult(null);
    try {
      const res = await apiFetch(`/api/rentplatform/codes?verify=${encodeURIComponent(verifyInput.trim())}`);
      setVerifyResult(await res.json());
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* verify box */}
      <div className="border border-paper bg-charcoal p-5">
        <p className="label-mono">KODU YOXLA</p>
        <div className="mt-3 flex flex-wrap gap-3">
          <input
            value={verifyInput}
            onChange={(e) => setVerifyInput(e.target.value.toUpperCase())}
            onKeyDown={(e) => { if (e.key === "Enter") verify(); }}
            placeholder="RDD-XXXXXXXX"
            className="h-12 min-w-[220px] flex-1 border border-steel bg-obsidian px-4 font-mono text-lg tracking-[0.14em] text-paper outline-none focus-visible:border-fog"
            dir="ltr"
          />
          <Btn onClick={verify} disabled={busy} className="h-12">YOXLA</Btn>
        </div>

        {verifyResult && (
          <div className={`mt-4 border p-4 ${verifyResult.found ? "border-tickup" : "border-tickdown"}`}>
            {!verifyResult.found ? (
              <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-tickdown">KOD TAPILMADI</p>
            ) : (
              <div className="grid grid-cols-1 gap-2 font-mono text-[11px] text-ash sm:grid-cols-2" dir="ltr">
                <p><span className="text-fog">KOD:</span> <span className="text-paper">{verifyResult.code!.code}</span></p>
                <p><span className="text-fog">SAHİBİ:</span> <span className="text-paper">{verifyResult.code!.owner} ({verifyResult.code!.ownerPhone})</span></p>
                <p><span className="text-fog">MƏNBƏ:</span> {verifyResult.code!.source === "WHEEL" ? "ÇARX" : "MARKET"}</p>
                <p><span className="text-fog">MÜKAFAT:</span> <span className="text-paper">{verifyResult.code!.rewardLabel}</span></p>
                <p><span className="text-fog">STATUS:</span> <span className="text-paper">{verifyResult.code!.status}</span></p>
                <p><span className="text-fog">BİTƏCƏK:</span> {bakuDateTime(verifyResult.code!.expiresAt)}</p>
                {verifyResult.code!.usedAt && <p><span className="text-fog">İSTİFADƏ:</span> {bakuDateTime(verifyResult.code!.usedAt)}</p>}
                <p><span className="text-fog">YARADILIB:</span> {bakuDateTime(verifyResult.code!.createdAt)}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* tabs */}
      <div className="flex flex-wrap gap-2">
        {(["active", "used", "expired"] as const).map((tb) => (
          <button key={tb} type="button" onClick={() => setTab(tb)}
            className={`h-9 border px-4 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors duration-200 ${tab === tb ? "border-paper bg-paper text-obsidian" : "border-gunmetal text-fog hover:border-steel hover:text-paper"}`}
            style={{ transitionTimingFunction: "linear" }}>
            {tb === "active" ? "AKTİV KODLAR" : tb === "used" ? "İSTİFADƏ OLUNUB" : "VAXTI BITİB"}
          </button>
        ))}
      </div>

      <div className="border border-steel bg-charcoal">
        {list == null ? (
          <p className="p-5 font-mono text-[11px] text-fog">...</p>
        ) : list.length === 0 ? (
          <p className="p-8 text-center font-mono text-[12px] uppercase tracking-[0.2em] text-fog">— 0 —</p>
        ) : (
          list.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-gunmetal px-5 py-3.5 last:border-b-0">
              <span className="font-mono text-[13px] tracking-[0.1em] text-paper" dir="ltr">{c.code}</span>
              <span className="font-mono text-[11px] text-ash" dir="ltr">{c.owner} · {c.ownerPhone}</span>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-fog" dir="ltr">{c.source === "WHEEL" ? "ÇARX" : "MARKET"} · {c.rewardLabel}</span>
              <span className="font-mono text-[10px] text-fog" dir="ltr">
                {c.status === "ACTIVE" ? `bitir: ${bakuDateTime(c.expiresAt)}` : c.usedAt ? `istifadə: ${bakuDateTime(c.usedAt)}` : `bitdi: ${bakuDateTime(c.expiresAt)}`}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

/* ============================================================
   SECTION: MARKET — points shop CRUD
   ============================================================ */
interface AdminMarketItem {
  id: string; title: string; description: string | null; pointsCost: number;
  rewardType: string; discountPercent: number | null; freeCarSlug: string | null;
  freeDays: number | null; image: string | null; active: boolean; sortOrder: number;
}

function MarketSection() {
  const [list, setList] = useState<AdminMarketItem[] | null>(null);
  const [editing, setEditing] = useState<AdminMarketItem | null>(null);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await apiFetch("/api/rentplatform/market");
    if (res.ok) {
      const data = await res.json();
      setList(data.items);
    } else setList([]);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggle = async (item: AdminMarketItem) => {
    setBusyId(item.id);
    try {
      await apiFetch("/api/rentplatform/market", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, activeOnly: true, active: !item.active }),
      });
      await load();
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (item: AdminMarketItem) => {
    if (!confirm(`"${item.title}" silinsin?`)) return;
    setBusyId(item.id);
    try {
      await apiFetch(`/api/rentplatform/market?id=${item.id}`, { method: "DELETE" });
      await load();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between border border-steel bg-charcoal p-4">
        <p className="label-mono">XAL MARKETİ MƏHSULLARI</p>
        <Btn onClick={() => setCreating(true)}>+ MƏHSUL</Btn>
      </div>

      {list == null ? (
        <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.2em] text-fog">...</p>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((item) => (
            <div key={item.id} className={`border bg-charcoal ${item.active ? "border-steel" : "border-gunmetal opacity-60"}`}>
              <div className="flex items-baseline justify-between border-b border-steel p-4">
                <h3 className="font-head text-[14px] font-bold uppercase tracking-[0.06em] text-paper">{item.title}</h3>
                <span className="ms-3 shrink-0 font-mono text-[13px] text-tickup" dir="ltr">{item.pointsCost} xal</span>
              </div>
              <div className="p-4">
                {item.description && <p className="font-sans text-[12px] leading-relaxed text-ash">{item.description}</p>}
                <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-fog" dir="ltr">
                  {item.rewardType === "FREE_CAR" ? `PULSUZ: ${item.freeCarSlug} / ${item.freeDays} gün` : `${item.discountPercent}% ENDİRİM`}
                </p>
                <div className="mt-4 flex gap-2">
                  <Btn kind="ghost" className="flex-1" onClick={() => setEditing(item)}>REDAKTƏ</Btn>
                  <Btn kind="ghost" onClick={() => toggle(item)} disabled={busyId === item.id}>{item.active ? "GİZLƏT" : "GÖSTƏR"}</Btn>
                  <Btn kind="danger" onClick={() => remove(item)} disabled={busyId === item.id}>SİL</Btn>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {(creating || editing) && (
        <MarketEditor
          item={editing}
          onClose={() => { setCreating(false); setEditing(null); }}
          onDone={() => { setCreating(false); setEditing(null); load(); }}
        />
      )}
    </div>
  );
}

function MarketEditor({ item, onClose, onDone }: { item: AdminMarketItem | null; onClose: () => void; onDone: () => void }) {
  const [title, setTitle] = useState(item?.title ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [pointsCost, setPointsCost] = useState(String(item?.pointsCost ?? 50));
  const [rewardType, setRewardType] = useState(item?.rewardType ?? "DISCOUNT");
  const [discountPercent, setDiscountPercent] = useState(String(item?.discountPercent ?? 15));
  const [freeCarSlug, setFreeCarSlug] = useState(item?.freeCarSlug ?? "");
  const [freeDays, setFreeDays] = useState(String(item?.freeDays ?? 1));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch("/api/rentplatform/market", {
        method: item ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: item?.id, title, description, pointsCost, rewardType,
          discountPercent, freeCarSlug, freeDays, sortOrder: item?.sortOrder ?? 500, active: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error === "title_required" ? "Başlıq tələb olunur." : data?.error === "percent_required" ? "Endirim faizi tələb olunur." : data?.error === "car_required" ? "Maşın seçilməlidir." : "Yadda saxlanılmadı.");
        return;
      }
      onDone();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" className="fixed inset-0 z-[80] flex items-center justify-center bg-obsidian/90 p-5" onClick={onClose}>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: EASE }} className="w-full max-w-[460px] border border-steel bg-charcoal" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-steel p-5">
          <p className="label-mono">{item ? "MƏHSULU REDAKTƏ ET" : "YENİ MƏHSUL"}</p>
          <button type="button" onClick={onClose} className="h-8 w-8 border border-steel text-fog hover:text-paper">✕</button>
        </div>
        <div className="space-y-4 p-5">
          <label className="block"><Label>BAŞLIQ *</Label><input value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} placeholder="İstənilən maşına 15% ENDİRİM" /></label>
          <label className="block"><Label>TƏSVİR</Label><textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className="w-full border border-steel bg-obsidian p-3 font-sans text-[13px] text-paper outline-none focus-visible:border-fog" /></label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><Label>XAL QİYMƏTİ *</Label><input type="number" min={1} value={pointsCost} onChange={(e) => setPointsCost(e.target.value)} className={inputCls} dir="ltr" /></label>
            <label className="block"><Label>NOVÜ</Label>
              <select value={rewardType} onChange={(e) => setRewardType(e.target.value)} className={inputCls}>
                <option value="DISCOUNT">ENDİRİM</option>
                <option value="FREE_CAR">PULSUZ MAŞIN</option>
              </select>
            </label>
          </div>
          {rewardType === "DISCOUNT" ? (
            <label className="block"><Label>ENDİRİM FAİZİ *</Label><input type="number" min={1} max={95} value={discountPercent} onChange={(e) => setDiscountPercent(e.target.value)} className={inputCls} dir="ltr" /></label>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <label className="block"><Label>MAŞIN SLUG *</Label><input value={freeCarSlug} onChange={(e) => setFreeCarSlug(e.target.value)} className={inputCls} dir="ltr" placeholder="toyota-camry" /></label>
              <label className="block"><Label>PULSUZ GÜN *</Label><input type="number" min={1} max={30} value={freeDays} onChange={(e) => setFreeDays(e.target.value)} className={inputCls} dir="ltr" /></label>
            </div>
          )}
          {error && <p role="alert" className="border-s-2 border-tickdown bg-gunmetal px-3 py-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-tickdown">{error}</p>}
          <Btn className="w-full" onClick={submit} disabled={busy}>{busy ? "..." : "YADDAXLA"}</Btn>
        </div>
      </motion.div>
    </div>
  );
}

/* ============================================================
   SECTION: SETTINGS — notification sound controls.
   Two independent chimes, persisted per admin browser:
   • new reservation arrived  (two-tone chime)
   • real wheel win with code (fanfare)
   The TEST buttons also unlock the browser's audio context
   (autoplay policy: audio needs one user gesture first).
   ============================================================ */
function SettingsSection() {
  const [sounds, setSounds] = useState<SoundSettings>({ reservation: true, wheelWin: true });

  useEffect(() => {
    /* microtask → no sync setState in the effect body (and keeps the
       server/client render identical until the real value arrives) */
    Promise.resolve().then(() => setSounds(loadSoundSettings()));
  }, []);

  const toggle = (key: keyof SoundSettings) => {
    const next = { ...sounds, [key]: !sounds[key] };
    setSounds(next);
    saveSoundSettings(next);
    if (next[key]) unlockAdminAudio(); /* enabling → arm audio too */
  };

  return (
    <div className="space-y-6">
      <div className="border border-steel bg-charcoal p-5 sm:p-6">
        <p className="label-mono">BİLDİRİŞ SƏSLƏRİ</p>
        <h2 className="mt-2 font-display text-2xl leading-none text-paper">AYARLAR</h2>
        <p className="mt-3 max-w-[560px] font-sans text-[13px] leading-relaxed text-ash">
          Panel açıq qaldığı müddətdə hər 20 saniyədə bir yoxlama aparılır: yeni rezerv gələndə
          və müştəri çarxdan real qəlp qazananda fərqli səs eşidilir. Səslər brauzerdə saxlanılır —
          test düyməsi həm də səsi aktivləşdirir (brauzer qaydası: ilk səs klik tələb edir).
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* new reservation sound */}
        <div className="flex flex-col border border-steel bg-charcoal">
          <div className="flex items-center justify-between border-b border-steel p-5">
            <div>
              <p className="label-mono text-tickup!">YENİ REZERV</p>
              <p className="mt-1.5 font-head text-[14px] font-bold uppercase tracking-[0.06em] text-paper">
                Rezerv gələndə səs
              </p>
              <p className="mt-1 font-sans text-[12px] leading-relaxed text-fog">
                Saytdan, WhatsAppdan və ya manual rezerv yarandıqda iki tonlu çalğı.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={sounds.reservation}
              onClick={() => toggle("reservation")}
              className={`flex h-9 w-16 shrink-0 items-center border px-1 transition-colors duration-200 ${
                sounds.reservation ? "border-paper bg-paper" : "border-steel bg-obsidian"
              }`}
              style={{ transitionTimingFunction: "linear" }}
            >
              <span
                className={`h-7 w-7 transition-transform duration-200 ${
                  sounds.reservation ? "translate-x-full bg-obsidian" : "translate-x-0 bg-steel"
                }`}
                style={{ transitionTimingFunction: "linear" }}
              />
            </button>
          </div>
          <div className="p-5">
            <Btn kind="ghost" onClick={() => { unlockAdminAudio(); playReservationChime(); }}>▶ TEST ET</Btn>
          </div>
        </div>

        {/* wheel win sound */}
        <div className="flex flex-col border border-steel bg-charcoal">
          <div className="flex items-center justify-between border-b border-steel p-5">
            <div>
              <p className="label-mono text-tickup!">ÇARX QƏLƏBƏSİ</p>
              <p className="mt-1.5 font-head text-[14px] font-bold uppercase tracking-[0.06em] text-paper">
                Həqiqi qələbə səsi
              </p>
              <p className="mt-1 font-sans text-[12px] leading-relaxed text-fog">
                Müştəri çarxdan qəlp (kodlu) qazananda bayram fanfarı.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={sounds.wheelWin}
              onClick={() => toggle("wheelWin")}
              className={`flex h-9 w-16 shrink-0 items-center border px-1 transition-colors duration-200 ${
                sounds.wheelWin ? "border-paper bg-paper" : "border-steel bg-obsidian"
              }`}
              style={{ transitionTimingFunction: "linear" }}
            >
              <span
                className={`h-7 w-7 transition-transform duration-200 ${
                  sounds.wheelWin ? "translate-x-full bg-obsidian" : "translate-x-0 bg-steel"
                }`}
                style={{ transitionTimingFunction: "linear" }}
              />
            </button>
          </div>
          <div className="p-5">
            <Btn kind="ghost" onClick={() => { unlockAdminAudio(); playWheelWinFanfare(); }}>▶ TEST ET</Btn>
          </div>
        </div>
      </div>

      <div className="border border-steel bg-charcoal p-5">
        <p className="label-mono">QURĞU</p>
        <ul className="mt-3 space-y-2 font-sans text-[12.5px] leading-relaxed text-ash">
          <li>• Səs ayarları bu brauzerdə (localStorage) saxlanılır — hər admin cihazı öz ayarına malikdir.</li>
          <li>• Brauzer səsi yalnız ilk klikdən sonra açılır — giriş edəndə bir dəfə TEST düyməsini basın.</li>
          <li>• Yeni rezerv gələndə REZERVLƏR bölməsi avtomatik yenilənir və yuxarıdakı sayğacl artır.</li>
        </ul>
      </div>
    </div>
  );
}
