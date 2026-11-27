"use client";

/* ============================================================
   HERO SCENE — cinematic 3D scroll animation (god-mode)
   The camera rides a Catmull-Rom path around the uploaded
   Mercedes-AMG G63 (W464) GLB on a black mirror studio floor.
   REALISM RIG:
   • soft PCF shadow maps + a 2048 key softbox that actually
     casts the car onto the floor (real directional shadow,
     not just a fake blob)
   • a transparent ShadowMaterial catcher plane laid over
     the mirror floor so the cast shadow survives reflections
   • automotive studio HDRI built offline from Lightformer
     strips (overhead softbox + vertical side strips + front
     and back panels) at 512px for crisp paint highlights
   • ACES filmic tone mapping with tuned exposure
   • PCFSoft + ContactShadows (ambient contact AO) stacked
   Progress comes from page scroll (damped externally, no
   springs). Wheels roll only with true travel (parked wheels
   sit stationary), the body pitches under acceleration and
   steers along its path, headlights ignite on load-in with
   volumetric floor spill.
   ============================================================ */

import * as THREE from "three";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  Environment,
  Lightformer,
  MeshReflectorMaterial,
  PerformanceMonitor,
  Sparkles,
} from "@react-three/drei";
import { HeroCars } from "./hero-cars";
import type { NumRef, MouseRef } from "./car-setup";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);

/* ---------- camera choreography (7 keyframes) ---------- */
const CAM_PATH: Array<[number, number, number]> = [
  [4.4, 0.72, 6.6], // t0    low close front 3/4 — headlight height
  [9.2, 1.5, 7.4], //  ~.14  pull back, rise
  [13.6, 1.15, 1.0], // ~.30  full side profile — wide, car sits left of the text column
  [8.6, 1.8, -7.8], //  ~.46  sweep into rear 3/4 (spare wheel)
  [1.8, 5.4, -10.6], // ~.62  climb high behind
  [0.7, 10.4, 0.7], //  ~.78  near top-down
  [10.2, 2.7, 11.2], // ~.96  launch back to the wide shot
];

const LOOK_PATH: Array<[number, number, number]> = [
  [1.8, 0.75, 0],
  [0.6, 1.05, 0],
  [1.1, 1.0, 0],
  [0, 0.95, 0],
  [0, 0.7, 0],
  [0, 0, 1.8], // near top-down — look past the nose so the car frames low
  [0, 1.0, 0],
];

const INTRO_CAM: [number, number, number] = [13, 8.5, 15];
const INTRO_LOOK: [number, number, number] = [0, 1.2, 0];

/* ---------- desktop-only framing (PC, lg ≥1024) ----------
   PC framing tweaks the phones/tablets keep without:
   1. ENTRANCE — the hero copy parks bottom-LEFT, but the stock first
      look target centered the G63 over it. The desktop variant
      slides the first look point ~3 units screen-left, so the car
      rides the RIGHT half of the frame, clear of the title block
      (the camera angle itself is untouched — only the aim).
   2. MIDDLE PHASES — each phase's copy parks toward one side of
      the frame (plates pulled toward center), and the stock rail
      centers the car over it. The Rig adds windowed framing
      offsets each frame (see its useFrame): a lateral pan that
      parks the car on the OPPOSITE side of the copy plus a
      dolly-in so the G63 reads ~10% larger (P1 text right → car
      LEFT, P2 text left → car RIGHT), and an authored P3 — the
      rail's high top-down ANGLE is kept but the camera rolls
      around the view axis so the car sits LENGTHWISE, centered
      directly under the top-band copy. The offsets ramp in/out
      exactly with the phase text windows (scroll-hero
      P1/P2/P3_WIN), so the entrance and finale beats stay
      byte-identical. RTL flips P1/P2 (the copy columns swap sides
      via logical margins).
   3. FINALE — the closing wide shot held the car a touch too far;
      the Rig dollies 25% of the way in through the last beat (see
      its useFrame). Done AFTER the curve sample on purpose, so the
      rail's arc-length calibration — what the phase-text windows
      are timed against — stays byte-identical. */
