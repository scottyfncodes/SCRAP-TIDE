// The little of glTF 2.0 the Drift's people need: read a GLB's accessors, write a skinned, vertex-coloured one back.
import { MeshoptEncoder } from 'meshoptimizer';

const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const TYPE = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };

export function readGlb(buf) {
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error('not a GLB');
  const n = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + n).toString());
  const bin = buf.subarray(20 + n + 8);
  const view = (i) => {
    const v = json.bufferViews[i], o = v.byteOffset ?? 0;
    return bin.subarray(o, o + v.byteLength);
  };
  /** An accessor as plain floats (normalised integers divided out) or, with `raw`, as its own integers. */
  const read = (i, raw = false) => {
    const a = json.accessors[i], T = TYPE[a.componentType], k = SIZE[a.type], bv = json.bufferViews[a.bufferView];
    const src = view(a.bufferView), stride = bv.byteStride ?? k * T.BYTES_PER_ELEMENT;
    const out = new (raw ? T : Float32Array)(a.count * k), dv = new DataView(src.buffer, src.byteOffset + (a.byteOffset ?? 0));
    const get = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType];
    const max = a.normalized && !raw ? { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType] : 1;
    for (let e = 0; e < a.count; e++) for (let c = 0; c < k; c++) out[e * k + c] = dv[get](e * stride + c * T.BYTES_PER_ELEMENT, true) / max;
    return out;
  };
  return { json, view, read };
}

/**
 * One skinned draw: `mesh` { index, position, normal, color (linear 0..1), joints, weights }, `nodes` the skeleton
 * (parents first), `clips` [{ name, tracks: [{ node, path, times, values }] }]. Quantised, and Meshopt-compressed like the
 * ships' files.
 */
