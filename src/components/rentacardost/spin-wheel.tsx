"use client";

import { useEffect, useRef, useState } from "react";

/* ============================================================
   SPIN WHEEL — premium canvas rendering.
   SECURITY MODEL: the prize is decided by the SERVER (POST
   /api/wheel/spin). This component only receives the winning
   segment INDEX and animates a fixed number of turns into it —
   it never computes outcomes. Double spins are impossible: the
   button is locked while a spin request is in flight and the
   server re-checks eligibility inside its transaction.

   RENDER UPGRADES:
   • devicePixelRatio-aware canvas — crisp on retina screens
   • UPRIGHT (unrotated) multi-line labels at each segment's
     center — always readable at any wheel angle
   • slow idle rotation (feels alive); respects
     prefers-reduced-motion
   • steel rim with boundary notches, hairline separators,
     accent arcs on prize segments, HR monogram hub
   • needle kicks each time a boundary passes underneath,
     springs back — classic wheel-of-fortune tactility
   • landed segment pulses until the next spin
   ============================================================ */

export interface WheelPrizeView {
  id: string;
  label: string;
  isEmpty: boolean;
  color: string;
}

/* palette (matches globals.css) */
const OBSIDIAN = "#0a0a0a";
const CHARCOAL = "#141414";
const GUNMETAL = "#232323";
const STEEL = "#3a3a3a";
const IRON = "#5a5a5a";
const FOG = "#8a8a8a";
const ASH = "#a8a8a8";
const PAPER = "#f2f2f2";
const TICKUP = "#57c785";

const SIZE = 360;          // CSS pixels (canvas scales to container width)
const R_OUT = SIZE / 2 - 4; // rim outer
const R_RIM = R_OUT - 14;   // segments outer edge (rim band above)
const R_ACCENT = R_RIM - 6; // prize accent arc
const R_LABEL = SIZE / 2 - 88;
const R_HUB = 44;

const NEEDLE_A = -Math.PI / 2; // needle points from the top

const IDLE_SPEED = 0.14;   // rad/s idle drift
const SPIN_MS = 4300;      // spin duration
const SPIN_TURNS = 7.5;

