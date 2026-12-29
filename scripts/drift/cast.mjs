// The people of the Drift who had no body of their own, each cut from a character of the OpenGame database (LICENSE.assets.json) and
// dressed in what the sea left. Colours: painted there -> ours. Region keys match the bone that holds the vertex.
import { box, float, lathe, ring, rod, strip } from './kit.mjs';

const HEAD = 'Head|Neck', TORSO = 'Hips|Spine|Shoulder', ARM = 'Arm', HAND = 'Hand', LEG = 'Leg', FOOT = 'Foot|Toe';
const ORANGE = '#d9733a', RED = '#c2443a', BLUE = '#5a9fbf', PINK = '#d69a94', WHITE = '#ede6d6'; // style.ts PLASTIC_ACCENTS
const CREAM = '#e3d7bb', SAND = '#cdb48a', TEAL = '#4f7884', NAVY = '#2e4250', RUST = '#b0603a', BRASS = '#a88a4f', STEEL = '#8d9592', LEATHER = '#6a4a35', DARK = '#39322e', BOOT = '#3d3a3a', ROPE = '#c9ad79';

/** Foam and canvas: a lifejacket's front panels, its back and its collar, buckled over whatever is there. */
const lifejacket = ({ at, chest, back, hard }, hex, { y = at.Spine1[1] + 0.055, h = 0.135, w = 0.066, x = 0.078 } = {}) => {
  const f = (chest(x, y) ?? 0.12) + 0.018, b = (back(0, y + 0.03) ?? -0.12) - 0.02, top = y + h, c = at.Neck[1] - 0.035;
  for (const k of [-1, 1]) hard('Spine2', box([k * x, y, f], [w, h, 0.036], hex, [-0.04, k * 0.3, 0], 0.016), box([k * 0.105, (top + c) / 2 + 0.02, 0.01], [0.034, 0.022, Math.max(0.09, (f - b) / 2)], hex, [0, 0, k * -0.25]));
  hard('Spine2', box([0, y + 0.03, b], [0.14, h, 0.032], hex, [0, Math.PI, 0], 0.03));
  for (const d of [-0.55, 0.3]) hard('Spine2', box([0, y + d * h, f + 0.03], [x + w * 0.8, 0.014, 0.012], DARK), box([0, y + d * h, f + 0.043], [0.024, 0.021, 0.007], WHITE));
};
/** A rod between two points of the body and `n` floats on it. */
const strung = (a, b, n, r, hexes) => Array.from({ length: n }, (_, i) => { const t = n === 1 ? 0.5 : i / (n - 1); return float([0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t - (k === 1 ? Math.sin(t * Math.PI) * 0.05 : 0)), r, hexes[i % hexes.length]); }).flat();

