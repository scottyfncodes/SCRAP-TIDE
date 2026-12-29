// Column-major 4x4s and quaternions, only what the converter uses.
export const sub = (a, b) => a.map((v, i) => v - b[i]);
export const add = (a, b) => a.map((v, i) => v + b[i]);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dist2 = (a, b) => a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0);
export function compose([x, y, z], [i, j, k, w], [a, b, c]) {
  return [(1 - 2 * (j * j + k * k)) * a, 2 * (i * j + k * w) * a, 2 * (i * k - j * w) * a, 0, 2 * (i * j - k * w) * b, (1 - 2 * (i * i + k * k)) * b, 2 * (j * k + i * w) * b, 0,
    2 * (i * k + j * w) * c, 2 * (j * k - i * w) * c, (1 - 2 * (i * i + j * j)) * c, 0, x, y, z, 1];
}
export function mul(a, b) {
  const o = new Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
export const apply = (m, [x, y, z]) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
/** Inverse of an affine matrix. */
export function invert(m) {
  const c = [m.slice(0, 3), m.slice(4, 7), m.slice(8, 11)], r = [cross(c[1], c[2]), cross(c[2], c[0]), cross(c[0], c[1])], d = c[0].reduce((s, v, i) => s + v * r[0][i], 0);
  const o = [r[0][0] / d, r[1][0] / d, r[2][0] / d, 0, r[0][1] / d, r[1][1] / d, r[2][1] / d, 0, r[0][2] / d, r[1][2] / d, r[2][2] / d, 0, 0, 0, 0, 1], t = apply(o, [m[12], m[13], m[14]]);
  return [...o.slice(0, 12), -t[0], -t[1], -t[2], 1];
}
/** Translation and rotation (scale is taken out: these rigs have none to speak of). */
export function decompose(m) {
  const s = [0, 4, 8].map((o) => Math.hypot(m[o], m[o + 1], m[o + 2])), a = (c, r) => m[c * 4 + r] / s[c], tr = a(0, 0) + a(1, 1) + a(2, 2);
  let q;
  if (tr > 0) { const k = Math.sqrt(tr + 1) * 2; q = [(a(1, 2) - a(2, 1)) / k, (a(2, 0) - a(0, 2)) / k, (a(0, 1) - a(1, 0)) / k, k / 4]; }
  else {
    const i = a(0, 0) > a(1, 1) && a(0, 0) > a(2, 2) ? 0 : a(1, 1) > a(2, 2) ? 1 : 2, j = (i + 1) % 3, l = (i + 2) % 3, k = Math.sqrt(1 + a(i, i) - a(j, j) - a(l, l)) * 2;
    q = [0, 0, 0, (a(j, l) - a(l, j)) / k];
    q[i] = k / 4;
    q[j] = (a(i, j) + a(j, i)) / k;
    q[l] = (a(i, l) + a(l, i)) / k;
  }
  return { t: [m[12], m[13], m[14]], r: q };
}
export const qmul = ([a, b, c, d], [e, f, g, h]) => [d * e + a * h + b * g - c * f, d * f - a * g + b * h + c * e, d * g + a * f - b * e + c * h, d * h - a * e - b * f - c * g];
export function nlerp(a, b, t) {
  const s = a.reduce((x, v, i) => x + v * b[i], 0) < 0 ? -1 : 1, q = a.map((v, i) => v + (b[i] * s - v) * t), l = Math.hypot(...q);
  return q.map((v) => v / l);
}
