// Build the Butcher: butcher_van.sculta -> public/models/tb_butcher_van.glb
//
//   SCULTA=<sculta binary> node creative/3d-reforged/scavenger/build.mjs [out.glb]
//
// Sculta exports one node per part with a flat material; the game wants one toon mesh and one glow mesh with vertex
// colours. This paints each part's colour onto its vertices, joins them, and hands over to ../deliver.mjs (which lists
// the npm packages both need). Sculta runs offline and is not part of the game.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Document, NodeIO } from '@gltf-transform/core';
import { weld } from '@gltf-transform/functions';

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(process.argv[2] ?? join(here, '../../../public/models/tb_butcher_van.glb'));
const tmp = mkdtempSync(join(tmpdir(), 'butcher-'));
const io = new NodeIO();

execFileSync(process.env.SCULTA ?? 'sculta', ['eval', '--strict', '--scene', '--out', join(tmp, 'geo.glb'), join(here, 'butcher_van.sculta')], { stdio: ['ignore', 'ignore', 'inherit'] });
const src = await io.read(join(tmp, 'geo.glb'));
const groups = { lit: { P: [], C: [] }, glow: { P: [], C: [] } };
for (const n of src.getRoot().listNodes()) {
  const M = n.getWorldMatrix(), p = [0, 0, 0];
  for (const prim of n.getMesh()?.listPrimitives() ?? []) {
    const mat = prim.getMaterial(), g = groups[mat.getEmissiveFactor().some((x) => x > 0) ? 'glow' : 'lit'];
    const rgb = mat.getBaseColorFactor().slice(0, 3), pos = prim.getAttribute('POSITION'), ix = prim.getIndices();
    for (let i = 0; i < (ix ?? pos).getCount(); i++) {
      pos.getElement(ix ? ix.getScalar(i) : i, p);
      for (let r = 0; r < 3; r++) g.P.push(M[r] * p[0] + M[4 + r] * p[1] + M[8 + r] * p[2] + M[12 + r]);
      g.C.push(...rgb);
    }
  }
}

const doc = new Document(), buf = doc.createBuffer(), mesh = doc.createMesh('butcher_van');
const vec3 = (a) => doc.createAccessor().setType('VEC3').setArray(new Float32Array(a)).setBuffer(buf);
for (const [name, g] of Object.entries(groups)) {
  const e = name === 'glow' ? 1 : 0;
  mesh.addPrimitive(doc.createPrimitive().setAttribute('POSITION', vec3(g.P)).setAttribute('COLOR_0', vec3(g.C)).setMaterial(doc.createMaterial(name).setEmissiveFactor([e, e, e])));
}
// the named node stays empty: quantizing writes a scale onto the mesh's own node, and the game measures from the named one
doc.createScene().addChild(doc.createNode('butcher_van').addChild(doc.createNode('butcher_van_mesh').setMesh(mesh)));
await doc.transform(weld());
await io.write(join(tmp, 'van.glb'), doc);
execFileSync('node', [join(here, '../deliver.mjs'), join(tmp, 'van.glb'), out], { stdio: ['ignore', 'ignore', 'inherit'] });
rmSync(tmp, { recursive: true });
console.log(JSON.stringify({ out, tris: groups.lit.P.length / 9, glow: groups.glow.P.length / 9, bytes: readFileSync(out).length }));
