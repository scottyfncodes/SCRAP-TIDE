// Swap named nodes of a shipped kit for the ones in a patch file (Phase 2 world patches, docs/reforged/phase2).
//
//   node creative/3d-reforged/patch_kit.mjs <shipped kit.glb> <patch export.glb> <out.glb> [--join] [--new=<node>@<sibling>]
//
// --join: for a kit the game only ever flattens into one vertex-coloured mesh per node (kitGeo: the landmarks), each
// patch node's parts are joined into one primitive (glowing parts kept apart, as the game splits on emission).
// Their roles are already baked into the vertex colours; one primitive instead of twenty keeps the file light.
//
// Every top-level node of the patch (the children of its root) replaces the node of the same name in the kit, with
// (a new tint part, `name__b`, is added beside its base node instead)
// that node's whole subtree; the new node goes under the old one's parent. Every other node, mesh and material of the
// kit is carried over untouched, and the file is written in the form it shipped in (plain float glTF, or
// meshopt-compressed only if it already was). The patch's own meshes are welded and their vertex colours stored as
// normalised 8- or 16-bit integers, matching the kit (core glTF, no extension), which part() reads back as floats, and their normals are left out
// (part() rebuilds flat ones). A patch node with no
// counterpart in the kit is an error: a typo would otherwise ship a model the game never asks for.
//
// --new=<node>@<sibling>: the one deliberate exception, for a node the kit never had (Phase 3, Batch 5: trophy_sextant
// beside trophy_spyglass). It and its `<node>__a` / `__b` tint parts are added under the sibling's parent, one metre
// along x from it (kits line their nodes up along x for previews). Every other unknown name is still an error.
import { NodeIO, PropertyType } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, weld, meshopt, prune, mergeDocuments, unpartition, join } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const [kitPath, patchPath, outPath, ...flags] = process.argv.slice(2);
const flag = flags.includes('--join') ? '--join' : undefined;
const added = new Map(flags.filter((f) => f.startsWith('--new=')).map((f) => f.slice(6).split('@')));
const kit = await io.read(kitPath);
const patch = await io.read(patchPath);
// the patch's meshes, lighter: shared corners welded, vertex colours normalised to the precision the kit already
// ships its own colours in (8-bit where the kit is 8-bit, as the landmark kit is; 16-bit otherwise)
await patch.transform(weld());
const kitColour = kit.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).map((p) => p.getAttribute('COLOR_0')).find((a) => a);
const eight = kitColour?.getComponentType() === 5121;
const scaleOf = { 5126: 1, 5121: 255, 5123: 65535 };
for (const mesh of patch.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) {
  const col = prim.getAttribute('COLOR_0');
  if (!col) continue;
  const from = col.getComponentType();
  if (from === (eight ? 5121 : 5123) && !(eight && col.getElementSize() === 4)) continue;
  const src = col.getArray(), n = col.getCount(), k = col.getElementSize(), div = from === 5126 || !col.getNormalized() ? 1 : scaleOf[from];
  // an 8-bit kit carries RGB only (as the landmark kit does): the alpha these exports write is always 1
  const kk = eight ? 3 : k, top = eight ? 255 : 65535;
  const out = eight ? new Uint8Array(n * kk) : new Uint16Array(n * kk);
  for (let i = 0; i < n; i++) for (let c = 0; c < kk; c++) out[i * kk + c] = Math.round(Math.min(1, Math.max(0, src[i * k + c] / div)) * top);
  col.setType(kk === 3 ? 'VEC3' : 'VEC4').setArray(out).setNormalized(true);
}
if (flag === '--join') {
  const glows = (m) => { const e = m?.getEmissiveFactor() ?? [0, 0, 0]; return e[0] + e[1] + e[2] > 0.05; };
  for (const mesh of patch.getRoot().listMeshes()) {
    const prims = mesh.listPrimitives();
    const solid = prims.find((p) => !glows(p.getMaterial()))?.getMaterial();
    for (const p of prims) if (!glows(p.getMaterial())) p.setMaterial(solid);
  }
  await patch.transform(join({ keepNamed: false, keepMeshes: true }), prune());
}
// and no stored normals: these kits are flattened with part(), whose merge() rebuilds flat normals from the winding
// (the faces are flat-shaded anyway). A third less to download for every patched node.
for (const mesh of patch.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) prim.setAttribute('NORMAL', null);
// write the kit the way it was shipped: most world kits are plain float glTF, because the game flattens their nodes
// with part(), and a quantized node would carry its dequantization scale on the very node part() reads it in the
// space of (tests/models.test.ts). Only a kit that already shipped meshopt-compressed is compressed again.
const compressed = kit.getRoot().listExtensionsUsed().some((e) => e.extensionName === 'EXT_meshopt_compression');

