"use client";

import { useEffect, useState, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, ShieldCheck, Gauge, SlidersHorizontal, ChevronDown } from "lucide-react";
import { EASE } from "@/lib/motion";
import { useLang } from "@/lib/i18n";
import {
  FLEET,
  FLEET_CATEGORIES,
  formatPrice,
  type FleetCar,
  type FleetCategory,
} from "@/lib/fleet-data";
import { useRentStore } from "@/lib/rent-store";

type SortKey = "featured" | "priceAsc" | "priceDesc";

const FILTER_KEYS = {
  SUV: "suv",
  SEDAN: "sedan",
  LUX: "lux",
  OFFROAD: "offroad",
  COUPE: "coupe",
  ECONOM: "econom",
} as const satisfies Record<FleetCategory, string>;

function PhotoViewer({car, photo, onPhoto, onClose}: {car: FleetCar; photo: number; onPhoto: (index: number) => void; onClose: () => void}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const startX = useRef<number | null>(null);
  const [zoom, setZoom] = useState(false);
  const {t, lang} = useLang();
  const labels = {
    az: {title:"Şəkillər",prev:"Əvvəlki şəkil",next:"Növbəti şəkil",zoom:"Böyüt",reset:"Kiçilt"},
    en: {title:"Photos",prev:"Previous photo",next:"Next photo",zoom:"Zoom in",reset:"Zoom out"},
    ru: {title:"Фото",prev:"Предыдущее фото",next:"Следующее фото",zoom:"Увеличить",reset:"Уменьшить"},
    ur: {title:"تصاویر",prev:"پچھلی تصویر",next:"اگلی تصویر",zoom:"بڑا کریں",reset:"چھوٹا کریں"},
    ar: {title:"الصور",prev:"الصورة السابقة",next:"الصورة التالية",zoom:"تكبير",reset:"تصغير"},
    tr: {title:"Fotoğraflar",prev:"Önceki fotoğraf",next:"Sonraki fotoğraf",zoom:"Yakınlaştır",reset:"Uzaklaştır"},
  }[lang];
  useEffect(() => {const el=dialog.current; el?.showModal(); return () => el?.close();}, []);
  const step=(offset:number) => {setZoom(false); onPhoto((photo+offset+car.images.length)%car.images.length);};
  return <dialog ref={dialog} aria-label={`${car.name} — ${labels.title}`} onCancel={e=>{e.preventDefault();e.stopPropagation();onClose();}}
    onKeyDown={e=>{if(e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();step(1);}if(e.key==='ArrowLeft'){e.preventDefault();e.stopPropagation();step(-1);}}}
    className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden border-0 bg-obsidian p-0 text-paper backdrop:bg-black/95">
    <div className="flex h-full flex-col">
      <header className="flex shrink-0 items-center gap-2 border-b border-steel p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <h2 className="min-w-0 flex-1 truncate text-xs font-bold sm:text-base">{car.name}</h2>
        <button type="button" onClick={()=>setZoom(z=>!z)} aria-pressed={zoom} className="min-h-11 border border-steel px-3 text-xs">{zoom?labels.reset:labels.zoom} {zoom?'−':'+'}</button>
        <button type="button" onClick={onClose} className="min-h-11 border border-steel px-3 text-xs">{t.modal.close} ×</button>
      </header>
      <div className="relative min-h-0 flex-1 overflow-auto overscroll-contain"
        onTouchStart={e=>{startX.current=e.touches.length===1?e.touches[0].clientX:null;}}
        onTouchEnd={e=>{if(!zoom&&startX.current!==null){const dx=e.changedTouches[0].clientX-startX.current;if(Math.abs(dx)>60)step(dx<0?1:-1);}startX.current=null;}}>
        <button type="button" aria-label={zoom?labels.reset:labels.zoom} onClick={()=>setZoom(z=>!z)} className={`relative block ${zoom?'h-[200%] w-[200%] cursor-zoom-out':'h-full w-full cursor-zoom-in'}`}>
          <Image unoptimized src={car.images[photo]} alt={`${car.name} — ${photo+1}`} fill sizes="100vw" className="object-contain"/>
        </button>
      </div>
      <footer className="flex shrink-0 items-center justify-center gap-5 border-t border-steel p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <button type="button" disabled={car.images.length<2} aria-label={labels.prev} onClick={()=>step(-1)} className="h-11 w-12 border border-steel text-xl disabled:opacity-30">‹</button>
        <span aria-live="polite" className="font-mono text-sm">{photo+1} / {car.images.length}</span>
        <button type="button" disabled={car.images.length<2} aria-label={labels.next} onClick={()=>step(1)} className="h-11 w-12 border border-steel text-xl disabled:opacity-30">›</button>
      </footer>
    </div>
  </dialog>;
}

