"use client";

/* ============================================================
   MERCEDES-AMG G63 (W464) — hero car #1
   Draco-packed to 1.35 MB and self-hosted at /models/g63.glb
   with self-hosted decoders at /draco/.

   IMPORTANT — this GLB is a PALETTE export: 5 whole-body meshes
   (body kit 148k tris / seats / glass / headlight strip) with
   generic "PaletteMaterial00N" names and NO wheel nodes — the
   wheels are baked into the big body mesh. The named-material
   pass below therefore matches nothing on this file and the
   baked palette look ships as-is; the wheels are carved out of
   the body mesh at load by connected-component surgery (see
   g63FindWheels) so they can spin on their own axles.

   The generic normalization pipeline lives in car-setup.ts.
   ============================================================ */

import * as THREE from "three";
import { useGLTF } from "@react-three/drei";
import {
  buildCarSetup,
  type CarSetup,
  type MaterialPassResult,
} from "./car-setup";

export const G63_URL = "/models/g63.glb";
const TARGET_LENGTH = 4.6; // meters — matches the camera rail

/* start fetching the GLB the moment this module loads */
useGLTF.preload(G63_URL, "/draco/");

/* ---------- G63 material pass (named Sketchfab materials) ---------- */

function g63MaterialPass(scene: THREE.Group): MaterialPassResult {
  let led: THREE.MeshStandardMaterial | null = null;
  let tail: THREE.MeshStandardMaterial | null = null;

  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    // the car genuinely casts onto the floor (key softbox +
    // shadow-catcher plane) and self-shadows for depth
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      const m = mat as THREE.MeshStandardMaterial;
      if (!m || !(m as unknown as { isMeshStandardMaterial?: boolean }).isMeshStandardMaterial)
        continue;
      const name = m.name || "";

      if (name === "bodypaint") {
        // graphite clearcoat paint — the hero surface
        m.color.set("#17191d");
        m.metalness = 0.78;
        m.roughness = 0.26;
        if ((m as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial) {
          const p = m as THREE.MeshPhysicalMaterial;
          p.clearcoat = 1;
          p.clearcoatRoughness = 0.07;
        }
        m.envMapIntensity = 2.0;
      } else if (name === "G-class_lightled") {
        led = m;
        m.emissive = new THREE.Color("#ffffff");
        m.emissiveIntensity = 0.1;
        m.roughness = 0.4;
      } else if (name === "G-class_taillight_1") {
        tail = m;
        m.emissive = new THREE.Color("#ff2010");
        m.emissiveIntensity = 0.2;
      } else if (
        name === "AMG_silver" ||
        name === "radiator_silver" ||
        name === "exhausts_silver" ||
        name === "AMG_wheels_secondcolor"
      ) {
        m.metalness = 1;
        m.roughness = 0.2;
        m.envMapIntensity = 1.8;
      } else if (name === "AMG_wheels_color") {
        m.metalness = 0.9;
        m.roughness = 0.3;
        m.envMapIntensity = 1.5;
      } else if (name.startsWith("G-class_glass")) {
        m.envMapIntensity = 2.4;
        m.roughness = 0.05;
      } else {
        m.envMapIntensity = Math.max(m.envMapIntensity ?? 1, 1.25);
      }
    }
  });

  return { head: led, tail };
}

/* ---------- G63 wheel finder: connected-component surgery ----------
   The export bakes the wheels into one of its whole-body meshes
   (the palette "carbon kit" mesh, ~148k tris) with no wheel nodes
   at all. But a tire is physically separated from its arch by an
   air gap, so inside that mesh every wheel is its own CONNECTED
   COMPONENT. The carver:

     1. scans EVERY big single-material mesh (which one holds the
        wheels is not knowable a priori — the richest mesh here is
        the 202k-tri body shell, which has NO wheels in it)
     2. splits each into connected components (union-find over
        shared vertices; a triangle soup is welded by quantized
        position first)
     3. classifies wheel blobs in world space — round in the Y-Z
        plane, narrow across the axle, hub near the ground
     4. clusters the survivors ACROSS meshes by hub proximity into
        exactly 4 wheels (a wheel is typically 1 fat tire ring +
        a dozen concentric rim fragments — everything shares the
        same axle line)
     5. carves each cluster into real Meshes pivoted at the axle
        center and rebuilds each host geometry without those
        triangles — pixel-identical rendering, but the wheels can
        now spin

   Verified live in-browser (scripts/probe-diag2.js): the body
   shell yields 0 candidates; the carbon mesh yields exactly the
   four hub columns (tires Ø 0.832 raw ≈ 0.81 m normalized — a
   true G63 tire — at hubs ±0.775, 0.441, ±1.47/−1.315). If
   anything unexpected is found the carver aborts and the wheels
   simply stay static (never breaks the page). */