export function SpinWheel({
  prizes,
  spinning,
  targetIndex,
  onSpin,
  disabled,
  label,
}: {
  prizes: WheelPrizeView[];
  spinning: boolean;
  /** segment index to land on (from the server) */
  targetIndex: number | null;
  onSpin: () => void;
  disabled: boolean;
  label: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const angleRef = useRef(Math.random() * Math.PI * 2);
  const animRef = useRef(0);
  const lastTRef = useRef(0);
  const spinRef = useRef<{ from: number; to: number; start: number } | null>(null);
  const kickRef = useRef(0);
  const lastEdgeRef = useRef(-1);
  const prizesRef = useRef(prizes);
  const landedRef = useRef<number | null>(null);
  const reducedRef = useRef(false);
  const [size, setSize] = useState(SIZE);

  prizesRef.current = prizes;

  const segAngle =
    prizes.length > 0 ? (Math.PI * 2) / prizes.length : Math.PI * 2;

  /* ---------- label layout (computed per prize) ---------- */
  interface LabelLine { text: string; size: number }
  const layoutLabel = (raw: string): LabelLine[] => {
    const words = raw.split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let cur = "";
    for (const w of words) {
      const cand = cur ? `${cur} ${w}` : w;
      if (cand.length > 11 && cur) {
        lines.push(cur);
        cur = w;
      } else {
        cur = cand;
      }
    }
    if (cur) lines.push(cur);
    /* hard-wrap any monster word */
    const wrapped: string[] = [];
    for (const l of lines) {
      if (l.length <= 13) wrapped.push(l);
      else {
        for (let i = 0; i < l.length; i += 12)
          wrapped.push(l.slice(i, i + 12));
      }
    }
    const n = wrapped.length;
    const size = n >= 3 ? 9 : n === 2 ? 10.5 : 12;
    return wrapped.map((text) => ({ text, size }));
  };

  /* ---------- the draw pass ---------- */
  const draw = (t: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || SIZE;
    const h = canvas.clientHeight || SIZE;
    if (canvas.width !== Math.round(w * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = w / 2;
    const cy = h / 2;
    const scale = Math.min(w, h) / SIZE;
    const rot = angleRef.current;
    const list = prizesRef.current;
    const seg = list.length > 0 ? (Math.PI * 2) / list.length : Math.PI * 2;

    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    /* work in wheel-local coords: center = (0,0), SIZE box */
    const cxl = 0;
    const cyl = 0;

    /* ---- rim band (charcoal) + outer steel ring ---- */
    ctx.beginPath();
    ctx.arc(cxl, cyl, R_OUT, 0, Math.PI * 2);
    ctx.arc(cxl, cyl, R_RIM, 0, Math.PI * 2, true);
    ctx.fillStyle = CHARCOAL;
    ctx.fill("evenodd");
    ctx.beginPath();
    ctx.arc(cxl, cyl, R_OUT, 0, Math.PI * 2);
    ctx.strokeStyle = STEEL;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cxl, cyl, R_RIM, 0, Math.PI * 2);
    ctx.strokeStyle = "#303030";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    /* ---- segments ---- */
    if (list.length === 0) {
      ctx.beginPath();
      ctx.arc(cxl, cyl, R_RIM - 1, 0, Math.PI * 2);
      ctx.strokeStyle = STEEL;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    list.forEach((p, i) => {
      const a0 = rot + i * seg;
      const a1 = a0 + seg;

      /* segment body */
      ctx.beginPath();
      ctx.moveTo(cxl, cyl);
      ctx.arc(cxl, cyl, R_RIM - 1, a0, a1);
      ctx.closePath();
      ctx.fillStyle = p.isEmpty
        ? OBSIDIAN
        : p.color && p.color !== OBSIDIAN
          ? p.color
          : GUNMETAL;
      ctx.fill();
      ctx.strokeStyle = "#303030";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      /* prize accent arc near the rim */
      if (!p.isEmpty) {
        ctx.beginPath();
        ctx.arc(cxl, cyl, R_ACCENT, a0 + 0.045, a1 - 0.045);
        ctx.strokeStyle = p.isEmpty ? FOG : PAPER;
        ctx.globalAlpha = 0.9;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      /* landed pulse highlight */
      if (landedRef.current === i) {
        const k = 0.5 + 0.5 * Math.sin(t / 300);
        ctx.beginPath();
        ctx.moveTo(cxl, cyl);
        ctx.arc(cxl, cyl, R_RIM - 1, a0, a1);
        ctx.closePath();
        ctx.fillStyle = TICKUP;
        ctx.globalAlpha = 0.10 + 0.10 * k;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(cxl, cyl, R_RIM - 2, a0 + 0.03, a1 - 0.03);
        ctx.strokeStyle = TICKUP;
        ctx.lineWidth = 2.5;
        ctx.globalAlpha = 0.55 + 0.4 * k;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    });

    /* ---- upright, always-readable labels ---- */
    list.forEach((p, i) => {
      const mid = rot + (i + 0.5) * seg;
      const x = cxl + Math.cos(mid) * R_LABEL;
      const y = cyl + Math.sin(mid) * R_LABEL;
      const lines = layoutLabel(p.label);
      const lh = 13;
      const total = lines.length * lh;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      lines.forEach((ln, li) => {
        ctx.font = `700 ${ln.size}px Archivo, Inter, sans-serif`;
        ctx.fillStyle = p.isEmpty ? IRON : PAPER;
        ctx.fillText(
          ln.text,
          x,
          y - total / 2 + lh / 2 + li * lh,
        );
      });
    });

    /* ---- boundary notches on the rim ---- */
    list.forEach((_, i) => {
      const a = rot + i * seg;
      const nx = Math.cos(a);
      const ny = Math.sin(a);
      const pOut = { x: nx * R_OUT, y: ny * R_OUT };
      const pIn = { x: nx * (R_RIM - 0), y: ny * (R_RIM - 0) };
      const side = 4.5;
      const perp = { x: -ny, y: nx };
      ctx.beginPath();
      ctx.moveTo(pOut.x, pOut.y);
      ctx.lineTo(pIn.x + perp.x * side, pIn.y + perp.y * side);
      ctx.lineTo(pIn.x - perp.x * side, pIn.y - perp.y * side);
      ctx.closePath();
      ctx.fillStyle = STEEL;
      ctx.fill();
    });

    /* ---- hub with HR monogram ---- */
    ctx.beginPath();
    ctx.arc(cxl, cyl, R_HUB, 0, Math.PI * 2);
    ctx.fillStyle = OBSIDIAN;
    ctx.fill();
    ctx.strokeStyle = IRON;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cxl, cyl, R_HUB - 7, 0, Math.PI * 2);
    ctx.strokeStyle = "#2e2e2e";
    ctx.lineWidth = 1;
    ctx.stroke();
    /* hub intentionally left without text */

    ctx.restore();

    /* ---- needle (drawn last, above the wheel) ---- */
    const kick = kickRef.current;
    const pivot = { x: cx, y: 6 * scale + 2 };
    const len = 40 * scale;
    ctx.save();
    ctx.translate(pivot.x, pivot.y);
    ctx.rotate(kick * 0.3);
    const halfW = 9 * scale;
    ctx.beginPath();
    ctx.moveTo(0, -4 * scale);
    ctx.lineTo(halfW, 0);
    ctx.lineTo(0, len);
    ctx.lineTo(-halfW, 0);
    ctx.closePath();
    ctx.fillStyle = PAPER;
    ctx.fill();
    ctx.strokeStyle = OBSIDIAN;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    /* pivot pin */
    ctx.beginPath();
    ctx.arc(0, 0, 3.5 * scale, 0, Math.PI * 2);
    ctx.fillStyle = OBSIDIAN;
    ctx.fill();
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  };

  /* ---------- single rAF loop: idle drift + kick decay + spin ---------- */
  useEffect(() => {
    if (typeof window === "undefined") return;
    reducedRef.current =
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;

    const step = (now: number) => {
      const dt = lastTRef.current ? Math.min(0.05, (now - lastTRef.current) / 1000) : 0;
      lastTRef.current = now;

      /* spin animation toward the server index */
      const sp = spinRef.current;
      if (sp) {
        const k = Math.min(1, (now - sp.start) / SPIN_MS);
        const eased = 1 - Math.pow(1 - k, 4); // easeOutQuart
        angleRef.current = sp.from + (sp.to - sp.from) * eased;
        if (k >= 1) spinRef.current = null;
      } else if (!reducedRef.current) {
        /* idle drift keeps the wheel alive */
        angleRef.current += dt * IDLE_SPEED;
      }

      /* boundary-crossing needle kicks */
      const list = prizesRef.current;
      if (list.length > 0) {
        const seg = (Math.PI * 2) / list.length;
        const edge = Math.floor((angleRef.current - NEEDLE_A) / seg);
        if (lastEdgeRef.current === -1) lastEdgeRef.current = edge;
        else if (edge !== lastEdgeRef.current) {
          lastEdgeRef.current = edge;
          kickRef.current = 1;
        }
      }
      kickRef.current *= Math.exp(-dt * 9);
      if (kickRef.current < 0.001) kickRef.current = 0;

      draw(now);
      animRef.current = requestAnimationFrame(step);
    };
    animRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* keep the canvas crisp when the layout width changes */
  useEffect(() => {
    const onResize = () => {
      const el = canvasRef.current;
      if (el) setSize(el.clientWidth || SIZE);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  /* animate to the server-chosen segment when targetIndex arrives */
  useEffect(() => {
    if (targetIndex == null || prizes.length === 0) return;
    landedRef.current = null;
    lastEdgeRef.current = -1;

    const seg = (Math.PI * 2) / prizes.length;
    const targetMid = targetIndex * seg + seg / 2;
    /* rot ≡ NEEDLE_A - targetMid (mod 2π), reached after N clockwise turns */
    const base = NEEDLE_A - targetMid;
    const minFinal = angleRef.current + Math.PI * 2 * (reducedRef.current ? 1.5 : SPIN_TURNS);
    const k = Math.ceil((minFinal - base) / (Math.PI * 2));
    const final = base + k * Math.PI * 2;

    spinRef.current = {
      from: angleRef.current,
      to: final,
      start: performance.now(),
    };
    /* reveal the landed pulse once the wheel stops */
    const ms = reducedRef.current ? (SPIN_MS / 4300) * 1600 : SPIN_MS;
    const timer = window.setTimeout(() => {
      landedRef.current = targetIndex;
    }, ms);
    return () => window.clearTimeout(timer);
  }, [targetIndex, prizes.length]);

  return (
    <div className="relative mx-auto w-full max-w-[360px]">
      <canvas
        ref={canvasRef}
        style={{ width: "100%", aspectRatio: "1 / 1" }}
        className="block h-auto touch-pan-y select-none"
        role="img"
        aria-label="Wheel of fortune"
      />
      <button
        type="button"
        onClick={onSpin}
        disabled={disabled || spinning}
        className="mt-6 flex h-14 w-full items-center justify-center bg-paper font-head text-[12px] font-bold uppercase tracking-[0.24em] text-obsidian transition-colors duration-200 hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
        style={{ transitionTimingFunction: "linear" }}
      >
        {label}
      </button>
    </div>
  );
}
