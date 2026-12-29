// The Last Summit at sea (the $10 pass, Phase 1; rules in data/summit.ts): the eyewall's lightning and the Iron Queen.
//
// Lightning: in the eyewall a ring of light opens on the water ahead of the boat and the strike lands there a moment
// later (the sky's own bolt). Turn out of the ring. A Lightning Rod carried aboard takes a strike that lands.
// The Iron Queen: Rustfang's flagship, a Jawboat at nearly three times the size, waits in the eye once the Summit's
// wrecks are worked. She stalks, lines up (a horn and a red lane on the water), charges, then wallows broadside: the
// only time a harpoon bites. At 5 and 2 plates left she calls her riders (the raider sea event). Leave the eye for long
// and she patches up; sink her and the Summit's beach is yours.
import { SUN_GOLD } from '../data/items';
import * as THREE from 'three';
import type { Game } from './game';
import { SUMMIT, STRIKE, QUEEN, inEye, inEyewall, strikeOutcome, strikePoint, queenEntry, queenHit, chargeHits } from '../data/summit';
import { GOALS } from '../data/progress';
import { jawboat } from '../world/jury';
import { releaseBoat } from '../world/crewBatch';
import { driftPerson, loadDrift } from '../world/drift';
import { Person } from '../player/person';
import { heightAt } from '../world/terrain';
import { angleDiff, clamp } from '../core/noise';
import { audio } from '../audio/audio';
import { pack } from '../audio/pack';

type QueenState = 'stalk' | 'windup' | 'charge' | 'exposed' | 'sinking';

/** She is a Jawboat built at this scale (world/jury.ts jawboat is a 7 m boat: she is about 19 m). */
const QUEEN_SCALE = 2.7;
/** The Queen: this many times life size, and where she stands (in the Jawboat's own metres: out on the jaw, over the saw). */
const QUEEN_HEIGHT = 1.7;
const QUEEN_STAND = [0, 1.16, 2.35] as const;

