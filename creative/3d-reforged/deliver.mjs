// Meshopt delivery pass for reforged models that the game bakes into a batched mesh (the Patchwork Skiff).
//
//   npm i --no-save @gltf-transform/core@4.1.1 @gltf-transform/extensions@4.1.1 @gltf-transform/functions@4.1.1 meshoptimizer@0.22.0
//   node creative/3d-reforged/deliver.mjs <src.glb> <dst.glb>
//
// Same as creative/3d-sloop/compress_models.mjs (every node and material name survives: the game finds upgrade
// nodes and paint roles by name), with two savings that are safe for a baked model:
// - normals are dropped: bakeModel() discards them and the merge rebuilds flat ones from the winding;
// - colours are quantized to 12 bits instead of 16 (the palette shifts by less than 1/4096 per channel).
import { NodeIO, PropertyType } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, weld, meshopt, prune } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const [src, dst] = process.argv.slice(2);
const doc = await io.read(src);
for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) prim.setAttribute('NORMAL', null);
await doc.transform(
  dedup({ propertyTypes: [PropertyType.ACCESSOR] }),
  weld({ cleanup: false }),
  meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14, quantizeColor: 12, cleanup: false }),
  prune({ keepLeaves: true }),
);
await io.write(dst, doc);
console.log(JSON.stringify({ src, dst }));
