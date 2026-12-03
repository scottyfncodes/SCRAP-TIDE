// D10 B1 (docs/perf/D10.md §12): replacing a ship frees what the old one owned alone, and nothing a cache or the live
// scene still uses. These are the rules src/world/lifecycle.ts must keep; the browser check (scripts/lifecycle-check.mjs)
// measures the plateau over repeated vessel changes in the real game.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { markShared, markTreeShared, releaseDetached } from '../src/world/lifecycle';
import { vcMat, toonGradient, toonMat } from '../src/world/materials';
import { heroize } from '../src/world/hero';

/** Record which of `items` get disposed. */
function watch(items: Record<string, THREE.EventDispatcher<{ dispose: object }>>) {
  const out = new Set<string>();
  for (const [k, v] of Object.entries(items)) v.addEventListener('dispose', () => out.add(k));
  return out;
}

describe('releasing a replaced object', () => {
  it('disposes owned geometry, materials and textures, and keeps shared and still-live ones', () => {
    const scene = new THREE.Scene();
    const sharedGeo = new THREE.BoxGeometry();
    markShared(sharedGeo);
    const owned = new THREE.BoxGeometry();
    const liveGeo = new THREE.BoxGeometry(); // used by the old object and by something still in the scene
    const tex = new THREE.DataTexture(new Uint8Array(4), 1, 1);
    const ownedMat = new THREE.MeshToonMaterial({ map: tex, gradientMap: toonGradient() });
    const cached = vcMat();
    const old = new THREE.Group();
    old.add(new THREE.Mesh(sharedGeo, cached), new THREE.Mesh(owned, ownedMat), new THREE.Mesh(liveGeo, cached));
    scene.add(new THREE.Mesh(liveGeo, cached));
    const gone = watch({ sharedGeo, owned, liveGeo, tex, ownedMat, cached, gradient: toonGradient() });
    const r = releaseDetached(old, scene);
    expect([...gone].sort()).toEqual(['owned', 'ownedMat', 'tex']);
    expect(r).toMatchObject({ geometries: 1, materials: 1, textures: 1 });
  });

  it('keeps everything in a loaded model scene, and the clones that share it', () => {
    const src = new THREE.Group();
    const geo = new THREE.BoxGeometry();
    const mat = new THREE.MeshStandardMaterial({ map: new THREE.DataTexture(new Uint8Array(4), 1, 1) });
    src.add(new THREE.Mesh(geo, mat));
    markTreeShared(src);
    const gone = watch({ geo, mat, map: mat.map! });
    releaseDetached(src.clone(true), new THREE.Scene());
    expect([...gone]).toEqual([]);
  });

  it('frees a replaced crew skeleton’s bone texture, but not one still bound in the scene', () => {
    const scene = new THREE.Scene();
    const make = () => {
      const bone = new THREE.Bone();
      const sk = new THREE.SkinnedMesh(new THREE.BoxGeometry(), toonMat(0xffffff));
      sk.add(bone);
      sk.bind(new THREE.Skeleton([bone]));
      sk.skeleton.computeBoneTexture();
      return sk;
    };
    const a = make(), b = make();
    const old = new THREE.Group();
    old.add(a, b);
    // b's skeleton is shared by a mesh that stays (like the hero outline shell, bound to the crew's skeleton)
    const stays = new THREE.SkinnedMesh(new THREE.BoxGeometry(), toonMat(0xffffff));
    stays.bind(b.skeleton);
    scene.add(stays);
    const gone = watch({ a: a.skeleton.boneTexture!, b: b.skeleton.boneTexture! });
    releaseDetached(old, scene);
    expect([...gone]).toEqual(['a']);
  });

  it('never frees a geometry whose vertex buffers a kept geometry still draws from', () => {
    // hero.ts withSmoothNormals: the outline shell reuses its source's buffers. Disposing the shell would delete them
    // on the GPU while the source, kept, still points at them.
    const scene = new THREE.Scene();
    const src = new THREE.BoxGeometry();
    const shell = new THREE.BufferGeometry();
    shell.setAttribute('position', src.attributes.position);
    shell.setIndex(src.index);
    const old = new THREE.Group();
    old.add(new THREE.Mesh(shell, toonMat(0xffffff)));
    scene.add(new THREE.Mesh(src, vcMat()));
    const gone = watch({ shell, src });
    const r = releaseDetached(old, scene);
    expect([...gone]).toEqual([]);
    expect(r.kept).toBe(1);
  });

  it('hero copies are as shared as their source', () => {
    const scene = new THREE.Scene();
    const build = () => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.BoxGeometry(), vcMat()), new THREE.Mesh(new THREE.BoxGeometry(), toonMat(0x884422)));
      heroize(g, 0);
      return g;
    };
    const first = build();
    const [cachedHero, ownedHero] = first.children.map((m) => (m as THREE.Mesh).material as THREE.Material);
    const gone = watch({ cachedHero, ownedHero });
    scene.add(build()); // the replacement: its cached material's hero copy is the same object as the first build's
    expect(((scene.children[0].children[0] as THREE.Mesh).material as THREE.Material) === cachedHero).toBe(true);
    // released against an empty scene, so only the shared mark can protect the cached copy
    releaseDetached(first, new THREE.Scene());
    expect([...gone]).toEqual(['ownedHero']);
  });

  it('repeated replacements reach a plateau: everything one build owned is freed when the next replaces it', () => {
    const scene = new THREE.Scene();
    const live = new Set<object>();
    const build = () => {
      const g = new THREE.Group();
      const geo = new THREE.BoxGeometry();
      const tex = new THREE.DataTexture(new Uint8Array(4), 1, 1);
      const mat = toonMat(0xffffff, { map: tex });
      for (const x of [geo, tex, mat]) {
        live.add(x);
        x.addEventListener('dispose', () => live.delete(x));
      }
      g.add(new THREE.Mesh(geo, mat), new THREE.Mesh(new THREE.BoxGeometry(), vcMat()));
      return g;
    };
    let ship = build();
    scene.add(ship);
    for (let i = 0; i < 20; i++) {
      const old = ship;
      scene.remove(old);
      ship = build();
      scene.add(ship);
      releaseDetached(old, scene);
      expect(live.size).toBe(3); // one build's worth, however many came before
    }
  });
});
