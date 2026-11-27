"use client";

/* ============================================================
   HERO CARS — the two-car relay scroll choreography (v2)
   Both hero cars trade the stage's origin spot mid-scroll like
   a real handover, and every movement is a real car movement:

     P0 entrance + P1 side profile   → G63 stars (parked, solid)
     P1→P2 (~.29-.42)                → G63 launches off toward +Z
                                       (screen-LEFT) and the
                                       ROLLS-ROYCE GHOST sweeps
                                       in from −Z (screen-RIGHT),
                                       braking onto the vacated
                                       spot — parked BEFORE the
                                       P2 copy is fully lit
     P2 rear 3/4 (full .41-.47)      → GHOST stars, parked solid
     P2→P3 (~.50-.67)                → GHOST launches off nose-
                                       first into the fog; the
                                       G63 glides back in from −Z
                                       and is parked BEFORE the
                                       P3 copy is fully lit
     P3 top-down (full .68-.75)      → G63 stars
     FINALE (~.84-.92)               → the G63 holds its P3 mark
                                       while the GHOST glides up
                                       its left-hand lane and
                                       parks BESIDE it — the two
                                       sit SIDE BY SIDE, and the
                                       Rig's finale look-shift
                                       centers the PAIR under the
                                       CTA before it lands (.93)

   REALISM RULES (v2):
   • every position is a PURE function of the damped scroll t —
     scrub-safe and physical in both scroll directions
   • departures accelerate (ease-in) and leave the frame AT
     SPEED; arrivals sweep in at speed and BRAKE to the mark —
     no car ever decelerates out of frame or creeps in from a
     standstill
   • wheels roll ONLY with true travel — spin integrates the
     travelled distance over the measured wheel radius, so
     parked wheels sit STATIONARY and backward scrubs roll them
     backward (BOTH cars rotate on their own axles: the Ghost's
     rims + tires were clustered by centroid, and the G63's
     wheels are carved out of its palette body mesh at load —
     see ghost-model.ts / g63-model-glb.tsx; the Ghost's brake
     calipers stay with the body)
   • the body noses up on throttle and dips on braking
     (acceleration-driven, low-passed, sub-degree)
   • on curved paths the car STEERS — yaw follows the path
     tangent and settles straight (+Z) at every park
   • a car that has left the stage is HARD-HIDDEN (visible =
     false) — no silhouettes or tail-lights lingering in the
     fog background; re-entries fade in far offstage or behind
     the camera
   ============================================================ */

import * as THREE from "three";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import {
  applyCarFade,
  type CarSetup,
  type NumRef,
} from "./car-setup";
import { G63_URL, buildG63Setup } from "./g63-model-glb";
import { GHOST_URL, buildGhostSetup } from "./ghost-model";

/* eslint-disable react-hooks/immutability -- three.js scene
   objects are mutated in place inside useFrame (standard R3F
   practice); React never reads them during render */

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeInCubic = (x: number) => {
  const k = clamp01(x);
  return k * k * k;
};
const easeOutCubic = (x: number) => {
  const k = clamp01(x);
  return 1 - Math.pow(1 - k, 3);
};
const easeInOutCubic = (x: number) =>
  x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const smootherstep = (x: number) => {
  const k = clamp01(x);
  return k * k * k * (k * (k * 6 - 15) + 10);
};
/* window progress helper — u ∈ [0,1] inside [a,b], clamped outside */
const win = (t: number, a: number, b: number) =>
  b > a ? clamp01((t - a) / (b - a)) : t >= b ? 1 : 0;

/* ---------- path segments ----------
   Each car's timeline is an ordered, contiguous list of ground-
   plane segments ([x, z] space, +Z = nose-forward):
     star   — parked ON STAGE (visible, solid)
     staged — parked OFF STAGE (hard-hidden; also the invisible
              teleport pad between an exit and the next entrance)
     exit   — a departure: accelerates away, leaves at speed,
              dissolves out across the final 15% (deep fog)
     enter  — an arrival: sweeps in at speed and brakes to the
              mark; materializes across the first 20% when it
              follows a staged park (spawn is offstage / behind
              the camera). "inout" = a short slow reposition. */

type Pt = [number, number];