const G63_SCAN_MIN_FACES = 5000; // meshes worth scanning
const G63_WHEEL_MIN_D = 0.45; // wheel diameter range (raw units)
const G63_WHEEL_MAX_D = 1.2;
const G63_WHEEL_MAX_WIDTH = 0.5; // across the axle
const G63_WHEEL_MAX_CY = 0.75; // hub height above the floor
const G63_WHEEL_MAX_SKEW = 0.3; // |Ø_y − Ø_z| (roundness)
const G63_WHEEL_MIN_TRIS = 100;
const G63_WHEEL_CLUSTER_TH = 0.35; // intra-wheel ≤ 0.31, inter-wheel ≥ 1.5

interface G63Part {
  faces: number[]; // face ids in the host geometry
  wMin: THREE.Vector3;
  wMax: THREE.Vector3;
  wCenter: THREE.Vector3;
}

/** world-space bbox of a local-space sub-box (all 8 corners) */
function worldBox(
  mn: [number, number, number],
  mx: [number, number, number],
  m: THREE.Matrix4,
  outMin: THREE.Vector3,
  outMax: THREE.Vector3,
) {
  const v = new THREE.Vector3();
  outMin.set(1e9, 1e9, 1e9);
  outMax.set(-1e9, -1e9, -1e9);
  for (let i = 0; i < 8; i++) {
    v.set(i & 1 ? mx[0] : mn[0], i & 2 ? mx[1] : mn[1], i & 4 ? mx[2] : mn[2]);
    v.applyMatrix4(m);
    outMin.min(v);
    outMax.max(v);
  }
}

/** extract `faces` into a fresh geometry (attributes + index remapped).
 * offset: subtract a hub position from the positions (wheel pivoting).
 * Returns null on any non-float32 attribute (safety bail-out). */
function carveGeometry(
  src: THREE.BufferGeometry,
  corner: Uint32Array,
  faces: number[],
  offset: THREE.Vector3 | null,
): THREE.BufferGeometry | null {
  const remap = new Map<number, number>();
  const used: number[] = [];
  const idx = new Uint32Array(faces.length * 3);
  for (let i = 0; i < faces.length; i++) {
    for (let k = 0; k < 3; k++) {
      const v = corner[faces[i] * 3 + k];
      let nv = remap.get(v);
      if (nv === undefined) {
        nv = used.length;
        remap.set(v, nv);
        used.push(v);
      }
      idx[i * 3 + k] = nv;
    }
  }
  const dst = new THREE.BufferGeometry();
  for (const name of Object.keys(src.attributes)) {
    const sa = src.attributes[name] as THREE.BufferAttribute;
    if (!(sa.array instanceof Float32Array)) return null;
    const out = new Float32Array(used.length * sa.itemSize);
    for (let i = 0; i < used.length; i++) {
      const v = used[i] * sa.itemSize;
      const d = i * sa.itemSize;
      for (let c = 0; c < sa.itemSize; c++) out[d + c] = sa.array[v + c];
    }
    if (offset && name === "position") {
      for (let i = 0; i < used.length; i++) {
        const d = i * 3;
        out[d] -= offset.x;
        out[d + 1] -= offset.y;
        out[d + 2] -= offset.z;
      }
    }
    dst.setAttribute(name, new THREE.BufferAttribute(out, sa.itemSize, sa.normalized));
  }
  dst.setIndex(new THREE.BufferAttribute(idx, 1));
  return dst;
}

/** connected-component analysis of one mesh: corner→vertex ids,
 * every component's face list + world bbox (matrixWorld must be
 * current). Returns null if the mesh can't be analyzed. */
