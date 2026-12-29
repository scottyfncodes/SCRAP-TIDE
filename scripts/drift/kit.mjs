// What people in the Drift wear over what they were wearing: faces cut in plates like the portraits', and salvage. Every piece
// is { bone, tris: [[p, p, p, hex]...] } in the bind pose's metres (feet at 0, facing +Z, their left is +X).
import { add, cross, sub } from './math.mjs';

const quad = (a, b, c, d, hex) => [[a, b, c, hex], [a, c, d, hex]];
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const times = (v, k) => v.map((x) => x * k);

/** A box of half sizes `h` at `c`, turned by `r` (rad, about x then y then z), its front (+Z) edges cut back by `bevel` m. */
export function box(c, h, hex, r = [0, 0, 0], bevel = 0) {
  const turn = ([x, y, z]) => {
    [y, z] = [y * Math.cos(r[0]) - z * Math.sin(r[0]), y * Math.sin(r[0]) + z * Math.cos(r[0])];
    [x, z] = [x * Math.cos(r[1]) + z * Math.sin(r[1]), -x * Math.sin(r[1]) + z * Math.cos(r[1])];
    [x, y] = [x * Math.cos(r[2]) - y * Math.sin(r[2]), x * Math.sin(r[2]) + y * Math.cos(r[2])];
    return add(c, [x, y, z]);
  };
  const p = (i, j, k) => turn([i * (h[0] - (k > 0 ? bevel : 0)), j * (h[1] - (k > 0 ? bevel : 0)), k * h[2]]);
  return [
    ...quad(p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1), hex), ...quad(p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1), hex),
    ...quad(p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1), hex), ...quad(p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1), hex),
    ...quad(p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1), hex), ...quad(p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1), hex),
  ];
}
/** A bar of `rings` [[distance along a→b (0..1), radius, hex?]...], `n`-sided, closed at both ends. */
export function lathe(a, b, rings, hex, n = 8) {
  const d = unit(sub(b, a)), u = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v = cross(d, u), out = [];
  const at = ([t, r], i) => add(add(a, times(sub(b, a), t)), add(times(u, Math.cos((i / n) * 2 * Math.PI) * r), times(v, Math.sin((i / n) * 2 * Math.PI) * r)));
  for (let i = 0; i < n; i++) {
    for (let k = 0; k + 1 < rings.length; k++) out.push(...quad(at(rings[k], i), at(rings[k], i + 1), at(rings[k + 1], i + 1), at(rings[k + 1], i), rings[k][2] ?? hex));
    const e = rings.length - 1;
    out.push([at([rings[0][0], 0], 0), at(rings[0], i + 1), at(rings[0], i), rings[0][2] ?? hex], [at([rings[e][0], 0], 0), at(rings[e], i), at(rings[e], i + 1), rings[e][2] ?? hex]);
  }
  return out.filter(([p, q, r]) => Math.hypot(...cross(sub(q, p), sub(r, p))) > 1e-9);
}
export const rod = (a, b, r, hex, n = 6) => lathe(a, b, [[0, r], [1, r]], hex, n);
/** A trawl float (or a bead, or a lamp). */
export const float = (c, r, hex) => lathe(add(c, [0, -r, 0]), add(c, [0, r, 0]), [[0, r * 0.4], [0.22, r * 0.86], [0.5, r], [0.78, r * 0.86], [1, r * 0.4]], hex, 7);
/** A ring of thickness `t` round `c`, facing along `axis`; `hexes` go round it in turn. */
export function ring(c, axis, R, t, hexes, n = 16, m = 5, squash = 1, arc = [0, 1]) {
  const d = unit(axis), u = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v = cross(d, u), out = [];
  const at = (i, k) => { const a = (arc[0] + (i / n) * (arc[1] - arc[0])) * 2 * Math.PI, b = (k / m) * 2 * Math.PI, r = R + Math.cos(b) * t; return add(c, add(add(times(u, Math.cos(a) * r), times(v, Math.sin(a) * r * squash)), times(d, Math.sin(b) * t))); };
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) out.push(...quad(at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), hexes[Math.floor((i / n) * hexes.length)]));
  return out;
}

/** How far forward (`side` 1; back: -1) the cut body comes at (x, y), or null. */
export function surface(ch, body, on = /Head|Neck/, side = 1) {
  const P = body.pos, T = [];
  for (let t = 0; t < body.index.length; t += 3) {
    const v = [0, 1, 2].map((k) => body.index[t + k]), w = ch.jw[v[0]];
    if ([...w].reduce((sum, [b, x]) => sum + (on.test(ch.nodes[b].name) ? x : 0), 0) > 0.4) T.push(v.map((i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]));
  }
  return (x, y) => {
    let best = null;
    for (const [a, b, c] of T) {
      const s = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      if (Math.abs(s) < 1e-10) continue;
      const u = ((b[0] - x) * (c[1] - y) - (c[0] - x) * (b[1] - y)) / s, v = ((c[0] - x) * (a[1] - y) - (a[0] - x) * (c[1] - y)) / s;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const z = a[2] * u + b[2] * v + c[2] * (1 - u - v);
      if (best === null || z * side > best * side) best = z;
    }
    return best;
  };
}

