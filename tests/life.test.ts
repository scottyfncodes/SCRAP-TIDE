// player/life.ts, person.ts, game/company.ts, world/townsfolk.ts: what the cast does that a clip can't. Measured on the
// shipped rigs, because that is where a foot slides or a neck turns too far.
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { Life, GAZE_YAW, TWIST_AT } from '../src/player/life';
import { Person } from '../src/player/person';
import { Company, BRACE_AT, EASE_AT, type DeckState } from '../src/game/company';
import { clearSpot, DOCKSIDERS, SHOPKEEPERS } from '../src/world/townsfolk';
import { loadPerson } from './helpers/person';

const DT = 1 / 60;
const at = (r: THREE.Object3D, n: string) => r.getObjectByName('mixamorig' + n)!.getWorldPosition(new THREE.Vector3());
const up = (r: THREE.Object3D) => at(r, 'Neck').sub(at(r, 'Hips')).normalize();
const char = (p: Awaited<ReturnType<typeof loadPerson>>) => ({ root: p.root, mixer: p.mixer, actions: p.actions }) as never;

describe('sea legs', () => {
  // (Juno is left out: shifting her feet is part of her own idle, and the layer steps with her)
  it.each(['captain', 'tomas', 'kai', 'mara', 'bram', 'ines'])('%s: on a rolling deck the feet stay put on the planks and the body stays nearer upright than the deck', async (who) => {
    const p = await loadPerson(`tb_cast_${who}`);
    const deck = new THREE.Group();
    deck.add(p.root);
    p.root.position.set(1, 0.8, -2);
    p.root.rotation.y = 0.5;
    const c = new Person(char(p), 0);
    // the same person at the same moment on level ground, to know their own stoop from the deck's doing
    const q0 = await loadPerson(`tb_cast_${who}`);
    q0.root.rotation.y = 0.5;
    const level = new Person(char(q0), 0);
    let drift = 0, lean = 0, list = 0, sink = 0;
    const home: Record<string, THREE.Vector3> = {};
    for (let i = 0; i < 60 * 12; i++) {
      const t = i * DT;
      deck.rotation.set(0.1 * Math.sin(t * 0.9), 0, 0.2 * Math.sin(t * 1.3));
      deck.position.y = 0.5 * Math.sin(t * 1.1);
      deck.updateMatrixWorld(true);
      c.update(DT, { stand: true });
      level.update(DT, { stand: true });
      if (t < 2) continue;
      for (const f of ['LeftFoot', 'RightFoot']) {
        const q = deck.worldToLocal(at(p.root, f));
        home[f] ??= q.clone();
        drift = Math.max(drift, Math.hypot(q.x - home[f].x, q.z - home[f].z));
        sink = Math.max(sink, Math.abs(q.y - home[f].y));
      }
      const tilt = new THREE.Vector3(0, 1, 0).transformDirection(deck.matrixWorld);
      lean += up(p.root).angleTo(up(q0.root));
      list += tilt.angleTo(new THREE.Vector3(0, 1, 0));
    }
    console.log(`[life] ${who} on a rolling deck: feet drift ${(drift * 1000).toFixed(1)} mm, leans with ${((lean / list) * 100).toFixed(0)} % of its tilt`);
    expect(drift).toBeLessThan(0.003);
    expect(sink).toBeLessThan(0.03);
    expect(lean / list).toBeLessThan(0.8);
  });

  it('turning on the spot, the feet step round one at a time and never swivel under the weight', async () => {
    const p = await loadPerson('tb_cast_captain');
    const ground = new THREE.Group();
    ground.add(p.root);
    const c = new Person(char(p), 0);
    let both = 0, slide = 0;
    const prev: Record<string, THREE.Vector3> = {};
    for (let i = 0; i < 60 * 4; i++) {
      if (i > 60 && i < 150) p.root.rotation.y += (Math.PI / 2) / 90;
      c.update(DT, { stand: true });
      let air = 0;
      for (const f of ['LeftFoot', 'RightFoot']) {
        const q = at(p.root, f);
        const lifted = q.y > 0.115;
        if (i > 30 && prev[f]) {
          const v = Math.hypot(q.x - prev[f].x, q.z - prev[f].z) / DT;
          if (v > 0.25) air++;
          else if (!lifted) slide = Math.max(slide, v);
        }
        prev[f] = q;
      }
      if (air === 2) both++;
    }
    const feet = ['Left', 'Right'].map((s) => {
      const d = at(p.root, s + 'ToeBase').sub(at(p.root, s + 'Foot'));
      return Math.atan2(d.x, d.z) - p.root.rotation.y;
    });
    expect(both).toBeLessThan(12); // (the trailing foot may leave as the leading one lands)
    for (const f of feet) expect(Math.abs(f)).toBeLessThan(TWIST_AT + 0.45);
  });

  it('is laid over the clip and taken off again: undo gives the clip\'s pose back exactly', async () => {
    const p = await loadPerson('tb_cast_mara');
    const deck = new THREE.Group();
    deck.rotation.z = 0.2;
    deck.add(p.root);
    const life = new Life(p.root);
    p.actions.Idle.play();
    const body = p.mesh.skeleton.bones.filter((b) => b.name.startsWith('mixamorig'));
    for (let i = 0; i < 30; i++) {
      life.undo();
      p.mixer.update(DT);
      const q = body.map((b) => b.quaternion.clone()), h = body[0].position.clone();
      life.apply(DT, { stand: true, look: new THREE.Vector3(3, 1, 2) });
      if (i > 10) expect(body.some((b, k) => b.quaternion.angleTo(q[k]) > 0.02)).toBe(true);
      life.undo();
      body.forEach((b, k) => expect(b.quaternion.angleTo(q[k])).toBeLessThan(1e-3)); // (acos of a float32 clip's not-quite-unit quaternion is no finer)
      expect(body[0].position.distanceTo(h)).toBeLessThan(1e-9);
      life.apply(DT, { stand: true, look: new THREE.Vector3(3, 1, 2) });
    }
  });
});

