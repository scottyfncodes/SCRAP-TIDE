// The raider event (loop pass Phase 4, added to the Phase 3 event pool): Rustfang riders on wave runners circle the
// boat and dart in to snatch from the hold. Ram them with your own Wave Runner, harpoon them, or outrun them under
// engine. They are the same Rustfang runners that patrol the raider waters (world/raiderRunner.ts): rust red and soot
// black, spiked, a red rag on a whip aerial and a lit lamp, the rider swinging a blade on the run-in.
import * as THREE from 'three';
import type { Game } from './game';
import { buildRaiderRunner, poseRaider, mountRider, type RaiderRunner } from '../world/raiderRunner';
import { angleDiff, clamp } from '../core/noise';
import { item, SUN_GOLD } from '../data/items';
import { raiderSteal } from './vehicles';
import { vetchInRaid } from '../data/strangers';
import { audio } from '../audio/audio';

export interface Rider {
  x: number;
  z: number;
  ang: number;
  r: number;
  state: 'circle' | 'dart' | 'flee' | 'out';
  t: number;
  obj: THREE.Object3D;
  /** what they got: a rider with something runs for home, and drops it if you stop them */
  loot: { id: string; n: number } | null;
  run: RaiderRunner;
  heading: number;
  turn: number;
  /** heard Vetch on the radio, and is going home */
  turned?: boolean;
}

export class RaiderRun {
  riders: Rider[] = [];
  stolen = 0;
  out = 0;
  private dartTimer = 4;
  active = false;
  t = 0;
  /** Kai saw them coming; Ines is on the rail */
  private eyes = false;
  private guard = false;
  private vetch: ReturnType<typeof vetchInRaid> = null;

  constructor(private g: Game) {}