export class Summit {
  // ── lightning ──
  private strikeT = 2.5;
  private pending: { x: number; z: number; t: number; ring: THREE.Mesh } | null = null;
  private ringMat = new THREE.MeshBasicMaterial({ color: 0xf6f0c8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  private ringGeo = new THREE.RingGeometry(STRIKE.radius * 0.9, STRIKE.radius, 48).rotateX(-Math.PI / 2);
  private warned = false;

  // ── the Iron Queen ──
  queen: { obj: THREE.Object3D; x: number; z: number; heading: number; speed: number; hp: number; state: QueenState; t: number; next: number; lane: THREE.Mesh; hit: boolean; from: { x: number; z: number }; called: number[]; herself: Person | null } | null = null;
  private foe = new THREE.Vector3();
  private away = 0;
  private laneMat = new THREE.MeshBasicMaterial({ color: 0xff4a2a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });

  constructor(private g: Game) {}

  /** Is the Queen's fight on (the Log is at her, or past her with her still afloat)? */
  private queenDue() {
    const d = this.g.store.data;
    return !d.flags.includes('queen_sunk') && d.quest === 'free' && d.goal >= GOALS.findIndex((x) => x.id === 'g_queen');
  }

  update(dt: number) {
    const g = this.g, b = g.boat, d = g.store.data;
    if (g.ui.modalOpen) return; // a card or a sheet is up: neither the sky nor the Queen hits a captain who is reading
    const atSea = g.started && g.mode === 'sail' && !b.docked;
    // the eye: first arrival
    if (atSea && inEye(b.x, b.z) && !d.flags.includes('summit_eye')) {
      d.flags.push('summit_eye');
      g.ui.stamp('THE EYE', 'Calm water inside the Stormwall', SUN_GOLD);
      audio.discover(4);
      g.haptic([40, 40, 90]);
      setTimeout(() => g.crewBark('region', { stormwall: true }, { specificOnly: true, force: true }), 2600);
      g.store.commit();
      g.checkMilestones();
    }
    this.updateLightning(dt, atSea && inEyewall(b.x, b.z) && g.atmo.wall > 0.25 && !b.busy);
    this.updateQueen(dt, atSea);
  }

  // ───────── the eyewall's lightning ─────────
  private updateLightning(dt: number, inBand: boolean) {
    const g = this.g, b = g.boat;
    if (this.pending) {
      const p = this.pending;
      p.t += dt;
      const k = p.t / STRIKE.warn;
      // the ring tightens and brightens as the strike comes
      p.ring.scale.setScalar(1.6 - 0.6 * Math.min(1, k));
      this.ringMat.opacity = 0.25 + 0.65 * Math.min(1, k) * (0.75 + 0.25 * Math.sin(p.t * 30));
      const w = g.ocean.sample(p.x, p.z, g.renderT);
      p.ring.position.set(p.x, w.y + 0.12, p.z);
      if (p.t >= STRIKE.warn) this.strike(p);
      return;
    }
    if (!inBand) {
      this.strikeT = Math.max(this.strikeT, 1.5);
      return;
    }
    if (!this.warned) {
      this.warned = true;
      g.ui.toast('The eyewall! Lightning walks the water: when a ring lights up ahead, turn out of it.', { color: '#f6f0c8', life: 4.5 });
    }
    this.strikeT -= dt;
    if (this.strikeT > 0) return;
    this.strikeT = STRIKE.every[0] + Math.random() * (STRIKE.every[1] - STRIKE.every[0]);
    const at = strikePoint(b.x, b.z, b.heading, b.speed, Math.random);
    const ring = new THREE.Mesh(this.ringGeo, this.ringMat);
    ring.renderOrder = 3;
    g.scene.add(ring);
    this.pending = { x: at.x, z: at.z, t: 0, ring };
    audio.thunder(0.35);
  }

  private strike(p: { x: number; z: number; ring: THREE.Mesh }) {
    const g = this.g, b = g.boat;
    g.scene.remove(p.ring);
    this.pending = null;
    this.ringMat.opacity = 0;
    g.sky.strike(new THREE.Vector3(p.x, 0, p.z));
    audio.thunder(1);
    g.flip.burst('splash', new THREE.Vector3(p.x, 0.8, p.z), 6);
    g.foam.emit(new THREE.Vector3(p.x, 0.3, p.z), 24, '#ffffff', 3, 5, 1.1, 8, 0.7);
    if (g.mode !== 'sail' || b.docked || Math.hypot(b.x - p.x, b.z - p.z) > STRIKE.radius) return;
    const rods = g.store.data.cargo.find((s) => s.id === 'storm_rod')?.n ?? 0;
    const out = strikeOutcome(rods);
    g.kick(0.3);
    g.haptic([60, 30, 120]);
    if (out.rod) {
      g.store.removeFrom(g.store.data.cargo, 'storm_rod', 1);
      g.flip.burst('sparks', new THREE.Vector3(b.x, 3, b.z), 4);
      g.ui.toast(`The Lightning Rod took it to the sea! ${rods - 1} left aboard.`, { icon: 'storm_rod', color: '#f6f0c8', life: 3 });
      g.store.commit();
    } else {
      g.flip.burst('sparks', new THREE.Vector3(b.x, 2, b.z), 5);
      g.damage(out.damage, 'Lightning strike!');
    }
  }

  // ───────── the Iron Queen ─────────
  private spawnQueen() {
    loadDrift(['queen']).then(() => this.crownHer());
    const g = this.g, b = g.boat;
    const obj = jawboat(7);
    obj.scale.setScalar(QUEEN_SCALE);
    // she comes in through the wall a little way round the eye from you, with open water between: you see her come
    const { x, z } = queenEntry(b.x, b.z, (px, pz) => heightAt(px, pz) < -3);
    const lane = new THREE.Mesh(new THREE.PlaneGeometry(QUEEN_SCALE * 2.6, 58).rotateX(-Math.PI / 2).translate(0, 0, 29), this.laneMat);
    lane.renderOrder = 3;
    g.scene.add(obj, lane);
    this.queen = { obj, x, z, heading: Math.atan2(b.x - x, b.z - z), speed: 6, hp: QUEEN.hp, state: 'stalk', t: 0, next: QUEEN.stalk[1], lane, hit: false, from: { x, z }, called: [], herself: null };
    audio.raiderHorn();
    setTimeout(() => audio.raiderHorn(), 700);
    g.haptic([80, 40, 80]);
    const d = g.store.data;
    g.ui.stamp('THE IRON QUEEN', d.flags.includes('met_queen') ? 'Rustfang’s flagship is back' : 'Rustfang’s flagship, through the wall in your wake', '#ff7a5c');
    if (!d.flags.includes('met_queen')) {
      d.flags.push('met_queen');
      // a good look at her first, then how to fight her
      this.brief = 2.8;
    }
    g.ui.bossBar('The Iron Queen', 1);
  }

  /** The Queen herself, on her own foredeck: as big against her ship as she is in the stories. */
  private crownHer() {
    const q = this.queen, who = q && !q.herself && driftPerson('queen');
    if (!who) return;
    const p = new Person(who.c, 0.6), root = who.c.root;
    root.scale.setScalar(QUEEN_HEIGHT / QUEEN_SCALE);
    root.position.set(...QUEEN_STAND);
    q.obj.add(root);
    q.herself = p;
  }

  /** seconds until she is explained (the first time only) */
  private brief = 0;
  private explain() {
    const g = this.g;
    g.ui.revealInfo('Rustfang’s flagship', 'The Iron Queen', `She followed your wake through the wall: a Jawboat three times the size, plated in road signs, with a saw you could drive a car through.<br><br><b>Turn out of her charges</b> (a horn, then a red lane on the water). After each charge she wallows broadside: <b>HARPOON her then</b>. Anything else glances off her plate.${g.store.stats.harpoon ? '' : '<br><br><b>You have no harpoon.</b> Rig Helios fits a Harpoon Turret.'}`, 'Bring her on');
    g.store.commit();
  }

  private removeQueen() {
    const q = this.queen;
    if (!q) return;
    this.g.scene.remove(q.obj, q.lane);
    releaseBoat(q.obj); // her hull and her own skeleton are built per fight
    q.lane.geometry.dispose();
    this.queen = null;
    this.g.ui.bossBar(null, 0);
  }

  /** The Queen, if she is in harpoon reach of the boat (for the HARPOON action). */
  queenInReach() {
    const q = this.queen, b = this.g.boat;
    if (!q || q.state === 'sinking' || !this.g.store.stats.harpoon) return null;
    return Math.hypot(q.x - b.x, q.z - b.z) < QUEEN.reach ? q : null;
  }
  /** Is she wallowing (the only time a harpoon bites)? */
  get queenExposed() {
    return this.queen?.state === 'exposed';
  }

  /** A harpoon at the Queen, from the timing ring. */
  harpoonQueen(grade: 'perfect' | 'hit' | 'miss') {
    const g = this.g, q = this.queen;
    if (!q || q.state === 'sinking') return;
    const to = new THREE.Vector3(q.x, 2.4, q.z);
    const r = queenHit(q.hp, grade, q.state === 'exposed');
    g.flip.burst('sparks', to, r.bit ? 4.5 : 2.4);
    pack.layer('harpoonFire', 0.6);
    if (!r.bit) {
      q.herself?.act('Taunt');
      audio.clunk();
      g.ui.toast('Glanced off her plate! Wait until she wallows after a charge.', { color: '#c9b48a', life: 2.4 });
      return;
    }
    setTimeout(() => pack.layer('harpoonHit', 0.8), 200);
    q.hp = r.hp;
    q.herself?.act('Hurt');
    g.hitStop(grade === 'perfect' ? 120 : 70);
    g.kick(grade === 'perfect' ? 0.25 : 0.14);
    g.haptic(grade === 'perfect' ? [40, 30, 90] : 50);
    g.foam.emit(to.clone().setY(0.4), 30, '#ffffff', 3, 4, 1, 8, 1);
    if (q.hp > 0) g.ui.stamp(grade === 'perfect' ? 'PERFECT! TWO PLATES' : 'HARPOONED!', `${q.hp} plate${q.hp === 1 ? '' : 's'} left`, SUN_GOLD);
    else g.ui.stamp('SHE’S GOING DOWN!', 'The Iron Queen is sinking', SUN_GOLD);
    g.ui.bossBar('The Iron Queen', q.hp / QUEEN.hp);
    g.store.data.raidersRepelled++;
    if (q.hp <= 0) {
      q.state = 'sinking';
      q.t = 0;
      q.herself?.settle('Fall', 5);
      this.laneMat.opacity = 0;
      audio.raiderHorn();
      return;
    }
    // she calls her riders as she weakens (the raider sea event, if it isn't already on)
    for (const at of QUEEN.escorts) {
      if (q.hp <= at && !q.called.includes(at)) {
        q.called.push(at);
        if (!g.raiderRun.active) setTimeout(() => this.queen && g.events.trigger('raiders'), 1400);
      }
    }
    // one bite per wallow: the hit rights her and she goes back to the hunt
    q.t = QUEEN.exposed;
  }

  private updateQueen(dt: number, atSea: boolean) {
    const g = this.g, b = g.boat;
    if (this.brief > 0 && this.queen && (this.brief -= dt) <= 0) this.explain();
    if (!this.queen) {
      if (atSea && this.queenDue() && Math.hypot(b.x - SUMMIT.x, b.z - SUMMIT.z) < SUMMIT.eyeR - 20) this.spawnQueen();
      return;
    }
    const q = this.queen;
    // the fight ends if you leave: far enough out for long enough and she patches up and goes back to her station
    const dist = Math.hypot(b.x - SUMMIT.x, b.z - SUMMIT.z);
    this.away = !atSea || dist > SUMMIT.eyeR + 70 ? this.away + dt : 0;
    if (this.away > 15 && q.state !== 'sinking') {
      this.removeQueen();
      g.ui.toast('The Iron Queen fell back to patch her plates.', { color: '#c9b48a', life: 3 });
      return;
    }
    q.t += dt;

    const dB = Math.hypot(b.x - q.x, b.z - q.z);
    if (q.herself) {
      // whatever her ship is doing, she is looking at you
      const root = q.herself.c.root, at = clamp(angleDiff(q.heading, Math.atan2(b.x - q.x, b.z - q.z)), -2.2, 2.2);
      root.rotation.y += angleDiff(root.rotation.y, at) * Math.min(1, dt * 2.4);
      q.herself.update(dt, dB < 90 ? { look: this.foe.set(b.x, 2, b.z), stand: false } : null);
    }
    let want = q.heading, sp = 0, turn = 1.1;
    let roll = 0;
    switch (q.state) {
      case 'stalk': {
        // circle the boat at 40 m, coming round on her
        const a = Math.atan2(q.z - b.z, q.x - b.x) + 0.55;
        const tx = b.x + Math.cos(a) * 40, tz = b.z + Math.sin(a) * 40;
        want = Math.atan2(tx - q.x, tz - q.z);
        sp = 9;
        if (q.t > q.next && dB < 70) {
          q.state = 'windup';
          q.t = 0;
          q.herself?.act('Roar');
          audio.raiderHorn();
          g.haptic([30, 60, 30]);
        }
        break;
      }
      case 'windup': {
        // lines up on where the boat will be, and the lane lights up the water
        const lead = Math.min(1.2, dB / QUEEN.chargeSpeed);
        want = Math.atan2(b.x + Math.sin(b.heading) * b.speed * lead - q.x, b.z + Math.cos(b.heading) * b.speed * lead - q.z);
        turn = 1.8;
        sp = 1.5;
        this.laneMat.opacity = 0.18 + 0.4 * Math.min(1, q.t / QUEEN.windup) * (0.7 + 0.3 * Math.sin(q.t * 18));
        if (q.t > QUEEN.windup) {
          q.state = 'charge';
          q.t = 0;
          q.hit = false;
          q.from = { x: q.x, z: q.z };
          q.speed = QUEEN.chargeSpeed * 0.7;
          this.laneMat.opacity = 0;
        }
        break;
      }
      case 'charge': {
        turn = 0;
        sp = QUEEN.chargeSpeed;
        if (!q.hit && g.mode === 'sail' && !b.docked && chargeHits(q.from.x, q.from.z, q.x, q.z, b.x, b.z, g.ship.beam + 5)) {
          q.hit = true;
          g.damage(QUEEN.ram, 'The Iron Queen’s saw!');
          g.kick(0.5);
          g.haptic([90, 40, 160]);
          g.flip.burst('sparks', new THREE.Vector3(b.x, 1.8, b.z), 5);
          audio.clunk();
          b.speed *= 0.3;
          b.heading += (Math.random() < 0.5 ? -1 : 1) * 0.25;
        }
        const out = Math.hypot(q.x - SUMMIT.x, q.z - SUMMIT.z) > SUMMIT.eyeR - 8 || heightAt(q.x + Math.sin(q.heading) * 12, q.z + Math.cos(q.heading) * 12) > -3;
        if (q.t > QUEEN.charge || out) {
          q.state = 'exposed';
          q.t = 0;
          g.ui.stamp('SHE’S WALLOWING!', g.store.stats.harpoon ? 'HARPOON HER NOW' : 'You need a harpoon to hurt her', SUN_GOLD);
        }
        break;
      }
      case 'exposed': {
        sp = 1;
        turn = 0.2;
        roll = Math.sin(q.t * 2.4) * 0.12;
        if (q.t > QUEEN.exposed) {
          q.state = 'stalk';
          q.t = 0;
          q.next = QUEEN.stalk[0] + Math.random() * (QUEEN.stalk[1] - QUEEN.stalk[0]);
        }
        break;
      }
      case 'sinking': {
        sp = 0;
        turn = 0;
        if (Math.random() < dt * 6) g.flip.burst('sparks', new THREE.Vector3(q.x + (Math.random() - 0.5) * 12, 2 + Math.random() * 3, q.z + (Math.random() - 0.5) * 12), 3);
        if (Math.random() < dt * 3) g.foam.emit(new THREE.Vector3(q.x, 0.4, q.z), 14, '#ffffff', 4, 4, 1, 6, 0.6);
        q.obj.position.y -= dt * 0.9;
        q.obj.rotation.z += dt * 0.12;
        q.obj.rotation.x -= dt * 0.05;
        if (q.t > 6.5) this.queenSunk();
        return;
      }
    }
    if (turn) q.heading += clamp(angleDiff(q.heading, want), -turn * dt, turn * dt);
    q.speed += (sp - q.speed) * Math.min(1, dt * (q.state === 'charge' ? 3 : 0.9));
    let nx = q.x + Math.sin(q.heading) * q.speed * dt, nz = q.z + Math.cos(q.heading) * q.speed * dt;
    // she keeps to deep water in the eye
    if (heightAt(nx, nz) > -4 || Math.hypot(nx - SUMMIT.x, nz - SUMMIT.z) > SUMMIT.eyeR - 6) {
      nx = q.x;
      nz = q.z;
      q.heading += dt * 1.5;
    }
    q.x = nx;
    q.z = nz;
    const w = g.ocean.sample(q.x, q.z, g.renderT);
    q.obj.position.set(q.x, w.y + 0.1, q.z);
    q.obj.rotation.set(-w.dz * 0.3 - (q.state === 'charge' ? 0.06 : 0), q.heading, w.dx * 0.3 + roll, 'YXZ');
    q.lane.position.set(q.x + Math.sin(q.heading) * QUEEN_SCALE * 3.4, w.y + 0.15, q.z + Math.cos(q.heading) * QUEEN_SCALE * 3.4);
    q.lane.rotation.y = q.heading;
    q.lane.visible = q.state === 'windup';
    if (q.speed > 4 && Math.random() < dt * 20) g.wakeFoam.emit(new THREE.Vector3(q.x - Math.sin(q.heading) * 9, w.y + 0.3, q.z - Math.cos(q.heading) * 9), 2, '#ffffff', 1.6, 3, 1.2, 2.2, 0.7);
  }

  private queenSunk() {
    const g = this.g, d = g.store.data;
    this.removeQueen();
    if (!d.flags.includes('queen_sunk')) d.flags.push('queen_sunk');
    const loot = [{ id: 'queen_mask', n: 1 }, { id: 'alloy_plate', n: 4 }, { id: 'engine_parts', n: 3 }, { id: 'gold_bar', n: 2 }];
    for (const l of loot) g.gain(l.id, l.n, 'the Iron Queen', { force: true, reveal: 'none' });
    g.ui.stamp('THE QUEEN IS SUNK', 'Rustfang’s flagship is on the bottom', SUN_GOLD);
    g.crewCheer(600);
    pack.sting('discovery', 0.9);
    g.ui.revealChest('The Iron Queen', loot, 'Sunk in the eye of the Stormwall. The Summit’s beach is yours.', 'legendary');
    g.store.commit();
    g.checkMilestones();
  }

  /** Swamped, a new save or a reload: nothing of the fight survives. */
  reset() {
    this.removeQueen();
    if (this.pending) this.g.scene.remove(this.pending.ring);
    this.pending = null;
    this.away = 0;
    this.brief = 0;
  }
}
