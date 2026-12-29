// Turn a painted, 190k-triangle character into somebody who could have been cut out of this game's own scrap: flat plates
// of flat colour from a short palette, 22 bones, salvaged kit bolted on, one small file. Pure functions; build.mjs runs them.
import jpeg from 'jpeg-js';
import { MeshoptSimplifier } from 'meshoptimizer';
import { readGlb } from './glb.mjs';
import * as M from './math.mjs';

/** The game's rig (tests/cast.test.ts): every other joint is folded into the nearest of these above it. */
export const BONES = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head',
  ...['Left', 'Right'].flatMap((s) => ['Shoulder', 'Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot', 'ToeBase'].map((b) => s + b))].map((b) => `mixamorig:${b}`);

const toLinear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
/** '#rrggbb' or [r,g,b] 0..255 as Oklab: distances in it are distances to the eye. */
export function lab(c) {
  const [r, g, b] = (typeof c === 'string' ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : c).map((v) => toLinear(v / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
export const linear = (hex) => [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255));

/** Read a character: welded surface in metres (feet at 0, facing +Z), the paint at each vertex, and the 22-bone skeleton. */
export function readCharacter(buf, fingers) {
  const { json, view, read } = readGlb(buf), prim = json.meshes[0].primitives[0], skin = json.skins[0];
  const P = read(prim.attributes.POSITION), UV = read(prim.attributes.TEXCOORD_0), J = read(prim.attributes.JOINTS_0, true), W = read(prim.attributes.WEIGHTS_0), I = read(prim.indices, true);
  const tex = json.textures[json.materials[prim.material].pbrMetallicRoughness.baseColorTexture.index];
  const img = jpeg.decode(view(json.images[tex.source].bufferView), { useTArray: true, formatAsRGBA: false, maxMemoryUsageInMB: 1024 });

  // the skeleton, in the scene's space
  const parent = json.nodes.map(() => -1);
  json.nodes.forEach((n, i) => n.children?.forEach((c) => (parent[c] = i)));
  const local = json.nodes.map((n) => M.compose(n.translation ?? [0, 0, 0], n.rotation ?? [0, 0, 0, 1], n.scale ?? [1, 1, 1]));
  const worlds = (loc) => {
    const out = [];
    const w = (i) => (out[i] ??= parent[i] < 0 ? loc[i] : M.mul(w(parent[i]), loc[i]));
    loc.forEach((_, i) => w(i));
    return out;
  };
  const rest = worlds(local);
  // hands at rest instead of a T-pose's splayed fingers: a hand here is one bone, so its shape is settled now
  const curled = local.map((m, i) => (fingers?.[json.nodes[i].name] ? M.compose(json.nodes[i].translation ?? [0, 0, 0], fingers[json.nodes[i].name], [1, 1, 1]) : m));
  const posed = worlds(curled), IB = read(skin.inverseBindMatrices);
  const pal = skin.joints.map((n, k) => M.mul(posed[n], IB.subarray(k * 16, k * 16 + 16)));

  // 22 bones: each joint is folded into the nearest one the game has
  const keep = BONES.map((b) => json.nodes.findIndex((n) => n.name === b));
  if (keep.includes(-1)) throw new Error(`no ${BONES[keep.indexOf(-1)]}`);
  const fold = skin.joints.map((n) => {
    while (n >= 0 && !keep.includes(n)) n = parent[n];
    return Math.max(0, keep.indexOf(n));
  });
  // (short people are the same skeleton, shrunk: `scale` is taken out of the bones and put into their lengths)
  const scale = Math.hypot(...rest[keep[0]].slice(0, 3));
  const rigid = keep.map((k) => { const { t, r } = M.decompose(rest[k]); return M.compose(t, r, [1, 1, 1]); });
  const nodes = BONES.map((name, k) => {
    let p = parent[keep[k]];
    while (p >= 0 && !keep.includes(p)) p = parent[p];
    const { t, r } = M.decompose(p < 0 ? rigid[k] : M.mul(M.invert(rigid[keep.indexOf(p)]), rigid[k]));
    return { name, parent: keep.indexOf(p), t, r };
  });

  // weld by place: the seams are the paint's, not the body's
  const n = P.length / 3, id = new Map(), of = new Uint32Array(n), pos = [], jw = [], rgb = [], count = [];
  const box = 3, texel = (u, v) => {
    // mean of a small box: the painted grain is not what we are after
    const x = Math.floor(u * img.width), y = Math.floor(v * img.height), o = [0, 0, 0];
    let c = 0;
    for (let j = -box; j <= box; j += 3) for (let i = -box; i <= box; i += 3) {
      const at = (Math.max(0, Math.min(img.height - 1, y + j)) * img.width + Math.max(0, Math.min(img.width - 1, x + i))) * 3;
      for (let k = 0; k < 3; k++) o[k] += img.data[at + k];
      c++;
    }
    return o.map((v) => v / c);
  };
  for (let i = 0; i < n; i++) {
    const key = `${Math.round(P[i * 3] * 2e4)},${Math.round(P[i * 3 + 1] * 2e4)},${Math.round(P[i * 3 + 2] * 2e4)}`;
    let k = id.get(key);
    if (k === undefined) {
      id.set(key, (k = count.length));
      const p = [0, 0, 0], w = new Map();
      for (let j = 0; j < 4; j++) {
        const wt = W[i * 4 + j];
        if (!wt) continue;
        const q = M.apply(pal[J[i * 4 + j]], [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]), b = fold[J[i * 4 + j]];
        for (let a = 0; a < 3; a++) p[a] += q[a] * wt;
        w.set(b, (w.get(b) ?? 0) + wt);
      }
      pos.push(...p);
      jw.push(w);
      rgb.push([0, 0, 0]);
      count.push(0);
    }
    of[i] = k;
    texel(UV[i * 2], UV[i * 2 + 1]).forEach((v, a) => (rgb[k][a] += v));
    count[k]++;
  }
  const index = [];
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [of[I[t]], of[I[t + 1]], of[I[t + 2]]];
    if (a !== b && b !== c && a !== c) index.push(a, b, c);
  }
  const shell = seen(new Uint32Array(index), new Float32Array(pos)), { map, index: clean } = unknot(shell);
  return { index: clean, pos: Float32Array.from(map.flatMap((k) => [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]])), rgb: map.map((k) => rgb[k].map((v) => v / count[k])), jw: map.map((k) => jw[k]), nodes, scale, inverseBind: Float32Array.from(rigid.flatMap((m) => M.invert(m))), at: Object.fromEntries(BONES.map((b, k) => [b.slice(10), M.apply(rest[keep[k]], [0, 0, 0])])) };
}