interface Seg {
  kind: "star" | "staged" | "exit" | "enter";
  t0: number;
  t1: number;
  from: Pt;
  to: Pt;
  /** optional cubic-bezier ground-path handles (curved drives) */
  ctrl?: [Pt, Pt];
  /** enter easing override */
  ease?: "out" | "inout";
  /** parked heading for star segments (radians, 0 = nose +Z).
      Enter paths that end in a parked-yaw slot carry the SAME
      heading as their end tangent, so the car flows into the pose
      without ever pivoting in place. */
  parkYaw?: number;
}

function segPoint(seg: Seg, k: number, out: { x: number; z: number }) {
  const x0 = seg.from[0];
  const z0 = seg.from[1];
  const x1 = seg.to[0];
  const z1 = seg.to[1];
  if (!seg.ctrl) {
    out.x = x0 + (x1 - x0) * k;
    out.z = z0 + (z1 - z0) * k;
    return;
  }
  const c0 = seg.ctrl[0];
  const c1 = seg.ctrl[1];
  const u = 1 - k;
  const a = u * u * u;
  const b = 3 * u * u * k;
  const c = 3 * u * k * k;
  const d = k * k * k;
  out.x = a * x0 + b * c0[0] + c * c1[0] + d * x1;
  out.z = a * z0 + b * c0[1] + c * c1[1] + d * z1;
}

function segEase(seg: Seg, w: number) {
  if (seg.kind === "exit") return easeInCubic(w);
  if (seg.kind === "enter")
    return seg.ease === "inout" ? easeInOutCubic(w) : easeOutCubic(w);
  return w;
}

function findSeg(segs: Seg[], t: number) {
  for (let i = segs.length - 1; i >= 0; i--) {
    if (t >= segs[i].t0) return i;
  }
  return 0;
}

function posAt(segs: Seg[], t: number, out: { x: number; z: number }) {
  const seg = segs[findSeg(segs, t)];
  segPoint(seg, segEase(seg, win(t, seg.t0, seg.t1)), out);
}

function visibleAt(segs: Seg[], t: number) {
  return segs[findSeg(segs, t)].kind !== "staged";
}

function fadeAt(segs: Seg[], t: number) {
  const i = findSeg(segs, t);
  const seg = segs[i];
  const span = seg.t1 - seg.t0;
  if (seg.kind === "staged") return 0;
  if (seg.kind === "exit") {
    /* dissolve out across the last 15% — deep in the fog by then */
    return 1 - smootherstep(win(t, seg.t1 - span * 0.15, seg.t1));
  }
  if (seg.kind === "enter" && i > 0 && segs[i - 1].kind === "staged") {
    /* materialize offstage / behind the camera across the first 20% */
    return smootherstep(win(t, seg.t0, seg.t0 + span * 0.2));
  }
  return 1;
}

/* ---------- the G63 relay timeline ----------
   Stars P0/P1 at the origin → launches off screen-LEFT as the P1
   copy dissolves → hidden while the Ghost owns the stage → glides
   back in (a gentle right-hand lane curve onto the mark) and
   then STARS the top-down straight through the finale — the
   Ghost comes to it. */
const G63_SEGS: Seg[] = [
  { kind: "star", t0: 0, t1: 0.285, from: [0, 0], to: [0, 0] },
  { kind: "exit", t0: 0.285, t1: 0.41, from: [0, 0], to: [0, 30] },
  { kind: "staged", t0: 0.41, t1: 0.575, from: [-0.9, -27], to: [-0.9, -27] },
  {
    kind: "enter",
    t0: 0.575,
    t1: 0.672,
    from: [-0.9, -27],
    to: [0, 0],
    ctrl: [
      [-0.85, -12],
      [0, -3.2],
    ],
  },
  /* the finale keeps the G63 right where P3 parked it — solid on
     the mark — while the Ghost glides in beside it (the Rig's
     finale look-shift recenters the PAIR under the CTA) */
  { kind: "star", t0: 0.672, t1: 1, from: [0, 0], to: [0, 0] },
];