export async function writeGlb({ name, mesh, nodes, inverseBind, clips, extras }) {
  await MeshoptEncoder.ready;
  const chunks = [], json = { asset: { version: '2.0', extras }, extensionsUsed: ['KHR_mesh_quantization', 'EXT_meshopt_compression'], extensionsRequired: ['KHR_mesh_quantization', 'EXT_meshopt_compression'] };
  json.buffers = [{ byteLength: 0 }, { byteLength: 0, extensions: { EXT_meshopt_compression: { fallback: true } } }];
  json.bufferViews = [];
  json.accessors = [];
  let at = 0, raw = 0;
  const put = (bytes) => {
    const pad = (4 - (bytes.length % 4)) % 4, o = at;
    chunks.push(Buffer.from(bytes), Buffer.alloc(pad));
    at += bytes.length + pad;
    return o;
  };
  /** `count` items of `stride` bytes, compressed */
  const view = (arr, count, stride, mode, target) => {
    const src = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
    const packed = MeshoptEncoder.encodeGltfBuffer(src, count, stride, mode);
    json.bufferViews.push({ buffer: 1, byteOffset: raw, byteLength: count * stride, ...(mode === 'ATTRIBUTES' && target ? { byteStride: stride } : {}), ...(target ? { target } : {}),
      extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: put(packed), byteLength: packed.length, byteStride: stride, count, mode } } });
    raw += count * stride + ((4 - ((count * stride) % 4)) % 4);
    return json.bufferViews.length - 1;
  };
  const acc = (a) => json.accessors.push(a) - 1;
  const n = mesh.position.length / 3, s16 = (v) => Math.round(Math.max(-1, Math.min(1, v)) * 32767), s8 = (v) => Math.round(Math.max(-1, Math.min(1, v)) * 127);

  // positions in one int16 cube about the middle; the skin's inverse binds put them back into metres
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  mesh.position.forEach((v, i) => ((lo[i % 3] = Math.min(lo[i % 3], v)), (hi[i % 3] = Math.max(hi[i % 3], v))));
  const mid = lo.map((v, i) => (v + hi[i]) / 2), half = Math.max(...hi.map((v, i) => (v - lo[i]) / 2));
  const pos = new Int16Array(n * 4), nor = new Int8Array(n * 4), col = new Uint8Array(n * 4), jnt = new Uint8Array(n * 4), wgt = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) {
      pos[i * 4 + k] = s16((mesh.position[i * 3 + k] - mid[k]) / half);
      nor[i * 4 + k] = s8(mesh.normal[i * 3 + k]);
      col[i * 4 + k] = Math.round(Math.max(0, Math.min(1, mesh.color[i * 3 + k])) * 255);
    }
    let sum = 0, top = 0;
    for (let k = 0; k < 4; k++) {
      jnt[i * 4 + k] = mesh.joints[i * 4 + k];
      wgt[i * 4 + k] = Math.round(mesh.weights[i * 4 + k] * 255);
      sum += wgt[i * 4 + k];
      if (wgt[i * 4 + k] > wgt[i * 4 + top]) top = k;
    }
    wgt[i * 4 + top] += 255 - sum;
  }
  const P = [0, 1, 2].map((k) => { let a = 32767, b = -32767; for (let i = 0; i < n; i++) (a = Math.min(a, pos[i * 4 + k])), (b = Math.max(b, pos[i * 4 + k])); return [a, b]; });
  const vb = 34962;
  const attributes = {
    POSITION: acc({ bufferView: view(pos, n, 8, 'ATTRIBUTES', vb), componentType: 5122, normalized: true, count: n, type: 'VEC3', min: P.map((p) => p[0]), max: P.map((p) => p[1]) }),
    NORMAL: acc({ bufferView: view(nor, n, 4, 'ATTRIBUTES', vb), componentType: 5120, normalized: true, count: n, type: 'VEC3' }),
    COLOR_0: acc({ bufferView: view(col, n, 4, 'ATTRIBUTES', vb), componentType: 5121, normalized: true, count: n, type: 'VEC3' }),
    JOINTS_0: acc({ bufferView: view(jnt, n, 4, 'ATTRIBUTES', vb), componentType: 5121, count: n, type: 'VEC4' }),
    WEIGHTS_0: acc({ bufferView: view(wgt, n, 4, 'ATTRIBUTES', vb), componentType: 5121, normalized: true, count: n, type: 'VEC4' }),
  };
  const ix = new Uint16Array(mesh.index);
  const indices = acc({ bufferView: view(ix, ix.length, 2, 'TRIANGLES', 34963), componentType: 5123, count: ix.length, type: 'SCALAR' });

  // inverse binds times the dequantising transform
  const ib = new Float32Array(inverseBind.length);
  for (let j = 0; j < inverseBind.length / 16; j++) {
    const m = inverseBind.subarray(j * 16, j * 16 + 16);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) ib[j * 16 + c * 4 + r] = m[c * 4 + r] * half;
      ib[j * 16 + 12 + r] = m[r] * mid[0] + m[4 + r] * mid[1] + m[8 + r] * mid[2] + m[12 + r];
    }
  }
  const nj = ib.length / 16;
  const kids = nodes.map(() => []);
  nodes.forEach((b, i) => b.parent >= 0 && kids[b.parent].push(i));
  json.nodes = nodes.map((b, i) => ({ name: b.name, translation: [...b.t], rotation: [...b.r], ...(kids[i].length ? { children: kids[i] } : {}) }));
  const root = json.nodes.push({ name: `${name}_rig`, children: [nodes.findIndex((b) => b.parent < 0)] }) - 1;
  const skinned = json.nodes.push({ name: `${name}_mesh`, mesh: 0, skin: 0 }) - 1;
  json.skins = [{ name: `${name}_rig`, inverseBindMatrices: acc({ bufferView: view(ib, nj, 64, 'ATTRIBUTES'), componentType: 5126, count: nj, type: 'MAT4' }), joints: nodes.map((_, i) => i) }];
  json.materials = [{ name: 'TBX_Drift', pbrMetallicRoughness: { baseColorFactor: [0.6, 0.5, 0.35, 1], metallicFactor: 0, roughnessFactor: 0.85 }, doubleSided: true }];
  json.meshes = [{ name: `${name}_mesh`, primitives: [{ attributes, indices, material: 0 }] }];
  json.scenes = [{ nodes: [root, skinned] }];
  json.scene = 0;

  const timeAcc = new Map();
  json.animations = clips.map((c) => {
    const samplers = [], channels = [];
    for (const t of c.tracks) {
      const key = t.times.join();
      if (!timeAcc.has(key)) timeAcc.set(key, acc({ bufferView: view(new Float32Array(t.times), t.times.length, 4, 'ATTRIBUTES'), componentType: 5126, count: t.times.length, type: 'SCALAR', min: [t.times[0]], max: [t.times.at(-1)] }));
      const rot = t.path === 'rotation', count = t.times.length;
      const v = rot ? new Int16Array(t.values.map(s16)) : new Float32Array(t.values);
      const output = acc({ bufferView: view(v, count, rot ? 8 : 12, 'ATTRIBUTES'), componentType: rot ? 5122 : 5126, ...(rot ? { normalized: true } : {}), count, type: rot ? 'VEC4' : 'VEC3' });
      samplers.push({ input: timeAcc.get(key), output, interpolation: 'LINEAR' });
      channels.push({ sampler: samplers.length - 1, target: { node: t.node, path: t.path } });
    }
    return { name: c.name, samplers, channels };
  });
  if (!json.animations.length) delete json.animations;

  json.buffers[0].byteLength = at;
  json.buffers[1].byteLength = raw;
  const text = Buffer.from(JSON.stringify(json)), pj = Buffer.alloc((4 - (text.length % 4)) % 4, 32), bin = Buffer.concat(chunks);
  const head = Buffer.alloc(20), bh = Buffer.alloc(8), jl = text.length + pj.length;
  head.write('glTF', 0);
  head.writeUInt32LE(2, 4);
  head.writeUInt32LE(28 + jl + bin.length, 8);
  head.writeUInt32LE(jl, 12);
  head.write('JSON', 16);
  bh.writeUInt32LE(bin.length, 0);
  bh.write('BIN\0', 4);
  return Buffer.concat([head, text, pj, bh, bin]);
}