/**
 * Where more than two triangles meet on an edge the simplifier won't touch it, and a knitted scarf is mostly that. Give every
 * sheet through such a place vertices of its own (`map`: which one each was).
 */
function unknot(index) {
  const edges = new Map(), n = index.length, top = index.reduce((a, b) => Math.max(a, b), 0) + 1, root = Int32Array.from({ length: n }, (_, i) => i);
  const find = (i) => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
  for (let c = 0; c < n; c++) {
    const o = c - (c % 3) + ((c + 1) % 3), a = index[c], b = index[o], key = Math.min(a, b) * top + Math.max(a, b);
    edges.has(key) ? edges.get(key).push(c, o) : edges.set(key, [c, o]);
  }
  for (const e of edges.values()) if (e.length === 4) { // two triangles, properly joined: their corners are the same corner
    const [a, b, c, d] = e;
    for (const [x, y] of index[a] === index[c] ? [[a, c], [b, d]] : [[a, d], [b, c]]) root[find(x)] = find(y);
  }
  const id = new Map(), map = [], out = new Uint32Array(n);
  for (let c = 0; c < n; c++) {
    const r = find(c);
    if (!id.has(r)) id.set(r, map.push(index[c]) - 1);
    out[c] = id.get(r);
  }
  return { index: out, map };
}

