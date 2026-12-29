// Salvage: pull up the drowned world. Sites are data (data/world.ts SALVAGE_SITES). Hauling is a short
// winch mini-game; gear (Salvage Crane) and crew (Salvager) widen the window and add loot rolls.
import * as THREE from 'three';
import type { Game } from './game';
import { SALVAGE_SITES, CACHE_POOL, FRAGMENT_MAP, TREASURE_MAP_MAP, type SalvageSiteDef, type LootRoll, type RegionId } from '../data/world';
import { item, SUN_GOLD } from '../data/items';
import { audio } from '../audio/audio';
import { pack } from '../audio/pack';
import { haulRolls, perfectBonus } from './haul';
import { holdValue } from './trip';
import { tierOf, bestTier } from '../data/loot';
import { model } from '../world/assets';
import { smoothstep } from '../core/noise';

/** churned water: salt scum the colour of old bone, as the sea's own foam (world/ocean.ts) */
const SCUM = '#e8efe9';
/** how long the catch takes from the sea to the hold after the last pull; the haul card waits for it */
const SWING_MS = 750;

function roll(rng: () => number, list: LootRoll[]) {
  const total = list.reduce((a, b) => a + b.w, 0);
  let r = rng() * total;
  for (const e of list) {
    r -= e.w;
    if (r <= 0) return e;
  }
  return list[list.length - 1];
}

export class Salvage {
  private hookAnim = 0;

  constructor(private g: Game) {}

  siteInReach(): SalvageSiteDef | null {
    const b = this.g.boat;
    let best: SalvageSiteDef | null = null;
    let bd = Infinity;
    for (const s of this.all()) {
      // onboarding (loop pass Phase 1): the very first haul hooks from a little further out
      const q = this.g.store.data.quest;
      const assist = s.id === 'sv_stump' && (q === 'leave_dock' || q === 'first_haul') ? 14 : 0;
      const d = Math.hypot(s.x - b.x, s.z - b.z) - s.r - this.g.ship.beam - 10 - assist - this.g.store.stats.harpoonReach;
      if (d < 0 && d < bd) {
        bd = d;
        best = s;
      }
    }
    return best;
  }

  /** Fixed salvage sites plus this trip's drifting wrecks. */
  all(): SalvageSiteDef[] {
    return [...SALVAGE_SITES, ...this.g.wrecks.sites];
  }

  ready(s: SalvageSiteDef) {
    if (s.id.startsWith('wr_')) return !!this.g.wrecks.byId(s.id) && !this.g.wrecks.byId(s.id)!.hauled;
    const last = this.g.store.data.salvaged[s.id];
    if (!last) return true;
    if (!s.respawn) return false;
    return this.g.store.seaNow() - last >= s.respawn * 1000;
  }

  /** Seconds until a site can be hauled again. */
  cooldown(s: SalvageSiteDef) {
    const last = this.g.store.data.salvaged[s.id];
    if (!last) return 0;
    return Math.max(0, Math.ceil((s.respawn * 1000 - (this.g.store.seaNow() - last)) / 1000));
  }

  /** Ready now, and this boat can work it (region reachable; heavy sites need the crane). */
  usable(s: SalvageSiteDef) {
    return this.ready(s) && this.workable(s);
  }

  /** Seconds until a site this boat can work is ready again: 0 when it is, Infinity when it never will be for her. */
  refillIn(s: SalvageSiteDef) {
    if (!this.workable(s)) return Infinity;
    if (this.ready(s)) return 0;
    return s.respawn ? this.cooldown(s) : Infinity;
  }

  /** This boat can work the site, full or not (region reachable; heavy sites need the crane). */
  private workable(s: SalvageSiteDef) {
    const st = this.g.store.stats;
    if (s.region === 'emerald' && !st.crossSwell) return false;
    if (s.region === 'stormwall' && !st.crossStorm) return false;
    if (s.requiresFlag && !this.g.store.data.flags.includes(s.requiresFlag)) return false;
    return !(s.heavy && !st.salvage);
  }

  nearestReady(x: number, z: number) {
    let best: SalvageSiteDef | null = null;
    let bd = Infinity;
    for (const s of SALVAGE_SITES) {
      if (!this.ready(s)) continue;
      if (s.region === 'emerald' && !this.g.store.stats.crossSwell) continue;
      if (s.region === 'stormwall' && !this.g.store.stats.crossStorm) continue;
      const d = Math.hypot(s.x - x, s.z - z);
      if (d < bd) {
        bd = d;
        best = s;
      }
    }
    return best;
  }