describe('gaze', () => {
  const facing = (p: THREE.Object3D, fwd: THREE.Vector3) => {
    const d = fwd.clone().applyQuaternion(p.getObjectByName('mixamorigHead')!.getWorldQuaternion(new THREE.Quaternion()));
    return Math.atan2(d.x, d.z);
  };
  it('turns the face to what is beside them, no further than a neck goes, and leaves what is behind them alone', async () => {
    const p = await loadPerson('tb_cast_ines');
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(p.root.getObjectByName('mixamorigHead')!.getWorldQuaternion(new THREE.Quaternion()).invert());
    const c = new Person(char(p), 0);
    const look = (yaw: number) => {
      for (let i = 0; i < 150; i++) c.update(DT, { stand: true, look: new THREE.Vector3(Math.sin(yaw) * 6, 1.55, Math.cos(yaw) * 6) });
      return facing(p.root, fwd);
    };
    expect(look(0.8)).toBeCloseTo(0.8, 0);
    expect(Math.abs(look(0.8) - 0.8)).toBeLessThan(0.12);
    expect(Math.abs(look(-0.6) + 0.6)).toBeLessThan(0.12);
    expect(look(1.6)).toBeLessThan(GAZE_YAW + 0.1);
    expect(Math.abs(look(Math.PI))).toBeLessThan(0.75); // back to what the clip does
  });
  it('never snaps: the head turns at a human speed when somebody walks up', async () => {
    const p = await loadPerson('tb_cast_kai');
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(p.root.getObjectByName('mixamorigHead')!.getWorldQuaternion(new THREE.Quaternion()).invert());
    const c = new Person(char(p), 0);
    let prev = 0, top = 0;
    for (let i = 0; i < 240; i++) {
      c.update(DT, { stand: true, look: i > 60 && i < 160 ? new THREE.Vector3(5, 1.4, 1) : null });
      const y = facing(p.root, fwd);
      if (i > 2) top = Math.max(top, Math.abs(y - prev) / DT);
      prev = y;
    }
    expect(top).toBeLessThan(9);
    expect(top).toBeGreaterThan(1);
  });
});

describe('what hangs, swings', () => {
  it.each(['captain', 'juno', 'tomas', 'mara', 'wren', 'pip', 'odessa', 'rustfang'])('%s: moves when they are shoved, settles after, stays finite through a teleport', async (who) => {
    const p = await loadPerson(`tb_cast_${who}`);
    const frame = new THREE.Group();
    frame.add(p.root);
    const c = new Person(char(p), 0);
    const bones = p.mesh.skeleton.bones.filter((b) => b.name.startsWith('dangle_'));
    expect(bones.length).toBeGreaterThan(0);
    const rest = bones.map(() => new THREE.Quaternion());
    let moved = 0, settled = 0;
    for (let i = 0; i < 60 * 8; i++) {
      const t = i * DT;
      if (t > 2 && t < 2.5) frame.position.x += 5 * DT; // a sudden shove, stopped dead
      if (i === 60 * 6) frame.position.set(400, 3, -900);
      c.update(DT, { stand: true });
      bones.forEach((b, k) => {
        expect(Number.isFinite(b.quaternion.x + b.quaternion.w)).toBe(true);
        if (i === 115) rest[k].copy(b.quaternion);
        const a = b.quaternion.angleTo(rest[k]);
        if (t > 2 && t < 3) moved = Math.max(moved, a);
        if (t > 5.5 && t < 5.9) settled = Math.max(settled, a);
      });
    }
    expect(moved).toBeGreaterThan(0.08);
    expect(settled).toBeLessThan(moved);
  });
});