export const CAST = {
  // ── Rooftop Hollow ──
  sal: { from: 'solveig-bakke.52a37503196d999e',
    sewn: [[CREAM, 'Hips', [0.11, 0.02], [0.06, 0.065]], [RUST, 'Hips', [-0.13, -0.06], [0.05, 0.06]], [TEAL, 'Spine1', [0.03, 0], [0.09, 0.09], -1]],
    moves: { Idle: ['dwarf_idle'], Interact: ['pointing_forward', { to: 3.2 }] },
    paint: {
      [HEAD]: [[null, '#d29a7e', { y: [1.5, 1.645], ax: [0, 0.062], z: [0.05, 1] }], ['#cd9054', '#dd8447', { y: [1.63, 2] }], ['#ac7854', '#dd8447', { ax: [0.085, 1] }], [null, '#dd8447', { z: [-1, -0.075], y: [1.52, 2] }], ['#c98f74', '#d29a7e', { y: [1.48, 1.67], ax: [0, 0.085], z: [0.02, 1] }], ['#8e8a88', '#e8e2d4', { y: [1.4, 1.66], ax: [0.06, 1] }], ['#d8c8a8', CREAM, { y: [0, 1.5] }]],
      [TORSO]: [['#9f5c2e', '#dd8447'], ['#be7936', '#dd8447'], ['#da9c4e', '#dd8447'], ['#664234', LEATHER, { y: [0.96, 1.42] }], ['#4b3a30', BRASS, { y: [0.8, 1.13], x: [-0.5, 0.05], z: [0.12, 1] }], ['#c8b08c', CREAM, { ax: [0, 0.08], z: [0.05, 1], y: [1.25, 2] }], [null, '#dd8447', { y: [0, 0.8] }]],
      [ARM]: [['#a87751', '#dd8447']],
      [HAND]: [['#b8806a', '#d29a7e'], ['#d6c6a4', CREAM, { ax: [0, 0.6], y: [0.96, 2] }]],
      [LEG]: [['#373542', '#48647a'], ['#8a5630', '#dd8447', { y: [0.68, 1] }], [null, BOOT, { y: [0, 0.42] }]],
      [FOOT]: [['#3b3339', BOOT]],
    },
    face: { eyes: [1.612, 0.041, 1.05], iris: '#3b4a52', brow: '#e8e2d4', tilt: 0.06, mouth: [1.53, 0.03, 0.002, '#8d4a3c'] },
    kit: ({ at, chest, hard }) => { // floats off her own nets, and the reflective cuffs of the suit it was
      hard('Hips', strung([0.12, 0.93, (chest(0.12, 0.93) ?? 0.15) + 0.03], [0.27, 0.9, 0.06], 3, 0.045, [BLUE, WHITE, RED]));
      cuffs(at, hard, WHITE, 0.55, 0.092);
    } },
  nori: { from: 'inti-choque.c78b9d042a3f02ee',
    sewn: [[TEAL, 'LeftUpLeg', [0, -0.2], [0.06, 0.07]], [SAND, 'RightLeg', [0, 0.05], [0.08, 0.07]]],
    moves: { Idle: ['look_around_idle', { speed: 0.7 }], Interact: ['acknowledging', { speed: 0.85 }] },
    paint: {
      [HEAD]: [[null, ROPE, { x: [-0.3, -0.05], y: [1, 1.535] }], ['#9e6646', '#a9714f'], ['#7f5441', '#a9714f'], [null, PINK, { y: [1.722, 2], z: [-0.035, 1] }], ['#261a1b', '#2b2527', { y: [1.6, 2] }], [null, PINK, { y: [1.5, 1.72], z: [-1, -0.075] }], ['#e2d4cb', '#efe7d8', { y: [1.57, 1.61], ax: [0, 0.035] }]],
      [TORSO]: [['#5c5558', '#7593a3'], ['#6b6467', '#7593a3'], ['#654e48', LEATHER], [null, ROPE, { x: [-0.22, -0.062], y: [1.12, 1.62], z: [0.045, 1] }], [null, ROPE, { x: [-0.22, -0.062], y: [1.12, 1.62], z: [-1, -0.055] }], [null, ROPE, { x: [-0.22, -0.05], y: [1.4, 1.62] }], ['#473130', LEATHER, { y: [0.95, 1.06] }], ['#a96749', '#a9714f', { y: [1.36, 2], ax: [0, 0.055], z: [0, 1] }], ['#763f33', RUST, { y: [0, 0.98] }]],
      [ARM]: [['#594d50', '#7593a3'], ['#a96749', '#a9714f', { y: [0, 1.17] }], [null, ROPE, { x: [-0.2, 0], y: [1.1, 1.6] }]],
      [HAND]: [['#b26e4f', '#a9714f']],
      [LEG]: [['#62312a', RUST], ['#865543', '#a9714f', { y: [0, 0.32] }]],
      [FOOT]: [['#8b5e49', '#a9714f'], ['#472821', LEATHER]],
    },
    face: { eyes: [1.664, 0.039, 1.1], brow: '#2b2527', tilt: -0.1, lift: 1.15 },
    kit: ({ hard }) => { // the mallet that keeps forty people afloat
      hard('Hips', rod([0.2, 0.98, -0.02], [0.225, 0.68, 0.0], 0.014, SAND), box([0.226, 0.67, 0], [0.034, 0.04, 0.062], '#7a5a3f'));
    } },
  bett: { from: 'wanjiku-kamau.c2fb4b55c0d33638',
    sewn: [[SAND, 'RightLeg', [0, 0.03], [0.075, 0.075]], [NAVY, 'LeftUpLeg', [0.02, -0.2], [0.055, 0.065]], [BLUE, 'Hips', [-0.09, -0.02], [0.045, 0.05]], [RUST, 'LeftUpLeg', [0, -0.12], [0.06, 0.07], -1]],
    moves: { Idle: ['breathing_idle'], Interact: ['two_hand_wave'], Glad: ['excited', { to: 4 }], Sore: ['sad_idle'], Pedal: ['breathing_idle', { pedal: 1.65 }], PedalWave: ['two_hand_wave', { pedal: 1.6 }] },
    paint: {
      [HEAD]: [['#754c40', '#6d4433'], ['#af5a3e', '#6d4433', { y: [1.53, 2] }], ['#301f20', '#2a2325', { y: [1.6, 2] }], [null, '#2a2325', { y: [1.6, 2], z: [-1, -0.03] }], ['#963723', RED, { y: [0, 1.54] }], ['#a88050', CREAM, { y: [0, 1.45] }]],
      [TORSO]: [['#a88050', CREAM], ['#8b6544', CREAM], ['#5a3f37', LEATHER], ['#af3e23', RED, { y: [1.38, 2] }], ['#e0c890', BRASS, { ax: [0, 0.06], y: [1.3, 1.45], z: [0.08, 1] }], ['#606374', '#5f86a0', { y: [0, 0.9] }]],
      [ARM]: [['#a98155', CREAM], ['#6a4638', '#6d4433', { y: [0, 1.16] }]],
      [HAND]: [['#77493d', '#6d4433']],
      [LEG]: [['#606374', '#5f86a0'], ['#a88050', CREAM, { y: [0.84, 1.2] }], ['#87604b', '#a9693c', { y: [0, 0.27] }]],
      [FOOT]: [['#7f5844', '#a9693c'], ['#412b25', DARK]],
    },
    face: { eyes: [1.666, 0.04, 1.05], brow: '#2a2325', tilt: 0.02, lift: 1.2, mouth: [1.588, 0.03, 0.007, '#4d2620'] },
    kit: (k) => lifejacket(k, ORANGE) },
  hal: { from: 'bramwell-cormick.6074e7ed0228a4fd',
    sewn: [[RUST, 'LeftLeg', [0, 0.05], [0.075, 0.07]], [SAND, 'RightUpLeg', [0, -0.2], [0.055, 0.06]], [NAVY, 'Spine1', [0.14, -0.02], [0.05, 0.05]]],
    moves: { Idle: ['neutral_idle'], Low: ['sad_idle', { speed: 0.8 }], Interact: ['waving', { speed: 0.75 }], Glad: ['thankful'], Sore: ['defeated', { to: 4.6 }] },
    paint: {
      [HEAD]: [['#544e54', NAVY, { y: [1.69, 2] }], [null, NAVY, { y: [1.66, 2], z: [-1, -0.03] }], ['#bd8d76', '#cf9377', { y: [1.58, 1.71], z: [0, 1] }], ['#956a53', '#a4532f', { y: [1.44, 1.625], z: [0.03, 1], ax: [0, 0.082] }], ['#a07050', '#b9a27a', { y: [1.3, 1.64], ax: [0.082, 1] }], [null, '#b9a27a', { y: [1.3, 1.66], z: [-1, -0.05] }], ['#454a55', '#5c7486', { y: [1.3, 1.5] }]],
      [TORSO]: [['#815a40', '#b9a27a'], ['#a78160', '#b9a27a'], ['#454a55', '#5c7486', { ax: [0, 0.12], z: [0, 1] }], ['#3a2b28', LEATHER], ['#8a7a50', BRASS, { ax: [0, 0.07], y: [1.2, 1.37], z: [0.1, 1] }], [null, '#4a4540', { y: [0, 0.93] }]],
      [ARM]: [['#a17552', '#b9a27a'], ['#583d31', '#b9a27a']],
      [HAND]: [['#ba8777', '#cf9377'], ['#4b332f', '#5c7486', { y: [1.0, 2] }]],
      [LEG]: [['#342a29', '#4f5b5c'], [null, '#7a7462', { y: [0.24, 0.345] }], [null, BOOT, { y: [0, 0.24] }], ['#5c4037', LEATHER, { y: [0.78, 1.1], ax: [0.17, 1] }]],
      [FOOT]: [['#2a2426', BOOT]],
    },
    face: { eyes: [1.652, 0.043, 0.95], iris: '#3c4f56', brow: '#a4532f', tilt: -0.12, lift: 0.95 },
    kit: ({ at, hard }) => { // a lifebuoy, in case he finds her
      const c = [0, at.Spine2[1] - 0.02, -0.27];
      hard('Spine2', ring(c, [0, 0.12, -1], 0.2, 0.05, [WHITE, WHITE, RED, WHITE, WHITE, RED, WHITE, WHITE, RED, WHITE, WHITE, RED], 24, 5));
    } },

  // ── Rig Helios ──
  dace: { from: 'hosteen-tsosie.47c093c9a57e8f5e',
    sewn: [[SAND, 'RightLeg', [0, 0.03], [0.075, 0.075]], [RUST, 'LeftUpLeg', [0, -0.2], [0.055, 0.06]]],
    moves: { Idle: ['bored_idle'], Interact: ['dismissing_gesture'] },
    paint: {
      [HEAD]: [['#9e9290', WHITE, { y: [1.655, 2] }], [null, WHITE, { y: [1.69, 2] }], ['#a06a50', '#5f3c2d', { y: [1.4, 1.67] }], ['#1a1115', '#2a2325', { z: [-1, 0.0], y: [1.4, 1.69] }], ['#72696e', '#4a5054', { y: [0, 1.48] }]],
      [TORSO]: [['#77737a', '#4a5054'], ['#544a4e', '#4a5054'], ['#1d161c', DARK, { y: [0.9, 1.03] }], ['#ad663d', ORANGE, { ax: [0.15, 1], y: [0, 1.05] }], [null, '#4c5f6e', { y: [0, 0.92], ax: [0, 0.15] }], ['#a06a50', '#5f3c2d', { y: [1.4, 2], z: [0, 1] }]],
      [ARM]: [['#72696e', '#4a5054'], ['#9a6a55', '#5f3c2d', { y: [0, 1.12] }]],
      [HAND]: [['#93614d', '#5f3c2d'], ['#c8b8a8', CREAM, { y: [0.95, 2] }]],
      [LEG]: [['#3b3339', '#4c5f6e'], ['#d07b40', ORANGE, { y: [0.74, 1.02], ax: [0.17, 1] }], ['#9c5b34', ORANGE, { y: [0.74, 1.02], ax: [0.17, 1] }]],
      [FOOT]: [['#583c36', '#5b4030']],
    },
    face: { eyes: [1.638, 0.039, 0.95], brow: '#2a2325', tilt: 0.16, lift: 0.9, mouth: [1.562, 0.03, -0.005, '#3c211b'] },
    kit: ({ at, chest, back, hard }) => { // ear defenders, forty years next to a flare; and the harness, in reflective tape
      for (const k of [-1, 1]) hard('Head', lathe([k * 0.086, 1.622, -0.01], [k * 0.146, 1.628, -0.01], [[0, 0.03], [0.25, 0.05], [0.8, 0.052], [1, 0.036]], '#767d7c', 8));
      hard('Head', ring([0, 1.64, -0.012], [0, 0, 1], 0.125, 0.0095, [DARK], 12, 4, 1.36, [0.5, 1]));
      for (const k of [-1, 1]) {
        hard('Spine2', strip(chest, [[k * 0.105, 1.45], [k * 0.115, 1.25], [k * 0.1, 1.05]], 0.021, WHITE), strip(back, [[k * 0.1, 1.45], [0, 1.25], [k * -0.1, 1.06]], 0.021, WHITE, -1));
      }
      hard('Spine2', strip(chest, [[-0.1, 1.27], [0.1, 1.27]], 0.017, WHITE, 1, 0.012));
      cuffs(at, hard, WHITE, 0.62, 0.079, 'Arm');
    } },
  vik: { from: 'mina-alder.ed0a9870b9f07f61',
    sewn: [[SAND, 'LeftLeg', [0, 0.03], [0.075, 0.075]], [RUST, 'RightUpLeg', [-0.02, -0.24], [0.06, 0.075]], [CREAM, 'Spine1', [-0.08, 0.03], [0.055, 0.06]], [RUST, 'Spine1', [0.03, 0.02], [0.085, 0.09], -1], [SAND, 'RightUpLeg', [0, -0.12], [0.06, 0.07], -1]],
    moves: { Idle: ['happy_idle', { speed: 0.8 }], Interact: ['waving', { speed: 1.2 }] },
    paint: {
      [HEAD]: [[null, '#dc9070', { y: [1.49, 1.665], ax: [0, 0.07], z: [0.05, 1] }], ['#d9966f', '#dc9070', { y: [1.43, 1.72] }], ['#965236', '#d8b36c', { y: [1.58, 2] }], ['#5a2315', '#d8b36c', { y: [1.6, 2] }], [null, '#d8b36c', { y: [1.55, 2], z: [-1, -0.05] }], ['#404040', '#6f97b0', { y: [0, 1.46] }], [null, '#6f97b0', { y: [0, 1.445] }], [null, '#6f97b0', { y: [0, 1.485], ax: [0.055, 1] }]],
      [TORSO]: [[null, '#6f97b0', { y: [1.2, 2] }], ['#999a80', '#6f97b0'], ['#5a4b41', '#6f97b0'], ['#291f20', LEATHER, { y: [0.86, 0.96] }], ['#80442f', RUST, { y: [0.75, 0.96], ax: [0.12, 1] }]],
      [ARM]: [[null, '#4a677b', { x: [0, 1] }], ['#a6b097', '#6f97b0']], // (one sleeve off another suit)
      [HAND]: [['#e9a988', '#dc9070']],
      [LEG]: [['#433536', '#6f97b0'], ['#80442f', RUST, { y: [0.74, 0.95], ax: [0.13, 1] }], [null, CREAM, { y: [0, 0.235] }]],
      [FOOT]: [['#4e3129', '#5b4030'], [null, CREAM, { y: [0.115, 1] }]],
    },
    face: { eyes: [1.622, 0.043, 1.2], iris: '#3d6a80', brow: '#c99a4e', tilt: 0, lift: 1.35, mouth: [1.536, 0.03, 0.009, '#f0e8da'] },
    kit: ({ hard }) => { // proper kit: a spanner the length of his arm, down the back
      const a = [0.2, 0.98, -0.2], b = [-0.17, 1.62, -0.2];
      hard('Spine2', rod(a, b, 0.021, STEEL), lathe([-0.17, 1.63, -0.222], [-0.17, 1.63, -0.178], [[0, 0.052], [1, 0.052]], STEEL, 8), box([-0.232, 1.69, -0.2], [0.021, 0.056, 0.021], STEEL, [0, 0, 0.35]), box([-0.158, 1.715, -0.2], [0.021, 0.056, 0.021], STEEL, [0, 0, 0.35]), ring([0.215, 0.955, -0.2], [0, 0, 1], 0.036, 0.018, [STEEL], 8, 4));
    } },

  // ── met at sea ──
  osric: { from: 'joris-vermeulen.90ba49f23d7ecac1',
    sewn: [[SAND, 'RightLeg', [0, 0.03], [0.075, 0.075]], [SAND, 'Spine1', [0.12, -0.04], [0.045, 0.05]], [NAVY, 'LeftUpLeg', [0, -0.14], [0.06, 0.07], -1]],
    moves: { Idle: ['standing_idle'], Interact: ['two_hand_wave', { speed: 1.15 }], Glad: ['laughing', { to: 5 }], Sore: ['shrugging'] },
    paint: {
      [HEAD]: [['#776a66', '#8f8064', { y: [1.695, 2] }], [null, '#8f8064', { y: [1.72, 2] }], ['#c99d8d', '#d29a7e', { z: [0, 1], y: [1.48, 1.71] }], ['#c0b8b8', '#e8e2d4', { y: [1.5, 1.72] }], [null, '#e8e2d4', { y: [1.553, 1.588], ax: [0, 0.052], z: [0.09, 1] }], [null, '#e8e2d4', { y: [1.53, 1.7], z: [-1, -0.03] }], ['#847d98', BLUE, { y: [0, 1.535] }]],
      [TORSO]: [['#64504a', '#7f6a52'], ['#847d98', BLUE], ['#a9785c', RUST, { z: [-1, -0.08] }], ['#352825', LEATHER, { z: [-1, -0.05] }], ['#a48370', SAND, { z: [-1, -0.1] }], ['#4e5656', TEAL, { y: [0, 0.92] }], ['#b56a4a', RED, { ax: [0.2, 1], y: [1.5, 2] }]],
      [ARM]: [['#61534d', '#7f6a52'], ['#b56a4a', RUST, { y: [1.45, 2] }]],
      [HAND]: [['#bb8d7d', '#d29a7e']],
      [LEG]: [['#424a4b', TEAL]],
      [FOOT]: [['#352827', DARK]],
    },
    face: { eyes: [1.645, 0.039, 1.15], iris: '#3c5a70', brow: '#e8e2d4', tilt: -0.14, lift: 1.3 },
    kit: ({ hard }) => { // the car radio, out of the car: he likes company
      hard('Spine2', box([0, 1.53, -0.2], [0.125, 0.062, 0.055], '#3b4246'), box([-0.065, 1.53, -0.258], [0.042, 0.042, 0.006], BRASS), box([0.05, 1.545, -0.258], [0.05, 0.018, 0.006], CREAM), rod([-0.1, 1.58, -0.2], [-0.16, 1.86, -0.23], 0.007, STEEL, 4), float([-0.16, 1.87, -0.23], 0.017, RED));
    } },
  isobar: { from: 'ines-cabrera.45b5447c5985f18d',
    sewn: [[SAND, 'LeftLeg', [0, 0.06], [0.09, 0.075]], ['#8a5f47', 'RightUpLeg', [-0.02, -0.18], [0.07, 0.07]], [TEAL, 'Hips', [0.1, 0.04], [0.05, 0.05]]],
    moves: { Idle: ['dwarf_idle', { speed: 0.75 }], Interact: ['pointing_forward', { to: 3.6 }], Glad: ['head_nod_yes'], Sore: ['dismissing_gesture', { speed: 0.85 }] },
    paint: {
      [HEAD]: [['#596f76', TEAL, { y: [1.6, 2] }], [null, TEAL, { y: [1.655, 2] }], [null, TEAL, { y: [1.63, 2], z: [-1, -0.03] }], ['#b98274', '#cf8f76', { y: [1.41, 1.67], ax: [0, 0.11], z: [0.02, 1] }], ['#9a9494', '#e8e2d4', { y: [1.3, 1.64], ax: [0.075, 1] }], [null, '#e8e2d4', { y: [1.46, 1.63], z: [-1, -0.05] }], ['#a89484', CREAM, { y: [0, 1.44] }], ['#40383c', LEATHER, { y: [0, 1.5], ax: [0.09, 1] }]],
      [TORSO]: [['#9d8a81', CREAM], ['#89746a', CREAM], ['#2f2528', LEATHER, { y: [1.02, 2] }], [null, LEATHER, { y: [1.02, 2], z: [-1, -0.07] }], ['#8a6a38', BRASS, { ax: [0, 0.16], y: [1.14, 1.37], z: [0.13, 1] }], [null, '#48647a', { y: [0, 0.89] }]],
      [ARM]: [['#9d8778', CREAM], ['#2a2022', LEATHER, { y: [1.24, 2], ax: [0, 0.24] }]],
      [HAND]: [['#b78578', '#cf8f76']],
      [LEG]: [['#2d262a', '#48647a'], [null, '#5b4a3e', { y: [0, 0.33] }]],
      [FOOT]: [['#362c2e', '#5b4a3e']],
    },
    face: { eyes: [1.594, 0.058, 1.25], iris: '#4a5b5c', brow: '#e8e2d4', tilt: 0.08, mouth: [1.5, 0.044, 0.006, '#8d4a3c'] },
    kit: ({ chest, hard }) => { // the glass she taps: a dial you can read across the water, and storm feathers in the hat
      const z = (chest(0, 1.27) ?? 0.2) + 0.012;
      hard('Spine2', lathe([0, 1.265, z - 0.03], [0, 1.265, z + 0.022], [[0, 0.088], [0.8, 0.088], [1, 0.078]], BRASS, 10), lathe([0, 1.265, z + 0.02], [0, 1.265, z + 0.027], [[0, 0.068], [1, 0.068]], WHITE, 10), box([0.014, 1.284, z + 0.032], [0.006, 0.042, 0.004], RED, [0, 0, -0.6]));
    } },
  nib: { from: 'liesel-gruber.31b6c20b6be0e094',
    sewn: [[TEAL, 'Spine', [-0.09, 0], [0.045, 0.05]], [SAND, 'LeftLeg', [0, 0.05], [0.07, 0.065]]],
    moves: { Idle: ['happy_idle', { speed: 1.2 }], Interact: ['salute'], Glad: ['cheering'], Sore: ['angry_gesture', { speed: 1.2 }] }, scale: 0.72,
    paint: {
      [HEAD]: [['#deb97d', '#d9ab4a'], ['#c49b6f', '#d9ab4a'], [null, '#a58f7c', { z: [0.06, 1], ax: [0, 0.115], y: [1.36, 1.665] }], ['#e8c890', CREAM, { y: [1.66, 1.76], z: [0.09, 1], ax: [0, 0.1] }]],
      [TORSO]: [['#d3a869', '#d9ab4a'], ['#ac7f52', '#d9ab4a'], ['#734a44', '#a8606a', { ax: [0, 0.07], z: [0, 1] }], ['#734a44', '#a8606a', { y: [0, 0.8] }]],
      [ARM]: [['#d7af6d', '#d9ab4a']],
      [HAND]: [['#a07a62', '#c98d73']],
      [LEG]: [['#8a5d5a', '#a8606a'], ['#d4a476', '#d9ab4a', { y: [0.7, 1] }], [null, BLUE, { y: [0, 0.24] }]],
      [FOOT]: [['#9b703f', BLUE]],
    },
    kit: ({ at, z, hard }) => { // armbands: allowed out as far as the red buoy. And the mask's two great panes
      for (const k of [-1, 1]) { const f = (z(k * 0.075, 1.575) ?? 0.15) - 0.012, c = [k * 0.075, 1.575, f], d = [k * 0.084, 1.575, f + 0.04]; hard('Head', lathe(c, d, [[0, 0.056], [0.8, 0.056], [1, 0.046]], '#7d6a5a', 9), lathe(c, [d[0], d[1], d[2] + 0.003], [[0, 0.042], [1, 0.042]], '#22303a', 9), box([d[0] + 0.012, d[1] + 0.014, d[2] + 0.004], [0.008, 0.011, 0.002], '#a8c4cc', [0, 0, -0.5])); }
      for (const s of ['Left', 'Right']) {
        const a = at[`${s}Arm`], b = at[`${s}ForeArm`], p = (t) => a.map((v, i) => v + (b[i] - v) * t);
        hard(`${s}Arm`, lathe(p(0.28), p(0.98), [[0, 0.075], [0.12, 0.122], [0.5, 0.135, WHITE], [0.62, 0.135], [0.9, 0.118], [1, 0.075]], ORANGE, 9));
      }
    } },
  tam: { from: 'harlan-mcallister.296b5f6cd28adb6c',
    sewn: [[SAND, 'RightLeg', [0, 0.03], [0.07, 0.075]], [NAVY, 'LeftUpLeg', [0.06, -0.25], [0.05, 0.07]]],
    moves: { Idle: ['bored_idle', { speed: 1.15 }], Interact: ['formal_bow'], Glad: ['laughing', { from: 1, to: 6 }], Sore: ['shrugging', { speed: 0.9 }] },
    paint: {
      [HEAD]: [['#57423d', SAND, { y: [1.685, 2] }], [null, SAND, { y: [1.71, 2] }], [null, SAND, { y: [1.67, 2], ax: [0.12, 1] }], ['#a07a68', '#c98d73', { y: [1.5, 1.69], ax: [0, 0.092] }], ['#54504c', '#d6cbb4', { y: [0, 1.51], ax: [0, 0.06], z: [0, 1] }], ['#3f2d29', '#5a4a40', { y: [1.5, 1.72], ax: [0.06, 1] }], ['#8a7a70', '#d8d0c0', { y: [1.535, 1.6], z: [0.06, 1], ax: [0, 0.05] }], ['#857062', '#5f93a8', { y: [0, 1.53], ax: [0.045, 1] }], [null, '#5f93a8', { y: [0, 1.53], z: [-1, 0.0] }]],
      [TORSO]: [['#9b8574', '#5f93a8'], ['#857062', '#5f93a8'], ['#5c4940', '#8d4334', { ax: [0, 0.13], y: [0.96, 1.5], z: [0.03, 1] }], ['#342521', DARK, { y: [0.88, 1.0] }]],
      [ARM]: [['#857062', '#5f93a8']],
      [HAND]: [['#a68677', '#c98d73'], ['#857062', '#5f93a8', { y: [1.02, 2] }]],
      [LEG]: [[null, '#5f93a8', { ax: [0.205, 1], y: [0.33, 1.2] }], [null, '#5f93a8', { z: [-1, -0.085], y: [0.33, 1.2] }], ['#4f3e37', '#5b4a3e']],
      [FOOT]: [['#423530', DARK]],
    },
    face: { eyes: [1.655, 0.039, 0.95], brow: '#d8d0c0', tilt: 0.02, lift: 1 },
    kit: ({ at, hard }) => { // sealed. No looking
      const y = at.Spine2[1] - 0.1, z = -0.31;
      hard('Spine2', box([0, y, z], [0.2, 0.165, 0.13], '#a8814f'), ...[-1, 0, 1].map((k) => box([0, y + k * 0.115, z - 0.005], [0.208, 0.034, 0.135], '#c29c66')), box([0.03, y, z - 0.143], [0.014, 0.2, 0.006], RED, [0, 0, 0.5]), box([0.03, y, z - 0.143], [0.014, 0.2, 0.006], RED, [0, 0, -0.5]));
      for (const k of [-1, 1]) hard('Spine2', rod([k * 0.12, at.Spine2[1] + 0.13, 0.02], [k * 0.13, y + 0.1, z + 0.1], 0.016, LEATHER, 4));
    } },
  quill: { from: 'iryna-bondarenko.1e75c9744e3ada3d',
    sewn: [[SAND, 'LeftLeg', [0, 0.03], [0.075, 0.075]], ['#cdbf9f', 'Hips', [0.05, 0.02], [0.045, 0.05]], [NAVY, 'RightUpLeg', [0, -0.12], [0.06, 0.07], -1]],
    moves: { Idle: ['breathing_idle', { speed: 1.1 }], Interact: ['head_nod_yes'], Glad: ['thankful', { speed: 1.1 }], Sore: ['dismissing_gesture', { speed: 1.2 }] },
    paint: {
      [HEAD]: [[null, '#cf9b80', { y: [1.55, 1.695], ax: [0, 0.06], z: [0.04, 1] }], ['#a8887a', '#cf9b80', { y: [1.52, 1.75], z: [0, 1] }], ['#3a3230', '#6b6460', { y: [1.6, 2] }], [null, '#6b6460', { y: [1.58, 2], z: [-1, -0.035] }], ['#8a6a48', BRASS, { y: [1.68, 1.77], z: [0.06, 1] }], ['#a09a94', WHITE, { y: [0, 1.545] }]],
      [TORSO]: [['#5e554c', '#6f8f94'], ['#756c62', '#6f8f94'], ['#b4a99e', WHITE], ['#9a8d82', WHITE, { z: [0.05, 1], y: [0.8, 1.4] }], ['#302723', LEATHER, { y: [1.2, 1.5], z: [0.05, 1] }], [null, '#6f8f94', { z: [-1, -0.06], y: [0.99, 1.46] }], [null, WHITE, { z: [0.06, 1], y: [0, 1.15], ax: [0, 0.13] }]],
      [ARM]: [['#6b6459', '#6f8f94'], ['#a4a0aa', RED, { y: [0, 1.16] }]],
      [HAND]: [['#a5a8b9', RED]],
      [LEG]: [['#4c453b', '#5a6266'], ['#908276', WHITE, { z: [0, 1], y: [0.76, 1.2] }], [null, WHITE, { z: [0.05, 1], y: [0.8, 1.2] }]],
      [FOOT]: [['#403635', DARK]],
    },
    face: { eyes: [1.672, 0.037, 0.95], brow: '#6b6460', tilt: 0.05, lift: 1, mouth: [1.598, 0.022, 0.001, '#8d4a3c'] },
    kit: ({ at, chest, hard }) => { // a stethoscope out of fuel hose and a jam-jar lid: boats, people, one gull
      const y = at.Neck[1] - 0.03, f = (x, yy) => [x, yy, (chest(x, yy) ?? 0.12) + 0.02], path = [f(-0.075, y - 0.02), f(-0.085, y - 0.12), f(-0.03, y - 0.24), f(0.03, y - 0.26), f(0.085, y - 0.12), f(0.075, y - 0.02)];
      path.slice(1).forEach((p, i) => hard('Spine2', rod(path[i], p, 0.013, DARK, 5)));
      hard('Spine2', lathe(add3(f(0.03, y - 0.3), [0, 0, -0.01]), add3(f(0.03, y - 0.3), [0, 0, 0.02]), [[0, 0.036], [1, 0.036]], STEEL, 8), rod(f(0.03, y - 0.25), f(0.03, y - 0.29), 0.013, DARK, 5));
    } },
  post: { from: 'folake-ogunleye.ee738de6ccb4aa92',
    sewn: [[SAND, 'LeftUpLeg', [0.02, -0.12], [0.05, 0.055]], [RED, 'RightUpLeg', [0, -0.06], [0.06, 0.06], -1]],
    moves: { Idle: ['happy_idle'], Interact: ['excited', { to: 3 }], Glad: ['clapping', { speed: 0.9 }], Sore: ['sad_idle'] },
    paint: {
      [HEAD]: [['#3d3f60', '#3f6a8c', { y: [1.66, 1.77], z: [-0.02, 1] }], ['#804b3c', '#7a4a35', { y: [1.4, 1.68], z: [0, 1] }], ['#a06a5a', '#7a4a35', { y: [1.4, 1.68], z: [-0.02, 1] }], ['#312025', '#2a2325', { y: [1.44, 2] }], ['#aeadb9', WHITE, { y: [0, 1.47] }]],
      [TORSO]: [['#aeafbe', WHITE], ['#75738a', WHITE, { y: [1.03, 2] }], ['#a08a78', RED, { y: [0.9, 1.5] }], ['#625c70', '#3f6a8c', { y: [0, 1.04] }]],
      [ARM]: [['#b4b7c7', WHITE, { y: [1.17, 2] }], ['#8e5e50', '#7a4a35']],
      [HAND]: [['#a06a5a', '#7a4a35']],
      [LEG]: [['#575468', '#3f6a8c', { y: [0.605, 1.2] }], ['#8a6e60', RED, { x: [-1, -0.17], y: [0.75, 1.1] }], ['#775c5a', '#7a4a35', { y: [0.22, 0.6] }], [null, WHITE, { y: [0, 0.235] }]],
      [FOOT]: [['#403a40', DARK], [null, WHITE, { y: [0.125, 1] }]],
    },
    face: { eyes: [1.6, 0.057, 1.55], brow: '#2a2325', tilt: -0.02, lift: 1.25, mouth: [1.516, 0.04, 0.01, '#4d2620'] },
    kit: ({ at, hard }) => { // everybody you ever stopped for sent something
      const y = at.Spine1[1], z = -0.2;
      hard('Spine2', box([0, y - 0.02, z - 0.02], [0.17, 0.1, 0.09], SAND), box([-0.03, y + 0.13, z - 0.01], [0.12, 0.06, 0.08], '#b58d5e', [0, 0.2, 0]), box([0.03, y + 0.225, z], [0.08, 0.036, 0.06], PINK, [0, -0.25, 0]), box([0, y + 0.06, z - 0.02], [0.012, 0.21, 0.115], CREAM), box([0, y - 0.02, z - 0.02], [0.176, 0.01, 0.096], CREAM));
    } },
  vetch: { from: 'tori-chavarria.026aa7dd657484b3',
    sewn: [[SAND, 'RightUpLeg', [0, -0.2], [0.055, 0.06]]],
    moves: { Idle: ['look_around_idle'], Interact: ['two_hand_wave', { speed: 0.8 }], Glad: ['thankful', { speed: 0.85 }], Sore: ['defeated', { to: 4.2 }] },
    paint: {
      [HEAD]: [['#a07868', '#b97f62', { y: [1.4, 1.72] }], ['#1e181a', '#2b2528', { y: [1.55, 2] }], [null, '#2b2528', { y: [1.6, 2], z: [-1, 0] }], [null, STEEL, { y: [1.525, 1.645], z: [0.075, 1], ax: [0, 0.07] }], ['#58606a', '#5f7f92', { y: [0, 1.5] }]],
      [TORSO]: [['#484a52', '#5f7f92', { y: [1.02, 2] }], ['#5a5560', '#5f7f92', { y: [1.02, 2] }], ['#8a4a34', '#a8452f', { y: [1.05, 2] }], ['#7a6862', '#a8987c'], ['#483d3d', LEATHER, { y: [0, 1.04] }], ['#b07a66', '#b97f62', { y: [1.4, 2], ax: [0, 0.045], z: [0, 1] }]],
      [ARM]: [['#6a5853', '#a8987c'], ['#484a52', '#5f7f92', { y: [1.33, 2] }]],
      [HAND]: [['#936a5e', '#b97f62'], ['#8a8078', '#a8987c', { y: [0.98, 2] }]],
      [LEG]: [['#4b3d37', '#5e5548'], ['#7d6a5f', '#a8987c', { y: [0.5, 1.2] }], ['#b8b4b0', STEEL, { y: [0.47, 0.6], z: [0.05, 1] }], [null, '#6a5443', { y: [0, 0.31] }]],
      [FOOT]: [['#746258', '#6a5443']],
    },
    face: { eyes: [1.668, 0.041, 1.1], brow: '#2b2528', tilt: -0.08, lift: 1 },
    kit: ({ at, hard }) => { // the Rustfang shoulder, its red scraped down to the primer, and a float for luck
      const s = at.LeftArm;
      hard('LeftShoulder', box([s[0] - 0.01, s[1] + 0.075, s[2]], [0.085, 0.016, 0.1], '#9aa19d', [0, 0, -0.42]), box([s[0] + 0.02, s[1] + 0.085, s[2] + 0.04], [0.05, 0.007, 0.05], '#a8452f', [0, 0, -0.42]));
      hard('Hips', float([-0.19, 0.88, 0.06], 0.05, BLUE));
    } },
  brother: { from: 'callum-mackinnon.b3c8dfa2226a871d',
    sewn: [[NAVY, 'RightLeg', [0, 0.03], [0.085, 0.08]], [SAND, 'LeftUpLeg', [0, -0.2], [0.06, 0.065]], [SAND, 'Spine1', [-0.06, 0], [0.05, 0.05]]],
    moves: { Idle: ['orc_idle', { speed: 0.8 }], Interact: ['shrugging', { speed: 0.8 }], Glad: ['head_nod_yes', { speed: 0.8 }], Sore: ['angry_gesture'] },
    paint: {
      [HEAD]: [['#463938', '#5b6e78', { y: [1.69, 2] }], [null, '#5b6e78', { y: [1.72, 2] }], [null, '#5b6e78', { y: [1.66, 2], z: [-1, -0.02] }], ['#a87065', '#cc8a70', { y: [1.55, 1.71] }], ['#6a5753', '#8a7a6a', { y: [1.4, 1.62], z: [0, 1] }], ['#573c35', '#94624f', { y: [0, 1.49] }]],
      [TORSO]: [['#a86249', '#c8622f'], ['#8e4e39', '#c8622f'], ['#4e3833', '#94624f', { y: [1.18, 2] }], ['#2a1a16', DARK, { y: [0.98, 1.06] }], [null, '#c8622f', { y: [0, 0.97] }]],
      [ARM]: [['#45312d', '#94624f'], ['#9a7068', '#cc8a70', { y: [0, 1.14] }]],
      [HAND]: [['#a4766f', '#cc8a70']],
      [LEG]: [['#6e3f2c', '#c8622f'], ['#8a7a52', ROPE, { x: [-1, -0.19], y: [0.6, 1.1] }]],
      [FOOT]: [['#503f34', '#4d5145']],
    },
    face: { eyes: [1.658, 0.04, 0.95], brow: '#8a7a6a', tilt: 0.2, lift: 0.95 },
    kit: ({ at, hard }) => cuffs(at, hard, WHITE, 0.45, 0.075, 'UpLeg') },

  // ── the wrong side of the law ──
  butcher: { from: 'erbolat-sadykov.368b5d5d067229cd',
    sewn: [[SAND, 'LeftLeg', [0, 0.03], [0.08, 0.075]]],
    moves: { Idle: ['neutral_idle', { speed: 0.9 }] }, crumb: 0.0004,
    paint: {
      [HEAD]: [['#8f7a74', '#8f9694', { ax: [0.11, 1], z: [-1, 0.02] }], [null, '#8f9694', { z: [-1, -0.1] }], ['#4a3e3c', DARK, { y: [1.68, 2], ax: [0, 0.12], z: [-0.1, 1] }], [null, '#38302e', { y: [1.5, 1.562], ax: [0, 0.042], z: [0.09, 1] }], [null, '#38302e', { y: [1.585, 1.598], ax: [0, 0.036], z: [0.09, 1] }], [null, '#b97f62', { y: [1.4, 1.685], ax: [0, 0.095], z: [0.03, 1] }], ['#3d3434', '#38302e', { y: [1.4, 1.7], ax: [0, 0.11] }], ['#c8c0b8', STEEL, { y: [1.66, 1.75], z: [0.08, 1] }]],
      [TORSO]: [['#302727', '#4b5b66'], ['#80643f', CREAM, { z: [0, 1] }], [null, CREAM, { z: [0.07, 1], y: [0, 1.31], ax: [0, 0.14] }], [null, '#8f9694', { z: [-1, -0.15], y: [1.3, 2] }], ['#8a8482', '#8f9694', { z: [-1, -0.05], y: [1.2, 2] }], ['#413635', DARK, { z: [-1, -0.08], y: [1.15, 2] }]],
      [ARM]: [['#2d2727', '#4b5b66'], ['#80645d', '#b97f62', { y: [0, 1.17] }]],
      [HAND]: [['#7a5f59', '#b97f62']],
      [LEG]: [['#3c3331', '#54504c'], ['#785d42', CREAM, { z: [0, 1], y: [0.6, 1.2] }], [null, CREAM, { z: [0.09, 1], y: [0.62, 1.2] }]],
      [FOOT]: [['#3d3534', BOOT]],
    },
    face: { eyes: [1.654, 0.039, 0.9], brow: '#38302e', tilt: 0.2, lift: 0.85 },
    kit: ({ chest, hard }) => { // the stripes of the shop, and the tools of it
      for (const x of [-0.105, -0.045, 0.015, 0.075]) hard('Spine1', strip(chest, [[x + 0.015, 1.29], [x + 0.015, 1.0]], 0.0125, '#5f86a0'));
      for (const x of [-0.13, -0.075, -0.015, 0.045, 0.1]) hard('Hips', strip(chest, [[x + 0.015, 0.99], [x + 0.018, 0.84]], 0.0125, '#5f86a0'));
      hard('Hips', box([0.235, 0.8, 0.03], [0.008, 0.075, 0.05], STEEL), rod([0.235, 0.87, 0.03], [0.235, 0.97, 0.03], 0.014, '#7a5a3f', 5));
    } },
  bruiser: { from: 'zdenek-prochazka.483d8800614de001',
    sewn: [['#8a857d', 'LeftLeg', [0, 0.05], [0.09, 0.075]]],
    moves: { Idle: ['orc_idle'], Attack: ['taunt'] },
    paint: {
      [HEAD]: [['#493234', '#6b6763', { y: [1.49, 2] }], ['#c48f7e', '#c08468', { y: [0, 1.51] }]],
      [TORSO]: [['#362529', '#3f3b3b'], ['#6b4038', '#9c4630', { z: [0, 1], y: [0.7, 1.3] }], ['#7a463a', '#9c4630', { y: [0, 1.0] }], ['#4b3434', '#8a857d', { ax: [0.17, 1], y: [1.36, 2] }], ['#b38070', '#c08468', { y: [1.4, 2] }]],
      [ARM]: [['#b38070', '#c08468'], ['#452f31', '#3f3b3b', { y: [0, 1.2] }], ['#4b3434', '#8a857d', { y: [1.28, 2] }]],
      [HAND]: [['#b88170', '#c08468'], ['#1f1412', '#3f3b3b']],
      [LEG]: [['#3c2d2d', '#4a4644'], ['#8a4a3a', '#9c4630', { ax: [0, 0.2], y: [0.48, 1.1] }], [null, '#6e6a66', { y: [0.23, 0.38] }]],
      [FOOT]: [['#1c1415', '#39322e']],
    },
    kit: ({ at, z, chest, hard }) => { // a tyre for a pauldron, flames round the eyes, and a no-entry sign for a breastplate
      for (const k of [-1, 1]) hard('Head', strip(z, [[k * 0.018, 1.635], [k * 0.088, 1.668]], 0.024, '#e0563a'), strip(z, [[k * 0.026, 1.642], [k * 0.07, 1.657]], 0.0095, '#1f1c1c', 1, 0.012));
      const c = [0, 1.22, (chest(0, 1.22) ?? 0.25) + 0.012];
      hard('Spine2', lathe([0, c[1], c[2] - 0.03], c, [[0, 0.115], [1, 0.115]], RED, 12), box([0, c[1], c[2]], [0.078, 0.02, 0.005], WHITE));
      const s = at.RightArm;
      hard('RightShoulder', ring([s[0] - 0.03, s[1] + 0.02, s[2]], [1, 0.55, 0], 0.13, 0.05, ['#2f2c2c', '#383434'], 14, 5));
    } },
  queen: { from: 'brigid-kavanagh.f331a4102f7c3e2d', moves: { Idle: ['great_sword_idle', { speed: 0.6 }], Roar: ['roar', { to: 4.2 }], Hurt: ['hit_reaction'], Taunt: ['taunt', { speed: 0.9 }], Fall: ['defeated', { to: 5 }] },
    paint: {
      [HEAD]: [['#9d563f', '#b5522c', { y: [1.52, 2] }], ['#742f20', '#b5522c', { y: [1.5, 2] }], ['#d59478', '#d9a184', { y: [1.44, 1.7], z: [0.02, 1], ax: [0, 0.1] }], ['#5d302f', '#57504c', { y: [0, 1.52] }]],
      [TORSO]: [['#4e2124', '#8d2f2a'], ['#6e2a2c', '#8d2f2a'], ['#5d3a2f', '#57504c', { y: [0.98, 1.12] }], ['#b87850', '#8a857d', { y: [1.38, 2] }], ['#885246', '#8a857d', { y: [1.38, 2], ax: [0.12, 1] }]],
      [ARM]: [['#b87850', '#8a857d', { y: [1.3, 2] }], ['#8a6e58', '#4a4644', { y: [1.2, 1.4] }], ['#c58e70', '#d9a184', { y: [0, 1.32] }], ['#502e2a', '#57504c', { y: [0, 1.2] }]],
      [HAND]: [['#b87966', '#d9a184'], ['#6c4039', '#57504c', { y: [0.93, 2] }]],
      [LEG]: [['#9e836c', '#4a4644', { y: [0.4, 0.8] }], ['#4e2124', '#8d2f2a', { y: [0.74, 1.1] }], [null, '#57504c', { y: [0, 0.42] }]],
      [FOOT]: [['#4d2a25', '#39322e']],
    },
    kit: (k) => {
      goalieMask(k);
      const { at, hard } = k; // a skirt of road signs
      for (const [a, c] of [[-0.75, WHITE], [0, RED], [0.75, WHITE]]) hard('Hips', box([Math.sin(a) * 0.23, 0.8, Math.cos(a) * 0.2 + 0.05], [0.09, 0.13, 0.008], c, [-0.1, a, 0]));
      for (const s of ['Left', 'Right']) for (let i = 0; i < 3; i++) { const p = at[`${s}Arm`], d = s === 'Left' ? 1 : -1; hard(`${s}Shoulder`, lathe([p[0] + d * (0.01 + i * 0.045) - d * 0.06, p[1] + 0.07 - i * 0.012, p[2]], [p[0] + d * (0.03 + i * 0.07) - d * 0.06, p[1] + 0.25 - i * 0.035, p[2]], [[0, 0.024], [1, 0.002]], '#a7aca8', 5)); }
    } },
};