const patchRoot = patch.getRoot().listScenes()[0].listChildren()[0];
const incoming = patchRoot.listChildren().map((n) => n.getName());
const byName = new Map(kit.getRoot().listNodes().map((n) => [n.getName(), n]));
// a new tint part (`name__b` for a piece that had only `__a`) joins its base node's parent; anything else unknown is a typo
const baseOf = (n) => (n.includes('__') ? n.slice(0, n.indexOf('__')) : null);
const isNew = (n) => added.has(n) || (baseOf(n) && added.has(baseOf(n)));
for (const [n, sib] of added) {
  if (byName.has(n)) throw new Error(`--new=${n}: ${kitPath} already has it`);
  if (!byName.has(sib)) throw new Error(`--new=${n}@${sib}: no ${sib} in ${kitPath}`);
  if (!incoming.includes(n)) throw new Error(`--new=${n}: not in the patch`);
}
const missing = incoming.filter((n) => !isNew(n) && !byName.has(n) && !(baseOf(n) && byName.has(baseOf(n))));
if (missing.length) throw new Error(`not in ${kitPath}: ${missing.join(', ')}`);

const parentOf = (node) => kit.getRoot().listNodes().find((p) => p.listChildren().includes(node)) ?? null;
const sceneHas = (node) => kit.getRoot().listScenes().find((s) => s.listChildren().includes(node)) ?? null;
const slots = new Map();
for (const name of incoming) {
  if (isNew(name)) {
    // a new node (and its tint parts) stands one metre along x from its sibling, under the same parent
    const sib = byName.get(added.get(added.has(name) ? name : baseOf(name)));
    const t = sib.getTranslation();
    slots.set(name, { parent: parentOf(sib), scene: sceneHas(sib), translation: [t[0] + 1, t[1], t[2]] });
    continue;
  }
  const at = byName.get(name) ?? byName.get(baseOf(name)); // a new tint part stands where its base does
  slots.set(name, { parent: parentOf(at), scene: sceneHas(at), translation: at.getTranslation() });
}
const kill = (n) => {
  for (const c of n.listChildren()) kill(c);
  n.dispose();
};
for (const name of incoming) if (byName.has(name)) kill(byName.get(name));

// bring the patch in, then hang each new node where the old one was (its own transform: origin = the contract point)
const map = mergeDocuments(kit, patch);
const newRoot = map.get(patchRoot);
for (const child of newRoot.listChildren()) {
  const slot = slots.get(child.getName());
  newRoot.removeChild(child);
  // stand it where the old node stood in the file (kits line their nodes up along x for previews); the game reads
  // each node in its own space, so only the node's own origin matters, and that is the patch's
  child.setTranslation(slot.translation);
  if (slot.parent) slot.parent.addChild(child);
  else slot.scene.addChild(child);
}
for (const s of kit.getRoot().listScenes()) if (s.listChildren().includes(newRoot) || s.listChildren().length === 0) s.dispose();
newRoot.dispose();
const scenes = kit.getRoot().listScenes();
if (scenes.length !== 1) throw new Error(`expected one scene, found ${scenes.length}`);
kit.getRoot().setDefaultScene(scenes[0]);

if (compressed) {
  await kit.transform(
    unpartition(),
    dedup({ propertyTypes: [PropertyType.ACCESSOR] }),
    weld({ cleanup: false }),
    meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14, quantizeNormal: 10, quantizeColor: 16, quantizeTexcoord: 12, cleanup: false }),
    prune({ keepLeaves: true }),
  );
} else {
  for (const e of kit.getRoot().listExtensionsUsed()) if (['EXT_meshopt_compression', 'KHR_mesh_quantization'].includes(e.extensionName)) e.dispose();
  await kit.transform(unpartition(), dedup({ propertyTypes: [PropertyType.ACCESSOR] }), prune({ keepLeaves: true }));
}
await io.write(outPath, kit);
console.log(JSON.stringify({ kit: kitPath, replaced: incoming }));
