// The strangers of data/strangers.ts, on the water: one comes into sight early in most trips, burns a flare, waits to be
// hailed, and goes on their way afterwards. What you choose is kept in the save (`met`), which is what brings some of
// them back. Not on the First Voyage, which teaches the hold and the dock, nor on the Daily Tide, which is the same sea
// for everyone.
import * as THREE from 'three';
import type { Game } from './game';
import { SMALL_CRAFT, model } from '../world/assets';
import { driftPerson, loadDrift } from '../world/drift';
import { toonGradient } from '../world/materials';
import { WORLD } from '../data/world';
import { heroize } from '../world/hero';
import { releaseBoat } from '../world/crewBatch';
import { Person } from '../player/person';
import { audio } from '../audio/audio';
import { solids, talkerOf, type Talker } from './talk';
import { item } from '../data/items';
import { STRANGER_MAP, atTheHollow, canPay, facesOf, pickStranger, priceText, rollOutcome, withCrew, type Choice, type Craft, type Face, type Outcome, type Stranger } from '../data/strangers';

/** Where somebody stands on each craft, in the model's own metres. (The car: up on her bonnet, where you can see them.) */
const STAND: Record<Craft, [number, number, number]> = {
  craft_car: [0.48, 1.07, 1.6],
  craft_swan: [0.3, 0.8, -0.05],
  craft_barriers: [-0.35, 0.62, 0.75],
};
/** Bett is at the pedals (scripts/drift: her Pedal clip), when it is really her; and where more than one comes to see you. */
const PEDALS: [number, number, number] = [0.3, 0.68, -0.62];
const CROWD: [number, number, number][] = [[-0.4, 0.62, 1.25], [0.45, 0.6, 0.95], [-0.5, 0.6, 0.3], [0.45, 0.6, 0.0]];
/** Hal's pontoon at Rooftop Hollow, where he can see the open water. `deck`: how high he stands on it. */
const DOCK_END = { x: -210, z: -34, ry: 0.5, deck: 0.9 };
/** The swan with a loose rudder: how fast she goes round, and how wide (m). */
const ROUND = { way: 1.3, r: 5.5 };
/** Near enough to talk. */
const HAIL = 16;
/** They give up on you after this long (s), or once you are this far off (m). */
const WAIT = 150;
const LOST = 420;
const FLARE = '#ff8a4a';
/** A distress flare's smoke, seen from a long way off: puffs climbing out of the boat and leaning downwind. */
const PUFFS = 22;
const SMOKE_TOP = 21;
const m4 = new THREE.Matrix4();

interface Rider {
  p: Person;
  /** at the pedals: they look round and wave, but stay put */
  seated: boolean;
}
interface Aboard {
  who: Stranger;
  obj: THREE.Group;
  people: Rider[];
  smoke: THREE.InstancedMesh;
  x: number;
  z: number;
  yaw: number;
  t: number;
  wave: number;
  flare: number; // 0 out, 1 burning
  done: boolean;
  /** you are talking: she is hove to, they lie still, and nobody loses patience */
  talking: boolean;
  /** how they go on their way once you have (data/strangers.ts) */
  leaves: 'off' | 'round' | 'stays';
  /** how fast they are going (m/s) */
  way: number;
}

/** A wave, from the pedals or on their feet, if they aren't in the middle of something. */
const greet = ({ p, seated }: Rider) => !p.busy && p.act(seated && p.has('PedalWave') ? 'PedalWave' : 'Interact');
/** What you did for them, or to them. (The stand-ins have only the one gesture.) */
const feel = (r: Rider, heart: 1 | -1) => (r.seated ? heart === 1 && greet(r) : r.p.act(heart === 1 ? 'Glad' : 'Sore', 2) || (heart === 1 && greet(r)));

export class Strangers {
  now: Aboard | null = null;
  /** trip seconds at which this trip's stranger comes into sight (null: nobody left to meet) */
  private at: number | null = null;
  private next: Stranger | null = null;

  /** Bett and Hal at the end of the Hollow's dock (atTheHollow), shown while you are near enough to see them */
  private dock: { how: string; obj: THREE.Group; people: Person[] } | null = null;

  private dockFolk: 'asked' | 'here' | null = null;

