"use client";
import { apiFetch } from "@/lib/api-client";

/* ============================================================
   SCROLL HERO — full-viewport 3D landing scroll animation
   The cinematic track (440vh on phones, 560vh on larger screens)
   drives the camera around the real uploaded G63 GLB. Typographic
   phases ride the SAME damped progress value the 3D camera reads, so each text block lands exactly
   where the car stops on the rail:
     P1  side profile  (~.21)  — text right column, car parks LEFT
     P2  rear 3/4      (~.38)  — text left column, car parks RIGHT
     P3  high top-down (~.73)  — text top band, car sits LENGTHWISE
                                 centered directly under it (PC)
     P4  final wide    (1.00)  — giant RentacarDost outline stays
         behind the car; only the CTA rides above the canvas.
   On PC the camera adds windowed framing offsets that trade the
   car to the opposite half of each phase's text (hero-scene Rig);
   on phones/tablets the stock rail frames the car center-stage.
   A tiny animated blur plate rides behind each phase text for
   legibility, arriving and leaving with the copy. Only the
   entrance CTA row and the finale CTA are interactive.
   Damped/linear easing only — no springs.
   ============================================================ */

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { useProgress } from "@react-three/drei";
import { EASE } from "@/lib/motion";
import { useLang } from "@/lib/i18n";
import type { ScrollPhase } from "@/lib/i18n/types";
import { FLEET, type FleetCar } from "@/lib/fleet-data";
import { useRentStore } from "@/lib/rent-store";
import { H1_SUFFIX } from "@/lib/seo-content";

const HeroScene = dynamic(() => import("./hero-scene"), { ssr: false });

/* scroll windows [in, hold, out] per phase — calibrated to the
   keyframes' ARC-LENGTH u positions on the camera rail (side
   profile u=.214, rear 3/4 u=.383, top-down u=.731, final wide
   u=1.0), with WIDE ramps so each text lands softly instead of
   snapping, and a short text-free 3D beat between phases */
const P1_WIN: [number, number, number, number] = [0.13, 0.2, 0.28, 0.36];
const P2_WIN: [number, number, number, number] = [0.36, 0.41, 0.47, 0.55];
const P3_WIN: [number, number, number, number] = [0.6, 0.68, 0.75, 0.84];

/** The real fleet car the 3D hero model stands for — rent CTAs open it */
const HERO_CAR = "mercedes-g-class-g63-2023-15";

/** Static fallback for the hero CTA while the live DB data loads */
const HERO_FALLBACK = FLEET.find((c) => c.id === HERO_CAR) ?? null;

/* ---------- preloader — the RentacarDost marquee ---------- */

const BRAND = "RentacarDost".split("");

const letterVariants = {
  in: { y: "0%" },
  out: { y: "-130%" },
};