/* ---------- the Ghost relay timeline ----------
   Spawned offstage → sweeps in from screen-RIGHT (a left-hand
   lane curve onto the vacated origin spot), parked before the P2
   copy is fully lit → stars P2 → launches off nose-first into
   the fog, hard-hidden at the end of the exit → FINALE: up its
   own left-hand lane and a late curl onto the slot directly
   BESIDE the parked G63 — the duo sits dead straight, side by
   side, centered by the Rig's finale look-shift. */
const GHOST_SEGS: Seg[] = [
  { kind: "staged", t0: 0, t1: 0.33, from: [1.1, -25], to: [1.1, -25] },
  {
    kind: "enter",
    t0: 0.33,
    t1: 0.408,
    from: [1.1, -25],
    to: [0, 0],
    ctrl: [
      [1.05, -10],
      [0, -2.6],
    ],
  },
  { kind: "star", t0: 0.408, t1: 0.5, from: [0, 0], to: [0, 0] },
  { kind: "exit", t0: 0.5, t1: 0.6, from: [0, 0], to: [0, 26] },
  { kind: "staged", t0: 0.6, t1: 0.84, from: [-0.9, -26], to: [-0.9, -26] },
  {
    kind: "enter",
    t0: 0.84,
    t1: 0.915,
    from: [-0.9, -26],
    to: [-2.4, 0.2],
    ctrl: [
      [-1.35, -8],
      [-2.5, -2.3],
    ],
  },
  { kind: "star", t0: 0.915, t1: 1, from: [-2.4, 0.2], to: [-2.4, 0.2] },
];

/* teleport-sized per-frame jumps (exit-end → staged pad) are not
   travel — clamped out so they can't spike the wheels or pitch */
const MAX_FRAME_TRAVEL = 2;

/* ---------- one car on the relay stage ---------- */