/** A strap or a stripe laid on the body along [x, y] points, `w` half wide: `z` a surface, `side` which way it faces. */
export function strip(z, path, w, hex, side = 1, off = 0.007) {
  const P = [];
  for (let i = 0; i + 1 < path.length; i++) {
    const [a, b] = [path[i], path[i + 1]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05));
    for (let k = i ? 1 : 0; k <= n; k++) P.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  const E = P.map((p, i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / l) * w, ny = ((b[0] - a[0]) / l) * w;
    const zs = [-1, 0, 1].map((k) => z(p[0] + nx * k, p[1] + ny * k)).filter((v) => v !== null), at = (zs.length ? (side > 0 ? Math.max(...zs) : Math.min(...zs)) : 0.1 * side) + off * side;
    return [[p[0] + nx, p[1] + ny, at], [p[0] - nx, p[1] - ny, at]];
  });
  return E.slice(1).flatMap((e, i) => (side > 0 ? quad(E[i][0], E[i][1], e[1], e[0], hex) : quad(E[i][1], E[i][0], e[0], e[1], hex)));
}

/**
 * Eyes, brows and a mouth, laid on the face: `eyes` [y, half the distance between them, size]; `brow` colour, `tilt` up at the
 * outer end (+: stern, -: worried), `lift`; `mouth` [y, half width, curl, colour].
 */
function face(z, { x = 0, eyes: [y, dx, s = 1], iris = '#2b2320', white = '#efe7d8', brow, tilt = 0.12, lift = 1, mouth }) {
  const out = [], at = (px, py, o) => [px, py, (z(px, py) ?? z(px * 0.8, py) ?? 0.1) + o];
  for (const k of [-1, 1]) {
    const cx = x + dx * k, w = 0.0185 * s, h = 0.0105 * s;
    // an eye is a lozenge of white with a dark block in it, looking straight at you
    const zi = at(cx - w * k, y, 0)[2], zo = at(cx + w * k, y, 0)[2], tip = Math.max(-0.9, Math.min(0.15, (zo - zi) / (2 * w))), base = Math.max(at(cx, y, 0)[2], (zi + zo) / 2) + 0.004;
    const on = (a, b, o) => [cx + a * k, y + b, base + a * tip + o]; // one plane, whatever the socket does behind it
    const p = [[-w, -h * 0.1], [-w * 0.45, h], [w * 0.55, h], [w, 0], [w * 0.45, -h], [-w * 0.5, -h]].map(([a, b]) => on(a, b, 0)), mid = on(0, 0, 0);
    p.forEach((q, i) => out.push(k > 0 ? [mid, p[(i + 1) % 6], q, white] : [mid, q, p[(i + 1) % 6], white]));
    const iw = 0.0078 * s, ih = 0.0098 * s, q4 = quad(on(-iw, -ih, 0.003), on(iw, -ih, 0.003), on(iw, ih, 0.003), on(-iw, ih, 0.003), iris);
    out.push(...(k > 0 ? q4 : q4.map(([m, n, o, h2]) => [m, o, n, h2])));
    if (!brow) continue;
    const by = y + 0.022 * s * lift, bi = at(cx - 0.024 * s * k, by - 0.012 * tilt * 5 * s, 0.006), bo = at(cx + 0.027 * s * k, by + 0.006 * tilt * 5 * s, 0.002), bm = at(cx + 0.006 * s * k, by + 0.004 * s, 0.007), t = 0.0068 * s;
    for (const [a, b] of [[bi, bm], [bm, bo]]) {
      const f = (q, u, d) => [q[0], q[1] + u, q[2] + d], A = [f(a, -t, 0.006), f(b, -t, 0.006), f(b, t, 0.006), f(a, t, 0.006)], B = [f(a, t, -0.01), f(b, t, -0.01)], C = [f(a, -t, -0.01), f(b, -t, -0.01)];
      const q = [...quad(...A, brow), ...quad(A[3], A[2], B[1], B[0], brow), ...quad(C[0], C[1], A[1], A[0], brow)];
      out.push(...(k > 0 ? q : q.map(([m, n, o, h2]) => [m, o, n, h2])));
    }
  }
  if (mouth) {
    const [my, mw, curl = 0, hex = '#7c4236'] = mouth, t = 0.0042;
    const xs = [-1, -0.4, 0.4, 1].map((u) => [x + u * mw, my + (Math.abs(u) > 0.5 ? curl : 0)]);
    for (let i = 0; i < 3; i++) {
      const [a, b] = [xs[i], xs[i + 1]], ta = i === 0 ? t * 0.4 : t, tb = i === 2 ? t * 0.4 : t;
      out.push(...quad(at(a[0], a[1] - ta, 0.004), at(b[0], b[1] - tb, 0.004), at(b[0], b[1] + tb, 0.004), at(a[0], a[1] + ta, 0.004), hex));
    }
  }
  return out;
}

/** The kit a recipe asks for, on this body. `r.kit(k)` gets the joints (`at`), the surface and the makers above. */
export function kitOf(ch, body, r) {
  const out = [], z = surface(ch, body);
  if (r.face) out.push({ bone: 'Head', flat: true, tris: face(z, r.face) });
  const on = /Spine|Hips|Shoulder|UpLeg/, chest = surface(ch, body, on), back = surface(ch, body, on, -1);
  r.kit?.({ at: ch.at, z, chest, back, hard: (bone, ...tris) => out.push({ bone, flat: true, tris: tris.flat() }) });
  return out;
}