function Preloader({ label, place, ready }: { label: string; place: string; ready: boolean }) {
  /* real download progress of the GLB + a time ramp so the bar
     never just sits at 0 while the request warms up */
  const { progress: bytes } = useProgress();
  const bytesRef = useRef(0);
  const readyRef = useRef(false);

  useEffect(() => {
    bytesRef.current = bytes;
  }, [bytes]);
  useEffect(() => {
    readyRef.current = ready;
  }, [ready]);

  const [pct, setPct] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const start = performance.now();
    let raf = 0;
    let holdTimeout = 0;
    const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);

    const tick = (now: number) => {
      // fail-safe: never trap the visitor behind a stalled load
      const forced = now - start > 9000;
      const isReady = readyRef.current || forced;

      // time ramp caps at 92 until the model is truly in
      const ramp = easeOut(Math.min(1, (now - start) / 1400)) * 92;
      let shown = Math.max(ramp, Math.min(bytesRef.current * 0.98, 92));

      if (isReady) {
        // glide to 100 over ~450ms, then hold, then release
        const k = Math.min(1, Math.max(0, (now - start - 150) / 450));
        shown = Math.max(shown, easeOut(k) * 100);
        if (k >= 1) {
          // 720ms > the 550ms overlay fade + 450ms letter lift —
          // unmount only after the exit choreography completes
          holdTimeout = window.setTimeout(() => setDone(true), 720);
          setPct(100);
          return; // stop the loop — the timeout finishes the job
        }
      }

      setPct(Math.round(shown));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(holdTimeout);
    };
  }, []);

  if (done) return null;
  const fading = pct >= 100;

  return (
    <motion.div
      animate={{ opacity: fading ? 0 : 1 }}
      transition={{ duration: 0.55, ease: EASE }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-obsidian"
      style={{ pointerEvents: fading ? "none" : "auto" }}
      aria-hidden={fading}
    >
      {/* corner mark — location only */}
      <p
        dir="ltr"
        className="absolute start-5 bottom-6 font-mono text-[9px] uppercase tracking-[0.3em] text-fog"
      >
        {place}
      </p>

      {/* the marquee */}
      <motion.div
        initial="visible"
        animate={fading ? "hidden" : "visible"}
        variants={{ visible: { transition: { staggerChildren: 0.045 } } }}
        dir="ltr"
        className="latin-brand flex select-none justify-center overflow-hidden px-2"
        aria-label="RentacarDost"
      >
        {BRAND.map((ch, i) => (
          <span key={i} className="inline-block overflow-hidden pb-[0.06em]">
            <motion.span
              initial={{ y: "115%" }}
              variants={letterVariants}
              animate={fading ? "out" : "in"}
              transition={{
                delay: fading ? 0 : 0.18 + i * 0.055,
                duration: fading ? 0.45 : 0.7,
                ease: EASE,
              }}
              className="inline-block font-display text-[13.5vw] leading-[1.02] tracking-[0.02em] text-paper sm:text-[104px]"
            >
              {ch}
            </motion.span>
          </span>
        ))}
      </motion.div>

      {/* wordmark support line */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: fading ? 0 : 1 }}
        transition={{ delay: fading ? 0 : 0.85, duration: 0.5, ease: EASE }}
        dir="ltr"
        className="latin-brand mt-4 font-mono text-[10px] uppercase tracking-[0.58em] text-fog"
      >
        RENT A CAR
      </motion.p>

      {/* progress hairline + counter */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: fading ? 0 : 1 }}
        transition={{ delay: 0.5, duration: 0.45, ease: EASE }}
        className="mt-10 flex w-[min(78vw,420px)] items-center gap-4"
      >
        <div className="h-px flex-1 bg-gunmetal">
          <div
            className="h-px bg-paper"
            style={{ width: `${pct}%`, transition: "width 90ms linear" }}
          />
        </div>
        <span dir="ltr" className="font-mono text-[11px] text-ash">
          {String(pct).padStart(3, "0")}
        </span>
      </motion.div>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: fading ? 0 : 1 }}
        transition={{ delay: 0.6, duration: 0.45, ease: EASE }}
        className="mt-3 font-mono text-[9px] uppercase tracking-[0.28em] text-fog"
      >
        {label}
      </motion.p>
    </motion.div>
  );
}

/* ---------- main component ---------- */

/* One typographic phase pinned to a camera rest point.
   A tiny blur + scrim plate breathes behind the copy — it ramps
   in as the text lands and out as it leaves, so transitions stay
   soft. align "end" → right column (P1), "start" → left column
   (P2), "top" → top centered (P3) */