function HeroCar({
  url,
  build,
  segs,
  progressRef,
  introRef,
  onPart,
}: {
  url: string;
  build: (scene: THREE.Group) => CarSetup;
  segs: Seg[];
  progressRef: NumRef;
  introRef: NumRef;
  onPart?: () => void;
}) {
  const gltf = useGLTF(url, "/draco/");
  const setup = useMemo(() => build(gltf.scene), [gltf.scene, build]);

  const root = useRef<THREE.Group>(null); // stage position + body dynamics
  const norm = useRef<THREE.Group>(null); // scale + floor offset

  const anim = useRef<{ pivots: THREE.Group[] }>({ pivots: [] });

  /* mount the cached scene + pivots into the live normalizer */
  useEffect(() => {
    const g = norm.current;
    if (!g) return;
    g.scale.setScalar(setup.scale);
    g.position.copy(setup.offset);
    setup.pivots.forEach((p) => g.add(p));
    g.updateMatrixWorld(true);
    anim.current = { pivots: setup.pivots.slice() };
    return () => {
      setup.pivots.forEach((p) => g.remove(p));
      anim.current = { pivots: [] };
    };
  }, [setup]);

  useEffect(() => {
    onPart?.();
  }, [onPart]);

  const st = useRef({
    inited: false,
    spin: 0,
    pos: { x: 0, z: 0 },
    prev: { x: 0, z: 0 },
    ahead: { x: 0, z: 0 },
    tan: { x: 0, z: 1 },
    prevV: 0,
    pitch: 0,
    yaw: 0,
    lastFade: -1,
  });

  useFrame((_, rawDt) => {
    const r = root.current;
    if (!r) return;
    const dt = Math.min(0.05, rawDt);
    const s = st.current;
    const t = clamp01(progressRef.current);

    /* stage position + hard visibility (a car that has left the
       stage is never rendered — no background silhouettes) */
    posAt(segs, t, s.pos);
    r.position.x = s.pos.x;
    r.position.z = s.pos.z;
    r.visible = visibleAt(segs, t);

    /* whole-car fade (re-entry materialize / deep-fog dissolve) */
    const k = fadeAt(segs, t);
    if (Math.abs(k - s.lastFade) > 0.0035) {
      applyCarFade(setup, k);
      s.lastFade = k;
    }

    if (!s.inited) {
      s.prev.x = s.pos.x;
      s.prev.z = s.pos.z;
      s.inited = true;
    }

    /* travelled distance this frame, signed by the path's own
       forward tangent (posAt(t+ε) − posAt(t)) — so backward
       scrubs roll the wheels backward. Teleport-sized jumps
       (hidden pad swaps) are not travel. */
    let dx = s.pos.x - s.prev.x;
    let dz = s.pos.z - s.prev.z;
    let dist = Math.hypot(dx, dz);
    if (dist > MAX_FRAME_TRAVEL) dist = 0;

    posAt(segs, Math.min(1, t + 4e-4), s.ahead);
    const adx = s.ahead.x - s.pos.x;
    const adz = s.ahead.z - s.pos.z;
    const alen = Math.hypot(adx, adz);
    if (alen > 1e-9) {
      s.tan.x = adx / alen;
      s.tan.z = adz / alen;
    }
    const signed = dist > 1e-9 ? dx * s.tan.x + dz * s.tan.z : 0;

    /* wheels — TRUE rolling only: spin integrates travelled
       distance over the measured wheel radius. Parked wheels
       are stationary (that is what a parked car does). */
    if (setup.wheelRadius > 0.01) s.spin += signed / setup.wheelRadius;
    for (const p of anim.current.pivots) p.rotation.x = s.spin;

    /* steering — the body follows the path tangent while moving
       and settles into the segment's parked heading (default
       straight, +Z) when still — enter paths end on their slot's
       parkYaw, so the pose flows in without pivoting */
    const seg = segs[findSeg(segs, t)];
    const targetYaw = alen > 1e-9 ? Math.atan2(adx, adz) : (seg.parkYaw ?? 0);
    s.yaw += (targetYaw - s.yaw) * (1 - Math.exp(-dt * 9));
    r.rotation.y = s.yaw;

    /* suspension — nose up on throttle, dip on braking,
       low-passed and clamped sub-degree */
    const v = signed / Math.max(dt, 1e-4);
    const accel = (v - s.prevV) / Math.max(dt, 1e-4);
    s.prevV = v;
    const targetPitch = THREE.MathUtils.clamp(-accel * 0.00016, -0.012, 0.012);
    s.pitch += (targetPitch - s.pitch) * (1 - Math.exp(-dt * 5.5));
    r.rotation.x = s.pitch;

    s.prev.x = s.pos.x;
    s.prev.z = s.pos.z;

    /* lamps glow gently on load-in (lights "on") */
    const intro = clamp01(introRef.current);
    if (setup.head) setup.head.emissiveIntensity = 0.1 + intro * 2.6;
    if (setup.tail) setup.tail.emissiveIntensity = 0.2 + intro * 0.8;
  });

  return (
    <group ref={root}>
      <group ref={norm}>
        <primitive object={setup.scene} />
      </group>
    </group>
  );
}

/* ---------- both cars under one suspense boundary ---------- */

export function HeroCars({
  progressRef,
  introRef,
  onReady,
}: {
  progressRef: NumRef;
  introRef: NumRef;
  onReady?: () => void;
}) {
  /* both GLBs are resolved by the shared Suspense boundary before
     any HeroCar effect can run, so the first part-mounted callback
     genuinely means BOTH models are in — fire once, StrictMode-safe */
  const { gl, scene, camera, invalidate } = useThree();
  const warmFrames = useRef(-1);
  useFrame(() => {
    if (warmFrames.current >= 0 && warmFrames.current < 4) {
      warmFrames.current++; invalidate();
      if (warmFrames.current === 4) onReady?.();
    }
  });
  const fired = useRef(false);
  const part = useCallback(() => {
    if (fired.current) return;
    fired.current = true;
    // Compile materials behind the loader, then allow texture upload/render frames.
    gl.compileAsync(scene, camera).catch(() => {}).then(() => { warmFrames.current = 0; invalidate(); });
  }, [gl, scene, camera, invalidate]);

  return (
    <>
      <HeroCar
        url={G63_URL}
        build={buildG63Setup}
        segs={G63_SEGS}
        progressRef={progressRef}
        introRef={introRef}
        onPart={part}
      />
      <HeroCar
        url={GHOST_URL}
        build={buildGhostSetup}
        segs={GHOST_SEGS}
        progressRef={progressRef}
        introRef={introRef}
        onPart={part}
      />
    </>
  );
}
