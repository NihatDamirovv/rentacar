"use client";

/* ============================================================
   ROLLS-ROYCE GHOST — hero car #2
   User-uploaded Sketchfab GLB, re-packed offline (scripts/
   pack_ghost_*.py|js) with Draco geometry + re-encoded textures
   from 15.9 MB to 1.6 MB, self-hosted at /models/ghost.glb
   (decoders shared with the G63 at /draco/).

   The export carries no useful node names (everything is
   "g"/"defaultMaterial") but its MATERIALS are descriptive —
   so the lamps are found by material name and the wheels by
   geometry: the rotating parts (rim + tire meshes) are grouped
   into 4 wheels by world-centroid proximity (see the wheel
   finder below for why origins can't be used).
   ============================================================ */

import * as THREE from "three";
import { useGLTF } from "@react-three/drei";
import {
  buildCarSetup,
  type CarSetup,
  type MaterialPassResult,
} from "./car-setup";

export const GHOST_URL = "/models/ghost.glb";
const TARGET_LENGTH = 5.2; // meters — the Ghost is a longer wheelbase than the G63

/* start fetching the GLB the moment this module loads */
useGLTF.preload(GHOST_URL, "/draco/");

const HEAD_MAT_NAMES = new Set([
  "headlight_beam_shad",
  "hdlight_inner_chrome_shad",
  "hdlight_inner_glass_shad",
  "small_light_shad",
]);
const TAIL_MAT_NAMES = new Set([
  "brake_light_glass_shad",
  "tailinght_inner_glass_shad",
  "tailight_red_strip_shad",
  "tailight_int_chrome_shad",
]);

/* ---------- Ghost material pass (named Sketchfab materials) ---------- */

function ghostMaterialPass(scene: THREE.Group): MaterialPassResult {
  let head: THREE.MeshStandardMaterial | null = null;
  let tail: THREE.MeshStandardMaterial | null = null;

  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      const m = mat as THREE.MeshStandardMaterial;
      if (!m || !(m as unknown as { isMeshStandardMaterial?: boolean }).isMeshStandardMaterial)
        continue;
      const name = m.name || "";

      if (name === "primary_paint_shad" || name === "secondary_paint_shad") {
        /* Black Badge gloss — deep black clearcoat; the chrome
           grille / Spirit of Ecstasy carry the contrast */
        m.color.set("#0b0d11");
        m.metalness = 0.72;
        m.roughness = 0.22;
        if ((m as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial) {
          const p = m as THREE.MeshPhysicalMaterial;
          p.clearcoat = 1;
          p.clearcoatRoughness = 0.06;
        }
        m.envMapIntensity = 1.9;
      } else if (name === "headlight_beam_shad") {
        head = m;
        m.emissive = new THREE.Color("#f6f9ff");
        m.emissiveIntensity = 0.15;
        m.roughness = 0.35;
      } else if (name === "tailight_red_strip_shad") {
        tail = m;
        m.emissive = new THREE.Color("#ff2010");
        m.emissiveIntensity = 0.25;
      } else if (name === "small_light_shad") {
        /* DRL — a faint constant glow */
        m.emissive = new THREE.Color("#eef2ff");
        m.emissiveIntensity = 0.5;
      } else if (
        name === "ext_chrome_shad" ||
        name === "tailight_int_chrome_shad" ||
        name === "hdlight_inner_chrome_shad"
      ) {
        /* bright chrome — the Rolls-Royce jewellery */
        m.metalness = 1;
        m.roughness = 0.12;
        m.envMapIntensity = 2.3;
      } else if (name === "rim_shad") {
        m.metalness = 1;
        m.roughness = 0.16;
        m.envMapIntensity = 2.0;
      } else if (name === "wheel_rubber_shad") {
        m.color.set("#0c0c0d");
        m.metalness = 0;
        m.roughness = 0.92;
      } else if (name === "brake_shad") {
        m.metalness = 0.85;
        m.roughness = 0.4;
      } else if (
        name === "windshield_shad1" ||
        name === "light_glass_shad" ||
        name === "mirror_glass_shad" ||
        name === "hdlight_inner_glass_shad" ||
        name === "extra_light_glass_shad" ||
        name === "brake_light_glass_shad" ||
        name === "tailinght_inner_glass_shad"
      ) {
        m.envMapIntensity = 2.2;
        m.roughness = 0.05;
      } else if (name === "ext_matte_shad") {
        m.metalness = 0.1;
        m.roughness = 0.85;
      } else if (name === "ext_gloss_shad") {
        m.metalness = 0.6;
        m.roughness = 0.28;
        m.envMapIntensity = 1.6;
      } else {
        m.envMapIntensity = Math.max(m.envMapIntensity ?? 1, 1.2);
      }
    }
  });

  return { head, tail };
}