function PhaseOverlay({
  phase,
  o,
  y,
  align,
}: {
  phase: ScrollPhase;
  o: MotionValue<number>;
  y: MotionValue<number>;
  align: "start" | "end" | "top";
}) {
  /* readability plate — animated WITH the phase opacity so the
     blur arrives and leaves with the text (no hard pops). At rest
     (o = 0) the filter resolves to "none" — a permanently-mounted
     backdrop-filter: blur(0px) still forces the compositor to
     rasterize the backdrop every frame, which janks the scroll;
     "none" costs nothing. */
  const plate = useTransform(o, [0, 1], ["rgba(6,6,6,0)", "rgba(6,6,6,0.46)"]);

  /* PC sizing — the phase blocks grew toward the entrance title's
     scale (80/86px vs the entrance's 84/92px, ~94%), with wider
     columns so the plate fills its half of the frame instead of
     floating small on a big desktop, plus a 6vw logical inset that
     pulls the P1/P2 plates away from the screen edges toward
     center (they used to hug the corners). ms-auto (logical) keeps
     P1 on the inline-end side: RIGHT in LTR, LEFT in RTL — matching
     the mirrored car framing the Rig applies for RTL; the me/ms
     insets mirror with it. */
  const col =
    align === "end"
      ? "sm:ms-auto sm:max-w-[460px] lg:max-w-[560px] lg:me-[6vw]"
      : align === "start"
        ? "sm:max-w-[460px] lg:max-w-[560px] lg:ms-[6vw]"
        : "mx-auto max-w-[580px] text-center lg:max-w-[660px]";
  /* MOBILE VERTICAL CENTERING — phones: the phase block sits
     vertically centered (a touch below true center via the top
     padding, which also keeps it clear of the fixed 64px navbar)
     instead of hugging the top. sm+ keeps the previous placement
     (P1/P2 dead-center, P3 upper band where the car is low); at lg
     the P3 band drops 2vh toward center — off the top edge. */
  const wrap =
    align === "top"
      ? "items-center pt-[8vh] sm:items-start sm:pt-[12vh] lg:pt-[14vh]"
      : "items-center pt-[12vh] sm:items-center sm:pt-0";

  return (
    <div className={`absolute inset-0 flex px-5 sm:px-10 lg:px-16 ${wrap}`}>
      <div className={`w-full ${col}`}>
        <motion.div
          style={{
            y,
            
            
            backgroundColor: plate,
          }}
          className="px-6 py-7 sm:px-8 sm:py-9"
        >
          <motion.div style={{ opacity: o }}>
            {align === "top" ? (
              <p className="label-mono mb-5">{phase.tag}</p>
            ) : (
              <div className="mb-5 flex items-center border-s-2 border-paper ps-3">
                <span className="section-tag !text-ash">{phase.tag}</span>
              </div>
            )}

            <h2 className="phase-scrim font-display text-[10.5vw] leading-[0.95] tracking-[0.01em] text-paper sm:text-[54px] lg:text-[80px] xl:text-[86px]">
              {phase.titleL1}
              {" "}<br />
              {phase.titleL2}
            </h2>

            <p
              className={`phase-scrim mt-5 hidden max-w-[400px] font-sans text-[14px] leading-relaxed text-ash sm:block lg:max-w-[460px] lg:text-[17px] ${
                align === "top" ? "mx-auto" : ""
              }`}
            >
              {phase.sub}
            </p>

            <div
              className={`mt-6 grid grid-cols-1 divide-y divide-steel border border-steel sm:grid-cols-3 sm:divide-x sm:divide-y-0 ${
                align === "top"
                  ? "mx-auto max-w-[440px] lg:max-w-[520px]"
                  : "max-w-[430px] lg:max-w-none"
              }`}
            >
              {phase.cells.map((c) => (
                <div
                  key={c.k}
                  className="flex items-baseline justify-between gap-3 px-4 py-3 sm:block sm:py-2.5"
                >
                  <p className="label-mono">{c.k}</p>
                  <p className="font-mono text-[9px] tracking-[0.04em] text-paper sm:mt-1 sm:text-[11px] lg:text-[12px]">
                    {c.v}
                  </p>
                </div>
              ))}
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

export function ScrollHero() {
  const { t, lang } = useLang();
  const openRent = useRentStore((s) => s.open);
  const region = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(true);
  const activeRef = useRef(true);
  useEffect(() => {
    const update = () => { const visible = !document.hidden && (!region.current || region.current.getBoundingClientRect().bottom > 0); activeRef.current = visible; setActive(visible); };
    const observer = new IntersectionObserver(update);
    if(region.current) observer.observe(region.current);
    document.addEventListener("visibilitychange", update); update();
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", update); };
  }, []);
  const [modelReady, setModelReady] = useState(false);
  const onModelReady = useCallback(() => setModelReady(true), []);

  /* live hero car (admin can change price/images) — static fallback */
  const [heroCar, setHeroCar] = useState<FleetCar | null>(HERO_FALLBACK);
  useEffect(() => {
    let alive = true;
    apiFetch("/api/cars")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const live = (d?.cars as FleetCar[] | undefined)?.find(
          (c) => c.id === HERO_CAR,
        );
        if (alive && live) setHeroCar(live);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const { scrollYProgress } = useScroll({
    target: region,
    offset: ["start start", "end end"],
  });

  const progressRef = useRef(0);
  const introRef = useRef(0);

  /* the DOM overlays and the 3D camera read the SAME damped
     value — text and car move as one rigid cinematic take */
  const damped = useMotionValue(0);

  /* single rAF loop — damped scroll progress + load-in ramp */
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    /* PC rides a softer time-constant so the transitions between
       the car's rest points glide (smoother camera moves); phones
       keep the tighter response that suits thumb scrolling */
    const damp = window.matchMedia("(min-width: 1024px)").matches ? 3.5 : 4.5;
    let raf = 0;
    let last = performance.now();
    const start = last;
    const loop = (now: number) => {
      if (!activeRef.current) { last = now; raf = requestAnimationFrame(loop); return; }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // 350ms delay, then a 1.7s cinematic drop-in
      introRef.current = Math.min(1, Math.max(0, (now - start - 350) / 1700));
      const target = scrollYProgress.get();
      const k = reduce ? 1 : 1 - Math.exp(-dt * damp);
      progressRef.current += (target - progressRef.current) * k;
      damped.set(progressRef.current);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [scrollYProgress, damped]);

  /* overlay choreography — entrance fades/drifts up, the cue fades
     once the ride begins; phases then land on the car's rest points */
  const p0O = useTransform(damped, [0, 0.03, 0.085, 0.135], [1, 1, 1, 0]);
  const p0Y = useTransform(damped, [0, 0.135], [0, -60]);
  /* entrance readability plate — the SAME animated blur recipe the
     phase overlays use; blur + scrim ramp out WITH the entrance
     copy so the block leaves softly as the ride begins ("none" at
     rest — see PhaseOverlay for why) */
  const p0Plate = useTransform(p0O, [0, 1], ["rgba(6,6,6,0)", "rgba(6,6,6,0.46)"]);
  const cueO = useTransform(damped, [0, 0.04, 0.07, 0.11], [1, 1, 1, 0]);
  const giantY = useTransform(damped, [0, 1], ["0%", "-22%"]);

  /* phase windows — text arrives where the car stops, leaves
     before the camera moves on (4-stop ramps [0,1,1,0]) */
  const p1O = useTransform(damped, P1_WIN, [0, 1, 1, 0]);
  const p1Y = useTransform(damped, P1_WIN, [48, 0, 0, -48]);
  const p2O = useTransform(damped, P2_WIN, [0, 1, 1, 0]);
  const p2Y = useTransform(damped, P2_WIN, [48, 0, 0, -48]);
  const p3O = useTransform(damped, P3_WIN, [0, 1, 1, 0]);
  const p3Y = useTransform(damped, P3_WIN, [48, 0, 0, -48]);

  /* finale — the giant RentacarDost outline (behind the car all the
     way) carries the ending; the CTA bar rides above the canvas */
  const p4CtaO = useTransform(damped, [0.86, 0.93, 1.0, 1.0], [0, 1, 1, 0]);
  const p4CtaY = useTransform(damped, [0.86, 0.93, 1.0, 1.0], [36, 0, 0, 0]);

  const enter = (d: number) => ({
    initial: { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6, ease: EASE, delay: d },
  });

  return (
    <section id="top" className="relative">
      {/* scroll driver — shorter track on phones (thumb-friendly
          pacing), the full 560vh rail on tablet/desktop */}
      <div
        ref={region}
        className="relative h-[440vh] sm:h-[560vh]"
        aria-hidden="true"
      />

      {/* giant outline backdrop behind the car — the brand, set
          wider than the frame so the letters never fully fit
          (same stroke/stance the old G63 mark had) */}
      <motion.div
        style={{ y: giantY }}
        className="pointer-events-none fixed inset-0 z-[1] flex items-center justify-center overflow-hidden"
        aria-hidden="true"
      >
        <span
          dir="ltr"
          className="latin-brand select-none font-display text-[24vw] leading-none tracking-[0.02em] text-transparent"
          style={{ WebkitTextStroke: "1px #1c1c1c" }}
        >
          RentacarDost
        </span>
      </motion.div>

      {/* real-time 3D studio — rtl flips the phase framing offsets
          so the car always parks opposite the (logical) text side */}
      <div className="pointer-events-none fixed inset-0 z-[2]">
        <HeroScene
          active={active}
          progressRef={progressRef}
          introRef={introRef}
          onReady={onModelReady}
          rtl={lang === "ur" || lang === "ar"}
        />
      </div>

      {/* ===== phase overlays ===== */}
      <div className="pointer-events-none fixed inset-0 z-[3]">
        {/* PHASE 0 — entrance. The copy now rides the same animated
            blur plate recipe as the phases below — backdrop blur +
            scrim ramp out together with the text, and on phones the
            CTAs stack full-width while the stats collapse into
            compact single-line rows */}
        <motion.div
          style={{ y: p0Y }}
          className="absolute inset-0 flex flex-col justify-end px-5 pb-20 sm:px-10 sm:pb-16 lg:px-16 lg:pb-10"
        >
          <motion.div
            style={{ opacity: p0O }}
            className="absolute end-5 top-24 hidden text-end sm:end-10 sm:block lg:end-16"
          >
            <p className="label-mono">{t.brandTag}</p>
          </motion.div>

          <div className="max-w-[620px]">
            {/* readability plate — same blur as the phase overlays */}
            <motion.div
              style={{
                
                
                backgroundColor: p0Plate,
              }}
              className="px-6 py-6 sm:px-8 sm:py-9"
            >
              <motion.div style={{ opacity: p0O }}>
                <motion.div
                  {...enter(1.5)}
                  className="mb-6 flex items-center border-s-2 border-paper ps-3"
                >
                  <span className="section-tag !text-ash">{t.scroll.p0.tag}</span>
                </motion.div>

                <motion.h1
                  {...enter(1.62)}
                  className="font-display text-[13vw] leading-[0.92] tracking-[0.01em] text-paper sm:text-[68px] lg:text-[84px] xl:text-[92px]"
                >
                  {t.scroll.p0.titleL1}
                  {" "}<br />
                  {t.scroll.p0.titleL2}
                  {" "}<br />
                  {/* "RENTAL. in Baku" would read oddly: the hidden city name goes before the final full stop */}
                  <span className="text-fog">{t.scroll.p0.titleL3.replace(/\.$/, "")}<span className="sr-only">{H1_SUFFIX[lang]}</span>{t.scroll.p0.titleL3.endsWith(".") ? "." : ""}</span>
                </motion.h1>

                <motion.p
                  {...enter(1.74)}
                  className="mt-6 hidden max-w-[440px] font-sans text-[15px] leading-relaxed text-ash sm:block"
                >
                  {t.scroll.p0.sub}
                </motion.p>

                {/* CTAs — stacked full-width touch targets on phones */}
                <motion.div
                  {...enter(1.86)}
                  className="mt-7 flex flex-col sm:mt-8 sm:flex-row"
                >
                  <button
                    type="button"
                    onClick={() => heroCar && openRent(heroCar)}
                    className="pointer-events-auto flex w-full items-center justify-center bg-paper px-7 py-4 font-head text-[12px] font-bold uppercase tracking-[0.24em] text-obsidian transition-colors duration-200 hover:bg-white sm:w-auto"
                    style={{ transitionTimingFunction: "linear" }}
                  >
                    {t.scroll.p0.ctaRent}
                  </button>
                  <a
                    href={lang==='az'?'/cars':`/${lang}/cars`}
                    className="pointer-events-auto mt-3 flex w-full items-center justify-center border border-paper px-7 py-4 font-head text-[12px] font-bold uppercase tracking-[0.24em] text-paper transition-colors duration-200 hover:bg-charcoal sm:mt-0 sm:w-auto sm:border-s-0"
                    style={{ transitionTimingFunction: "linear" }}
                  >
                    {t.scroll.p0.ctaFleet}
                  </a>
                </motion.div>

                {/* stats — one line per stat on phones (k left, v
                    right), three columns from sm up */}
                <motion.div
                  {...enter(1.98)}
                  className="mt-6 grid grid-cols-1 divide-y divide-steel border border-steel sm:mt-8 sm:grid-cols-3 sm:divide-x sm:divide-y-0"
                >
                  {t.scroll.p0.stats.map((s) => (
                    <div
                      key={s.k}
                      className="flex items-baseline justify-between gap-4 px-4 py-3 sm:block"
                    >
                      <p className="label-mono">{s.k}</p>
                      <p className="font-mono text-[12px] tracking-[0.06em] text-paper sm:mt-1">
                        {s.v}
                      </p>
                    </div>
                  ))}
                </motion.div>
              </motion.div>
            </motion.div>
          </div>
        </motion.div>

        {/* PHASE 1 — side profile rest point (car left, text right) */}
        <PhaseOverlay phase={t.scroll.p1} o={p1O} y={p1Y} align="end" />

        {/* PHASE 2 — rear 3/4 rest point (text left column) */}
        <PhaseOverlay phase={t.scroll.p2} o={p2O} y={p2Y} align="start" />

        {/* PHASE 3 — high top-down rest point (car low, text top) */}
        <PhaseOverlay phase={t.scroll.p3} o={p3O} y={p3Y} align="top" />

        {/* FINALE — CTA rides ABOVE the canvas; the giant
            RentacarDost outline behind the car closes the scene */}
        <motion.div
          style={{ opacity: p4CtaO, y: p4CtaY }}
          className="absolute inset-x-0 bottom-14 flex flex-col items-center gap-3 px-5 sm:bottom-12"
        >
          <p className="label-mono">{t.scroll.p4.tag}</p>
          <a
            href={lang==='az'?'/cars':`/${lang}/cars`}
            className="pointer-events-auto flex w-full items-center justify-center bg-paper px-7 py-4 font-head text-[12px] font-bold uppercase tracking-[0.24em] text-obsidian transition-colors duration-200 hover:bg-white sm:w-auto"
            style={{ transitionTimingFunction: "linear" }}
          >
            {t.scroll.p4.cta}
          </a>
        </motion.div>

        {/* scroll cue — also shown on phones: the first-time
            visitor needs the "swipe up" affordance most there */}
        <motion.div
          style={{ opacity: cueO }}
          className="absolute inset-x-0 bottom-6 flex flex-col items-center gap-2"
        >
          <span className="font-mono text-[9px] uppercase tracking-[0.3em] text-fog">
            {t.scroll.scrollCue}
          </span>
          <span className="scroll-cue-line block h-10 w-px bg-iron" />
        </motion.div>
      </div>

      <Preloader label={t.scroll.loading} place={t.brandTag} ready={modelReady} />
    </section>
  );
}