/* ---------------- Fleet card ---------------- */
function CarDetails({ car, onClose }: { car: FleetCar; onClose: () => void }) {
  const { t, lang } = useLang();
  const photoLabel = {az:"Şəkli böyüt",en:"Enlarge photo",ru:"Увеличить фото",ur:"تصویر بڑی کریں",ar:"تكبير الصورة",tr:"Fotoğrafı büyüt"}[lang];
  const [viewer, setViewer] = useState(false);
  const openRent = useRentStore((s) => s.open);

  const [photo, setPhoto] = useState(0);
  const available = true;
  const tiers = [
    { k: t.fleet.priceDaily, v: formatPrice(car.daily), hot: true },
    { k: t.fleet.priceWeekly, v: car.weekly != null ? formatPrice(car.weekly) : "—" },
    { k: t.fleet.priceMonthly, v: car.monthly != null ? formatPrice(car.monthly) : "—" },
  ];

  const specs = [
    { k: t.fleet.specs.seats, v: String(car.seats) },
    { k: t.fleet.specs.doors, v: String(car.doors) },
    { k: t.fleet.specs.gearbox, v: car.transmission === "AUTOMATIC" ? "AUTO" : car.transmission },
    { k: t.fleet.specs.ac, v: car.ac ? t.fleet.specs.acYes : t.fleet.specs.acNo },
  ];

  return (
    <article className="flex flex-col bg-charcoal">
      {/* Image */}
      <button type="button" onClick={() => setViewer(true)} aria-label={photoLabel} aria-haspopup="dialog" className="relative block w-full aspect-[16/10] cursor-zoom-in overflow-hidden border-b border-steel">
        <Image
          src={car.images[photo]}
          alt={t.fleet.imgAlt(car.name)}
          fill
          sizes="(max-width: 640px) 95vw, 600px"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          style={{ transitionTimingFunction: "cubic-bezier(0.04,0.62,0.23,0.98)" }}
          loading="lazy"
        />
        {/* Category chip */}
        <span className="absolute start-0 top-0 border border-steel border-s-0 border-t-0 bg-obsidian/95 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.22em] text-paper">
          {t.fleet.classes[car.category]}
        </span>
        {/* Public catalogue availability is independent of internal status. */}
        <span
          className={`absolute end-0 top-0 flex items-center gap-1.5 border border-steel border-e-0 border-t-0 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.2em] ${
            available ? "bg-obsidian/95 text-tickup" : "bg-obsidian/95 text-fog"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 shrink-0 ${available ? "bg-tickup" : "bg-fog"}`}
            aria-hidden="true"
          />
          {t.fleet.statusAvailable}
        </span>
        <span className="absolute bottom-3 end-3 bg-obsidian/85 px-2 py-1 text-[10px] text-paper">{photoLabel} ⤢</span>
      </button>
      {viewer && <PhotoViewer car={car} photo={photo} onPhoto={setPhoto} onClose={() => setViewer(false)}/>}

      {car.images.length > 1 && <div className="flex gap-2 overflow-x-auto p-3">{car.images.map((src, i) => <button type="button" key={src} aria-label={`${car.name} ${i+1}`} aria-pressed={photo===i} onClick={() => setPhoto(i)} className={`relative h-14 w-20 shrink-0 border-2 ${photo===i ? 'border-paper' : 'border-steel'}`}><Image src={src} alt={`${car.name} — ${i+1}`} fill sizes="80px" className="object-cover"/></button>)}</div>}
      {/* Body */}
      <div className="flex flex-1 flex-col p-5">
        <div>
          <p className="label-mono">{car.make}</p>
          <h3 className="mt-1 font-head text-[17px] font-bold uppercase leading-tight tracking-[0.04em] text-paper">
            {car.model}
          </h3>
        </div>

        {/* Three-tier pricing — Günlük / Həftəlik / Aylıq.
            Price lines are nowrap + tight ₼ gap + slimmer cell padding on
            phones so 4-5 digit prices ("1 999", "29 999") never break
            across two lines — digits always sit side by side. */}
        <div className="mt-5 grid grid-cols-3 border border-gunmetal rtl:divide-x-reverse">
          {tiers.map((tier, i) => (
            <div
              key={tier.k}
              className={`px-1.5 py-2.5 text-center sm:px-2 ${i > 0 ? "border-s border-gunmetal rtl:border-s-0 rtl:border-e rtl:border-gunmetal" : ""}`}
            >
              <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-fog">
                {tier.k}
              </p>
              <p
                dir="ltr"
                className={`mt-1 whitespace-nowrap font-mono ${tier.hot ? "text-[15px] text-paper" : "text-[12px] text-ash"}`}
              >
                {tier.v}
                <span className={`ms-1 ${tier.hot ? "text-ash" : ""}`}>₼</span>
              </p>
            </div>
          ))}
        </div>

        {/* Spec matrix */}
        <div className="mt-3 grid grid-cols-4 divide-x divide-gunmetal border border-gunmetal rtl:divide-x-reverse">
          {specs.map((s) => (
            <div key={s.k} className="px-2 py-2.5 text-center">
              <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-fog">
                {s.k}
              </p>
              <p className="mt-1 font-mono text-[12px] tracking-[0.02em] text-paper">
                {s.v}
              </p>
            </div>
          ))}
        </div>

        {/* Included-with-every-car guarantees — 250 km/day + full insurance */}
        <div className="mt-3 flex items-center gap-4">
          <span className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-fog">
            <Gauge className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
            {t.fleet.dailyKm}
          </span>
          <span className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-fog">
            <ShieldCheck className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
            {t.fleet.fullInsurance}
          </span>
        </div>

        {/* CTA — opens the rent panel in place (full car object,
            so DB/live data and admin-added cars work) */}
        <button
          type="button"
          onClick={() => { onClose(); openRent(car); }}
          className="mt-5 flex h-12 w-full items-center justify-between bg-paper px-5 font-head text-[12px] font-bold uppercase tracking-[0.24em] text-obsidian transition-colors duration-200 hover:bg-white"
          style={{ transitionTimingFunction: "linear" }}
        >
          {t.fleet.rentNow}
          <ArrowUpRight
            className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            strokeWidth={2}
          />
        </button>
      </div>
    </article>
  );
}

