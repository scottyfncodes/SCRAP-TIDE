// Review boards for Phase 3, Batch 5 (docs/reforged/phase3/) from two scripts/batch5-shots.mjs runs, the build before
// and after (ImageMagick `convert` required).
//
//   node scripts/batch5-compose.mjs <before shots> <after shots> <docs folder>
//
//   batch5_fleet_lineup.jpg          the four vessels unpainted (As Found) at the gameplay camera: before at noon, after
//                                    at noon, dusk and night
//   batch5_ironwake_before-after.jpg the Ironwake unpainted at noon, dusk and night, and in two bought paints (unchanged)
//   batch5_sextant_before-after.jpg  the Navigator's Sextant on each deck's first trophy spot: the lens it was, the sextant
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const [before, after, docs] = [resolve(process.argv[2]), resolve(process.argv[3]), resolve(process.argv[4] ?? 'docs/reforged/phase3/screens')];
mkdirSync(docs, { recursive: true });
const tmp = join(after, '_compose');
mkdirSync(tmp, { recursive: true });
const im = (...a) => execFileSync('convert', a, { stdio: 'inherit' });
const BG = '#10384a', FG = '#ece0c2', FONT = 'DejaVu-Sans-Bold';
let n = 0;
/** one tile: a crop of a capture (CSS px of the 390-wide frame), resized, with a caption bar on top */
const tile = (src, text, w, crop) => {
  const out = join(tmp, `t${n++}.png`);
  if (!existsSync(src)) {
    im('-size', `${w}x${w}`, `xc:${BG}`, out);
    return out;
  }
  im(src, '-resize', '390x', '-crop', crop, '+repage', '-resize', `${w}x`, '-gravity', 'North', '-background', BG, '-fill', FG, '-font', FONT, '-pointsize', String(Math.round(w / 16)), '-splice', `0x${Math.round(w / 8.5)}`, '-annotate', '+0+6', text, out);
  return out;
};
const row = (tiles) => {
  const out = join(tmp, `r${n++}.png`);
  im(...tiles, '-background', BG, '-splice', '6x0', '+append', out);
  return out;
};
const sheet = (rows, title, file) => {
  const out = join(docs, file);
  im(...rows, '-background', BG, '-splice', '0x6', '-append', '-gravity', 'NorthWest', '-fill', FG, '-font', FONT, '-pointsize', '19', '-splice', '0x40', '-annotate', '+12+10', title, '-quality', '82', out);
  console.log('wrote', out);
};
const NAMES = { dinghy: 'Skiff', sloop: 'Trimaran', brig: 'Brig', ironwake: 'Ironwake' };
const BOAT = '390x300+0+170'; // the boat at the gameplay camera
sheet(
  [
    row(Object.entries(NAMES).map(([v, nm]) => tile(join(before, `fleet_${v}-noon.png`), `BEFORE · ${nm} · noon`, 280, BOAT))),
    ...['noon', 'dusk', 'night'].map((c) => row(Object.entries(NAMES).map(([v, nm]) => tile(join(after, `fleet_${v}-${c}.png`), `AFTER · ${nm} · ${c}`, 280, BOAT)))),
  ],
  'The fleet in the default paint (As Found), at the gameplay camera',
  'batch5_fleet_lineup.jpg'
);
sheet(
  [
    ...['noon', 'dusk', 'night'].map((c) => row([before, after].map((d, i) => tile(join(d, `fleet_ironwake-${c}.png`), `${i ? 'AFTER' : 'BEFORE'} · default paint · ${c}`, 420, BOAT)))),
    ...['crimson', 'rust'].map((p) => row([before, after].map((d, i) => tile(join(d, `paint_ironwake_${p}-noon.png`), `${i ? 'AFTER' : 'BEFORE'} · ${p === 'crimson' ? 'Harbor Crimson' : 'Honest Rust'}`, 420, BOAT)))),
  ],
  'The Ironwake: unpainted, and two bought paints (unchanged)',
  'batch5_ironwake_before-after.jpg'
);
const DECK = '390x420+0+150';
sheet(
  [
    row(Object.entries(NAMES).map(([v, nm]) => tile(join(before, `sextant_${v}-noon.png`), `BEFORE · ${nm}`, 280, DECK))),
    row(Object.entries(NAMES).map(([v, nm]) => tile(join(after, `sextant_${v}-noon.png`), `AFTER · ${nm}`, 280, DECK))),
    row(Object.entries(NAMES).map(([v, nm]) => tile(join(after, `sextant_${v}-night.png`), `AFTER · ${nm} · night`, 280, DECK))),
  ],
  'The Navigator’s Sextant on deck: it was the telephoto lens',
  'batch5_sextant_before-after.jpg'
);