function analyzeMesh(mesh: THREE.Mesh): { corner: Uint32Array; parts: G63Part[] } | null {
  const geo = mesh.geometry;
  const posA = geo.attributes.position;
  if (!posA) return null;
  const faceCount = Math.floor((geo.index ? geo.index.count : posA.count) / 3);
  if (faceCount === 0) return null;

  /* corner → vertex ids (the index buffer, or welded positions) */
  let corner: Uint32Array;
  let vertCount: number;
  if (geo.index) {
    corner = new Uint32Array(geo.index.array as ArrayLike<number>);
    vertCount = posA.count;
  } else {
    const weld = new Map<string, number>();
    corner = new Uint32Array(posA.count);
    const p = posA.array as ArrayLike<number>;
    for (let i = 0; i < posA.count; i++) {
      const key = `${Math.round(p[i * 3] * 1e4)}_${Math.round(p[i * 3 + 1] * 1e4)}_${Math.round(p[i * 3 + 2] * 1e4)}`;
      let id = weld.get(key);
      if (id === undefined) {
        id = weld.size;
        weld.set(key, id);
      }
      corner[i] = id;
    }
    vertCount = weld.size;
  }

  /* connected components — union-find over shared vertices */
  const parent = new Int32Array(vertCount);
  for (let i = 0; i < vertCount; i++) parent[i] = i;
  const find = (x: number): number => {
    let r = x;
    while (parent[r] !== r) r = parent[r];
    while (parent[x] !== r) {
      const nx = parent[x];
      parent[x] = r;
      x = nx;
    }
    return r;
  };
  for (let f = 0; f < faceCount; f++) {
    const a = find(corner[f * 3]);
    const b = find(corner[f * 3 + 1]);
    const c = find(corner[f * 3 + 2]);
    if (a !== b) parent[b] = a;
    if (a !== c) parent[c] = a;
  }
  const compFaces = new Map<number, number[]>();
  for (let f = 0; f < faceCount; f++) {
    const r = find(corner[f * 3]);
    let arr = compFaces.get(r);
    if (!arr) compFaces.set(r, (arr = []));
    arr.push(f);
  }

  /* component bboxes, world space */
  const p = posA.array as ArrayLike<number>;
  const parts: G63Part[] = [];
  for (const faces of compFaces.values()) {
    let x0 = 1e9,
      y0 = 1e9,
      z0 = 1e9,
      x1 = -1e9,
      y1 = -1e9,
      z1 = -1e9;
    for (const f of faces) {
      for (let k = 0; k < 3; k++) {
        const v = corner[f * 3 + k] * 3;
        const x = p[v],
          y = p[v + 1],
          z = p[v + 2];
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
        if (z < z0) z0 = z;
        if (z > z1) z1 = z;
      }
    }
    const wMin = new THREE.Vector3();
    const wMax = new THREE.Vector3();
    worldBox([x0, y0, z0], [x1, y1, z1], mesh.matrixWorld, wMin, wMax);
    parts.push({
      faces,
      wMin,
      wMax,
      wCenter: new THREE.Vector3().addVectors(wMin, wMax).multiplyScalar(0.5),
    });
  }
  return { corner, parts };
}

/** the wheel classifier — round in the world Y-Z plane, narrow
 * across the axle, hub near the ground, big enough to be a wheel */
function isWheelPart(part: G63Part): boolean {
  const sx = part.wMax.x - part.wMin.x;
  const sy = part.wMax.y - part.wMin.y;
  const sz = part.wMax.z - part.wMin.z;
  return (
    part.faces.length >= G63_WHEEL_MIN_TRIS &&
    sx < G63_WHEEL_MAX_WIDTH &&
    sy > G63_WHEEL_MIN_D &&
    sy < G63_WHEEL_MAX_D &&
    sz > G63_WHEEL_MIN_D &&
    sz < G63_WHEEL_MAX_D &&
    Math.abs(sy - sz) < G63_WHEEL_MAX_SKEW &&
    part.wCenter.y < G63_WHEEL_MAX_CY
  );
}

