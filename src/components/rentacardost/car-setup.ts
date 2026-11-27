"use client";

/* ============================================================
   CAR SETUP — generic one-time normalization pipeline shared
   by the hero scroll scene's two cars (Mercedes-AMG G63 and
   Rolls-Royce Ghost). Extracted from the original G63 loader.

   On load a raw GLB is auto-normalized to the camera rail's
   stage conventions:
     • long axis rotated onto Z, headlights toward +Z
     • uniformly scaled to the model's target length (meters)
     • floored at y = 0 (tire contact, not underbody)
     • wheel meshes re-pivoted at true wheel centers so they
       can spin with scroll / driving
   The per-model specifics arrive as hooks: a material pass
   (aesthetics + lamp discovery), a wheel-cluster finder and a
   front/rear probe for orientation. A WeakMap cache makes
   setup StrictMode-safe per scene instance.
   ============================================================ */

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type NumRef = { current: number };

/** pointer drift ref shared by HeroScene → Rig ({x,y} in NDC) */
export type MouseRef = { current: { x: number; y: number } };

export interface FadeMat {
  mat: THREE.Material;
  transparent: boolean;
  opacity: number;
  depthWrite: boolean;
}

export interface CarSetup {
  scene: THREE.Group;
  pivots: THREE.Group[]; // wheel spin pivots, children of the normalizer
  scale: number;
  offset: THREE.Vector3;
  wheelRadius: number; // world-space (post-scale) wheel radius
  fadeMats: FadeMat[]; // every material, with originals — teleport fades
  head: THREE.MeshStandardMaterial | null; // headlamp emissive material
  tail: THREE.MeshStandardMaterial | null; // tail-lamp emissive material
}

export interface MaterialPassResult {
  head: THREE.MeshStandardMaterial | null;
  tail: THREE.MeshStandardMaterial | null;
}

export interface CarSetupHooks {
  /** per-model aesthetics + lamp material discovery */
  materialPass: (scene: THREE.Group) => MaterialPassResult;
  /** returns wheel meshes GROUPED per wheel (each inner array = one wheel) */
  findWheelClusters: (scene: THREE.Group) => THREE.Object3D[][];
  /** average world Z of front-most parts and rear-most parts (orientation probe) */
  frontRearZ: (
    scene: THREE.Group,
  ) => { frontZ: number | null; rearZ: number | null };
  /** normalized length in meters (the stage scale) */
  targetLength: number;
}

function avgWorldZ(root: THREE.Object3D, match: (o: THREE.Object3D) => boolean) {
  const sum = new THREE.Vector3();
  let n = 0;
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (match(o) && (o as THREE.Mesh).isMesh) {
      sum.add(o.getWorldPosition(new THREE.Vector3()));
      n++;
    }
  });
  return n ? sum.z / n : null;
}

export function buildCarSetup(
  scene: THREE.Group,
  hooks: CarSetupHooks,
): CarSetup {
  /* 1 — material pass (per-model aesthetics + lamps) */
  const { head, tail } = hooks.materialPass(scene);

  /* every material goes into the fade registry with its originals */
  const fadeMats: FadeMat[] = [];
  const seen = new Set<THREE.Material>();
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      if (!m || seen.has(m)) continue;
      seen.add(m);
      const sm = m as THREE.MeshStandardMaterial;
      fadeMats.push({
        mat: m,
        transparent: m.transparent,
        opacity: sm.opacity ?? 1,
        depthWrite: m.depthWrite,
      });
    }
  });

  /* 2 — orientation: long axis → Z, headlights → +Z */
  scene.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(scene);
  let size = box.getSize(new THREE.Vector3());
  if (size.x > size.z) scene.rotation.y += Math.PI / 2; // length onto Z

  scene.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(scene);

  const { frontZ, rearZ } = hooks.frontRearZ(scene);
  if (frontZ !== null && rearZ !== null && frontZ < rearZ) {
    scene.rotation.y += Math.PI;
    scene.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(scene);
  }

  size = box.getSize(new THREE.Vector3());
  const scale = hooks.targetLength / Math.max(size.z, 1e-6);
  const center = box.getCenter(new THREE.Vector3());

  /* floor contact = lowest point of the tires (fallback: whole box) */
  const clusters = hooks.findWheelClusters(scene);
  let floorY = box.min.y;
  let wheelRadius = 0;
  if (clusters.length > 0) {
    let wheelMinY = Infinity;
    const wbox = new THREE.Box3();
    for (const cluster of clusters) {
      wbox.makeEmpty();
      for (const w of cluster) wbox.expandByObject(w);
      if (!wbox.isEmpty()) wheelMinY = Math.min(wheelMinY, wbox.min.y);
    }
    if (isFinite(wheelMinY)) {
      floorY = Math.max(wheelMinY, box.min.y);
      /* wheel radius from the first cluster's height (all near-equal) */
      const c0 = new THREE.Box3();
      for (const w of clusters[0]) c0.expandByObject(w);
      if (!c0.isEmpty()) {
        const c0size = c0.getSize(new THREE.Vector3());
        /* the axle runs along X after normalization, so the wheel's
           DIAMETER spans Y and Z and X is merely its width */
        wheelRadius = (Math.max(c0size.y, c0size.z) / 2) * scale;
      }
    }
  }

  const offset = new THREE.Vector3(
    -center.x * scale,
    -floorY * scale,
    -center.z * scale,
  );

  /* 3 — wheel pivots at true wheel centers (per cluster) */
  const temp = new THREE.Group();
  temp.scale.setScalar(scale);
  temp.position.copy(offset);
  temp.add(scene);
  temp.updateMatrixWorld(true);

  const pivots: THREE.Group[] = [];
  const wb = new THREE.Box3();
  const wc = new THREE.Vector3();
  for (const cluster of clusters) {
    wb.makeEmpty();
    for (const w of cluster) wb.expandByObject(w);
    if (wb.isEmpty()) continue;
    wb.getCenter(wc);
    const pivot = new THREE.Group();
    temp.add(pivot);
    pivot.position.copy(temp.worldToLocal(wc.clone()));
    for (const w of cluster) pivot.attach(w);
    pivots.push(pivot);
  }

  /* 4 — static-body draw-call diet. Everything left under the
     scene is static (the wheels were just stolen into pivots OUT
     of this subtree), so meshes sharing a material can be merged
     into one: the Ghost's 169-mesh export folds down to ~30
     draw calls (main + shadow + reflection + contact passes all
     multiply the win ≈ 4×). Visuals are untouched — same
     materials, same triangles, same transforms — and empty
     intermediate nodes are pruned, static local matrices frozen. */
  mergeStaticByMaterial(scene);

  return { scene, pivots, scale, offset, wheelRadius, fadeMats, head, tail };
}

