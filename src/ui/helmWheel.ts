// The helm wheel matches the boat you're sailing. It keeps the classic, instantly readable ship's-wheel shape (a rim,
// spokes running through it and grip handles standing proud of it) but every wheel is rebuilt from salvage, not
// timber and brass (art-direction pass: Waterworld + Mad Max). All four are drawn in the same 150×150 frame so the
// stick, knob and turning code don't change; only the look does. Palette: docs/brand/SCRAP-TIDE-brand.md.
//
//   dinghy    Patchwork Skiff: rusted pipe rim with welded patch bands, mismatched rebar spokes, tape-wrapped grips
//   sloop     Scrap Trimaran (reforged, docs/reforged/reopened): not a ship's wheel at all but the school bus's own:
//             a big thin black rim, two flat spokes dropped below the hub, a spinner knob, a tape repair
//   brig      Salt Barge (reforged): the tug's own wheel from its aft control station: a thick black rubber rim, six
//             safety-yellow spokes, a yellow hub, a red spinner knob, and the fleet's amidships strip
//   ironwake  Ironwake Expedition Cat (reforged): the lorry's own, off the dash she is steered from: a fat black rim, four
//             broad cast spokes, a deep horn boss, two wraps of tape
//
// The top spoke's grip is bleached bone with a Sea Glass band on every wheel, the way a real helm marks "rudder amidships", so you can
// see the wheel turn under your thumb.
import type { VesselId } from '../data/ship';

const C = 75;
const f = (n: number) => n.toFixed(1);
const at = (a: number, r: number) => [C + Math.cos(a) * r, C + Math.sin(a) * r] as const;
const TOP = -Math.PI / 2;

function spokes(n: number, draw: (i: number, a: number) => string) {
  let s = '';
  for (let i = 0; i < n; i++) s += draw(i, (i / n) * Math.PI * 2 + TOP);
  return s;
}

/** A spoke from the hub out through the rim (two strokes: dark edge, metal face). */
function spoke(a: number, r0: number, r1: number, face: string, w: number, edge = '#0d1214') {
  const [x0, y0] = at(a, r0), [x1, y1] = at(a, r1);
  const l = `x1="${f(x0)}" y1="${f(y0)}" x2="${f(x1)}" y2="${f(y1)}"`;
  return `<line ${l} stroke="${edge}" stroke-width="${w + 2.6}"/><line ${l} stroke="${face}" stroke-width="${w}"/>`;
}

/** A grip handle outside the rim: a stub of pipe with a wrapped grip and an end cap. */
function grip(a: number, r0: number, r1: number, fill: string, wrap: string, cap: string, edge = '#0d1214') {
  const [x0, y0] = at(a, r0), [x1, y1] = at(a, r1);
  const [xa, ya] = at(a, r0 + (r1 - r0) * 0.35), [xb, yb] = at(a, r1 - 1.5);
  const [xc, yc] = at(a, r1);
  return `<line x1="${f(x0)}" y1="${f(y0)}" x2="${f(x1)}" y2="${f(y1)}" stroke="${edge}" stroke-width="9.5" stroke-linecap="round"/>`
    + `<line x1="${f(x0)}" y1="${f(y0)}" x2="${f(x1)}" y2="${f(y1)}" stroke="${fill}" stroke-width="6.5" stroke-linecap="round"/>`
    + `<line x1="${f(xa)}" y1="${f(ya)}" x2="${f(xb)}" y2="${f(yb)}" stroke="${wrap}" stroke-width="6.5" stroke-dasharray="1.6 1.4"/>`
    + `<circle cx="${f(xc)}" cy="${f(yc)}" r="3.6" fill="${cap}" stroke="${edge}" stroke-width="1.4"/>`;
}

/** The rim: a pipe ring (dark edge, metal face, a thin highlight). */
function rim(r: number, w: number, face: string, hi: string, edge = '#0d1214') {
  return `<circle cx="75" cy="75" r="${r}" stroke="${edge}" stroke-width="${w + 3}"/>`
    + `<circle cx="75" cy="75" r="${r}" stroke="${face}" stroke-width="${w}"/>`
    + `<circle cx="75" cy="75" r="${r - w * 0.22}" stroke="${hi}" stroke-width="1.2" opacity=".55"/>`;
}

/** Hub plate behind the thumb cap. */
const hub = (fill: string) => `<circle cx="75" cy="75" r="19" fill="${fill}" stroke="#0d1214" stroke-width="2.5"/>`;

