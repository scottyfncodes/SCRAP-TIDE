// Review boards for Phase 3, Batch 4 (docs/reforged/phase3/) from two scripts/batch4-shots.mjs runs, the build before
// and after (ImageMagick `convert` required).
//
//   node scripts/batch4-compose.mjs <before shots> <after shots> <docs folder>
//
//   batch4_<place>_before-after.jpg   first sighting, approach and dock range; noon and night, before and after
//   batch4_dusk_before-after.jpg      the three ports on the approach at dusk
//   batch4_details.jpg                the two new signatures close, in the game's light, noon and night
//   batch4_silhouettes_blind.jpg      the blind test: each port as a solid silhouette from the approach camera, in a
//                                     shuffled order, with the answer key under the sheet
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const [before, after, docs] = [resolve(process.argv[2]), resolve(process.argv[3]), resolve(process.argv[4] ?? 'docs/reforged/phase3/screens')];
mkdirSync(docs, { recursive: true });
const tmp = join(after, '_compose');
mkdirSync(tmp, { recursive: true });
const im = (...a) => execFileSync('convert', a, { stdio: 'inherit' });
const BG = '#10384a', FG = '#ece0c2', FONT = 'DejaVu-Sans-Bold';
let n = 0;
/** one tile: a crop of a capture (the part of the frame the port is in), resized, with a caption bar on top */
const tile = (src, text, w, crop = '390x380+0+130') => {
  const out = join(tmp, `t${n++}.png`);
  if (!existsSync(src)) {
    im('-size', `${w}x${Math.round((w * 380) / 390)}`, `xc:${BG}`, out);
    return out;
  }
  im(src, '-crop', crop, '+repage', '-resize', `${w}x`, '-gravity', 'North', '-background', BG, '-fill', FG, '-font', FONT, '-pointsize', String(Math.round(w / 17)), '-splice', `0x${Math.round(w / 9)}`, '-annotate', '+0+6', text, out);
  return out;
};
const row = (tiles) => {
  const out = join(tmp, `r${n++}.png`);
  im(...tiles, '-background', BG, '-splice', '6x0', '+append', out);
  return out;
};
const sheet = (rows, title, file) => {
  const out = join(docs, file);
  im(...rows, '-background', BG, '-splice', '0x6', '-append', '-gravity', 'North', '-fill', FG, '-font', FONT, '-pointsize', '24', '-splice', '0x44', '-annotate', '+0+10', title, '-quality', '82', out);
  console.log('wrote', out);
};

const NAMES = { driftholm: 'Driftholm', hollow: 'Rooftop Hollow', helios: 'Rig Helios' };
const RANGES = [['sighting', '320 m'], ['approach', '160 m'], ['dock', '70 m']];
for (const [place, name] of Object.entries(NAMES)) {
  const rows = [];
  for (const [cond, side, dir] of [['noon', 'BEFORE', before], ['noon', 'AFTER', after], ['night', 'BEFORE', before], ['night', 'AFTER', after]]) {
    rows.push(row(RANGES.map(([r, d]) => tile(join(dir, `${place}_${r}-${cond}.png`), `${side} · ${cond} · ${d}`, 300))));
  }
  sheet(rows, `${name}: from first sighting to the dock (iPhone 13, the sailing camera)`, `batch4_${place}_before-after.jpg`);
}
sheet(
  [before, after].map((dir, i) => row(Object.keys(NAMES).map((p) => tile(join(dir, `${p}_approach-dusk.png`), `${i ? 'AFTER' : 'BEFORE'} · ${NAMES[p]}`, 300)))),
  'Dusk, 160 m out on the usual approach',
  'batch4_dusk_before-after.jpg'
);
sheet(
  ['noon', 'night'].map((c) => row([
    tile(join(before, `hollow_detail-${c}.png`), `BEFORE · Hollow roof · ${c}`, 300, '390x520+0+60'),
    tile(join(after, `hollow_detail-${c}.png`), `AFTER · Hollow roof · ${c}`, 300, '390x520+0+60'),
    tile(join(before, `helios_detail-${c}.png`), `BEFORE · Helios boom · ${c}`, 300, '390x520+0+60'),
    tile(join(after, `helios_detail-${c}.png`), `AFTER · Helios boom · ${c}`, 300, '390x520+0+60'),
  ])),
  'The two new signatures close, in the game’s own light',
  'batch4_details.jpg'
);

// the blind test: a fixed shuffle, so the sheet does not list the ports in the order a reader expects
const report = JSON.parse(readFileSync(join(after, 'report.json'), 'utf8'));
const ORDER = ['helios', 'driftholm', 'hollow'];
const rows = [];
for (const [range, d] of RANGES.slice(0, 2)) {
  for (const [side, dir] of [['BEFORE', before], ['AFTER', after]]) {
    rows.push(row(ORDER.map((p, i) => {
      const r = JSON.parse(readFileSync(join(dir, 'report.json'), 'utf8'))[`${p}_${range}-silhouette`];
      return tile(join(dir, `${p}_${range}-silhouette.png`), `${side} · ${d} · ${'ABC'[i]} · ${r?.heightPx ?? '?'} px tall`, 300, '390x300+0+80');
    })));
  }
}
void report;
const key = join(tmp, 'key.png');
im('-size', '918x40', `xc:${BG}`, '-gravity', 'Center', '-fill', FG, '-font', FONT, '-pointsize', '18', '-annotate', '+0+0', `Key: A = ${NAMES[ORDER[0]]}, B = ${NAMES[ORDER[1]]}, C = ${NAMES[ORDER[2]]}`, key);
sheet([...rows, key], 'Blind test: each port in solid black from the approach camera (no colour, light, fog or signage)', 'batch4_silhouettes_blind.jpg');