  begin() {
    const g = this.g;
    const site = this.siteInReach();
    if (!site || g.boat.busy) return;
    const st = g.store.stats;
    if (!this.ready(site)) return g.ui.toast(`Picked clean for now. Back in ${Math.ceil(this.cooldown(site) / 60)} min.`);
    if (site.heavy && !st.salvage) {
      audio.deny();
      return g.ui.toast('Too heavy to lift by hand. Fit a Salvage Crane & Winch.', { color: '#ff6b4a', life: 3 });
    }
    if (site.requiresFlag && !g.store.data.flags.includes(site.requiresFlag)) {
      audio.deny();
      return g.ui.toast(site.lockedText ?? 'You can’t get at it. Not yet.', { color: '#ff6b4a', life: 4 });
    }
    if (g.boat.speed > 3) return g.ui.toast('Slow down to drop the hook.');
    // a full hold would throw the whole haul overboard and still put the site on cooldown
    const firstHaul = !!site.first && !g.store.data.firstHauls.includes(site.id); // its guaranteed finds always come aboard
    if (!firstHaul && !site.loot.some((l) => g.store.room(l.id) > 0)) {
      audio.deny();
      return g.ui.toast('Hold full: nothing from here would fit. Toss something in CARGO or dock to unload, then come back.', { color: '#ff6b4a', life: 4 });
    }
    g.boat.busy = true;
    const motoring = g.engineOn;
    g.engineOn = false; // she holds still over the hook; the engine picks up again when the line is in
    audio.winch(true);
    const salvager = g.store.hasRole('salvager');
    const window = Math.max(0.12, 0.3 - site.difficulty * 0.05 + st.salvage * 0.07 + (salvager ? 0.05 : 0) + st.windowAdd);
    const pulls = st.cranePulls;
    this.hookUp(site);
    g.ui
      .openWinch({ title: site.name, sub: site.blurb, window, speed: 0.75 + site.difficulty * 0.3, pulls, crane: pulls < 3, perfectShare: st.perfectAdd, onPull: (grade, k) => this.pulled(site, grade, k) })
      .then((hits) => {
        audio.winch(false);
        g.boat.busy = false;
        g.engineOn = motoring && g.store.data.fuel > 0;
        if (hits < 0) return this.castLoose(); // cancelled
        if (this.lift) this.lift.home = 0;
        // the crane lifts in two pulls: scale to the three-pull payout (2/2 = 3/3)
        const k = 3 / pulls;
        this.finish(site, Math.round(hits * k), Math.round(g.ui.lastPerfects * k));
      });
  }

  // ── the line over the side while the winch is up: a taut rope, and the catch rising on it pull by pull ──
  private lift: { site: SalvageSiteDef; obj: THREE.Object3D | null; rope: THREE.Mesh; at: number; to: number; home: number } | null = null;
  private static ROPE = new THREE.CylinderGeometry(0.026, 0.026, 1, 5);
  private static ROPE_MAT = new THREE.MeshStandardMaterial({ color: '#8d7a56', roughness: 1 });