const SKIFF = () => `<svg class="wheel" data-wheel="dinghy" viewBox="0 0 150 150"><circle cx="75" cy="75" r="56" fill="rgba(8,18,22,.32)"/>
${spokes(8, (i, a) => grip(a, 54, 70, '#5f686b', i === 0 ? '#ece0c2' : i % 3 ? '#7d3520' : '#24282a', i === 0 ? '#168d9c' : '#8a9497'))}
<g fill="none">${spokes(8, (i, a) => spoke(a, 15, 54, i % 3 ? '#6b5348' : '#5f686b', i % 2 ? 4.2 : 5.4))}
${rim(51, 8, '#7d3a22', '#c98a64')}
<circle cx="75" cy="75" r="51" stroke="#5f686b" stroke-width="8" stroke-dasharray="0 34 12 52 9 70 14 200" opacity=".95"/>
${spokes(8, (_i, a) => `<circle cx="${f(at(a, 51)[0])}" cy="${f(at(a, 51)[1])}" r="3" fill="#4a3a32" stroke="#0d1214" stroke-width="1"/>`)}</g>
${hub('#3a3230')}</svg>`;

// The school bus's wheel, moved aft with the driver's seat: a big thin rim with finger ridges, two broad spokes that
// drop below the hub, the horn pad with a ring of bus yellow, a spinner knob for one-handed turns, and a wrap of grey
// tape where the rim cracked. The strip at twelve o'clock is the fleet's "straight ahead" mark, in Sea Glass on bone.
const TRIMARAN = () => `<svg class="wheel" data-wheel="sloop" viewBox="0 0 150 150"><circle cx="75" cy="75" r="60" fill="rgba(8,18,22,.32)"/>
<g fill="none">${spoke(0.2, 17, 59, '#5d646a', 11)}${spoke(Math.PI - 0.2, 17, 59, '#5d646a', 11)}
${spoke(0.2, 22, 52, '#8a9196', 2.4)}${spoke(Math.PI - 0.2, 22, 52, '#8a9196', 2.4)}
${rim(62, 8, '#34393e', '#9aa1a6')}
${spokes(36, (_i, a) => { const [x0, y0] = at(a, 57.4), [x1, y1] = at(a, 59.2); return `<line x1="${f(x0)}" y1="${f(y0)}" x2="${f(x1)}" y2="${f(y1)}" stroke="#0d1214" stroke-width="2.2"/>`; })}
<circle cx="75" cy="75" r="62" stroke="#9aa3a0" stroke-width="10" pathLength="360" stroke-dasharray="0 128 16 216" opacity=".95"/>
<circle cx="75" cy="75" r="62" stroke="#0d1214" stroke-width="10.5" pathLength="360" stroke-dasharray="0 131 1 4 1 4 1 218" opacity=".35"/>
<circle cx="75" cy="75" r="62" stroke="#ece0c2" stroke-width="11" pathLength="360" stroke-dasharray="0 263 14 83"/>
<circle cx="75" cy="75" r="62" stroke="#168d9c" stroke-width="11.5" pathLength="360" stroke-dasharray="0 268 4 88"/></g>
<circle cx="${f(at(0.78, 62)[0])}" cy="${f(at(0.78, 62)[1])}" r="7" fill="#c2443a" stroke="#0d1214" stroke-width="2"/>
<circle cx="${f(at(0.78, 62)[0] - 1.8)}" cy="${f(at(0.78, 62)[1] - 1.8)}" r="2" fill="#f0b8a8" opacity=".7"/>
<circle cx="75" cy="75" r="22" fill="none" stroke="#e2a12c" stroke-width="3"/>
${hub('#22272b')}</svg>`;

// The tug's wheel from its aft control station: a thick rubber-coated rim with finger grips moulded into it, six spokes
// in safety yellow, the yellow hub, and a red spinner knob at eight o'clock (where it is on her model's wheel), for a
// one-handed turn. The strip at twelve o'clock is the fleet's "straight ahead" mark, in Sea Glass on bone.
const BRIG = () => `<svg class="wheel" data-wheel="brig" viewBox="0 0 150 150"><circle cx="75" cy="75" r="60" fill="rgba(8,18,22,.34)"/>
<g fill="none">${spokes(6, (_i, a) => spoke(a, 16, 58, '#e5b23a', 6.5))}
${spokes(6, (_i, a) => spoke(a + 0.05, 22, 52, '#f2d27a', 1.4, 'none'))}
${rim(60, 12, '#26292c', '#5a6066')}
${spokes(28, (_i, a) => { const [x0, y0] = at(a, 55), [x1, y1] = at(a, 65); return `<line x1="${f(x0)}" y1="${f(y0)}" x2="${f(x1)}" y2="${f(y1)}" stroke="#0d1214" stroke-width="1.6" opacity=".55"/>`; })}
<circle cx="75" cy="75" r="60" stroke="#ece0c2" stroke-width="13" pathLength="360" stroke-dasharray="0 263 14 83"/>
<circle cx="75" cy="75" r="60" stroke="#168d9c" stroke-width="13.5" pathLength="360" stroke-dasharray="0 268 4 88"/></g>
<circle cx="${f(at(2.62, 60)[0])}" cy="${f(at(2.62, 60)[1])}" r="7.5" fill="#c2443a" stroke="#0d1214" stroke-width="2"/>
<circle cx="${f(at(2.62, 60)[0] - 1.8)}" cy="${f(at(2.62, 60)[1] - 1.8)}" r="2.2" fill="#f0b8a8" opacity=".7"/>
<circle cx="75" cy="75" r="17" fill="#e5b23a" stroke="#0d1214" stroke-width="2.4"/>
${hub('#22272b')}</svg>`;