/** Only the triangles somebody could see: linings and the insides of bags are drawn from 26 sides, and never come up. */
function seen(index, pos) {
  const N = 480, SPAN = 2.3, near = new Float32Array(N * N), who = new Int32Array(N * N), keep = new Uint8Array(pos.length / 3), n = index.length / 3;
  const X = new Float32Array(pos.length / 3), Y = X.slice(), Z = X.slice();
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
    if (!a && !b && !c) continue;
    const l = Math.hypot(a, b, c), d = [a / l, b / l, c / l], u = M.cross(d, b && !a && !c ? [1, 0, 0] : [0, 1, 0]), ul = Math.hypot(...u), U = u.map((v) => v / ul), V = M.cross(d, U);
    for (let i = 0; i < X.length; i++) {
      const p = [pos[i * 3], pos[i * 3 + 1] - 0.9, pos[i * 3 + 2]], dot = (q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
      X[i] = (dot(U) / SPAN + 0.5) * N;
      Y[i] = (dot(V) / SPAN + 0.5) * N;
      Z[i] = dot(d); // the viewer is out along +d
    }
    near.fill(-Infinity);
    who.fill(-1);
    for (let t = 0; t < n; t++) {
      const i = index[t * 3], j = index[t * 3 + 1], k = index[t * 3 + 2], s = (X[j] - X[i]) * (Y[k] - Y[i]) - (X[k] - X[i]) * (Y[j] - Y[i]);
      if (Math.abs(s) < 1e-9) continue;
      const x0 = Math.floor(Math.min(X[i], X[j], X[k])), x1 = Math.ceil(Math.max(X[i], X[j], X[k])), y0 = Math.floor(Math.min(Y[i], Y[j], Y[k])), y1 = Math.ceil(Math.max(Y[i], Y[j], Y[k]));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const f = ((X[j] - x) * (Y[k] - y) - (X[k] - x) * (Y[j] - y)) / s, g = ((X[k] - x) * (Y[i] - y) - (X[i] - x) * (Y[k] - y)) / s;
        if (f < 0 || g < 0 || f + g > 1 || x < 0 || y < 0 || x >= N || y >= N) continue;
        const z = Z[i] * f + Z[j] * g + Z[k] * (1 - f - g), at = y * N + x;
        if (z > near[at]) (near[at] = z), (who[at] = t);
      }
    }
    for (const t of who) if (t >= 0) keep[index[t * 3]] = keep[index[t * 3 + 1]] = keep[index[t * 3 + 2]] = 1;
  }
  // and their neighbours: a triangle smaller than a pixel is as visible as the one beside it
  for (let grow = 0; grow < 2; grow++) {
    const was = keep.slice();
    for (let t = 0; t < index.length; t += 3) if (was[index[t]] || was[index[t + 1]] || was[index[t + 2]]) keep[index[t]] = keep[index[t + 1]] = keep[index[t + 2]] = 1;
  }
  return index.filter((_, i) => { const t = i - (i % 3); return keep[index[t]] && keep[index[t + 1]] && keep[index[t + 2]]; });
}

/** The bone that holds most of a vertex. */
const holder = (w) => BONES[[...w].reduce((a, b) => (b[1] > a[1] ? b : a))[0]].slice(10);

/** The body's own paint in `k` colours: what a recipe's `paint` is written from (author.mjs prints it). */
export function swatches(ch, part = '', k = 5) {
  const ids = ch.jw.flatMap((w, i) => (new RegExp(part).test(holder(w)) && i % 7 === 0 ? [i] : [])), S = ids.map((i) => lab(ch.rgb[i]));
  let C = [S[0]];
  while (C.length < k) C.push(S.reduce((best, s) => { const d = Math.min(...C.map((c) => M.dist2(c, s))); return d > best[0] ? [d, s] : best; }, [-1, null])[1]);
  let near = [];
  for (let it = 0; it < 14; it++) {
    near = S.map((s) => C.reduce((b, c, i) => { const d = M.dist2(c, s); return d < b[0] ? [d, i] : b; }, [Infinity, 0])[1]);
    C = C.map((c, i) => { const m = S.filter((_, j) => near[j] === i); return m.length ? [0, 1, 2].map((a) => m.reduce((x, y) => x + y[a], 0) / m.length) : c; });
  }
  return C.map((_, i) => {
    const m = near.flatMap((x, j) => (x === i ? [ids[j]] : [])), ys = m.map((j) => ch.pos[j * 3 + 1]).sort((p, q) => p - q), mean = [0, 1, 2].map((a) => Math.round(m.reduce((s, j) => s + ch.rgb[j][a], 0) / m.length));
    return { hex: '#' + mean.map((v) => v.toString(16).padStart(2, '0')).join(''), share: m.length / S.length, y: [0.1, 0.9].map((q) => ys[Math.floor(q * (ys.length - 1))].toFixed(2)) };
  }).sort((a, b) => b.share - a.share);
}