  /** The side of the boat facing the wreck, where the line goes down (+1 port, -1 starboard: boat space x). */
  private lineSide(site: SalvageSiteDef) {
    const b = this.g.boat;
    return Math.sin(Math.atan2(site.x - b.x, site.z - b.z) - b.heading) >= 0 ? 1 : -1;
  }
  private overSide(side: number, out: number) {
    const b = this.g.boat, d = (this.g.ship.beam + out) * side;
    return new THREE.Vector3(b.x + Math.cos(b.heading) * d, 0, b.z - Math.sin(b.heading) * d);
  }
  private hookUp(site: SalvageSiteDef) {
    this.castLoose();
    const rope = new THREE.Mesh(Salvage.ROPE, Salvage.ROPE_MAT);
    const obj = model('tb_debris_kit', 'cache_crate');
    this.g.scene.add(rope);
    if (obj) this.g.scene.add(obj);
    this.lift = { site, obj, rope, at: 0, to: 0.12, home: -1 };
    this.riseCatch(0);
  }
  /** The catch is on its way over the rail (the moment worth watching). */
  get swinging() {
    return !!this.lift && this.lift.home >= 0;
  }
  private castLoose() {
    if (!this.lift) return;
    this.g.scene.remove(this.lift.rope);
    if (this.lift.obj) this.g.scene.remove(this.lift.obj);
    this.lift = null;
  }
  private riseCatch(dt: number) {
    const l = this.lift;
    if (!l) return;
    const g = this.g;
    l.at += (l.to - l.at) * (1 - Math.exp(-dt * 5));
    const side = this.lineSide(l.site);
    const p = this.overSide(side, 1.4);
    const sea = g.ocean.sample(p.x, p.z, g.renderT).y;
    p.y = sea - 2.4 + 2.6 * l.at;
    // from the gunwale down to the catch, heeling with her
    const rail = g.shipPoint(new THREE.Vector3(g.ship.beam * 0.6 * side, 1.05, 0.5));
    if (l.home >= 0) {
      // the last pull: up out of the sea, over the rail and down into the hold
      l.home = Math.min(1, l.home + (dt * 1000) / SWING_MS);
      const k = smoothstep(0, 1, l.home);
      p.lerp(g.shipPoint(new THREE.Vector3(0, 1.3, -0.4)), k);
      p.y += Math.sin(Math.PI * k) * 1.9;
      rail.lerp(g.shipPoint(new THREE.Vector3(0, 4.2, 0)), Math.min(1, k * 2));
      l.obj?.scale.setScalar(1 - 0.6 * smoothstep(0.75, 1, l.home));
      if (l.home >= 1) return this.castLoose();
    }
    const span = rail.distanceTo(p);
    l.rope.position.copy(rail).lerp(p, 0.5);
    l.rope.scale.y = span;
    l.rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), rail.clone().sub(p).divideScalar(span));
    if (l.obj) {
      l.obj.position.copy(p);
      l.obj.rotation.set(Math.sin(g.renderT * 1.7) * 0.12, g.renderT * 0.35, Math.sin(g.renderT * 2.3) * 0.1);
    }
    // air coming up from whatever it was wedged in
    if (l.home < 0 && Math.random() < dt * (3 + 9 * l.at)) g.foam.emit(p.clone().setY(sea + 0.05), 2, SCUM, 0.5, 0.7, 0.6, 4, 0.5);
  }

  /** One pull on the line, felt in the world: she heels to the weight and the water boils over the catch as it rises. */
  private pulled(site: SalvageSiteDef, grade: 'miss' | 'hit' | 'perfect', k: number) {
    const g = this.g;
    const side = this.lineSide(site);
    const p = this.overSide(side, 1.4).setY(0.25);
    if (this.lift && grade !== 'miss') this.lift.to = k;
    g.heel(side * (grade === 'miss' ? 0.05 : grade === 'perfect' ? 0.17 : 0.12));
    if (grade === 'miss') {
      g.foam.emit(p, 6, SCUM, 1, 1.6, 0.6, 6, 0.4);
      return;
    }
    g.foam.emit(p, 8 + Math.round(12 * k), SCUM, 1.2 + k, 2.4 + 2 * k, 0.9, 8, 0.7);
    g.dirt.emit(p, 4 + Math.round(8 * k), '#6b4a33', 1.4, 2.6, 0.9, 8, 0.3); // rust and weed shaken off as it comes
    g.flip.burst('splash', p.clone().setY(0.8), 1.8 + 1.6 * k, 1.8 + 1.6 * k, 0.6);
    g.kick(grade === 'perfect' ? 0.12 : 0.06);
    audio.creak(); // her timbers take the weight
  }

  private finish(site: SalvageSiteDef, hits: number, perfects = 0) {
    const g = this.g;
    const s = g.store;
    const wreck = site.id.startsWith('wr_');
    const first = !wreck && !s.data.firstHauls.includes(site.id);
    const salvager = s.hasRole('salvager');
    const rolls = haulRolls(site.rolls, hits, salvager) + perfectBonus(perfects);
    const before = holdValue(s.data.cargo);
    const got: Record<string, number> = {};
    const rng = () => Math.random();
    for (let i = 0; i < rolls; i++) {
      const r = roll(rng, site.loot);
      const n = r.n[0] + Math.floor(rng() * (r.n[1] - r.n[0] + 1));
      got[r.id] = (got[r.id] ?? 0) + n;
    }
    const loot: { id: string; n: number }[] = [];
    if (first && site.first) for (const f of site.first) {
      g.gain(f.id, f.n, site.name, { force: true, reveal: 'none' });
      loot.push(f);
    }
    let overflow = 0;
    for (const [id, n] of Object.entries(got)) {
      const fit = g.gain(id, n, site.name, { reveal: 'none' });
      if (fit) loot.push({ id, n: fit });
      overflow += n - fit;
    }
    // one card row per item, however it arrived
    const merged = new Map<string, number>();
    for (const l of loot) merged.set(l.id, (merged.get(l.id) ?? 0) + l.n);
    loot.splice(0, loot.length, ...[...merged].map(([id, n]) => ({ id, n })));
    if (wreck) {
      g.wrecks.hauled(site.id);
      g.events.wreckHauled(site.id);
    }
    if (s.data.daily.active) s.data.daily.perfects += perfects;
    else s.data.salvaged[site.id] = s.seaNow();
    // tiers (loop pass Phase 2): count every find by tier; the best one drives the reveal
    for (const l of loot) s.data.tiers[tierOf(l.id)] += l.n;
    const best = bestTier(loot.map((l) => l.id));
    s.data.hauls++;
    s.data.trip.hauls++;
    s.data.loop.perfects += perfects;
    g.jobEvent({ kind: 'haul', tripHauls: s.data.trip.hauls, perfects, best });
    if (first) s.data.firstHauls.push(site.id);
    if (first && site.fragment && !s.data.fragments.includes(site.fragment)) {
      // a page of the Redfinch Line comes up with the haul
      s.data.fragments.push(site.fragment);
      const frag = FRAGMENT_MAP[site.fragment];
      const m = TREASURE_MAP_MAP[frag.mapId];
      if (m.fragments.every((f) => s.data.fragments.includes(f))) s.data.activeMap = m.id;
      setTimeout(() => g.ui.revealFragment(frag.id, m.fragments.every((f) => s.data.fragments.includes(f))), 600);
    }
    s.commit();
    g.ui.holdCards(SWING_MS + 150); // see it come aboard before any card (a milestone's, then the haul's own) covers it
    g.checkMilestones();
    // feedback: the haul breaks the surface (loop pass Phase 1: hit-stop, kick, debris, haptics scale with the haul)
    const worth = holdValue(s.data.cargo) - before;
    const big = worth >= 60 || perfects >= 2 || (first && !!site.first) || best === 'rare' || best === 'legendary';
    const p = new THREE.Vector3(g.boat.x, 0.5, g.boat.z);
    g.foam.emit(p, big ? 46 : 32, '#ffffff', 3, 5, 1.2, 8, 1);
    g.flip.burst('splash', p.clone().setY(1.2), big ? 5.5 : 4.5);
    g.sparkle.emit(p.clone().setY(1.5), big ? 44 : 28, SUN_GOLD, 3, 4, 1.2, 5, 0.6);
    g.dirt.emit(p.clone().setY(1.0), big ? 22 : 12, '#6b4a33', 2.4, 4, 1.1, 7, 0.35); // rust flakes and weed off the lift
    audio.haulUp(big);
    g.haptic(big ? [40, 30, 90] : 45);
    if (big) {
      g.hitStop(110);
      g.kick(0.22);
    } else g.kick(0.08);
    audio.chestOpen();
    pack.sting('salvage', 0.7);
    if (hits >= 2) g.crewCheer(1200);
    if (s.hasRole('salvager')) setTimeout(() => pack.say(first && site.first ? 'bram_story' : 'bram_salvage', first && site.first ? 1e9 : 120), 1800);
    setTimeout(() => g.crewBark('haul', { first: !!(first && site.first) }, { prefer: 'salvager', cool: 45 }), 2400);
    this.hookAnim = 1;
    const grade = perfects >= 3 ? 'PERFECT HAUL!' : hits === 3 ? 'Clean haul!' : hits === 2 ? 'Good haul' : hits === 1 ? 'Scraped something up' : 'Barely held on';
    if (perfects) g.ui.stamp(perfects >= 3 ? 'PERFECT HAUL!' : `+${perfectBonus(perfects)} BONUS`, `${perfects} perfect pull${perfects > 1 ? 's' : ''}`);
    if (best === 'legendary') {
      g.hitStop(220);
      g.kick(0.35);
      g.haptic([60, 40, 60, 40, 140]);
    }
    if (loot.length) g.ui.revealChest(site.name, loot, `${grade}${overflow ? ` · ${overflow} items didn’t fit in the hold` : ''}`, best);
    else g.ui.toast(`${grade} Nothing worth keeping.`);
  }

  // ── the vehicles (loop pass Phase 4) ──
  /** A wreck beside the Wave Runner (any drifting wreck, including the sinking ones). */
  runnerSite(): SalvageSiteDef | null {
    const v = this.g.vehicles;
    if (v.active !== 'runner' || v.thrown > 0) return null;
    return this.g.wrecks.sites.find((s) => Math.hypot(s.x - v.rx, s.z - v.rz) < s.r + 4) ?? null;
  }
  /** The runner grabs what it can carry from a wreck: one quick pull, its best finds as loads. */
  runnerHaul() {
    const g = this.g, v = g.vehicles;
    const site = this.runnerSite();
    if (!site || v.room() <= 0 || g.boat.busy) return;
    g.boat.busy = true;
    g.ui.openWinch({ title: site.name, sub: 'One pull from the runner: grab the best and go.', window: 0.3, speed: 0.9, pulls: 1 }).then((hits) => {
      g.boat.busy = false;
      if (hits < 0) return;
      const rolls = 1 + hits * 2 + (g.ui.lastPerfects ? 1 : 0);
      const got: { id: string; n: number }[] = [];
      for (let i = 0; i < rolls; i++) {
        const r = roll(Math.random, site.loot);
        got.push({ id: r.id, n: r.n[0] });
      }
      got.sort((a, b) => item(b.id).value * b.n - item(a.id).value * a.n);
      const loads = got.slice(0, v.room());
      for (const l of loads) {
        v.take(l);
        g.store.discover(l.id, site.name, l.n);
      }
      g.wrecks.hauled(site.id);
      g.events.wreckHauled(site.id);
      g.store.data.hauls++;
      g.store.data.trip.hauls++;
      audio.haulUp(false);
      g.haptic([30, 30, 60]);
      g.ui.revealChest(site.name, loads, `On the runner · ${v.carried.length}/${v.runner.cargo} loads · RETURN to the boat to unload`, bestTier(loads.map((l) => l.id)));
      g.store.commit();
    });
  }
  /** A wreck lifted by the balloon's winch comes down on deck: a clean three-pull haul, a heavy-lift bonus roll. */
  haulLifted(site: SalvageSiteDef, tier: string) {
    void tier;
    this.finish({ ...site, rolls: site.rolls + 1 }, 3, 1);
    this.g.ui.stamp('LANDED ON DECK', 'The winch did what the crane couldn’t', SUN_GOLD);
  }

  /** A floating supply cache was hooked aboard. */
  openCache(region: RegionId, bonus = 0) {
    const g = this.g;
    const s = g.store;
    const pool = CACHE_POOL[region] ?? CACHE_POOL.shallows;
    const n = 1 + Math.floor(Math.random() * 2) + (s.hasRole('salvager') ? 1 : 0) + bonus;
    const out: string[] = [];
    for (let i = 0; i < n; i++) {
      const r = roll(Math.random, pool);
      const k = r.n[0] + Math.floor(Math.random() * (r.n[1] - r.n[0] + 1));
      if (r.id === 'fuel_can' && s.data.fuel < s.stats.fuelCap - 5) {
        s.data.fuel = Math.min(s.stats.fuelCap, s.data.fuel + 20 * k);
        out.push(`+${20 * k} fuel`);
        continue;
      }
      const fit = g.gain(r.id, k, 'a drifting cache', { reveal: 'none' });
      if (fit) out.push(`+${fit} ${item(r.id).name}`);
    }
    audio.pickup();
    audio.splash();
    g.haptic(25);
    g.sparkle.emit(new THREE.Vector3(g.boat.x, 1.4, g.boat.z), 24, '#bff7e6', 2, 3, 1, 3, 0.5);
    g.ui.toast(`Drifting cache: ${out.join(', ') || 'empty, sadly'}`, { icon: 'fuel_can', color: '#4f9a95', life: 3 });
    s.commit();
    g.checkMilestones();
  }

  update(dt: number) {
    this.riseCatch(dt);
    if (this.hookAnim > 0) {
      this.hookAnim = Math.max(0, this.hookAnim - dt * 0.7);
      const c = this.g.ship.crane;
      if (c) c.rotation.y = -Math.PI / 2 + Math.sin(this.hookAnim * Math.PI) * 0.6;
    }
  }
}
