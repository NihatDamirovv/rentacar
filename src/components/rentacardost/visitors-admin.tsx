"use client";
import { apiFetch } from "@/lib/api-client";
import { useCallback, useEffect, useState } from "react";

/* ============================================================
   ADMIN: ZİYARƏTÇİLƏR — who visits the site and how much.
   Data: GET /api/rentplatform/analytics (first-party, no cookies).
   ============================================================ */

interface Analytics {
  days: number;
  trackingSince: string | null;
  online: number;
  today: { views: number; visitors: number };
  period: { views: number; visitors: number };
  perDay: Array<{ day: string; views: number; visitors: number }>;
  topPages: Array<{ path: string; views: number; visitors: number }>;
  referrers: Array<{ referrer: string; visitors: number }>;
  devices: Array<{ device: string; visitors: number }>;
  languages: Array<{ lang: string; visitors: number }>;
}

const RANGES: Array<{ days: number; label: string }> = [
  { days: 7, label: "7 GÜN" },
  { days: 30, label: "30 GÜN" },
  { days: 90, label: "90 GÜN" },
  { days: 365, label: "1 İL" },
];

const DEVICE_LABEL: Record<string, string> = { mobile: "Telefon", desktop: "Kompüter", tablet: "Planşet" };
const LANG_LABEL: Record<string, string> = { az: "Azərbaycan", en: "English", ru: "Русский", ur: "اردو", ar: "العربية", tr: "Türkçe" };

const PAGE_LABEL = (p: string) => {
  const clean = p.replace(/^\/(en|ru|ur|ar|tr)(?=\/|$)/, "") || "/";
  if (clean === "/") return "Ana səhifə";
  if (clean.startsWith("/cars/")) return `Maşın: ${decodeURIComponent(clean.slice(6))}`;
  if (clean === "/cars") return "Avtopark";
  if (clean === "/contact") return "Əlaqə";
  if (clean === "/profile") return "Profil";
  if (clean === "/login") return "Giriş";
  if (clean === "/register") return "Qeydiyyat";
  return clean;
};

const fmtDay = (d: string) => {
  const [, m, day] = d.split("-");
  return `${day}.${m}`;
};

function Card({ label, value, hint, accent }: { label: string; value: number | string; hint?: string; accent?: boolean }) {
  return (
    <div className="border border-steel bg-charcoal p-5">
      <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-fog">{label}</p>
      <p className={`mt-3 font-display text-4xl leading-none ${accent ? "text-tickup" : "text-paper"}`}>{value}</p>
      {hint && <p className="mt-2 font-mono text-[10px] tracking-[0.06em] text-fog">{hint}</p>}
    </div>
  );
}