const LOOK_PATH_DESKTOP: Array<[number, number, number]> = [
  [-1.0, 0.75, 1.1], // t0 — car pushed to the right half, clear of the copy
  ...LOOK_PATH.slice(1), // pull-back onward returns to the stock rail
];

function v3(p: [number, number, number]) {
  return new THREE.Vector3(p[0], p[1], p[2]);
}

/* ---------- shooting stars (rare, subtle) ---------- */

const STREAK_LEN = 3.6;

function makeStreakTexture(): THREE.Texture | null {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 16;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  // tail → head: transparent → cool white → hot head
  const g = ctx.createLinearGradient(0, 0, 256, 0);
  g.addColorStop(0, "rgba(255,255,255,0)");
  g.addColorStop(0.7, "rgba(205,220,255,0.5)");
  g.addColorStop(0.9, "rgba(255,255,255,1)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 16);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function Meteor({ tex, seed }: { tex: THREE.Texture; seed: number }) {
  const mesh = useRef<THREE.Mesh>(null);
  const st = useRef({
    running: false,
    t: 0,
    /* ORIGINAL flight speed (1.15 s per streak) — the "3×" is in
       the PACING: the recurrence below is ~3× tighter than the
       original 6–12 s and a third meteor flies, so far more stars
       streak across the same sky at the same speed each */
    next: 0.7 + seed * 0.55 + Math.random() * 1.2,
    p0: new THREE.Vector3(),
    p1: new THREE.Vector3(),
  });
  const tmp = useMemo(
    () => ({
      head: new THREE.Vector3(),
      xhat: new THREE.Vector3(),
      dir: new THREE.Vector3(),
      q: new THREE.Quaternion(),
    }),
    [],
  );

  useFrame(({ camera }, dt) => {
    const m = mesh.current;
    const s = st.current;
    if (!m) return;
    s.t += dt;

    if (!s.running) {
      m.visible = false;
      if (s.t < s.next) return;
      // launch from a random point in the upper sky, falling on
      // a shallow diagonal — real meteors rarely go steep
      const x = (Math.random() * 2 - 1) * 13;
      s.p0.set(x, 5.5 + Math.random() * 4.5, -7 - Math.random() * 9);
      const dx = -(Math.sign(x) || 1) * (0.55 + Math.random() * 0.45);
      const dy = -(0.3 + Math.random() * 0.28);
      tmp.dir.set(dx, dy, 0).normalize();
      s.p1.copy(s.p0).addScaledVector(tmp.dir, 5.5 + Math.random() * 3);
      s.running = true;
      s.t = 0;
    }

    const k = Math.min(1, s.t / 1.15);
    m.visible = true;
    tmp.head.copy(s.p0).lerp(s.p1, k);
    // billboard toward the camera, then roll so the streak's local
    // +x (the bright head end) follows the motion on screen
    m.quaternion.copy(camera.quaternion);
    tmp.q.copy(camera.quaternion).invert();
    tmp.dir.copy(s.p1).sub(s.p0).normalize().applyQuaternion(tmp.q);
    m.rotateZ(Math.atan2(tmp.dir.y, tmp.dir.x));
    tmp.xhat.set(1, 0, 0).applyQuaternion(m.quaternion);
    m.position.copy(tmp.head).addScaledVector(tmp.xhat, -STREAK_LEN / 2 + 0.18);
    (m.material as THREE.MeshBasicMaterial).opacity = Math.sin(Math.PI * k) * 0.85;

    if (k >= 1) {
      s.running = false;
      s.t = 0;
      /* ~3× the original cadence (6–12 s → 1.5–3.8 s) so streaks
         are always around while scrolling */
      s.next = 1.5 + Math.random() * 2.3;
      m.visible = false;
    }
  });

  return (
    <mesh ref={mesh} visible={false}>
      <planeGeometry args={[STREAK_LEN, 0.05]} />
      <meshBasicMaterial
        map={tex}
        transparent
        opacity={0}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        fog={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

function Meteors({ tex }: { tex: THREE.Texture }) {
  return (
    <>
      <Meteor tex={tex} seed={0} />
      <Meteor tex={tex} seed={1} />
      <Meteor tex={tex} seed={2} />
    </>
  );
}

/* windowed bump that mirrors a phase text window [in, full, out]
   (scroll-hero P*_WIN) — used by the Rig's phase framing so the
   car slides to its side exactly as the copy lands and slides
   back as it leaves. THREE.MathUtils.smoothstep = clamped smooth
   ramp, softer than the text's linear fade. */
const phaseBump = (
  x: number,
  inA: number,
  inB: number,
  outA: number,
  outB: number,
) =>
  THREE.MathUtils.smoothstep(x, inA, inB) *
  (1 - THREE.MathUtils.smoothstep(x, outA, outB));

const UP = new THREE.Vector3(0, 1, 0);

function Rig({
  progressRef,
  introRef,
  mouseRef,
  rtl,
}: {
  progressRef: NumRef;
  introRef: NumRef;
  mouseRef: MouseRef;
  rtl?: boolean;
}) {
  const { camera } = useThree();

  /* portrait phones see a much narrower horizontal FOV — pull the
     whole camera orbit outward so the car frames smaller and leaves
     room for the typographic phases */
  const dist = useMemo(
    () =>
      typeof window !== "undefined" && window.innerWidth < 768 ? 1.62 : 1,
    [],
  );

  /* PC framing variant — entrance look + finale dolly (see
     LOOK_PATH_DESKTOP above for what/why) */
  const isDesktop = useMemo(
    () => typeof window !== "undefined" && window.innerWidth >= 1024,
    [],
  );

  const camCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        CAM_PATH.map((p) => v3([p[0] * dist, p[1] * dist, p[2] * dist])),
        false,
        "catmullrom",
        0.22,
      ),
    [dist],
  );
  const lookCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3(
        (isDesktop ? LOOK_PATH_DESKTOP : LOOK_PATH).map((p) =>
          v3([p[0] * dist * 0.6, p[1] * dist * 0.6, p[2] * dist * 0.6]),
        ),
        false,
        "catmullrom",
        0.22,
      ),
    [dist, isDesktop],
  );

  const pos = useMemo(() => new THREE.Vector3(), []);
  const look = useMemo(() => new THREE.Vector3(), []);
  const tmpA = useMemo(() => new THREE.Vector3(), []);
  const tmpB = useMemo(() => new THREE.Vector3(), []);
  const smMouse = useRef({ x: 0, y: 0 });

  useFrame((state, dt) => {
    const t = clamp01(progressRef.current);

    // smooth mouse drift
    const k = 1 - Math.exp(-dt * 4);
    smMouse.current.x += (mouseRef.current.x - smMouse.current.x) * k;
    smMouse.current.y += (mouseRef.current.y - smMouse.current.y) * k;

    camCurve.getPointAt(t, pos);
    lookCurve.getPointAt(t, look);

    // load-in blend: high & far → first keyframe
    const e = easeOutCubic(clamp01(introRef.current));
    tmpA.set(...INTRO_CAM);
    tmpB.set(...INTRO_LOOK);
    pos.lerpVectors(tmpA, pos, e);
    look.lerpVectors(tmpB, look, e);

    // subtle parallax — the scene answers the cursor
    tmpA.set(smMouse.current.x * 0.32, -smMouse.current.y * 0.2, 0);
    pos.add(tmpA);
    tmpB.set(smMouse.current.x * 0.12, 0, 0);
    look.add(tmpB);

    /* PC-only PHASE FRAMING — the three middle beats. Each phase's
       copy parks toward one side of the frame (plates pulled toward
       center); these windowed offsets (ramping exactly with the
       text windows) answer on the camera side:
         P1  text right  → car LEFT   (aim screen-right, past the tail)
         P2  text left   → car RIGHT  (aim screen-left, past the nose)
       both also DOLLY IN ~1 unit — the G63 reads ~10% larger now
       that the plates moved toward center and the halves need to
       fill; P3 keeps the rail's high top-down ANGLE but becomes an
       authored pose — the camera rolls around the view axis so the
       car sits LENGTHWISE (nose screen-right), the aim parks it
       centered directly UNDER the top-band copy, and a small dolly
       back keeps the full length inside the frame.
       All offsets ride the CURRENT screen axes (computed from the
       pre-offset pose), so they stay correct while the camera
       sweeps between keyframes. The windows start at .13 and end at
       .84 — the ENTRANCE and FINALE frames are never touched, and
       the finale dolly below still sees the stock rail pose.
       latK widens the lateral shifts on narrow (4:3/5:4) screens.
       RTL mirrors P1/P2 with the text columns. */
    if (isDesktop) {
      const w1 = phaseBump(t, 0.13, 0.2, 0.28, 0.36);
      const w2 = phaseBump(t, 0.36, 0.41, 0.47, 0.55);
      const w3 = phaseBump(t, 0.6, 0.68, 0.75, 0.84);
      if (w1 > 0.001 || w2 > 0.001 || w3 > 0.001) {
        const aspect = state.size.width / Math.max(1, state.size.height);
        const latK = THREE.MathUtils.clamp(1.55 / aspect, 0.85, 1.2);
        const side = rtl ? -1 : 1;

        tmpA.subVectors(look, pos).normalize(); // view axis (d̂)
        tmpB.crossVectors(tmpA, UP).normalize(); // screen-right (r)

        // P1 — car parks LEFT of the right-hand copy (mirrored RTL)
        look.addScaledVector(tmpB, 2.1 * latK * side * w1);
        // P2 — car parks RIGHT of the left-hand copy (mirrored RTL)
        look.addScaledVector(tmpB, -1.75 * latK * side * w2);

        // P1/P2 — dolly toward the subject so the car reads larger
        // in-frame (windows are disjoint, so the sum never doubles)
        pos.addScaledVector(tmpA, 1.2 * w1 + 1.0 * w2);

        // P3 — authored top-down beat: keep the rail's high angle,
        // re-aim so the car parks centered under the top text plate,
        // dolly back a touch so the length clears the frame. The
        // ROLL itself is driven below, EVERY frame, so it can never
        // freeze mid-window if a large damped step skips the ramp.
        if (w3 > 0.001) {
          const short = THREE.MathUtils.clamp(
            900 / Math.max(1, state.size.height),
            1,
            1.2,
          );
          look.lerp(tmpA.set(1.2 * short, 0, 0), w3);
          tmpA.subVectors(look, pos).normalize();
          pos.addScaledVector(tmpA, -1.5 * w3);
        }
      }

      // P3 roll drive — (0,1,0) → (1,0,0) along the window; world
      // +Z (the car's long axis) lands on screen-X (nose pointing
      // screen-right, lengthwise under the top-band copy). Written
      // EVERY desktop frame from w3 — including w3=0 — so a large
      // damped step that skips the ramp can never leave the camera
      // frozen mid-roll (entrance/finale always see stock (0,1,0)).
      camera.up.set(w3, 1 - w3, 0).normalize();
    }

    /* PC-only finale dolly-in — the closing wide shot kept the car
       a touch too distant; glide 25% of the way toward the subject
       across the final beat (CTA arrives at .86, rail ends at 1).
       Applied AFTER the curve sample so the rail's arc-length
       timing — what the text windows follow — is untouched, and
       symmetric in both scroll directions. */
    /* FINALE duo framing — the Ghost parks beside the G63 (which
       holds its P3 mark), so the PAIR's center sits ~1.25 units
       stage-left of the rail's look axis; glide the aim onto the
       pair center across the last beat so the duo reads centered
       under the CTA on every screen. World-space x shift — the
       same trick as the phase framing offsets, held to the end. */
    const duo = THREE.MathUtils.smoothstep(t, 0.85, 0.91);
    if (duo > 0.001) {
      tmpA.set(-1.2 * duo, 0, 0);
      look.add(tmpA);
    }

    /* PC-only finale dolly-in — the closing wide shot kept the car
       a touch too distant; glide 25% of the way toward the subject
       across the final beat (CTA arrives at .86, rail ends at 1).
       Applied AFTER the curve sample so the rail's arc-length
       timing — what the text windows follow — is untouched, and
       symmetric in both scroll directions. */
    if (isDesktop) {
      const k = THREE.MathUtils.smoothstep(t, 0.86, 1) * 0.25;
      tmpA.set(look.x - pos.x, look.y - pos.y, look.z - pos.z);
      pos.addScaledVector(tmpA, k);
    } else {
      /* MOBILE finale pull-back — the portrait frame is narrow;
         a fifth more distance lets the whole duo sit inside it
         with margin (desktop dollies IN instead, above) */
      const k = THREE.MathUtils.smoothstep(t, 0.86, 0.93) * 0.2;
      tmpA.set(pos.x - look.x, pos.y - look.y, pos.z - look.z);
      pos.addScaledVector(tmpA, k);
    }

    camera.position.copy(pos);
    camera.lookAt(look);
  });

  return null;
}

function SceneContent({
  progressRef,
  introRef,
  mouseRef,
  onReady,
  rtl,
}: {
  progressRef: NumRef;
  introRef: NumRef;
  mouseRef: MouseRef;
  onReady?: () => void;
  rtl?: boolean;
}) {
  const isMobile = useMemo(
    () => typeof window !== "undefined" && window.innerWidth < 768,
    [],
  );
  const reduceMotion = useMemo(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );
  const streak = useMemo(() => makeStreakTexture(), []);

  return (
    <>
      <fog attach="fog" args={["#060606", 16, 46]} />

      <Rig
        progressRef={progressRef}
        introRef={introRef}
        mouseRef={mouseRef}
        rtl={rtl}
      />

      {/* ===== studio lighting — automotive softbox rig =====
          key light genuinely CASTS the car onto the floor; a cool
          counter fill opens the shadow side; rim + fill carve the
          silhouette without neon */}
      <ambientLight intensity={0.17} />
      {/* key softbox — front-right overhead, real shadow caster */}
      <spotLight
        castShadow
        position={[6.2, 7.6, 4.6]}
        angle={0.6}
        penumbra={1}
        decay={0}
        intensity={1.32}
        color="#ffffff"
        shadow-mapSize-width={isMobile ? 512 : 1024}
        shadow-mapSize-height={isMobile ? 512 : 1024}
        shadow-bias={-0.0002}
        shadow-normalBias={0.02}
        shadow-camera-near={2}
        shadow-camera-far={28}
        shadow-radius={4}
      />
      {/* cool counter fill — opposite the key, opens the shadow
          side of the paint like a second studio window */}
      <spotLight
        position={[-6.8, 5.4, 6.0]}
        angle={0.66}
        penumbra={1}
        decay={0}
        intensity={0.42}
        color="#dfe8ff"
      />
      {/* rim — cool rear-left, defines the boxy shoulders */}
      <spotLight
        position={[-8.6, 4.9, -7.2]}
        angle={0.62}
        penumbra={1}
        decay={0}
        intensity={1.1}
        color="#dfe8ff"
      />
      {/* gentle front fill so the grille never crushes to black */}
      <pointLight position={[6.5, 1.6, 6.2]} decay={0} intensity={0.22} color="#f2f2f2" />

      <Suspense fallback={null}>
        <HeroCars
          progressRef={progressRef}
          introRef={introRef}
          onReady={onReady}
        />
      </Suspense>

      {/* ===== black mirror floor ===== */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[90, 90]} />
        <MeshReflectorMaterial
          blur={isMobile ? [0, 0] : [80, 20]}
          resolution={isMobile ? 128 : 256}
          mixBlur={0.9}
          mixStrength={9}
          roughness={0.72}
          depthScale={1.0}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          color="#050506"
          metalness={0.55}
          mirror={0.55}
        />
      </mesh>

      {/* real-shadow catcher — transparent plane that ONLY
          shows the cast shadow; laid a hair above the mirror so
          the car grounds optically under the key light */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.014, 0]}
        receiveShadow
      >
        <planeGeometry args={[60, 60]} />
        <shadowMaterial transparent opacity={0.88} color="#000000" />
      </mesh>

      {/* contact AO — grounds the tires, softer now that the
          directional key light does the heavy lifting */}
      {/* Moving cars use the key light shadow; skip the extra contact-shadow render pass. */}

      {/* slow studio dust — the night sky's stars */}
      <Sparkles
        count={isMobile ? 25 : 60}
        scale={[26, 9, 26]}
        position={[0, 4.5, 0]}
        size={2.2}
        speed={0.16}
        opacity={0.5}
        color="#d9e4ff"
      />

      {/* shooting stars — linear streaks at the ORIGINAL flight
          speed, but ~3× more of them (tighter recurrence + a third
          meteor) so the sky stays busy mid-scroll */}
      {!isMobile && !reduceMotion && streak && <Meteors tex={streak} />}

      {/* custom environment — offline lightformers, automotive
          strips (roof highlight + verticals + front/back panels) */}
      <Environment resolution={256} frames={1}>
        <color attach="background" args={["#050505"]} />
        {/* overhead softbox — the long paint streak */}
        <Lightformer
          form="rect"
          intensity={4.6}
          position={[0, 6.2, 0]}
          scale={[15, 5, 1]}
        />
        {/* vertical automotive strips — door reflections */}
        <Lightformer
          form="rect"
          intensity={3.2}
          position={[-7, 2.5, -4]}
          scale={[1, 7, 1]}
        />
        <Lightformer
          form="rect"
          intensity={3.2}
          position={[7, 2.5, -4]}
          scale={[1, 7, 1]}
        />
        {/* back panel */}
        <Lightformer
          form="rect"
          intensity={1.8}
          position={[0, 2.4, -10]}
          scale={[16, 3, 1]}
        />
        {/* front sweep */}
        <Lightformer
          form="rect"
          intensity={1.4}
          position={[0, 2.4, 10]}
          scale={[16, 3, 1]}
        />
        {/* hood hotspot — soft round reflection on the paint */}
        <Lightformer
          form="circle"
          intensity={2.2}
          position={[4, 5.4, 4]}
          scale={2.4}
        />
      </Environment>
    </>
  );
}