  constructor(private g: Game) {}

  private atDock(dt: number) {
    const g = this.g;
    const near = Math.hypot(g.boat.x - DOCK_END.x, g.boat.z - DOCK_END.z) < 170;
    if (this.dock) this.dock.obj.visible = near;
    if (!near) return;
    const how = atTheHollow(g.store.data.met);
    if (how && !this.dockFolk) loadDrift(['hal', 'bett']).then(() => (this.dockFolk = 'here'));
    if (how) this.dockFolk ??= 'asked';
    if (this.dockFolk !== 'asked' && how !== (this.dock?.how ?? null)) {
      if (this.dock) {
        g.scene.remove(this.dock.obj);
        releaseBoat(this.dock.obj);
        this.dock = null;
      }
      if (how) this.dock = this.buildDock(how);
    }
    const you = new THREE.Vector3(g.boat.x, 1.6, g.boat.z);
    // the two of them look round when you come in; Hal, on his own, watches the water
    for (const p of this.dock?.people ?? []) p.update(dt, how === 'together' ? { look: you, stand: false } : null);
  }

  private buildDock(how: string) {
    const obj = new THREE.Group(), people: Person[] = [];
    obj.position.set(DOCK_END.x, 0, DOCK_END.z);
    obj.rotation.y = DOCK_END.ry;
    const raft = model('tb_outpost_kit', 'pontoon', { shadows: true });
    if (raft) obj.add(raft);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3, 6), new THREE.MeshToonMaterial({ color: '#4a4038', gradientMap: toonGradient() }));
    post.position.set(0.9, DOCK_END.deck + 1.5, 0.6);
    // a storm lantern on an arm: glass, a tin lid and base, and the glow round it that you steer in by
    const tin = post.material;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.07, 0.07), tin);
    arm.position.set(0.64, DOCK_END.deck + 2.9, 0.6);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.26, 8), new THREE.MeshBasicMaterial({ color: '#ffd68a' }));
    glass.position.set(0.4, DOCK_END.deck + 2.58, 0.6);
    const lid = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.14, 8), tin);
    lid.position.set(0.4, DOCK_END.deck + 2.78, 0.6);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 8), tin);
    base.position.set(0.4, DOCK_END.deck + 2.42, 0.6);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffb04a', transparent: true, opacity: 0.22, depthWrite: false }));
    glow.position.copy(glass.position);
    obj.add(post, arm, glass, lid, base, glow);
    const stand = (face: Face, x: number, ry: number, seed: number) => {
      const c = driftPerson(face)?.c;
      if (!c) return;
      people.push(new Person(c, seed));
      c.root.position.set(x, DOCK_END.deck, 0.9);
      c.root.rotation.y = ry;
      obj.add(c.root);
    };
    if (how !== 'lamp') stand('hal', 0.1, 0, 2.3);
    if (how === 'waiting') people[0]?.settle('Low'); // still looking for her
    if (how === 'together') stand('bett', -0.9, 0.2, 4.1);
    heroize(obj);
    this.g.scene.add(obj);
    return { how, obj, people };
  }

  onTripStart(daily: boolean) {
    this.clear();
    const d = this.g.store.data;
    this.next = daily ? null : pickStranger({ trip: d.stats.trips, met: d.met, engine: this.g.store.stats.engine > 0 }, Math.random);
    this.at = this.next && Math.random() < 0.85 ? 18 + Math.random() * 55 : null;
    if (this.next && this.at !== null) loadDrift(facesOf(this.next, d.met)); // on their way before they come into sight
  }

  clear() {
    if (this.now) {
      this.g.scene.remove(this.now.obj);
      releaseBoat(this.now.obj);
      this.g.scene.remove(this.now.smoke);
      this.now.smoke.geometry.dispose();
      (this.now.smoke.material as THREE.Material).dispose();
      this.now.smoke.dispose();
      if (this.g.talk.who === this.face) this.g.face(null);
    }
    this.now = null;
    this.at = null;
  }

  /** Somebody is waiting for you close by: whatever else the sea had planned lets you get to them first. */
  waiting() {
    const n = this.now, b = this.g.boat;
    return !!n && !n.done && Math.hypot(b.x - n.x, b.z - n.z) < 130;
  }

  /** Close enough to hail? */
  inReach() {
    const n = this.now, b = this.g.boat;
    return !!n && !n.done && Math.hypot(b.x - n.x, b.z - n.z) < HAIL + this.g.ship.beam;
  }

  /** Bring somebody into sight now (also the ?meet= preview). */
  appear(who: Stranger) {
    const g = this.g;
    const spot = g.events.openWater(65, 110);
    if (!spot) return false;
    this.clear();
    const obj = new THREE.Group();
    const hull = model(SMALL_CRAFT, who.craft, { shadows: true });
    if (!hull) return false;
    obj.add(hull);
    const people: Rider[] = [], faces = facesOf(who, g.store.data.met);
    faces.forEach((face, i) => {
      const them = driftPerson(face);
      if (!them) return;
      const p = new Person(them.c, 1.7 + i * 2.3), pedals = them.own && who.craft === 'craft_swan' && p.has('Pedal'); // reads the rest pose: before they are placed
      them.c.root.position.set(...(pedals ? PEDALS : faces.length > 1 ? CROWD[i] : STAND[who.craft]));
      if (pedals) p.settle('Pedal', 60);
      if (who.id === 'hal') p.settle('Low');
      people.push({ p, seated: pedals || (!them.own && face === 'bett') });
      obj.add(them.c.root);
    });
    heroize(obj);
    const smoke = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(1, 1),
      new THREE.MeshToonMaterial({ color: '#e8803c', emissive: '#6b2a10', gradientMap: toonGradient() }), PUFFS);
    smoke.frustumCulled = false; // the puffs are far from the mesh's own origin
    g.scene.add(obj, smoke);
    const yaw = Math.atan2(g.boat.x - spot.x, g.boat.z - spot.z) + 0.7;
    this.now = { who, obj, people, smoke, x: spot.x, z: spot.z, yaw, t: 0, wave: 1, flare: 0, done: false, talking: false, leaves: who.circles ? 'round' : 'off', way: 0 };
    this.place(0);
    g.ui.stamp('SOMEBODY OUT THERE', who.hail, FLARE);
    audio.discover(1);
    g.haptic(30);
    return true;
  }

  update(dt: number) {
    const g = this.g, d = g.store.data, b = g.boat;
    this.atDock(dt);
    if (this.at !== null && this.next && d.trip.on && !b.docked && g.mode === 'sail' && g.tripRuns() && d.trip.t >= this.at) {
      // never on top of a wave, a race or a raid; and not with the squall already here
      if (g.events.active.length || g.raiders.danger || g.hunt.on) this.at = d.trip.t + 8;
      else if (d.trip.t > g.tripLen - 60) this.at = null;
      else if (this.appear(this.next)) this.at = null;
      else this.at = d.trip.t + 10; // no open water here: a little further on
    }
    const n = this.now;
    if (!n) return;
    if (b.docked) return this.clear();
    if (!n.talking) n.t += dt;
    const off = Math.hypot(b.x - n.x, b.z - n.z);
    if (n.done ? off > 260 || (n.t > 60 && off > 90) : n.t > WAIT || off > LOST) return this.clear();
    this.steer(n, dt);
    this.place(dt);
    this.burn(dt, n.done || off < 30);
  }

  /**
   * Under way, or not: going round in a circle to the left (Bett, since Tuesday), or away about their business once you
   * have had your say. They take it in first; then she gathers way, and you can watch them go.
   */
  private steer(n: Aboard, dt: number) {
    const round = n.leaves === 'round' && !n.talking;
    const want = round ? ROUND.way : n.done && n.leaves === 'off' && n.t > 0.9 ? 3.4 : 0;
    n.way += (want - n.way) * (1 - Math.exp(-dt * (n.talking ? 3 : 0.7)));
    if (round) n.yaw += (n.way / ROUND.r) * dt; // (+x is to port, sailing up z)
    n.x += Math.sin(n.yaw) * n.way * dt;
    n.z += Math.cos(n.yaw) * n.way * dt;
  }

  /** The flare burns until you are alongside (`out`), then the last of it drifts off. */
  private burn(dt: number, out: boolean) {
    const n = this.now!;
    n.flare = Math.max(0, Math.min(1, n.flare + (out ? -dt * 0.7 : dt)));
    n.smoke.visible = n.flare > 0;
    if (!n.smoke.visible) return;
    const lean = WORLD.wind.dir, sx = Math.sin(lean), cz = Math.cos(lean);
    for (let i = 0; i < PUFFS; i++) {
      const k = (i / PUFFS + n.t * 0.075) % 1; // 0 at the boat, 1 where it has thinned away
      const blow = 13 * k * k + Math.sin(i * 2.4 + n.t * 0.8) * 0.5 * k;
      const r = n.flare * (0.55 + 3.1 * Math.sqrt(k)) * Math.min(1, (1 - k) * 2.4);
      m4.makeScale(r, r * 0.9, r).setPosition(n.x + sx * blow + Math.sin(i * 1.9) * 0.6 * k, n.obj.position.y + 2.6 + k * SMOKE_TOP, n.z + cz * blow + Math.cos(i * 1.9) * 0.6 * k);
      n.smoke.setMatrixAt(i, m4);
    }
    n.smoke.instanceMatrix.needsUpdate = true;
  }

  private place(dt: number) {
    const n = this.now!, g = this.g;
    const s = g.ocean.sample(n.x, n.z, g.renderT);
    n.obj.position.set(n.x, s.y, n.z);
    n.obj.rotation.set(-s.dz * 0.4, n.yaw, s.dx * 0.4, 'YXZ');
    if (!n.people.length) return;
    // they turn to face you, and wave until you come over (one of them, if there are several)
    const you = this.face && g.talk.who === this.face;
    const to = new THREE.Vector3(g.boat.x, 1.6, g.boat.z), near = Math.hypot(to.x - n.x, to.z - n.z) < 60;
    n.wave -= dt;
    if (!n.done && n.wave <= 0) {
      n.wave = 3.5 + Math.random() * 3;
      greet(n.people[Math.floor(Math.random() * n.people.length)]);
    }
    for (const { p, seated } of n.people) {
      const root = p.c.root;
      if (!seated) {
        const want = Math.atan2(to.x - n.x, to.z - n.z) - n.yaw - root.rotation.y;
        root.rotation.y += Math.atan2(Math.sin(want), Math.cos(want)) * Math.min(1, dt * 3);
      }
      // (they look you in the eye while you talk, and where they are going once they are off)
      p.update(dt, near ? { look: you ? (n.done && n.way > 1.2 ? null : g.talk.at) : to, stand: !seated } : null);
    }
  }

  /** the view of whoever you are talking to */
  private face: Talker | null = null;
  private talker(n: Aboard): Talker {
    const g = this.g, b = g.boat, walls = solids(n.obj), crowd = n.people.length;
    // they lie across your bow (hail): the camera stands between the two boats, out of the way of theirs
    const rest = { arc: { yaw: Math.atan2(b.x - n.x, b.z - n.z) - 0.3, half: 0.85 }, walls: () => walls, hull: { x: b.x, z: b.z, heading: b.heading, length: g.ship.length, beam: g.ship.beam } };
    if (crowd === 1) return talkerOf(n.people[0].p, { span: [2.9, 2.5], drop: 0.5, ...rest });
    const mid = new THREE.Vector3();
    return {
      eyes: (out) => {
        if (!crowd) return out.set(n.x, n.obj.position.y + 1.1, n.z);
        out.set(0, 0, 0);
        for (const { p } of n.people) out.add(p.eyes(mid));
        return out.divideScalar(crowd);
      },
      facing: () => (crowd ? Math.atan2(b.x - n.x, b.z - n.z) : n.yaw + 0.4),
      span: crowd ? [3.6, 2.8] : [5.2, 4],
      ...rest,
    };
  }

  hail() {
    const n = this.now, g = this.g, d = g.store.data;
    if (!n || n.done || !this.inReach() || g.boat.busy) return;
    n.talking = true;
    // (while the view cuts to them: broadside on, so they can go straight on, or round to the left, and never into it)
    n.yaw = Math.atan2(g.boat.x - n.x, g.boat.z - n.z) + 1.2;
    n.way = 0;
    this.place(0);
    // look at them first: they wave, then they say what they want
    if (n.people[0]) greet(n.people[0]);
    audio.discover(1);
    g.face((this.face = this.talker(n))); // hove to, and the squall holds its breath while you talk
    g.ui.holdCards(1300);
    const opts = n.who.choices.map((o) => withCrew(o, d.crew)).map((c) => ({
      face: c.who,
      label: c.label,
      sub: [c.sub, priceText(c.cost)].filter(Boolean).join(' · '),
      disabled: !canPay(c.cost, d),
      pick: () => this.choose(n, c),
    }));
    g.ui.revealChoice(n.who.who, n.who.title, n.who.text, opts, this.face);
  }

  private choose(n: Aboard, c: Choice) {
    const g = this.g, d = g.store.data;
    n.talking = false;
    n.done = true;
    n.t = 0;
    n.leaves = c.leaves ?? 'off';
    d.gold -= c.cost?.gold ?? 0;
    d.fuel -= c.cost?.fuel ?? 0;
    d.trip.t += c.cost?.time ?? 0;
    d.met[n.who.id] = { c: c.id, t: d.stats.trips };
    // and it shows on them, before they say another word
    for (const r of n.people) c.heart ? feel(r, c.heart) : greet(r);
    const o = rollOutcome(c, Math.random);
    const got = this.apply(o);
    g.store.commit();
    if (c.heart === 1) audio.discover(2);
    g.ui.holdCards(1100);
    g.ui.revealInfo(n.who.who, c.label, o.text + (got.length ? `<br><br><b>${got.join(' · ')}</b>` : ''), 'Sail on', false, undefined, this.face!);
    if (o.raiders) setTimeout(() => !g.boat.docked && g.store.data.trip.on && g.events.trigger('raiders'), 3500);
  }

  /** Pay an outcome out, and say what it came to. */
  private apply(o: Outcome): string[] {
    const g = this.g, st = g.store, d = st.data, got: string[] = [];
    let gold = o.gold ?? 0;
    // a wreck promised is a wreck found: look further out if it's all reef here, and at worst they pay you for the trouble
    const spot = o.wreck ? g.events.openWater(120, 220) ?? g.events.openWater(50, 380) : null;
    if (o.wreck && !spot) gold += o.wreck === 'legendary' ? 150 : 60;
    for (const { id, n } of o.items ?? []) {
      const fit = st.addCargo(id, n);
      if (fit) got.push(`${item(id).name}${fit > 1 ? ` ×${fit}` : ''}`);
      gold += (n - fit) * item(id).value; // no room for it: its worth in coin
    }
    if (gold) {
      gold = Math.max(-d.gold, gold);
      d.gold += gold;
      if (gold > 0) d.stats.goldEarned += gold;
      got.unshift(`${gold > 0 ? '+' : '−'}${Math.abs(gold)} gold`);
    }
    if (o.fuel) {
      d.fuel = Math.min(st.stats.fuelCap, d.fuel + o.fuel);
      got.push('Fuel topped up');
    }
    if (o.hull) {
      const was = d.hull;
      d.hull = Math.max(1, Math.min(st.stats.hullMax, d.hull + o.hull)); // a bad crate never sinks you
      const by = Math.round(d.hull - was);
      if (by) got.push(`${by > 0 ? '+' : '−'}${Math.abs(by)} hull`);
    }
    if (o.time) {
      d.trip.t = Math.max(0, d.trip.t - o.time);
      got.push(o.time > 0 ? `The squall is ${o.time} s further off` : `The squall gains ${-o.time} s`);
    }
    if (o.standing) g.addStanding(o.standing.port, o.standing.n);
    if (o.wreck && spot) {
      const w = g.wrecks.spawnAt(spot.x, spot.z, o.wreck);
      g.vehicles.marks.push({ kind: `wreck_${o.wreck}` as 'wreck_rare', x: spot.x, z: spot.z, id: w.site.id });
      d.trip.marks = g.vehicles.marks.map((m) => ({ ...m }));
      got.push(`${o.wreck === 'legendary' ? 'A Legendary' : 'A Rare'} wreck marked on your radar`);
    }
    return got;
  }
}

/** `?meet=swan`: who a preview link asks to run into. */
export const strangerFor = (id: string | null) => (id && STRANGER_MAP[id]) || null;