function FleetCard({car}: {car: FleetCar}) {
  const {t,lang} = useLang();
  return <Link href={`${lang==='az'?'':'/'+lang}/cars/${car.id}`} prefetch={false} aria-label={car.name} className="min-w-0 overflow-hidden border border-steel bg-charcoal text-start hover:border-paper focus-visible:outline-2 focus-visible:outline-paper">
    <div className="relative aspect-[4/3]"><Image src={car.images[0]} alt={t.fleet.imgAlt(car.name)} fill sizes="(max-width: 767px) 33vw, (max-width: 1279px) 25vw, 260px" className="object-cover" loading="lazy"/></div>
    <div className="p-2 sm:p-3"><p className="text-[9px] text-fog sm:text-xs">{car.make}</p><h3 className="mt-1 min-h-[2.6em] break-words font-head text-[10px] font-bold leading-tight text-paper sm:text-sm">{car.model}</h3><p className="mt-2 text-xs font-bold text-paper sm:text-base">{formatPrice(car.daily)} ₼<span className="block text-[9px] font-normal text-ash sm:text-xs">{t.fleet.priceDaily}</span></p></div>
  </Link>;
}

export function CarDetailView({car}:{car:FleetCar}) {
 const {t,lang}=useLang();
 const base=lang==='az'?'':'/'+lang;
 return <div className="mx-auto max-w-[960px] px-4 py-10"><nav aria-label="Breadcrumb" className="mb-5 text-sm text-ash"><ol className="flex flex-wrap items-center gap-2"><li><Link href={base||'/'} className="hover:text-paper">RentacarDost</Link></li><li aria-hidden="true">›</li><li><Link href={`${base}/cars`} className="hover:text-paper">{t.nav.fleet}</Link></li><li aria-hidden="true">›</li><li aria-current="page" className="text-fog">{car.name}</li></ol></nav><h1 className="mb-6 text-2xl font-bold">{car.name}</h1><CarDetails car={car} onClose={()=>{}}/></div>;
}