/**
 * Cut the body out in plates. `r.paint` is by region of the body ({ 'Head|Neck': rows }, matched on the bone that holds a
 * vertex), rows of [painted colour, ours, where?]: a vertex takes the row its paint is nearest to among those that reach it.
 * `where` is a box in the bind pose ({ x, y, z, ax: [from, to] }, ax = |x|); a row with no painted colour covers its box whatever was
 * there. Then the edges between colours are tidied and the surface is reduced to `r.tris`
 * triangles that keep to them: `less(n)` cuts the same body again, coarser.
 */
export async function cut(ch, r) {
  await MeshoptSimplifier.ready;
  const n = ch.jw.length, regions = Object.entries(r.paint).map(([re, rows]) => [new RegExp(re), rows.map(([from, to, where]) => ({ from: from && lab(from), to, where }))]);
  const palette = [...new Set(regions.flatMap(([, rows]) => rows.map((x) => x.to)))], held = ch.jw.map(holder);
  const inside = (w, i) => Object.entries(w ?? {}).every(([k, [a, b]]) => { const v = k === 'ax' ? Math.abs(ch.pos[i * 3]) : ch.pos[i * 3 + 'xyz'.indexOf(k)]; return v >= a && v <= b; });
  let label = new Uint8Array(n);
  const L = ch.rgb.map(lab);
  for (let i = 0; i < n; i++) {
    const rows = regions.find(([re]) => re.test(held[i]))?.[1];
    if (!rows) throw new Error(`nothing to paint ${held[i]} with`);
    let best = Infinity;
    for (const row of rows) {
      const f = row.from, l = L[i], d = f ? 0.55 * (f[0] - l[0]) ** 2 + 1.6 * ((f[1] - l[1]) ** 2 + (f[2] - l[2]) ** 2) : -1; // hue before light: shade is not a change of cloth
      if (d < best && inside(row.where, i)) (best = d), (label[i] = palette.indexOf(row.to));
    }
  }
  const near = neighbours(ch.index, n);
  label = settle(label, near, palette.length, r.tidy ?? 8, (r.crumb ?? 0.0022) * n);
  label = worn(ch, mended(ch, label, palette, held, r), palette, held, r);
  label = settle(label, near, palette.length, 4, 0.0015 * n);
  // what light the painter put in, relative to its own cloth, smoothed: a little of it is kept, plate by plate
  const mean = palette.map(() => [0, 0]);
  for (let i = 0; i < n; i++) (mean[label[i]][0] += L[i][0]), mean[label[i]][1]++;
  let shade = Float32Array.from(L, (l, i) => l[0] - mean[label[i]][0] / mean[label[i]][1]);
  for (let it = 0; it < 6; it++) {
    const next = shade.slice();
    for (let i = 0; i < n; i++) {
      let s = shade[i], c = 1;
      for (let k = near.start[i]; k < near.start[i + 1]; k++) if (label[near.list[k]] === label[i]) (s += shade[near.list[k]]), c++;
      next[i] = s / c;
    }
    shade = next;
  }

  // iron it: creases and stitching out, volumes kept (Taubin: a pull in, then a push back out). Faces get less of it
  const pos = ch.pos.slice(), soft = ch.jw.map((w) => { let h = 0; for (const [b, x] of w) if (/Head|Hand/.test(BONES[b])) h += x; return 1 - 0.65 * h; });
  for (let it = 0; it < (r.iron ?? 30) * 2; it++) {
    const f = it % 2 ? -0.53 : 0.5, was = pos.slice();
    for (let i = 0; i < n; i++) {
      const a = near.start[i], b = near.start[i + 1];
      if (a === b) continue;
      for (let k = 0; k < 3; k++) {
        let m = 0;
        for (let j = a; j < b; j++) m += was[near.list[j] * 3 + k];
        pos[i * 3 + k] = was[i * 3 + k] + (m / (b - a) - was[i * 3 + k]) * f * soft[i];
      }
    }
  }

  // reduce: faces and hands are weighed heavier (measured on a body with a bigger head), colour edges heavier still
  const fat = new Float32Array(n * 3);
  const headY = ch.at.Neck;
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) {
    let g = 0;
    for (const [b, w] of ch.jw[i]) g += w * (CARE[BONES[b].replace(/mixamorig:(Left|Right)?/, '')] ?? 0);
    const o = [0, headY[1], 0][k];
    fat[i * 3 + k] = o + (pos[i * 3 + k] - o) * (1 + g) + (i % 97) * 1e-6; // (never two in one place: see unknot)
  }
  const attr = new Float32Array(n * 3), lin = palette.map(lab);
  for (let i = 0; i < n; i++) attr.set(lin[label[i]], i * 3);
  const w = r.edge ?? 1.6;
  const less = (tris) => ({ index: MeshoptSimplifier.simplifyWithAttributes(ch.index, fat, 3, attr, 3, [w, w, w], null, tris * 3, 0.3, ['Prune'])[0], pos, label, shade, palette, less });
  return less(r.tris ?? PLANES);
}
/**
 * Edges between colours made fit to cut along: a vertex goes with most of its neighbours, a few times over (ink lines and
 * stitching go, plates stay), and then no crumbs: a patch of fewer than `coin` vertices joins whatever it lies on, because every
 * colour edge costs triangles.
 */