// The lorry's wheel, on the dash she is steered from: a fat black rim, four broad cast spokes set wide (two up, two
// down), a deep horn boss with a ring of red-lead, and wraps of cloth tape where hands have been. The strip at twelve
// o'clock is the fleet's "straight ahead" mark, in Sea Glass on bone.
const IRONWAKE = () => `<svg class="wheel" data-wheel="ironwake" viewBox="0 0 150 150"><circle cx="75" cy="75" r="60" fill="rgba(8,18,22,.34)"/>
<g fill="none">${[0.42, Math.PI - 0.42, -0.42, Math.PI + 0.42].map((a) => spoke(a, 16, 58, '#8d9391', 11) + spoke(a, 24, 52, '#4a4f57', 3, 'none')).join('')}
${rim(61, 11, '#2b2e31', '#6a7076')}
<circle cx="75" cy="75" r="61" stroke="#b9ad90" stroke-width="12.5" pathLength="360" stroke-dasharray="0 34 22 116 26 162"/>
<circle cx="75" cy="75" r="61" stroke="#0d1214" stroke-width="13" pathLength="360" stroke-dasharray="0 38 1 5 1 5 1 5 1 119 1 5 1 5 1 5 1 166" opacity=".4"/>
<circle cx="75" cy="75" r="61" stroke="#ece0c2" stroke-width="12.5" pathLength="360" stroke-dasharray="0 263 14 83"/>
<circle cx="75" cy="75" r="61" stroke="#168d9c" stroke-width="13" pathLength="360" stroke-dasharray="0 268 4 88"/></g>
<circle cx="75" cy="75" r="24" fill="#3a3f44" stroke="#0d1214" stroke-width="2.4"/>
<circle cx="75" cy="75" r="21" fill="none" stroke="#8c4b3b" stroke-width="2.6"/>
${hub('#22272b')}</svg>`;

const WHEELS: Record<VesselId, () => string> = { dinghy: SKIFF, sloop: TRIMARAN, brig: BRIG, ironwake: IRONWAKE };

/** The helm wheel SVG for a vessel (the skiff's scrap wheel for anything unknown). */
export function wheelSVG(vessel: VesselId | string): string {
  return (WHEELS[vessel as VesselId] ?? SKIFF)();
}

/**
 * Ashore (the same control, the same place under the thumb): the worn rope ring of a pad to walk with, a brass arrow at
 * each quarter and the captain's boot prints crossing it. Nothing on it turns.
 */
export function walkPadSVG(): string {
  const boot = (x: number, y: number, r: number) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-3.4-9c.8-2.6 5.9-2.6 6.7 0 .7 3.2-.3 6.2-.7 8.8h-5.2c-.5-2.6-1.5-5.6-.8-8.8zM-2.6 1.8h5.1c.3 2 .1 3.8-.6 5-.9 1.3-3 1.3-3.9 0-.7-1.2-.9-3-.6-5z"/></g>`;
  return `<svg class="pad" viewBox="0 0 150 150" aria-hidden="true"><circle cx="75" cy="75" r="60" fill="rgba(8,18,22,.42)"/>
<g fill="none"><circle cx="75" cy="75" r="62" stroke="#0d1214" stroke-width="13"/><circle cx="75" cy="75" r="62" stroke="#a58a5c" stroke-width="9.5"/>
<circle cx="75" cy="75" r="62" stroke="#6f5a37" stroke-width="9.5" stroke-dasharray="1.8 5.2"/><circle cx="75" cy="75" r="64.5" stroke="#d3bd90" stroke-width="1.4" stroke-dasharray="4 3" opacity=".8"/></g>
<g fill="#e5c65e" stroke="#0d1214" stroke-width="1.6" stroke-linejoin="round">${[0, 90, 180, 270].map((a) => `<path transform="rotate(${a} 75 75)" d="M75 21.5 82.5 32.5 75 29.8 67.5 32.5Z"/>`).join('')}</g>
<g fill="#ece0c2" opacity=".3">${boot(47, 92, 28)}${boot(58, 104, 20)}${boot(94, 47, 24)}${boot(105, 58, 32)}</g></svg>`;
}