function BarList({ title, rows }: { title: string; rows: Array<{ label: string; value: number; sub?: string }> }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="border border-steel bg-charcoal p-5">
      <p className="mb-4 font-mono text-[9px] uppercase tracking-[0.2em] text-fog">{title}</p>
      {rows.length === 0 ? (
        <p className="font-mono text-[11px] text-fog">Hələ məlumat yoxdur.</p>
      ) : (
        <ul className="space-y-2.5">
          {rows.map((r) => (
            <li key={r.label} className="relative">
              <div className="absolute inset-y-0 start-0 bg-gunmetal" style={{ width: `${(r.value / max) * 100}%` }} aria-hidden />
              <div className="relative flex items-center justify-between gap-3 px-3 py-2 font-mono text-[11px]">
                <span className="truncate text-paper" title={r.label}>{r.label}</span>
                <span className="shrink-0 text-fog">
                  <b className="text-paper">{r.value}</b>{r.sub ? ` · ${r.sub}` : ""}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function VisitorsAdmin() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Analytics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [metric, setMetric] = useState<"visitors" | "views">("visitors");

  const load = useCallback(async () => {
    try {
      const res = await apiFetch(`/api/rentplatform/analytics?days=${days}`);
      if (!res.ok) throw new Error(String(res.status));
      setData(await res.json());
      setError(null);
    } catch {
      setError("Statistika yüklənmədi — yenidən sınayın.");
    }
  }, [days]);

  useEffect(() => {
    Promise.resolve().then(load);
    const t = window.setInterval(load, 30_000); // live refresh
    return () => window.clearInterval(t);
  }, [load]);

  if (error && !data) return <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-tickdown">{error}</p>;
  if (!data) return <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-fog">...</p>;

  const max = Math.max(1, ...data.perDay.map((d) => d[metric]));
  const labelEvery = data.perDay.length > 60 ? 30 : data.perDay.length > 14 ? 5 : 1;

  return (
    <section className="space-y-6">
      {/* range */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {RANGES.map((r) => (
            <button
              key={r.days}
              type="button"
              onClick={() => setDays(r.days)}
              className={`h-9 border px-4 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors duration-200 ${days === r.days ? "border-paper bg-paper text-obsidian" : "border-gunmetal text-fog hover:border-steel hover:text-paper"}`}
            >
              {r.label}
            </button>
          ))}
        </div>
        <p className="font-mono text-[10px] tracking-[0.06em] text-fog">
          Hər 30 saniyədə yenilənir{data.trackingSince ? ` · Sayma ${data.trackingSince.split("-").reverse().join(".")} tarixindən başlayıb` : ""}
        </p>
      </div>

      {/* headline numbers */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Card label="Hazırda saytda" value={data.online} hint="son 5 dəqiqə" accent />
        <Card label="Bu gün ziyarətçi" value={data.today.visitors} />
        <Card label="Bu gün baxış" value={data.today.views} hint="açılan səhifə sayı" />
        <Card label={`${RANGES.find((r) => r.days === data.days)?.label ?? ""} ziyarətçi`} value={data.period.visitors} hint="hər gün unikal, cəmlənib" />
        <Card label={`${RANGES.find((r) => r.days === data.days)?.label ?? ""} baxış`} value={data.period.views} />
      </div>

      {/* chart */}
      <div className="border border-steel bg-charcoal p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-fog">Günlər üzrə</p>
          <div className="flex gap-2">
            {(["visitors", "views"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMetric(m)}
                className={`h-8 border px-3 font-mono text-[9px] uppercase tracking-[0.14em] ${metric === m ? "border-paper text-paper" : "border-gunmetal text-fog hover:text-paper"}`}
              >
                {m === "visitors" ? "Ziyarətçi" : "Baxış"}
              </button>
            ))}
          </div>
        </div>
        <div className="flex h-48 items-end gap-[2px]" role="img" aria-label="Günlər üzrə ziyarət qrafiki">
          {data.perDay.map((d) => (
            <div key={d.day} className="group relative flex h-full flex-1 items-end">
              <div
                className="w-full bg-paper/80 transition-colors group-hover:bg-tickup"
                style={{ height: `${(d[metric] / max) * 100}%`, minHeight: d[metric] > 0 ? 2 : 0 }}
              />
              <div className="pointer-events-none absolute bottom-full start-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap border border-steel bg-obsidian px-2 py-1 font-mono text-[10px] text-paper group-hover:block">
                {fmtDay(d.day)} · {d.visitors} ziyarətçi · {d.views} baxış
              </div>
            </div>
          ))}
        </div>
        <div className="mt-2 flex gap-[2px]">
          {data.perDay.map((d, i) => (
            <span key={d.day} className="flex-1 text-center font-mono text-[8px] text-fog">
              {i % labelEvery === 0 || i === data.perDay.length - 1 ? fmtDay(d.day) : ""}
            </span>
          ))}
        </div>
      </div>

      {/* breakdowns */}
      <div className="grid gap-3 lg:grid-cols-2">
        <BarList
          title="Ən çox baxılan səhifələr"
          rows={data.topPages.map((p) => ({ label: PAGE_LABEL(p.path), value: p.views, sub: `${p.visitors} nəfər` }))}
        />
        <BarList
          title="Haradan gəlirlər"
          rows={[
            ...data.referrers.map((r) => ({ label: r.referrer, value: r.visitors })),
          ]}
        />
        <BarList
          title="Cihaz"
          rows={data.devices.map((d) => ({ label: DEVICE_LABEL[d.device] ?? d.device, value: d.visitors }))}
        />
        <BarList
          title="Dil"
          rows={data.languages.map((l) => ({ label: LANG_LABEL[l.lang] ?? l.lang, value: l.visitors }))}
        />
      </div>

      <p className="font-mono text-[10px] leading-relaxed tracking-[0.04em] text-fog">
        Botlar, admin paneli və təkrar yükləmələr sayılmır. Ziyarətçilərin IP ünvanı saxlanmır — hər gün üçün anonim
        identifikator istifadə olunur, ona görə eyni adam ayrı-ayrı günlərdə ayrıca sayılır. &quot;Haradan gəlirlər&quot;
        siyahısında birbaşa linkdən/əlfəcindən gələnlər görünmür.
      </p>
    </section>
  );
}