/* ---------- Ghost wheel finder ----------

   The export bakes all geometry into world space — every node's
   translation is [0,0,0] — so wheel meshes CANNOT be found or
   grouped by object origin (the old quadrant-of-origin grouping
   lumped all 4 wheels into ONE cluster, spinning them around a
   single pivot at the car's center: wheels visibly tore out of
   their arches and swept in vertical circles).

   Instead each mesh's WORLD bbox center (geometry bounds through
   matrixWorld) is computed, and the rotating parts (rim + tire —
   concentric, verified offline in scripts/check-ghost-wheels.js:
   4 clusters of 5 parts each, wheel Ø 0.276 raw ≈ 0.72 m) are
   single-linkage clustered by centroid distance. The brake meshes
   stay OUT of the rotating clusters on purpose: the group mixes
   the disc (concentric) with the CALIPER (offset 0.058 behind the
   hub) — a caliper orbiting the hub reads as broken, and a static
   disc hidden behind spinning spokes is invisible, so rim+tire
   only is the professional choice. */

const ROTATE_MAT_NAMES = new Set(["rim_shad", "wheel_rubber_shad"]);
/* intra-wheel centroid spread ≈ 0.07 raw units, inter-wheel ≥ 0.61 —
   any threshold in between separates; 0.15 sits safely mid-gap */
const WHEEL_CLUSTER_TH = 0.15;

function ghostFindWheels(scene: THREE.Group): THREE.Object3D[][] {
  /* rotating parts with world-space bbox centers */
  const parts: Array<{ obj: THREE.Object3D; c: THREE.Vector3 }> = [];
  scene.updateMatrixWorld(true);
  const box = new THREE.Box3();
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const isWheelPart = mats.some((m) =>
      ROTATE_MAT_NAMES.has((m as THREE.MeshStandardMaterial)?.name ?? ""),
    );
    if (!isWheelPart) return;
    box.makeEmpty();
    box.expandByObject(mesh);
    if (box.isEmpty()) return;
    parts.push({ obj: o, c: box.getCenter(new THREE.Vector3()) });
  });

  if (parts.length < 4) return [];

  /* single-linkage clustering on centroid distance */
  const remaining = parts.slice();
  const clusters: THREE.Object3D[][] = [];
  while (remaining.length > 0) {
    const seed = remaining.shift()!;
    const group = [seed];
    let grew = true;
    while (grew) {
      grew = false;
      for (let i = 0; i < remaining.length; i++) {
        const p = remaining[i];
        const near = group.some(
          (q) => q.c.distanceTo(p.c) < WHEEL_CLUSTER_TH,
        );
        if (near) {
          group.push(remaining.splice(i, 1)[0]);
          grew = true;
          break;
        }
      }
    }
    clusters.push(group.map((g) => g.obj));
  }

  /* expect exactly 4 wheels; keep the 4 part-richest clusters and
     fold any stray splinters into their nearest wheel so the spin
     pivots can never be built around a fragment */
  if (clusters.length > 4) {
    clusters.sort((a, b) => b.length - a.length);
    const keep = clusters.slice(0, 4);
    const centers = keep.map((cl) => {
      const b = new THREE.Box3();
      for (const w of cl) b.expandByObject(w);
      return b.getCenter(new THREE.Vector3());
    });
    for (const extra of clusters.slice(4)) {
      const b = new THREE.Box3();
      for (const w of extra) b.expandByObject(w);
      const c = b.getCenter(new THREE.Vector3());
      let best = 0;
      for (let i = 1; i < 4; i++)
        if (centers[i].distanceTo(c) < centers[best].distanceTo(c)) best = i;
      keep[best].push(...extra);
    }
    return keep;
  }
  return clusters;
}

/* ---------- orientation probe: lamp material names ---------- */

function ghostFrontRearZ(scene: THREE.Group) {
  const frontZ = avgMatZ(scene, HEAD_MAT_NAMES);
  const rearZ = avgMatZ(scene, TAIL_MAT_NAMES);
  return { frontZ, rearZ };
}

function avgMatZ(root: THREE.Object3D, names: Set<string>) {
  const sum = new THREE.Vector3();
  let n = 0;
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (names.has((mat as THREE.MeshStandardMaterial)?.name ?? "")) {
        sum.add(o.getWorldPosition(new THREE.Vector3()));
        n++;
        break;
      }
    }
  });
  return n ? sum.z / n : null;
}

const setupCache = new WeakMap<THREE.Group, CarSetup>();

export function buildGhostSetup(scene: THREE.Group): CarSetup {
  let s = setupCache.get(scene);
  if (!s) {
    s = buildCarSetup(scene, {
      materialPass: ghostMaterialPass,
      findWheelClusters: ghostFindWheels,
      frontRearZ: ghostFrontRearZ,
      targetLength: TARGET_LENGTH,
    });
    setupCache.set(scene, s);
  }
  return s;
}