function settle(label, near, colours, times, coin) {
  const n = label.length;
  for (let it = 0; it < times; it++) {
    const next = label.slice(), tally = new Float32Array(colours);
    for (let i = 0; i < n; i++) {
      tally.fill(0);
      tally[label[i]] += 1.5;
      for (let k = near.start[i]; k < near.start[i + 1]; k++) tally[label[near.list[k]]]++;
      let b = label[i];
      for (let c = 0; c < tally.length; c++) if (tally[c] > tally[b]) b = c;
      next[i] = b;
    }
    label = next;
  }
  for (let again = 0; again < 2; again++) {
    const seen = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      if (seen[i]) continue;
      const patch = [i], round = new Map();
      seen[i] = 1;
      for (let q = 0; q < patch.length; q++) for (let k = near.start[patch[q]]; k < near.start[patch[q] + 1]; k++) {
        const o = near.list[k];
        if (label[o] !== label[i]) round.set(label[o], (round.get(label[o]) ?? 0) + 1);
        else if (!seen[o]) (seen[o] = 1), patch.push(o);
      }
      if (patch.length < coin && round.size) { const to = [...round].reduce((a, b) => (b[1] > a[1] ? b : a))[0]; patch.forEach((v) => (label[v] = to)); }
    }
  }
  return label;
}

/** The bare skin in a recipe: the first colour of the hands. */
const skinOf = (r) => new Set(Object.entries(r.paint).flatMap(([re, rows]) => (/Hand/.test(re) ? [rows[0][1]] : [])));
/** What has been let in where the cloth gave out: `r.sewn` rows of [colour, joint, [x, y] from it, [half width, half height], front 1 or back -1]. */
function mended(ch, label, palette, held, r) {
  const skin = skinOf(r);
  for (const [hex, bone, [dx, dy], [w, h], side = 1] of r.sewn ?? []) {
    const l = palette.includes(hex) ? palette.indexOf(hex) : palette.push(hex) - 1, limb = /Leg/.test(bone) ? new RegExp(`${/^Left/.test(bone) ? 'Left' : 'Right'}.*Leg`) : /Spine|Hips|UpLeg/, at = ch.at[bone];
    for (let i = 0; i < label.length; i++) if (limb.test(held[i]) && !skin.has(palette[label[i]]) && Math.abs(ch.pos[i * 3] - at[0] - dx) < w && Math.abs(ch.pos[i * 3 + 1] - at[1] - dy) < h && (ch.pos[i * 3 + 2] - at[2]) * side > 0.02) label[i] = l;
  }
  return label;
}