  start() {
    const g = this.g, b = g.boat;
    this.clear();
    this.active = true;
    this.t = 0;
    this.stolen = 0;
    this.out = 0;
    this.eyes = g.store.hasRole('lookout');
    this.guard = g.store.hasRole('defender');
    this.dartTimer = this.eyes ? 10 : 4;
    const d = g.store.data;
    this.vetch = vetchInRaid(d.met, d.stats.trips);
    const n = this.vetch === 'sold' ? 4 : 3;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2;
      const run = buildRaiderRunner(ang);
      const obj = run.obj;
      obj.scale.setScalar(1.2);
      const r = g.summit?.queen ? 45 : this.eyes ? 110 : 70; // the Queen's own come in under her
      const rd: Rider = { x: b.x + Math.cos(ang) * r, z: b.z + Math.sin(ang) * r, ang, r, state: 'circle', t: 0, obj, loot: null, run, heading: ang, turn: 0 };
      obj.position.set(rd.x, 0, rd.z);
      g.scene.add(obj);
      this.riders.push(rd);
    }
    audio.raiderHorn();
    g.ui.stamp('RAIDERS!', this.vetch === 'sold' ? 'Four, this time. You sold them the fourth' : 'Wave runners after your hold: ram, harpoon or outrun them', '#ff7a5c');
    g.haptic([60, 40, 60]);
    if (this.eyes || this.guard) setTimeout(() => this.active && g.crewBark('raiders', {}, { prefer: this.guard ? 'defender' : 'lookout', force: true }), 1800);
  }

  clear() {
    for (const r of this.riders) this.g.scene.remove(r.obj);
    this.riders = [];
    this.active = false;
  }

  /** The nearest rider still in it (for the harpoon ring). */
  nearest(maxD: number) {
    const b = this.g.boat;
    let best: Rider | null = null, bd = maxD;
    for (const r of this.riders) {
      if (r.state === 'out' || r.turned) continue;
      const d = Math.hypot(r.x - b.x, r.z - b.z);
      if (d < bd) {
        bd = d;
        best = r;
      }
    }
    return best;
  }

  /** Knock a rider out (rammed or harpooned): it spins off and sinks. */
  knockOut(r: Rider, how: string) {
    if (r.state === 'out') return;
    r.state = 'out';
    r.t = 0;
    this.out++;
    this.g.store.data.raidersRepelled++; // counts for the Log and the dock's jobs, like one driven off in their own waters
    this.g.foam.emit(new THREE.Vector3(r.x, 0.4, r.z), 30, '#ffffff', 3, 4, 1.1, 8, 1);
    this.g.kick(0.15);
    this.g.haptic([30, 30, 60]);
    audio.clunk();
    const s = this.g.store, back = r.loot && s.addCargo(r.loot.id, r.loot.n);
    if (back) {
      this.stolen--;
      s.commit();
    }
    this.g.ui.toast(back ? `${how}! You got your ${item(r.loot!.id).name} back.` : `${how}! One raider down.`, { icon: back ? r.loot!.id : undefined, color: SUN_GOLD, life: 2.5 });
    r.loot = null;
  }

  /** Returns 'won' | 'lost' | null (still on). */
  update(dt: number): 'won' | 'lost' | null {
    const g = this.g, b = g.boat;
    if (!this.active) return null;
    this.t += dt;
    const v = g.vehicles;
    const fast = b.speed > 8.5;
    this.dartTimer -= dt;
    // Ines on the rail, shield up: one of them thinks better of it
    if (this.guard && this.t > 9) {
      this.guard = false;
      const r = this.riders.find((x) => x.state === 'circle');
      if (r) {
        r.turned = true;
        r.state = 'flee';
        if (!g.crewBark('repelled', {}, { prefer: 'defender', force: true })) g.ui.toast('One of them sees Ines, and turns for home.', { color: SUN_GOLD, life: 3 });
      }
    }
    // somebody you helped is still on their channel
    if (this.vetch === 'friend' && this.t > 7) {
      this.vetch = null;
      const r = this.riders.find((x) => x.state === 'circle');
      if (r) {
        r.turned = true;
        r.state = 'flee';
        g.ui.toast('On Rustfang’s own channel: “Harbour guard! Everybody out!” One of them turns for home. You know that voice.', { color: SUN_GOLD, life: 5 });
        audio.discover(1);
      }
    }
    for (const r of this.riders) {
      r.t += dt;
      if (r.state === 'out') {
        r.obj.position.y -= dt * 0.6;
        r.obj.rotation.z += dt * 2;
        continue;
      }
      let tx: number, tz: number, sp: number;
      if (r.state === 'circle') {
        r.ang += dt * 0.6;
        r.r += (18 - r.r) * Math.min(1, dt * 0.5);
        tx = b.x + Math.cos(r.ang) * r.r;
        tz = b.z + Math.sin(r.ang) * r.r;
        sp = 13;
        if (this.dartTimer <= 0 && !fast) {
          this.dartTimer = g.store.hasRole('defender') ? 8 : 5;
          r.state = 'dart';
          r.t = 0;
        }
      } else if (r.state === 'dart') {
        tx = b.x;
        tz = b.z;
        sp = 12;
        if (Math.hypot(r.x - b.x, r.z - b.z) < g.ship.beam + 2.5) {
          // the snatch: one thing each, and then they are gone with it
          const loot = raiderSteal(g.store.data.cargo, Math.random);
          if (loot) {
            g.store.removeFrom(g.store.data.cargo, loot.id, loot.n);
            r.loot = loot;
            this.stolen++;
            g.ui.toast(`A raider snatched ${item(loot.id).name}!`, { icon: loot.id, color: '#ff5a2a', life: 2.5 });
            g.haptic([50, 30, 50]);
            audio.deny();
            g.store.commit();
          }
          r.state = 'flee';
          r.t = 0;
        }
        if (fast) r.state = 'circle';
      } else {
        tx = r.x + (r.x - b.x);
        tz = r.z + (r.z - b.z);
        sp = 14;
        if (r.t > 4 && !r.turned && !r.loot) {
          r.state = 'circle';
          r.r = 45;
          r.ang = Math.atan2(r.z - b.z, r.x - b.x);
        }
      }
      const dx = tx - r.x, dz = tz - r.z;
      const d = Math.hypot(dx, dz) || 1;
      // they can't keep up with a boat under full engine
      const speed = fast ? Math.min(sp, b.speed * 0.8) : sp;
      r.x += (dx / d) * Math.min(d, speed * dt);
      r.z += (dz / d) * Math.min(d, speed * dt);
      const w = g.ocean.sample(r.x, r.z, g.renderT);
      // the runner turns toward where it is going (not snapping), banks into it and planes nose-up
      const want = Math.atan2(dx, dz), h0 = r.heading;
      r.heading += clamp(angleDiff(r.heading, want), -4 * dt, 4 * dt);
      r.turn += (clamp((dt > 0 ? angleDiff(h0, r.heading) / dt : 0) / 1.6, -1, 1) - r.turn) * Math.min(1, dt * 6);
      const hop = Math.max(0, Math.sin(this.t * 4.6 + r.ang * 3)) * 0.14;
      r.obj.position.set(r.x, w.y + 0.02 + hop, r.z);
      r.obj.rotation.set(-w.dz * 0.4 - 0.1 - hop * 0.5, r.heading, w.dx * 0.4 - r.turn * 0.5, 'YXZ');
      mountRider(r.run);
      poseRaider(r.run, dt, r.turn, 1, r.state === 'dart');
      if (Math.random() < dt * 14) g.wakeFoam.emit(new THREE.Vector3(r.x - Math.sin(r.heading) * 1.9, w.y + 0.25, r.z - Math.cos(r.heading) * 1.9), 1, '#ffffff', 0.9, 3, 1, 1.5, 0.6);
      // rammed by your Wave Runner
      if (v.active === 'runner' && v.thrown <= 0 && v.rSpeed > 9 && Math.hypot(v.rx - r.x, v.rz - r.z) < 2.6) this.knockOut(r, 'Rammed');
    }
    // the boat got away: outran them
    const live = this.riders.filter((r) => r.state !== 'out' && !r.turned && !(r.loot && Math.hypot(r.x - b.x, r.z - b.z) > 90));
    const lost = `They got away with ${this.stolen} thing${this.stolen > 1 ? 's' : ''}`;
    if (!live.length) return this.finish(!this.stolen, this.stolen ? lost : this.out ? 'All raiders down!' : 'They thought better of it');
    // (not in the first breath: with Kai aboard they are first seen further out than this, still on their way in)
    if (fast && this.t > 8 && !g.summit?.queen && live.every((r) => Math.hypot(r.x - b.x, r.z - b.z) > 90)) return this.finish(!this.stolen, this.stolen ? lost : 'Outran them!');
    if (this.t > 50) return this.finish(this.stolen === 0, this.stolen ? lost : 'They gave up. Nothing taken!');
    return null;
  }

  private finish(won: boolean, msg: string): 'won' | 'lost' {
    this.g.ui.stamp(won ? 'RAIDERS BEATEN' : 'RAIDERS GONE', msg, won ? SUN_GOLD : '#c9b48a');
    for (const r of this.riders) if (r.state !== 'out') r.state = 'flee';
    setTimeout(() => this.clear(), 4000);
    this.active = false;
    return won ? 'won' : 'lost';
  }
}
