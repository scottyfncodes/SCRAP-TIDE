// The helm's feel (src/game/steering.ts, docs/steering/README.md): about 20% less sensitive and smoother, without
// sluggishness, input lag or drift, and every vessel's own turn rate, weight and rudder upgrade kept.
import { describe, expect, it } from 'vitest';
import { steerStep, STEER_GAIN, CAMERA_FOLLOW, STEER_SPIN_UP, STEER_SETTLE } from '../src/game/steering';

const wrap = (d: number) => ((((d + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
const clock60 = () => 1 / 60;
const uneven = (i: number) => [1 / 60, 1 / 60, 1 / 30, 1 / 60, 1 / 90, 1 / 45][i % 6];

/**
 * Sail with the wheel held `wheel` radians off the camera's forward for `secs`, the camera following her heading as
 * game.ts followYaw does; `model` 'old' is the instant pull it replaces. Returns her heading over time.
 */
function sail(model: 'old' | 'new', wheel: (t: number) => number | null, secs: number, turnRate: number, spin: number, clock = clock60, follow = true) {
  let heading = 0, cam = 0, rate = 0, t = 0;
  const out: { t: number; h: number; rate: number }[] = [];
  for (let i = 0; t < secs - 1e-9; i++) {
    const dt = clock(i);
    if (follow) cam += wrap(heading - cam) * Math.min(1, dt * CAMERA_FOLLOW);
    const w = wheel(t);
    const diff = w === null ? 0 : wrap(cam + w - heading); // no wheel: she holds her heading
    if (model === 'old') {
      const d = Math.max(-turnRate * dt, Math.min(turnRate * dt, diff));
      heading += d;
      rate = d / dt;
    } else {
      rate = steerStep(rate, diff, turnRate, spin, dt);
      heading += rate * dt;
    }
    t += dt;
    out.push({ t, h: heading, rate });
  }
  return out;
}
const rateBetween = (run: { t: number; h: number }[], a: number, b: number) => {
  const p = run.find((x) => x.t >= a)!, q = run.find((x) => x.t >= b - 1e-9) ?? run.at(-1)!;
  return (q.h - p.h) / (q.t - p.t);
};
const deg = (d: number) => (d * Math.PI) / 180;

describe('steering: the helm is about 20% less sensitive', () => {
  it('a held wheel turns her at 80% of the old rate for the same wheel, on every vessel', () => {
    expect(STEER_GAIN / (STEER_GAIN + CAMERA_FOLLOW)).toBeCloseTo(0.8, 9);
    for (const spin of Object.values(STEER_SPIN_UP)) {
      for (const w of [deg(10), deg(20), deg(30)]) {
        const old = rateBetween(sail('old', () => w, 8, 2, spin), 5, 8);
        const now = rateBetween(sail('new', () => w, 8, 2, spin), 5, 8);
        expect(now / old).toBeGreaterThan(0.78);
        expect(now / old).toBeLessThan(0.82);
      }
    }
  });
  it('a touch of the wheel starts her turning smoothly: no full-rate snap in the first frame', () => {
    for (const [v, spin] of Object.entries(STEER_SPIN_UP)) {
      const run = sail('new', () => deg(30), 1, 1, spin);
      expect(run[0].rate, v).toBeLessThan(0.25); // under a quarter of her full rate (1 here): the old pull went straight to it
      // the yaw rate never jumps by more than her spin-up allows in a frame
      for (let i = 1; i < run.length; i++) expect(Math.abs(run[i].rate - run[i - 1].rate)).toBeLessThanOrEqual(1 / (spin * STEER_SETTLE) / 60 + 1e-9);
    }
  });
});

describe('steering: nothing a captain relies on is lost', () => {
  it('hard over, she still reaches her own turn rate (the vessel’s and the Wide-Blade Rudder’s), and never exceeds it', () => {
    for (const spin of Object.values(STEER_SPIN_UP)) {
      for (const cap of [0.85, 1.15, 1.15 * 1.45]) {
        const run = sail('new', () => deg(150), 3, cap, spin);
        expect(Math.max(...run.map((x) => Math.abs(x.rate)))).toBeLessThanOrEqual(cap + 1e-9);
        expect(rateBetween(run, 1.5, 3)).toBeCloseTo(cap, 3);
      }
    }
  });
  it('no sluggishness: her first second of hard rudder is within a spin-up of the old one, and the rudder still adds 45%', () => {
    for (const [v, spin] of Object.entries(STEER_SPIN_UP)) {
      const turned = (m: 'old' | 'new', cap: number) => sail(m, () => deg(90), 1, cap, spin).at(-1)!.h;
      expect(turned('new', 1) / turned('old', 1), v).toBeGreaterThan(1 - spin * 0.6);
      expect(turned('new', 1.45) / turned('new', 1)).toBeGreaterThan(1.35);
    }
  });
  it('the heavier the hull, the longer her turn takes to build: skiff, Trimaran, barge, Ironwake', () => {
    const s = STEER_SPIN_UP;
    expect(s.dinghy).toBeLessThan(s.sloop);
    expect(s.sloop).toBeLessThan(s.brig);
    expect(s.brig).toBeLessThan(s.ironwake);
    expect(s.ironwake).toBeLessThanOrEqual(0.2); // a short build-up: smoothness, not input lag
  });
  it('from a standstill the wheel still points her exactly where it says, without overshooting', () => {
    for (const spin of Object.values(STEER_SPIN_UP)) {
      const run = sail('new', () => deg(90), 8, 0.5, spin, clock60, false);
      const goal = deg(90);
      expect(Math.abs(run.at(-1)!.h - goal)).toBeLessThan(deg(0.5));
      expect(Math.max(...run.map((x) => x.h))).toBeLessThan(goal + deg(1));
    }
  });
  it('let the wheel go mid-turn and she stops within a few degrees: no turning drift', () => {
    for (const [v, spin] of Object.entries(STEER_SPIN_UP)) {
      const cap = 1.15 * 1.45; // the quickest turn in the fleet
      const run = sail('new', (t) => (t < 2 ? deg(150) : null), 3.5, cap, spin);
      const at2 = run.find((x) => x.t >= 2)!.h;
      const drift = run.at(-1)!.h - at2;
      expect(drift, v).toBeLessThan(deg(5));
      expect(Math.abs(run.at(-1)!.rate)).toBeLessThan(1e-9); // and then she holds her heading
    }
  });
  it('on a phone’s uneven frame times her turn rate is as steady as at 60 Hz (the camera moves first each frame)', () => {
    const jerk = (run: { t: number; h: number }[]) => {
      const r = run.slice(1).map((x, i) => (x.h - run[i].h) / (x.t - run[i].t));
      return r.slice(1).reduce((a, x, i) => a + Math.abs(x - r[i]), 0) / (run.at(-1)!.t - run[0].t);
    };
    for (const spin of Object.values(STEER_SPIN_UP)) {
      for (const wheel of [(t: number) => (t < 2 ? 0 : deg(37)), (t: number) => (t < 3 ? 0 : t < 6 ? deg(78) : -deg(78))]) {
        const steady = jerk(sail('new', wheel, 9, 1.67, spin));
        expect(jerk(sail('new', wheel, 9, 1.67, spin, uneven)) / steady).toBeLessThan(1.1);
      }
    }
  });
  it('the same on any frame rate: an uneven phone clock turns her the same as a steady 60 Hz', () => {
    for (const spin of Object.values(STEER_SPIN_UP)) {
      const a = sail('new', () => deg(90), 1, 1, spin).at(-1)!.h;
      const b = sail('new', () => deg(90), 1, 1, spin, uneven).at(-1)!.h;
      expect(Math.abs(a - b)).toBeLessThan(0.03);
    }
  });
});