/* ---------- static-body merge (perf, visuals unchanged) ---------- */

function mergeStaticByMaterial(scene: THREE.Group) {
  scene.updateMatrixWorld(true);

  /* group static single-material meshes by (material, attribute
     signature) — only same-signature geometries can merge */
  const groups = new Map<string, THREE.Mesh[]>();
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    if (Array.isArray(m.material)) return; // multi-material: keep as-is
    if ((m as THREE.SkinnedMesh).isSkinnedMesh) return;
    if (Object.keys(m.geometry.morphAttributes).length > 0) return;
    const sig =
      Object.keys(m.geometry.attributes).sort().join("|") +
      (m.geometry.index ? "#i" : "");
    const key = `${(m.material as THREE.Material).uuid}:${sig}`;
    let arr = groups.get(key);
    if (!arr) groups.set(key, (arr = []));
    arr.push(m);
  });

  const stale: THREE.BufferGeometry[] = [];
  const invScene = new THREE.Matrix4().copy(scene.matrixWorld).invert();
  for (const meshes of groups.values()) {
    if (meshes.length < 2) continue;
    try {
      const needsFlat = meshes.some((m) => !m.geometry.index);
      const geos: THREE.BufferGeometry[] = [];
      for (const m of meshes) {
        /* bake each mesh's transform relative to the scene root —
           the Ghost's nodes are all identity, but stay general */
        const rel = new THREE.Matrix4().multiplyMatrices(invScene, m.matrixWorld);
        const g0 = m.geometry.clone();
        g0.applyMatrix4(rel);
        const g1 = needsFlat && g0.index ? g0.toNonIndexed() : g0;
        if (g1 !== g0) g0.dispose();
        geos.push(g1);
      }
      const merged = mergeGeometries(geos, false);
      for (const g of geos) g.dispose();
      if (!merged) continue; // incompatible after all — keep originals

      const first = meshes[0];
      const mesh = new THREE.Mesh(merged, first.material as THREE.Material);
      mesh.castShadow = first.castShadow;
      mesh.receiveShadow = first.receiveShadow;
      scene.add(mesh);
      for (const m of meshes) {
        m.parent?.remove(m);
        stale.push(m.geometry);
      }
    } catch {
      /* any surprise — keep the originals, visuals win */
    }
  }
  stale.forEach((g) => g.dispose());

  /* prune nodes the merge emptied out (the Ghost export carries
     hundreds of hollow wrappers) */
  const dead: THREE.Object3D[] = [];
  scene.traverse((o) => {
    if (o !== scene && !(o as THREE.Mesh).isMesh && o.children.length === 0) dead.push(o);
  });
  for (const o of dead) o.parent?.remove(o);

  /* freeze static local matrices — never recomposed again (the
     parents' world updates still propagate correctly) */
  scene.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.matrixAutoUpdate = false;
      o.updateMatrix();
    }
  });
  scene.updateMatrixWorld(true);
}

/** apply (or restore) a whole-car opacity fade — used around offstage
 *  teleports so a car never pops in a visible frame. k=1 → originals. */
export function applyCarFade(setup: CarSetup, k: number) {
  if (k >= 1) {
    for (const f of setup.fadeMats) {
      f.mat.transparent = f.transparent;
      (f.mat as THREE.MeshStandardMaterial).opacity = f.opacity;
      f.mat.depthWrite = f.depthWrite;
    }
    return;
  }
  const kk = Math.max(0, k);
  for (const f of setup.fadeMats) {
    f.mat.transparent = true;
    (f.mat as THREE.MeshStandardMaterial).opacity = f.opacity * kk;
    f.mat.depthWrite = kk > 0.6 && f.depthWrite;
  }
}