const mix = (a, b, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
/**
 * What years on the water do to clothes: nobody out here owns anything clean. In whole areas with an edge to them, as the rest
 * of the cast wears its colours: dark to the shin with bilge, a pale tide mark above it, and shoulders the sun has been at.
 * Skin (the first colour of the hands), and hands and heads, are left alone.
 */
function worn(ch, label, palette, held, r) {
  const n = label.length, skin = skinOf(r), made = new Map(), N = new Float32Array(n * 3), P = ch.pos;
  for (let t = 0; t < ch.index.length; t += 3) {
    const v = [0, 1, 2].map((k) => ch.index[t + k]), [a, b, c] = v.map((i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]), f = M.cross(M.sub(b, a), M.sub(c, a));
    for (const i of v) for (let k = 0; k < 3; k++) N[i * 3 + k] += f[k];
  }
  const as = (l, to, k) => { const key = `${l}${to}`; if (!made.has(key)) made.set(key, palette.push(mix(palette[l], to, k)) - 1); return made.get(key); };
  const wet = ch.at.LeftLeg[1] * 0.66;
  return label.map((l, i) => {
    if (skin.has(palette[l]) || /Head|Neck|Hand/.test(held[i])) return l;
    const [x, y, z] = P.subarray(i * 3, i * 3 + 3), edge = wet + 0.022 * Math.sin(x * 31 + 1) + 0.018 * Math.sin(z * 37);
    if (/Leg|Foot|Toe/.test(held[i])) return y < edge ? as(l, '#3a3029', 0.42) : y < edge + 0.05 ? as(l, '#ddd2b8', 0.4) : l;
    const up = N[i * 3 + 1] / (Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1);
    return up > 0.5 && y > ch.at.Spine2[1] && !/ForeArm/.test(held[i]) ? as(l, '#e6dcc4', 0.3) : l;
  });
}
const CARE = { Head: 0.9, Hand: 0.25 };
/** How many planes a body is cut in: few enough that a sleeve is five or six of them, like the people cut for the game by hand. */
export const PLANES = 3600;

function neighbours(index, n) {
  const start = new Uint32Array(n + 1);
  for (let t = 0; t < index.length; t++) start[index[t] + 1] += 2;
  for (let i = 0; i < n; i++) start[i + 1] += start[i];
  const at = start.slice(), list = new Uint32Array(index.length * 2);
  for (let t = 0; t < index.length; t += 3) for (let k = 0; k < 3; k++) for (const o of [1, 2]) list[at[index[t + k]]++] = index[t + ((k + o) % 3)];
  return { start, list };
}

const blend = (a, b) => { const w = new Map(a); for (const [k, x] of b) w.set(k, (w.get(k) ?? 0) + x); return w; };
/** Is this triangle one of a few adrift from the rest (what is left of a strap or an eyelash)? */
function crumbs({ index, pos }) {
  const root = new Map(), key = (i) => `${pos[i * 3]},${pos[i * 3 + 1]},${pos[i * 3 + 2]}`, size = new Map();
  const find = (k) => { let r = k; while (root.has(r) && root.get(r) !== r) r = root.get(r); root.set(k, r); return r; };
  for (let t = 0; t < index.length; t += 3) { const [a, b, c] = [0, 1, 2].map((k) => find(key(index[t + k]))); root.set(b, a); root.set(find(c), find(a)); }
  for (let t = 0; t < index.length; t += 3) { const r = find(key(index[t])); size.set(r, (size.get(r) ?? 0) + 1); }
  return (t) => size.get(find(key(index[t]))) < 12;
}

/** Bigger heads, hands and boots than life, as everybody in Driftholm has: they are read from a boat's length away. */
const HEAVY = { Head: 1.09, Hand: 1.14, Foot: 1.08, ToeBase: 1.08 };
function heavy(ch, p, w) {
  const out = [...p];
  for (const [b, x] of w) {
    const name = BONES[b].slice(10), k = HEAVY[name.replace(/^(Left|Right)/, '')];
    if (!k) continue;
    const from = ch.at[name === 'Head' ? 'Neck' : name.replace('ToeBase', 'Foot')];
    for (let a = 0; a < 3; a++) out[a] += (p[a] - from[a]) * (k - 1) * x * (/Foot|Toe/.test(name) && a === 1 ? 0 : 1); // (soles stay on the deck)
  }
  return out;
}

/**
 * Flat-coloured plates from a cut body plus kit pieces ({ tris: [[p, p, p, hex]...], bone }). A plate is lit as one plane
 * where it turns by less than `crease` (cos) and breaks hard where it turns by more, or where the colour changes.
 */
export function plates(ch, body, kit = [], { light = 0.34, crease = 0.93 } = {}) {
  const F = [], lin = body.palette.map(linear), pos = body.pos;
  const face = (p, ids, col, w) => {
    const c = M.cross(M.sub(p[1], p[0]), M.sub(p[2], p[0])), l = Math.hypot(...c);
    if (l > 1e-10) F.push({ p, ids, col, w, c, n: c.map((v) => v / l) });
  };
  const loose = crumbs(body);
  for (let t = 0; t < body.index.length; t += 3) {
    if (loose(t)) continue;
    const v = [0, 1, 2].map((k) => body.index[t + k]), l = v.map((i) => body.label[i]);
    const s = v.reduce((a, i) => a + body.shade[i], 0) / 3;
    const q = 1 + (Math.round(Math.max(-0.3, Math.min(0.22, s * 2.2)) * 12) / 12) * light; // a few steps of light, not a gradient
    const at = (i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], hue = (k) => lin[k].map((x) => x * q);
    const odd = l[0] === l[1] ? (l[1] === l[2] ? -1 : 2) : l[1] === l[2] ? 0 : l[0] === l[2] ? 1 : 0;
    if (odd < 0) face(v.map(at), v, hue(l[0]), v.map((i) => ch.jw[i]));
    else {
      // two colours in one triangle: cut it between them, so the edge runs through it instead of round it
      const [a, b, c] = [v[odd], v[(odd + 1) % 3], v[(odd + 2) % 3]], half = (i, j) => ({ id: i < j ? `${i}|${j}` : `${j}|${i}`, p: at(i).map((x, k) => (x + at(j)[k]) / 2), w: blend(ch.jw[i], ch.jw[j]) });
      const m = half(a, b), n = half(a, c);
      face([at(a), m.p, n.p], [a, m.id, n.id], hue(l[odd]), [ch.jw[a], m.w, n.w]);
      face([m.p, at(b), at(c)], [m.id, b, c], hue(l[(odd + 1) % 3]), [m.w, ch.jw[b], ch.jw[c]]);
      face([m.p, at(c), n.p], [m.id, c, n.id], hue(l[(odd + 1) % 3]), [m.w, ch.jw[c], n.w]);
    }
  }
  kit.forEach((k, n) => k.tris.forEach(([a, b, c, hex], t) => face([a, b, c], [a, b, c].map((p) => `${n}${k.flat ? `/${t}` : ''}:${p.map((v) => v.toFixed(4))}`), linear(hex), [a, b, c].map(() => new Map([[BONES.indexOf(`mixamorig:${k.bone}`), 1]])))));
  const at = new Map();
  F.forEach((f) => f.ids.forEach((i) => at.set(i, [...(at.get(i) ?? []), f])));
  const V = [], ids = new Map(), index = [];
  for (const f of F) f.p.forEach((p, k) => {
    let m = [0, 0, 0];
    for (const g of at.get(f.ids[k])) if (g.n[0] * f.n[0] + g.n[1] * f.n[1] + g.n[2] * f.n[2] > crease) m = M.add(m, g.c);
    const l = Math.hypot(...m) || 1, nrm = m.map((v) => v / l), key = [f.ids[k], ...nrm.map((v) => Math.round(v * 40)), ...f.col.map((v) => Math.round(v * 255))].join();
    let i = ids.get(key);
    if (i === undefined) ids.set(key, (i = V.push({ p, nrm, col: f.col, w: f.w[k] }) - 1));
    index.push(i);
  });
  const n = V.length, out = { index, position: new Float32Array(n * 3), normal: new Float32Array(n * 3), color: new Float32Array(n * 3), joints: new Uint8Array(n * 4), weights: new Float32Array(n * 4) };
  V.forEach((v, i) => {
    out.position.set(heavy(ch, v.p, v.w), i * 3);
    out.normal.set(v.nrm, i * 3);
    out.color.set(v.col, i * 3);
    const w = [...v.w].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = w.reduce((s, x) => s + x[1], 0);
    w.forEach(([b, x], k) => ((out.joints[i * 4 + k] = b), (out.weights[i * 4 + k] = x / sum)));
  });
  return out;
}

/** A clip of the library on the 22 bones: resampled at `fps`, still channels dropped, trimmed to [from, to] seconds. */
export function clip(anim, src, name, { fps = 15, from = 0, to = Infinity, speed = 1, scale = 1, pedal = 0, nodes = null } = {}) {
  const { json, read } = anim, a = json.animations.find((x) => x.name === src);
  if (!a) throw new Error(`no animation ${src}`);
  const parent = json.nodes.map(() => -1);
  json.nodes.forEach((n, i) => n.children?.forEach((c) => (parent[c] = i)));
  const end = Math.min(to, Math.max(...a.samplers.map((s) => json.accessors[s.input].max[0]))), dur = end - from, frames = Math.max(2, Math.round((dur / speed) * fps) + 1);
  const times = Array.from({ length: frames }, (_, i) => (i / (frames - 1)) * (dur / speed));
  const tracks = [];
  for (const c of a.channels) {
    const node = BONES.indexOf(json.nodes[c.target.node].name), rot = c.target.path === 'rotation';
    if (node < 0 || (!rot && !(c.target.path === 'translation' && node === 0))) continue;
    const s = a.samplers[c.sampler], T = read(s.input), V = read(s.output), k = rot ? 4 : 3;
    const values = [];
    let last = null;
    for (const t of times) {
      const at = from + t * speed;
      let i = 0;
      while (i < T.length - 2 && T[i + 1] < at) i++;
      const u = T.length < 2 ? 0 : Math.max(0, Math.min(1, (at - T[i]) / (T[i + 1] - T[i] || 1))), j = Math.min(T.length - 1, i + 1);
      const p = [...V.subarray(i * k, i * k + k)], q = [...V.subarray(j * k, j * k + k)];
      let v = rot ? M.nlerp(p, q, u) : p.map((x, m) => x + (q[m] - x) * u);
      if (node === 0) v = rot ? M.qmul(ARMATURE, v) : [v[0], -v[2], v[1]].map((x) => x * scale); // out of the library's Z-up armature
      if (rot && last && v.reduce((s, x, m) => s + x * last[m], 0) < 0) v = v.map((x) => -x);
      values.push(...(last = v));
    }
    const still = values.every((x, m) => Math.abs(x - values[m % k]) < 1e-3);
    tracks.push({ node, path: c.target.path, times: still ? [0] : times, values: still ? values.slice(0, k) : values });
  }
  return { name, tracks: pedal ? pedalling(tracks, nodes, times, pedal, scale) : tracks };
}

/** The same clip from the waist up, sat down and pedalling: one turn of the cranks every `turn` s (near enough: whole turns a loop). */
function pedalling(tracks, nodes, times, turn, scale) {
  const world = [], turns = Math.max(1, Math.round(times.at(-1) / turn)), frames = Math.max(times.length, turns * 12 + 1);
  nodes.forEach((n, i) => (world[i] = n.parent < 0 ? n.r : M.qmul(world[n.parent], n.r)));
  const at = Array.from({ length: frames }, (_, i) => (i / (frames - 1)) * times.at(-1)), about = (a) => [Math.sin(a / 2), 0, 0, Math.cos(a / 2)], undo = ([x, y, z, w]) => [-x, -y, -z, w];
  const out = tracks.filter((t) => t.node && !/Leg|Foot|Toe/.test(BONES[t.node]));
  const lean = about(-0.06), hips = M.qmul(lean, world[0]);
  out.push({ node: 0, path: 'rotation', times: [0], values: hips }, { node: 0, path: 'translation', times: [0], values: [0, 0.44 * scale, 0] });
  for (const [s, side] of [['Left', 0], ['Right', Math.PI]]) {
    const [up, leg, foot] = ['UpLeg', 'Leg', 'Foot'].map((b) => BONES.indexOf(`mixamorig:${s}${b}`)), v = { [up]: [], [leg]: [], [foot]: [] };
    for (const t of at) {
      const a = (t / times.at(-1)) * turns * Math.PI * 2 + side, thigh = -1.42 - 0.26 * Math.sin(a), shin = thigh + 1.12 + 0.3 * Math.cos(a + 0.5);
      const w = [M.qmul(about(thigh), world[up]), M.qmul(about(shin), world[leg]), M.qmul(about(-0.12 + 0.2 * Math.sin(a)), world[foot])];
      v[up].push(...M.qmul(undo(hips), w[0]));
      v[leg].push(...M.qmul(undo(w[0]), w[1]));
      v[foot].push(...M.qmul(undo(w[1]), w[2]));
    }
    for (const n of [up, leg, foot]) out.push({ node: n, path: 'rotation', times: at, values: v[n] });
  }
  return out;
}
const ARMATURE = [Math.SQRT1_2, 0, 0, Math.SQRT1_2];

/** How the library holds its fingers in a standing idle: every hand's shape at rest. */
export function restingFingers(anim, name = 'breathing_idle') {
  const { json, read } = anim, a = json.animations.find((x) => x.name === name), out = {};
  for (const c of a.channels) {
    const bone = json.nodes[c.target.node].name;
    if (c.target.path === 'rotation' && /Hand(Thumb|Index|Middle|Ring|Pinky)/.test(bone)) out[bone] = [...read(a.samplers[c.sampler].output).subarray(0, 4)];
  }
  return out;
}