function add3(a, b) { return a.map((v, i) => v + b[i]); }
/** Reflective tape round both sleeves (or legs), `t` of the way down the bone. */
function cuffs(at, hard, hex, t, r, bone = 'ForeArm') {
  const next = { Arm: 'ForeArm', ForeArm: 'Hand', UpLeg: 'Leg' }[bone];
  for (const s of ['Left', 'Right']) {
    const a = at[s + bone], b = at[s + next], p = (u) => a.map((v, i) => v + (b[i] - v) * u), w = 0.05 / Math.hypot(...a.map((v, i) => b[i] - v));
    hard(s + bone, lathe(p(t - w / 2), p(t + w / 2), [[0, r], [1, r]], hex, 10));
  }
}
/** "A goalie's mask with a crown painted on in rust" (items.ts queen_mask). */
function goalieMask({ z, hard }) {
  const g = (x, y, o = 0) => [x, y, (z(x, y) ?? z(x * 0.85, y) ?? 0.05) + 0.018 + o], X = [-0.085, -0.045, 0, 0.045, 0.085], Y = [1.475, 1.52, 1.565, 1.605, 1.66, 1.705], T = [];
  // the shell bulges: a smooth guard over the face rather than the face again
  const m = (i, j) => { const x = X[i] * (j === 0 ? 0.55 : j === 5 ? 0.85 : 1), y = Y[j], f = 0.158 - x * x * 14 - (y - 1.6) ** 2 * 1.6; return [x, y, Math.max(g(x, y)[2], f)]; };
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) T.push([m(i, j), m(i + 1, j), m(i + 1, j + 1), WHITE], [m(i, j), m(i + 1, j + 1), m(i, j + 1), WHITE]);
  const on = (x, y, o) => { const f = 0.158 - x * x * 14 - (y - 1.6) ** 2 * 1.6; return [x, y, Math.max(g(x, y)[2], f) + o]; };
  const slab = (pts, hex, o = 0.004) => { for (let i = 1; i + 1 < pts.length; i++) T.push([on(...pts[0], o), on(...pts[i], o), on(...pts[i + 1], o), hex]); };
  for (const k of [-1, 1]) { const e = [[0.016, 1.62], [0.062, 1.618], [0.066, 1.642], [0.02, 1.645]].map(([x, y]) => [x * k, y]); slab(k > 0 ? e : e.reverse(), '#1f1c1c'); }
  for (const [x, y] of [[-0.03, 1.535], [0, 1.53], [0.03, 1.535], [-0.016, 1.505], [0.016, 1.505]]) slab([[x - 0.006, y - 0.006], [x + 0.006, y - 0.006], [x + 0.006, y + 0.006], [x - 0.006, y + 0.006]], '#1f1c1c');
  slab([[-0.056, 1.663], [0.056, 1.663], [0.056, 1.672], [-0.056, 1.672]], '#a8452f');
  for (const x of [-0.046, 0, 0.046]) slab([[x - 0.012, 1.672], [x + 0.012, 1.672], [x, 1.7]], '#a8452f');
  hard('Head', T);
}