// Render at full image quality while interacting, then let the GPU rest.
function RenderOnInteraction({active, progressRef, introRef}: {active: boolean; progressRef: NumRef; introRef: NumRef}) {
  const invalidate = useThree(s => s.invalidate);
  const previous = useRef(-1);
  const awakeUntil = useRef(0);
  useEffect(() => {
    if (!active) return;
    const wake = () => { awakeUntil.current = performance.now() + 800; invalidate(); };
    wake();
    window.addEventListener('scroll', wake, {passive: true});
    window.addEventListener('pointermove', wake, {passive: true});
    window.addEventListener('resize', wake);
    return () => {window.removeEventListener('scroll', wake);window.removeEventListener('pointermove', wake);window.removeEventListener('resize', wake);};
  }, [active, invalidate]);
  useFrame(() => {
    const moving = Math.abs(progressRef.current - previous.current) > 0.00001;
    previous.current = progressRef.current;
    if (active && (moving || introRef.current < 1 || performance.now() < awakeUntil.current)) invalidate();
  });
  return null;
}

export default function HeroScene({
  progressRef,
  introRef,
  onReady,
  rtl,
  active = true,
}: {
  progressRef: NumRef;
  introRef: NumRef;
  onReady?: () => void;
  rtl?: boolean;
  active?: boolean;
}) {
  const mouse = useRef({ x: 0, y: 0 });

  /* adaptive quality — weak GPUs / phones drop pixel density
     automatically when the frame rate falls, and get it back
     when it recovers */
  const isMobile = useMemo(
    () => typeof window !== "undefined" && window.innerWidth < 768,
    [],
  );
  const maxDpr = isMobile ? 1.25 : 1.5;
  const [dpr, setDpr] = useState(isMobile ? 1 : maxDpr);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return (
    <Canvas
      shadows="soft"
      dpr={dpr}
      frameloop={active ? "demand" : "never"}
      gl={{ antialias: !isMobile, alpha: true, powerPreference: "high-performance" }}
      camera={{ fov: 33, near: 0.1, far: 140, position: INTRO_CAM }}
      onCreated={({ gl }) => {
        // filmic response curve — the paint gets a cinematic roll-off
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.12;
      }}
    >
      <PerformanceMonitor
        flipflops={3}
        onDecline={() => setDpr(1)}
        onIncline={() => setDpr(maxDpr)}
        onFallback={() => setDpr(1)}
      />
      <RenderOnInteraction active={active} progressRef={progressRef} introRef={introRef}/>
      <Suspense fallback={null}>
        <SceneContent
          progressRef={progressRef}
          introRef={introRef}
          mouseRef={mouse}
          onReady={onReady}
          rtl={rtl}
        />
      </Suspense>
    </Canvas>
  );
}