/* ---------------- Fleet section ---------------- */
export function Fleet({initialCars=FLEET,asPage=false}:{initialCars?:FleetCar[];asPage?:boolean}) {
  /* On /cars the section heading is the page's single H1; on the home page it stays an H2. */
  const Heading = asPage ? "h1" : "h2";
  const { t, lang } = useLang();
  const filterTitle = { az: "Filtrlər", en: "Filters", ru: "Фильтры", ur: "فلٹرز", ar: "الفلاتر", tr: "Filtreler" }[lang];
  const [filter, setFilter] = useState<"ALL" | FleetCategory>("ALL");
  const [sort, setSort] = useState<SortKey>("featured");

  const [page,setPage]=useState(1);
  const [cars,setCars]=useState<FleetCar[]>(initialCars.slice(0,24));
  const [counts,setCounts]=useState<Record<string,number>>(()=>Object.fromEntries([['ALL',initialCars.length],...FLEET_CATEGORIES.map(c=>[c,initialCars.filter(car=>car.tags.includes(c)).length])]));
  const [pagination,setPagination]=useState({total:initialCars.length,pages:Math.ceil(initialCars.length/24)});
  const [failed,setFailed]=useState(false);
  const [loading,setLoading]=useState(false);
  const messages={az:{error:'Avtomobillər yüklənmədi. Yenidən yoxlayın.',loading:'Yüklənir…',prev:'Əvvəlki',next:'Növbəti'},en:{error:'Could not load cars. Please try again.',loading:'Loading…',prev:'Previous',next:'Next'},ru:{error:'Не удалось загрузить автомобили.',loading:'Загрузка…',prev:'Назад',next:'Далее'},ur:{error:'گاڑیاں لوڈ نہیں ہو سکیں۔',loading:'لوڈ ہو رہا ہے…',prev:'پچھلا',next:'اگلا'},ar:{error:'تعذّر تحميل السيارات. حاول مرة أخرى.',loading:'جارٍ التحميل…',prev:'السابق',next:'التالي'},tr:{error:'Araçlar yüklenemedi. Tekrar deneyin.',loading:'Yükleniyor…',prev:'Önceki',next:'Sonraki'}}[lang];
  useEffect(()=>{
    const controller=new AbortController();let sequence=0;
    const load=async()=>{
      const current=++sequence;
      if(controller.signal.aborted)return;
      setLoading(true);
      try{
        const params=new URLSearchParams({sort,page:String(page),limit:'24'});
        if(filter!=='ALL')params.set('category',filter);
        const response=await fetch(`/api/cars?${params}`,{signal:controller.signal,cache:'no-store'});
        if(!response.ok)throw Error('catalog_failed');
        const result=await response.json();
        if(controller.signal.aborted||current!==sequence)return;
        setCars(result.cars);setCounts(result.counts);setPagination(result.pagination);setFailed(false);
      }catch{if(!controller.signal.aborted&&current===sequence)setFailed(true);}
      finally{if(!controller.signal.aborted&&current===sequence)setLoading(false);}
    };
    void Promise.resolve().then(load);
    const timer=window.setInterval(()=>{if(!document.hidden)void load();},30000);
    return()=>{controller.abort();window.clearInterval(timer);};
  },[filter,sort,page]);
  const visible=cars;

  const filterLabel = (cls: "ALL" | FleetCategory) =>
    cls === "ALL" ? t.fleet.filters.all : t.fleet.filters[FILTER_KEYS[cls]];

  const sortChips: Array<{ key: SortKey; label: string }> = [
    { key: "featured", label: t.fleet.sort.featured },
    { key: "priceAsc", label: t.fleet.sort.priceAsc },
    { key: "priceDesc", label: t.fleet.sort.priceDesc },
  ];

  return (
    <section id="fleet" className="scroll-mt-16 border-b border-steel bg-obsidian">
      <div className="mx-auto max-w-[1600px] px-5 py-20 sm:px-8 lg:py-28 lg:ps-10">
        {/* Section header */}
        <div className="grid grid-cols-12 items-end gap-6">
          <div className="col-span-12 lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, z: -50, transformPerspective: 900 }}
              whileInView={{ opacity: 1, z: 0, transformPerspective: 900 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.5, ease: EASE }}
            >
              <p className="section-tag flex items-center gap-3">
                <span className="h-px w-10 bg-steel" />
                {t.fleet.tag}
              </p>
              <Heading className="mt-4 font-display text-5xl leading-[0.95] tracking-[0.01em] text-paper sm:text-6xl lg:text-7xl">
                {t.fleet.titleL1}
                {" "}<br />
                <span className="text-fog">{t.fleet.titleL2}</span>
              </Heading>
            </motion.div>
          </div>
          <div className="col-span-12 lg:col-span-5">
            <motion.p
              initial={{ opacity: 0, z: -40, transformPerspective: 900 }}
              whileInView={{ opacity: 1, z: 0, transformPerspective: 900 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.5, ease: EASE, delay: 0.1 }}
              className="max-w-[440px] font-sans text-[14px] leading-relaxed text-ash lg:ms-auto"
            >
              {t.fleet.sub}
            </motion.p>
          </div>
        </div>

        <details className="group/filters mt-8 overflow-hidden rounded-xl border border-steel bg-charcoal">
          <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 focus-visible:outline-2 focus-visible:outline-paper [&::-webkit-details-marker]:hidden">
            <SlidersHorizontal className="h-4 w-4 shrink-0 text-ash" aria-hidden="true"/>
            <span className="font-head text-xs font-bold text-paper sm:text-sm">{filterTitle}</span>
            <span className="min-w-0 flex-1 truncate text-[11px] text-ash sm:text-xs">{filterLabel(filter)}<span className="hidden sm:inline"> · {sortChips.find(c => c.key === sort)?.label}</span></span>
            <span className="shrink-0 rounded-md border border-steel bg-obsidian px-2 py-1 font-mono text-[10px] text-ash" aria-live="polite">{pagination.total} / {counts.ALL}</span>
            <ChevronDown className="h-4 w-4 shrink-0 text-fog transition-transform group-open/filters:rotate-180" aria-hidden="true"/>
          </summary>
          <div className="border-t border-steel p-3 sm:p-4">
            <nav className="flex flex-wrap gap-2" aria-label={filterTitle}>
              {(["ALL", ...FLEET_CATEGORIES] as Array<"ALL" | FleetCategory>).map(cls => (
                <button key={cls} type="button" aria-pressed={filter === cls} onClick={() => {setFilter(cls);setPage(1);}}
                  className={`flex min-h-10 items-center gap-2 rounded-lg border px-3 text-[11px] font-bold transition-colors ${filter === cls ? "border-paper bg-paper text-obsidian" : "border-steel bg-obsidian text-ash hover:border-fog hover:text-paper"}`}>
                  {filterLabel(cls)}<span className="text-[10px] font-normal opacity-60">{counts[cls]}</span>
                </button>
              ))}
            </nav>
            <div className="mt-3 flex items-center gap-3 border-t border-steel pt-3">
              <label htmlFor="fleet-sort" className="shrink-0 text-[10px] text-fog">{t.fleet.sortLabel}</label>
              <select id="fleet-sort" value={sort} onChange={e => {setSort(e.target.value as SortKey);setPage(1);}} className="min-h-10 min-w-0 flex-1 rounded-lg border border-steel bg-obsidian px-3 text-xs text-paper focus-visible:outline-2 focus-visible:outline-paper sm:max-w-64">
                {sortChips.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
              </select>
            </div>
          </div>
        </details>

        {failed && <p role="alert" className="mt-4 text-sm text-tickdown">{messages.error}</p>}
        {loading && <p role="status" className="mt-4 text-xs text-ash">{messages.loading}</p>}
        {/* Grid — hairline gaps, hard hover lift */}
        <div
          key={`${filter}-${sort}`}
          className="mt-4 grid grid-cols-3 gap-2 md:grid-cols-4 md:gap-4 xl:grid-cols-5 2xl:grid-cols-6"
        >
          {visible.map((car) => (
            <FleetCard key={car.id} car={car} />
          ))}
        </div>

        {pagination.pages>1 && <nav aria-label="Pagination" className="mt-6 flex items-center justify-center gap-4"><button type="button" disabled={page<=1||loading} onClick={()=>setPage(p=>p-1)} className="min-h-11 border border-steel px-4 text-xs disabled:opacity-40">{messages.prev}</button><span className="text-sm">{page} / {pagination.pages}</span><button type="button" disabled={page>=pagination.pages||loading} onClick={()=>setPage(p=>p+1)} className="min-h-11 border border-steel px-4 text-xs disabled:opacity-40">{messages.next}</button></nav>}
        {visible.length === 0 && (
          <div className="mt-8 border border-steel bg-charcoal p-10 text-center">
            <p className="font-mono text-[12px] uppercase tracking-[0.2em] text-fog">
              — 0 / {cars.length} —
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