describe('what is carried hangs', () => {
  it.each([['pip', 'scales'], ['wren', 'lantern']])('%s: the %s hangs straight down, whatever the hand and the ground do', async (who, name) => {
    const p = await loadPerson(`tb_cast_${who}`);
    const bone = p.root.getObjectByName(`dangle_${name}`)!;
    const ground = new THREE.Group();
    ground.rotation.x = 0.15;
    ground.add(p.root);
    const c = new Person(char(p), 0);
    let worst = 0;
    for (let i = 0; i < 60 * 8; i++) {
      c.update(DT, { stand: true });
      if (i > 120) worst = Math.max(worst, new THREE.Vector3(0, 1, 0).applyQuaternion(bone.getWorldQuaternion(new THREE.Quaternion())).angleTo(new THREE.Vector3(0, -1, 0)));
    }
    expect(worst).toBeLessThan(0.25);
  });
});

describe('the ship\'s company', () => {
  const crew = async () => Promise.all(['juno', 'tomas'].map(async (id) => ({ id, ...(char(await loadPerson(`tb_cast_${id}`)) as object) }) as never));
  const deck = (o: Partial<DeckState> = {}): DeckState => ({ rough: 0, threat: null, captain: new THREE.Vector3(0, 1.6, -4), wind: new THREE.Vector3(), near: true, amount: 1, ...o });
  it('goes about its work and rests, not in step', async () => {
    let s = 0.3;
    const co = new Company(() => (s = (s * 16807.7) % 1));
    co.board(await crew());
    const seen = co.hands.map(() => new Set<string>());
    let apart = 0;
    for (let i = 0; i < 90 * 20; i++) {
      co.update(1 / 20, deck());
      co.hands.forEach((h, k) => seen[k].add(h.p.doing));
      if (co.hands[0].p.doing !== co.hands[1].p.doing) apart++;
    }
    for (const x of seen) expect([...x].sort()).toEqual(['Idle', 'Work']);
    expect(apart).toBeGreaterThan(100);
  });
  it('braces when she throws them about, and does not flicker in a chop', async () => {
    const co = new Company(() => 0.5);
    co.board(await crew());
    const run = (rough: number, secs: number) => {
      for (let i = 0; i < secs * 30; i++) co.update(1 / 30, deck({ rough }));
      return co.hands[0].p.doing;
    };
    expect(run((BRACE_AT + EASE_AT) / 2, 2)).not.toBe('Brace');
    expect(run(BRACE_AT + 0.1, 0.5)).toBe('Brace');
    expect(run((BRACE_AT + EASE_AT) / 2, 5)).toBe('Brace'); // between the two they hold on
    expect(run(0.1, 3)).not.toBe('Brace');
  });
  it('whoever speaks talks with their hands; a cheer goes round the deck and ends', async () => {
    vi.useFakeTimers();
    const co = new Company(() => 0.5);
    co.board(await crew());
    co.speak('tomas');
    expect(co.hands[1].p.doing).toBe('Interact');
    expect(co.hands[0].p.busy).toBe(false);
    for (let i = 0; i < 30 * 12; i++) co.update(1 / 30, deck());
    expect(co.hands[1].p.busy).toBe(false);
    co.cheer();
    vi.advanceTimersByTime(1000);
    expect(co.hands.map((h) => h.p.doing)).toEqual(['Cheer', 'Cheer']);
    for (let i = 0; i < 30 * 15; i++) co.update(1 / 30, deck());
    for (const h of co.hands) expect(h.p.busy).toBe(false);
    vi.useRealTimers();
  });
});

describe('Driftholm', () => {
  it('everyone is behind their own counter', async () => {
    const env = (await import('node:fs')).readFileSync('src/world/environment.ts', 'utf8');
    const signs = [...env.matchAll(/'(SHIPWRIGHT|TRADER|CHARTS|CURIOS)'/g)].map((m) => m[1]);
    expect(signs.slice(0, 4)).toEqual(['SHIPWRIGHT', 'TRADER', 'CHARTS', 'CURIOS']);
    expect(SHOPKEEPERS).toEqual(['marlo', 'pip', 'wren', 'odessa']);
  });
  it('the dockside folk find room on the pier among what already stands there', () => {
    const taken = [{ x: 1.5, z: 0, r: 0.5 }, { x: -1.5, z: 0.4, r: 0.6 }];
    for (const d of DOCKSIDERS) {
      const s = clearSpot(d.x, 0, d.r, taken);
      for (const t of taken) expect(Math.hypot(t.x - s.x, t.z - s.z)).toBeGreaterThan(t.r + d.r);
      expect(Math.abs(s.x)).toBeLessThanOrEqual(Math.abs(d.x));
    }
  });
});
