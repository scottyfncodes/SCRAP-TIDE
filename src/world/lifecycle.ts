// GPU resource lifecycle (D10 B1, docs/perf/D10.md §12). three.js frees a geometry, material or texture's GPU memory
// only when `dispose()` is called; until this module, nothing ever was. Every ship rebuild (a vessel change, a bought
// upgrade, a crew change, a lazily loaded model) left the old ship's buffers, canvas textures and crew bone textures on
// the GPU.
//
// Ownership is two-sided, and both sides must agree before anything is released:
// - SHARED: resources the asset and material caches keep for reuse (loaded model scenes, the part and tint caches,
//   cached materials, the toon gradient) are marked here when they are created, and are never disposed.
// - LIVE: anything still referenced by the scene after the replacement is in place is never disposed.
// Only what the old object owned alone is released. One more guard: a geometry whose vertex buffers are shared with a
// kept geometry (the hero outline shell reuses its source's buffers) is left alone, because disposing a geometry frees
// its attributes' GPU buffers and a kept geometry's vertex array would still point at them.
import * as THREE from 'three';

// Strong references on purpose: the caches that create these keep them for the whole session anyway, and the release
// step must be able to enumerate the shared geometries' buffers (see above). Materials and textures need no enumeration.
const sharedGeometries = new Set<THREE.BufferGeometry>();
const shared = new WeakSet<object>();

/** Mark resources as owned by a cache: never released by `releaseDetached`. */
export function markShared(...items: (object | null | undefined)[]) {
  for (const x of items) {
    if (!x) continue;
    shared.add(x);
    if ((x as THREE.BufferGeometry).isBufferGeometry) sharedGeometries.add(x as THREE.BufferGeometry);
  }
}
export const isShared = (x: object) => shared.has(x);

/** Mark every geometry, material and texture under `root` as shared (a loaded model's source scene). */
export function markTreeShared(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) markShared(m.geometry);
    if ((m as unknown as THREE.SkinnedMesh).isSkinnedMesh) markShared((m as unknown as THREE.SkinnedMesh).skeleton);
    for (const mat of materialsOf(m)) {
      markShared(mat);
      for (const t of texturesOf(mat)) markShared(t);
    }
  });
}

function materialsOf(o: THREE.Object3D): THREE.Material[] {
  const m = (o as THREE.Mesh).material;
  return m ? ([] as THREE.Material[]).concat(m) : [];
}

/** The textures a material samples: its map slots and any texture uniforms (ShaderMaterial, onBeforeCompile). */
export function texturesOf(mat: THREE.Material): THREE.Texture[] {
  const out = new Set<THREE.Texture>();
  for (const v of Object.values(mat)) if (v && (v as THREE.Texture).isTexture) out.add(v as THREE.Texture);
  const u = (mat as THREE.ShaderMaterial).uniforms;
  if (u) for (const { value } of Object.values(u)) if (value && (value as THREE.Texture).isTexture) out.add(value as THREE.Texture);
  return [...out];
}

/** A geometry's GPU buffers: the index and each attribute (an interleaved attribute's buffer is its `data`). */
function buffersOf(g: THREE.BufferGeometry): object[] {
  const out: object[] = [];
  if (g.index) out.push(g.index);
  for (const a of Object.values(g.attributes)) out.push((a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a as THREE.InterleavedBufferAttribute).data : a);
  for (const list of Object.values(g.morphAttributes)) for (const a of list) out.push(a);
  return out;
}

interface Held {
  geometries: Set<THREE.BufferGeometry>;
  materials: Set<THREE.Material>;
  textures: Set<THREE.Texture>;
  skeletons: Set<THREE.Skeleton>;
}

function collect(root: THREE.Object3D): Held {
  const h: Held = { geometries: new Set(), materials: new Set(), textures: new Set(), skeletons: new Set() };
  root.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (m.geometry) h.geometries.add(m.geometry);
    for (const mat of materialsOf(m)) {
      h.materials.add(mat);
      for (const t of texturesOf(mat)) h.textures.add(t);
    }
    if (m.isSkinnedMesh && m.skeleton) h.skeletons.add(m.skeleton);
  });
  return h;
}

export interface Released {
  geometries: number;
  materials: number;
  textures: number;
  skeletons: number;
  /** Owned geometries left alone because a kept geometry uses their buffers. */
  kept: number;
}

/** Running totals since load (the diagnostics read these). */
export const released: Released = { geometries: 0, materials: 0, textures: 0, skeletons: 0, kept: 0 };

/**
 * Dispose what `old` (already detached) owned alone: everything under it that is neither shared (a cache's) nor still
 * referenced anywhere under `live` (the scene, with the replacement in place). Skinned meshes' skeletons release their
 * bone textures. Returns what was released.
 */
export function releaseDetached(old: THREE.Object3D, live: THREE.Object3D): Released {
  const gone = collect(old);
  const keep = collect(live);
  const r: Released = { geometries: 0, materials: 0, textures: 0, skeletons: 0, kept: 0 };
  const candidates = [...gone.geometries].filter((g) => !shared.has(g) && !keep.geometries.has(g));
  const protectedBuffers = new Set<object>();
  for (const g of [...keep.geometries, ...sharedGeometries]) for (const b of buffersOf(g)) protectedBuffers.add(b);
  for (const g of candidates) {
    if (buffersOf(g).some((b) => protectedBuffers.has(b))) {
      r.kept++;
      continue;
    }
    g.dispose();
    r.geometries++;
  }
  for (const m of gone.materials)
    if (!shared.has(m) && !keep.materials.has(m)) {
      m.dispose();
      r.materials++;
    }
  for (const t of gone.textures)
    if (!shared.has(t) && !keep.textures.has(t)) {
      t.dispose();
      r.textures++;
    }
  for (const s of gone.skeletons)
    if (!shared.has(s) && !keep.skeletons.has(s)) {
      s.dispose(); // its bone texture
      r.skeletons++;
    }
  for (const k of Object.keys(r) as (keyof Released)[]) released[k] += r[k];
  return r;
}
