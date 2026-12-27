// Build a Sculta model into a game file.
//
//   SCULTA=<sculta binary> node creative/3d-reforged/sculta_build.mjs <model.sculta> <public/models/tb_name.glb>
//
// Sculta exports one node per part with a flat material; the game wants vertex colours and few meshes. This paints each
// part's colour onto its vertices, joins the parts of a node by material, and hands over to deliver.mjs (which lists the
// npm packages both need). Sculta runs offline and is not part of the game.
//
// - A node per top-level group() ("up_solar"); parts outside any group go into one node named after the source file.
// - GC_* materials keep their names (the paint cosmetic finds its two by name); all others join into `lit` and `glow`.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Document, NodeIO } from '@gltf-transform/core';
import { weld } from '@gltf-transform/functions';

const here = dirname(fileURLToPath(import.meta.url));
const [src, out] = process.argv.slice(2).map((p) => resolve(p));
const tmp = mkdtempSync(join(tmpdir(), 'sculta-'));
const io = new NodeIO();

execFileSync(process.env.SCULTA ?? 'sculta', ['eval', '--strict', '--scene', '--out', join(tmp, 'geo.glb'), src], { stdio: ['ignore', 'ignore', 'inherit'] });
const scene = (await io.read(join(tmp, 'geo.glb'))).getRoot().listScenes()[0];
const nodes = {}; // node -> material -> { P, C, glow }
for (const top of scene.listChildren()) {
  const name = top.getMesh() ? basename(src, '.sculta') : top.getName();
  top.traverse((n) => {
    const M = n.getWorldMatrix(), p = [0, 0, 0];
    for (const prim of n.getMesh()?.listPrimitives() ?? []) {
      const mat = prim.getMaterial(), glow = mat.getEmissiveFactor().some((x) => x > 0);
      const key = mat.getName().startsWith('GC_') ? mat.getName() : glow ? 'glow' : 'lit';
      const g = ((nodes[name] ??= {})[key] ??= { P: [], C: [], glow });
      const rgb = mat.getBaseColorFactor().slice(0, 3), pos = prim.getAttribute('POSITION'), ix = prim.getIndices();
      for (let i = 0; i < (ix ?? pos).getCount(); i++) {
        pos.getElement(ix ? ix.getScalar(i) : i, p);
        for (let r = 0; r < 3; r++) g.P.push(M[r] * p[0] + M[4 + r] * p[1] + M[8 + r] * p[2] + M[12 + r]);
        g.C.push(...rgb);
      }
    }
  });
}

const doc = new Document(), buf = doc.createBuffer(), root = doc.createScene(), mats = {};
const vec3 = (a) => doc.createAccessor().setType('VEC3').setArray(new Float32Array(a)).setBuffer(buf);
const report = {};
for (const [name, groups] of Object.entries(nodes)) {
  const mesh = doc.createMesh(name);
  report[name] = 0;
  for (const [key, g] of Object.entries(groups)) {
    const e = g.glow ? 1 : 0;
    mats[key] ??= doc.createMaterial(key).setEmissiveFactor([e, e, e]);
    mesh.addPrimitive(doc.createPrimitive().setAttribute('POSITION', vec3(g.P)).setAttribute('COLOR_0', vec3(g.C)).setMaterial(mats[key]));
    report[name] += g.P.length / 9;
  }
  // the named node stays empty: quantizing writes a scale onto the mesh's own node, and the game measures from the named one
  root.addChild(doc.createNode(name).addChild(doc.createNode(`${name}_mesh`).setMesh(mesh)));
}
await doc.transform(weld());
await io.write(join(tmp, 'joined.glb'), doc);
execFileSync('node', [join(here, 'deliver.mjs'), join(tmp, 'joined.glb'), out], { stdio: ['ignore', 'ignore', 'inherit'] });
rmSync(tmp, { recursive: true });
console.log(JSON.stringify({ out, bytes: readFileSync(out).length, tris: report }));