function g63FindWheels(scene: THREE.Group): THREE.Object3D[][] {
  scene.updateMatrixWorld(true);

  /* scan every big single-material mesh — which one baked the
     wheels in is not knowable a priori (here it is the 148k-tri
     carbon kit, NOT the richest 202k body shell) */
  const hosts: THREE.Mesh[] = [];
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || Array.isArray(m.material)) return;
    const faces = Math.floor(
      (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3,
    );
    if (faces >= G63_SCAN_MIN_FACES) hosts.push(m);
  });
  if (hosts.length === 0) return [];

  const corners = new Map<THREE.Mesh, Uint32Array>();
  const cands: Array<G63Part & { host: THREE.Mesh }> = [];
  for (const mesh of hosts) {
    const analysis = analyzeMesh(mesh);
    if (!analysis) continue;
    corners.set(mesh, analysis.corner);
    for (const part of analysis.parts) {
      if (isWheelPart(part)) cands.push({ ...part, host: mesh });
    }
  }

  /* cluster ACROSS meshes by hub proximity → exactly 4 wheels
     (each wheel = 1 fat tire ring + concentric rim fragments) */
  const clusters: Array<Array<G63Part & { host: THREE.Mesh }>> = [];
  for (const part of cands) {
    let placed = false;
    for (const cl of clusters) {
      if (cl.some((q) => q.wCenter.distanceTo(part.wCenter) < G63_WHEEL_CLUSTER_TH)) {
        cl.push(part);
        placed = true;
        break;
      }
    }
    if (!placed) clusters.push([part]);
  }
  if (clusters.length !== 4) {
    console.warn(`[g63] wheel surgery skipped: ${clusters.length} wheel clusters (expected 4)`);
    return [];
  }

  /* carve everything FIRST (pure reads), mutate only on full success */
  const carvedFaces = new Map<THREE.Mesh, Set<number>>();
  const wheels: Array<Array<{ host: THREE.Mesh; mesh: THREE.Mesh }>> = [];
  for (const cl of clusters) {
    const bb = new THREE.Box3();
    for (const part of cl) {
      bb.expandByPoint(part.wMin);
      bb.expandByPoint(part.wMax);
      let s = carvedFaces.get(part.host);
      if (!s) carvedFaces.set(part.host, (s = new Set()));
      for (const f of part.faces) s.add(f);
    }
    /* the tire's symmetric ring dominates the union bbox, so its
       center IS the axle — the wheel pivots on its true hub */
    const hubWorld = bb.getCenter(new THREE.Vector3());
    const byHost = new Map<THREE.Mesh, number[]>();
    for (const part of cl) {
      let arr = byHost.get(part.host);
      if (!arr) byHost.set(part.host, (arr = []));
      arr.push(...part.faces);
    }
    const pieces: Array<{ host: THREE.Mesh; mesh: THREE.Mesh }> = [];
    for (const [mesh, faces] of byHost) {
      const hubLocal = mesh.worldToLocal(hubWorld.clone());
      const g = carveGeometry(mesh.geometry, corners.get(mesh)!, faces, hubLocal);
      if (!g) return [];
      const w = new THREE.Mesh(g, mesh.material as THREE.Material);
      w.castShadow = mesh.castShadow;
      w.receiveShadow = mesh.receiveShadow;
      w.position.copy(hubLocal);
      pieces.push({ host: mesh, mesh: w });
    }
    wheels.push(pieces);
  }
  /* rebuilt hosts (only the ones that lost wheel triangles) */
  const rebuilt: Array<{ mesh: THREE.Mesh; geometry: THREE.BufferGeometry; old: THREE.BufferGeometry }> = [];
  for (const [mesh, faceSet] of carvedFaces) {
    const faceCount = Math.floor(
      (mesh.geometry.index ? mesh.geometry.index.count : mesh.geometry.attributes.position.count) / 3,
    );
    const kept: number[] = [];
    for (let f = 0; f < faceCount; f++) if (!faceSet.has(f)) kept.push(f);
    const g = carveGeometry(mesh.geometry, corners.get(mesh)!, kept, null);
    if (!g) return [];
    rebuilt.push({ mesh, geometry: g, old: mesh.geometry });
  }

  /* commit: wheel pieces become children of their hosts (same
     material, same transform); hosts rebuilt without the wheels */
  const out: THREE.Object3D[][] = [];
  for (const pieces of wheels) {
    for (const { host, mesh: w } of pieces) host.add(w);
    out.push(pieces.map((p) => p.mesh));
  }
  for (const { mesh, geometry, old } of rebuilt) {
    mesh.geometry = geometry;
    old.dispose();
  }
  return out;
}

/* ---------- orientation probe: lamp names ---------- */

function g63FrontRearZ(scene: THREE.Group) {
  const frontZ = avgZ(scene, (n) => n.toLowerCase().includes("headlight"));
  const rearZ = avgZ(scene, (n) => n.toLowerCase().includes("taillight"));
  return { frontZ, rearZ };
}

function avgZ(root: THREE.Object3D, match: (n: string) => boolean) {
  const sum = new THREE.Vector3();
  let n = 0;
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (match(o.name) && (o as THREE.Mesh).isMesh) {
      sum.add(o.getWorldPosition(new THREE.Vector3()));
      n++;
    }
  });
  return n ? sum.z / n : null;
}

const setupCache = new WeakMap<THREE.Group, CarSetup>();

export function buildG63Setup(scene: THREE.Group): CarSetup {
  let s = setupCache.get(scene);
  if (!s) {
    s = buildCarSetup(scene, {
      materialPass: g63MaterialPass,
      findWheelClusters: g63FindWheels,
      frontRearZ: g63FrontRearZ,
      targetLength: TARGET_LENGTH,
    });
    setupCache.set(scene, s);
  }
  return s;
}
