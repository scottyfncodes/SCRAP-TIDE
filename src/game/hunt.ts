// Captain Sunday, on the way home. (Who he is and when he comes: data/hunt.ts. His ship: world/hearse.ts.)
//
// omen    a church bell, and no church. The music goes, the haze comes in, and there is a lamp out there.
// reveal  over your stern, for as long as it takes him to say good evening.
// run     a chase in beats: he sits astern with his lamp on your back, surges up beside you, crosses ahead, leans on you.
//         A red line on the water is his gun. It follows you, then it locks, then the iron comes: turn, and it goes by.
//         If it bites you are on his chain: turn hard and it parts.
// last    he doesn't cross the harbour lamp. The first time he puts an iron in your transom before he goes,
// parley  and comes alongside to say why. (Any other time he just goes; or he has you, and takes the name off your stern.)
// away    back into the haze, with the bell.
//
// Everything he does is timed from where the two boats are, so it is the same chase under a flour-sack sail and under twin
// diesels. He slows you down and frightens you. He never sinks you.
import * as THREE from 'three';
import type { Game } from './game';
import { SundayBest, HEARSE, SUNDAY_FILE, ironGeo } from '../world/hearse';
import { loadModelFiles, RAIDER_FILE } from '../world/assets';
import { heroize } from '../world/hero';
import { toonMat, vcMat } from '../world/materials';
import { heightAt } from '../world/terrain';
import { angleDiff, clamp } from '../core/noise';
import { HUNT, beatAt, bite, dodged, huntDue, offLine, sundayCard, type Beat } from '../data/hunt';
import { item, SUN_GOLD } from '../data/items';
import { bestOfHold } from './trip';
import { audio } from '../audio/audio';
import { pack, VOICE_LINES, type VoiceId } from '../audio/pack';
import { SPEAKERS, readTime } from './narration';
import { offHull, solids, talkerOf, type Talker } from './talk';

const RED = '#ff5a3c';
type State = 'omen' | 'reveal' | 'run' | 'last' | 'parley' | 'away';
type Phase = 'come' | 'aim' | 'lock' | 'fly' | 'wide' | 'lean' | 'after';
const LINKS = 34, SEGS = 22;
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);

/** His line on the water: dashes on the left half, solid on the right; soft at both edges, hot down the middle. */
function lineTex() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 32;
  const x = c.getContext('2d')!;
  for (const [x0, h] of [[0, 19], [32, 32]]) {
    const g = x.createLinearGradient(x0, 0, x0 + 32, 0);
    for (const [at, col] of [[0, '255,30,10,0'], [0.3, '255,36,14,.75'], [0.42, '255,60,30,1'], [0.5, '255,214,190,1'], [0.58, '255,60,30,1'], [0.7, '255,36,14,.75'], [1, '255,30,10,0']] as const) g.addColorStop(at, `rgba(${col})`);
    x.fillStyle = g;
    x.fillRect(x0, 0, 32, h);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  return t;
}

export class Hunt {
  state: State | null = null;
  first = false;
  /** where the camera leans while he is about: 1 = to port, and how far back it stands (game.ts updateCamera) */
  lean = 0;
  back = 0;
  /** harpoons he has left in him */
  hp: number = HUNT.hp;
  ship: SundayBest | null = null;
  x = 0;
  z = 0;
  heading = 0;
  private vx = 0;
  private vz = 0;
  private t = 0;
  private haze = 0;
  private hush = 1;
  private nextToll = 0;
  private clock = 0;
  private poll = 0;
  private n = 0;
  private beat: Beat = 'astern';
  private phase: Phase = 'come';
  private pt = 0;
  private side: 1 | -1 = 1;
  private teeth = 0;
  private cross = 0;
  private trail: { x: number; z: number }[] = [];
  private lockAt = 0;
  /** the gun, and where the line on the water starts (it stays where it was laid) */
  private from = new THREE.Vector3();
  private laid = new THREE.Vector3();
  private to = new THREE.Vector3();
  private hit = false;
  private stuck = false;
  private on_: { t: number; from: number; turned: number; last: number } | null = null;
  private held = 0;
  private said = new Set<string>();
  private kit: { line: THREE.Mesh; mat: THREE.MeshBasicMaterial; iron: THREE.Mesh; chain: THREE.InstancedMesh } | null = null;
  private loading = false;
  private face: Talker | undefined;
  private revealFrom = new THREE.Vector3();

  constructor(private g: Game) {}

  /** He is about: nothing else at sea has any business with you. */
  get on() {
    return this.state !== null && this.state !== 'away';
  }
  /** This is no time to go ashore. */
  get busy() {
    return this.on && this.state !== 'omen';
  }
  /** He is finishing what he came for: not even the dock. */
  get last() {
    return this.state === 'last' || this.state === 'parley';
  }
  /** You are on his chain (0..1: how much of your way it takes off). */
  get drag() {
    return this.state === 'last' ? (this.stuck ? 0.88 : 0.45) : this.on_ ? 0.55 : 0;
  }
  /** Somebody to look at over your shoulder. */
  threat(max: number) {
    return this.ship && this.on && this.state !== 'omen' && this.off() < max ? this : null;
  }
  private off() {
    return Math.hypot(this.x - this.g.boat.x, this.z - this.g.boat.z);
  }

  // ───────── coming ─────────
  private due() {
    const g = this.g, d = g.store.data, b = g.boat, tip = g.env.pierTip;
    const sq = g.tripClock() ? Math.max(0, g.tripLen - d.trip.t) : null;
    return huntDue(d.sunday, {
      quest: d.quest, voyageHome: d.quest === 'return_harbor', trips: d.stats.trips, daily: !!d.daily.active, laden: d.cargo.length > 0,
      home: Math.hypot(b.x - tip.x, b.z - tip.z), off: Math.abs(angleDiff(b.heading, Math.atan2(tip.x - b.x, tip.z - b.z))),
      speed: b.speed, quiet: g.mode === 'sail' && b.speed > 1 && g.quietSea(), squall: sq,
    });
  }

  /** Start one now (`first`: as if you had never met). Also the `?event=sunday` preview. */
  start(first = this.g.store.data.sunday.n === 0) {
    this.clear();
    this.first = first;
    this.state = 'omen';
    this.t = 0;
    this.clock = 0;
    this.nextToll = 0.6;
    this.hp = HUNT.hp;
    this.n = 0;
    this.held = 0;
    this.said.clear();
    this.load();
    const g = this.g;
    if (g.mode === 'foot') this.radio('wren_bell', 3.4, 'A church bell. There is no church out here. Get back to your boat.');
    else this.radio('wren_bell_sea', 2.2, 'A church bell. There is no church out here. Run for the harbour lamp.');
  }
  private load() {
    if (this.loading) return;
    this.loading = true;
    loadModelFiles([SUNDAY_FILE, RAIDER_FILE]).then(() => this.ship?.board()).catch(() => {}).finally(() => (this.loading = false));
  }
  /** Wren, if her radio is on; otherwise the same thing in a line of text. */
  private radio(id: VoiceId, delay: number, text: string) {
    if (this.g.narr.on) this.g.narr.say(id, delay);
    else setTimeout(() => this.state && this.g.ui.toast(text, { color: RED, life: 4 }), delay * 1000);
  }
  /** Him, over the loudhailer. */
  private say(id: VoiceId) {
    if (this.said.has(id)) return;
    this.said.add(id);
    const g = this.g;
    g.narr.yield(2);
    pack.hush();
    const show = (secs: number) => {
      const life = secs > 0 ? secs + 0.6 : readTime(VOICE_LINES[id]);
      g.narr.yield(life + 0.3);
      g.ui.caption(SPEAKERS.sunday, VOICE_LINES[id], life);
    };
    let done = false;
    const once = (s: number) => done || ((done = true), show(s));
    pack.speak(id).then(once, () => once(0));
    setTimeout(() => once(0), 1200);
  }

  /** half your width, outriggers and all (m) */
  half = 1.5;
  private launch() {
    const box = new THREE.Box3(), at = this.g.shipRoot.matrixWorld.clone().invert();
    this.g.ship.group.traverseVisible((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || (m as THREE.SkinnedMesh).isSkinnedMesh) return;
      m.geometry.boundingBox ?? m.geometry.computeBoundingBox();
      box.union(m.geometry.boundingBox!.clone().applyMatrix4(m.matrixWorld).applyMatrix4(at));
    });
    this.half = clamp(Math.max(box.max.x, -box.min.x), this.g.ship.beam, 7);
    const d = this.g.store.data.sunday;
    this.ship = new SundayBest(d.name, () => this.toll());
    heroize(this.ship.obj);
    this.g.scene.add(this.ship.obj);
    const mat = new THREE.MeshBasicMaterial({ map: lineTex(), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false });
    const line = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 1, SEGS), mat);
    line.renderOrder = 3;
    const iron = new THREE.Mesh(ironGeo(), vcMat());
    const chain = new THREE.InstancedMesh(new THREE.TorusGeometry(0.13, 0.045, 5, 8).scale(0.75, 1.35, 1), toonMat('#6f6a63'), LINKS);
    for (const o of [line, iron, chain]) {
      o.frustumCulled = false;
      o.visible = false;
      this.g.scene.add(o);
    }
    this.kit = { line, mat, iron, chain };
  }

  /** Can he float there? */
  private open(x: number, z: number, room = 4) {
    return heightAt(x, z) < -1.6 && this.g.drowned.hazards.clearance(x, z, room + 2) > room && !this.g.env.boatRects.some((r) => x > r.x0 - 3 && x < r.x1 + 3 && z > r.z0 - 3 && z < r.z1 + 3);
  }
  private clearWay(x0: number, z0: number, x1: number, z1: number) {
    for (let i = 0; i <= 8; i++) if (!this.open(x0 + ((x1 - x0) * i) / 8, z0 + ((z1 - z0) * i) / 8, 3)) return false;
    return true;
  }
  /** Open water `d` m off, as near dead astern as there is any. */
  private astern(d: number, yaw: number) {
    const b = this.g.boat;
    for (let i = 0; i < 26; i++) {
      const a = yaw + Math.PI + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.22, x = b.x + Math.sin(a) * d, z = b.z + Math.cos(a) * d;
      if (this.open(x, z) && this.clearWay(x, z, b.x + Math.sin(a) * 10, b.z + Math.cos(a) * 10)) return { x, z };
    }
    return null;
  }
  private put(x: number, z: number, heading: number) {
    this.x = x;
    this.z = z;
    this.heading = heading;
    this.vx = this.vz = 0;
  }

  // ───────── each frame ─────────
  update(dt: number) {
    const g = this.g, b = g.boat;
    const eased = (a: number, to: number, r: number) => a + (to - a) * (1 - Math.exp(-dt * r));
    const thick = this.state === null || this.state === 'away' ? 0 : this.state === 'omen' ? 0.85 : 1;
    this.haze = eased(this.haze, thick, this.state === 'omen' ? 0.22 : this.state === 'away' ? (this.t < 7 ? 0.06 : 0.35) : 0.9);
    if (thick === 0 && this.haze < 0.004) this.haze = 0;
    g.atmo.haze = this.haze;
    const calm = g.store.data.settings.calm;
    const run = this.state === 'run' || this.state === 'last';
    this.back = eased(this.back, run ? 1 : 0, 1.6);
    this.lean = eased(this.lean, run && !g.vehicles.active && (this.beat !== 'astern' || this.phase === 'after') ? this.side : 0, calm ? 0.7 : 1.3);
    if (!this.state) {
      if ((this.poll -= dt) > 0) return;
      this.poll = 1;
      const due = !b.docked && !g.ui.modalOpen ? this.due() : null;
      if (due) this.start(due === 'first');
      return;
    }
    // the sea has better things to do than wait for a menu; he hasn't
    const still = g.ui.panelOpen || (g.ui.modalOpen && this.state !== 'parley');
    if (!still) {
      this.t += dt;
      this.clock += dt;
    }
    if (b.docked && this.state !== 'away') return this.leave('away');
    if (this.state === 'omen') this.omen(dt, still);
    if (!this.ship) return;
    if (this.state === 'reveal') this.reveal();
    else if (run) {
      if (g.mode === 'foot') return this.leave('away');
      if (!still && !b.busy) this.play(dt);
    } else if (this.state === 'parley') this.parley();
    else if (this.state === 'away' && (this.off() > 210 || this.t > 16)) return this.clear();
    if (this.ship) this.sail(dt);
  }

  private toll() {
    const far = this.off();
    audio.toll(this.state === 'omen' ? 0.55 : clamp(1.1 - far / 170, 0.12, 0.9) * 0.7);
  }

  private omen(dt: number, still: boolean) {
    const g = this.g, b = g.boat;
    if (this.hush === 1) audio.musicTo((this.hush = 0.1), 2.5);
    if (still) return;
    // (until he is there to ring it)
    if (!this.ship && (this.nextToll -= dt) <= 0) {
      this.nextToll = 4.6;
      audio.toll(0.42);
    }
    const p = g.mode === 'foot' ? g.foot : b;
    if (!this.ship && this.t > 7) {
      // a lamp, out past the boat
      const out = g.mode === 'foot' ? Math.atan2(b.x - p.x, b.z - p.z) + Math.PI : b.heading, spot = this.astern(104, out) ?? this.astern(76, out);
      if (spot) {
        this.launch();
        this.put(spot.x, spot.z, Math.atan2(b.x - spot.x, b.z - spot.z) + 0.5);
      }
    }
    if (g.mode === 'foot') return void (this.clock = 0); // he can wait
    const under = !b.anchored && b.speed > 2;
    if ((this.clock > (this.first ? 5.5 : 4) && under) || this.clock > 40) {
      const spot = this.astern(62, b.heading) ?? this.astern(44, b.heading);
      if (!spot) return void (this.clock > 60 && this.leave('away'));
      if (!this.ship) this.launch();
      this.put(spot.x, spot.z, Math.atan2(b.x - spot.x, b.z - spot.z));
      this.trail = [];
      this.state = 'reveal';
      this.t = 0;
      const a = Math.atan2(b.x - spot.x, b.z - spot.z);
      this.revealFrom.set(Math.sin(a), 0, Math.cos(a));
      g.ui.setTalking(true);
      g.shot((cam) => this.shoot(cam));
      audio.toll(0.9);
      audio.raiderHorn();
      this.say(this.first ? 'sunday_evening' : 'sunday_again');
    }
  }

  /** Low over your stern: you, and what is coming up behind you. */
  private shoot(cam: THREE.PerspectiveCamera) {
    const g = this.g, b = g.boat, a = this.revealFrom, k = Math.min(1, this.t / 3.6), L = g.ship.length;
    const back = L * 0.75 + 4.2 - k * 0.8, off = this.half + 0.9 + k * 0.5;
    cam.position.set(b.x + a.x * back + a.z * off, 0, b.z + a.z * back - a.x * off);
    cam.position.y = Math.max(g.ocean.sample(cam.position.x, cam.position.z, g.renderT).y + 0.9, 2.5 + L * 0.08);
    cam.fov = 40 - k * 5;
    cam.updateProjectionMatrix();
    cam.lookAt(b.x + (this.x - b.x) * 0.6, 2.9, b.z + (this.z - b.z) * 0.6);
  }

  private reveal() {
    if (this.t < 3.6) return;
    const g = this.g, d = g.store.data;
    g.shot(null);
    g.ui.setTalking(false);
    this.state = 'run';
    this.t = this.clock = 0;
    this.go(0);
    this.hush = 1;
    audio.musicTo(1, 1);
    pack.hunted = true;
    if (!this.first) this.count(); // (a first meeting counts once he has had his say: a reload in the middle must not lose it)
    g.store.commit();
    g.ui.stamp('CAPTAIN SUNDAY', 'Run for the harbour lamp', RED);
    g.haptic([80, 40, 80]);
    if (this.first) this.radio('wren_sunday', 1.2, 'Keep moving. When the red line locks, turn. He won’t cross the harbour lamp.');
  }

  private count() {
    const d = this.g.store.data;
    d.sunday.n++;
    d.sunday.trip = d.stats.trips;
  }

  // ───────── the chase ─────────
  private go(n: number) {
    const b = this.g.boat;
    this.n = n;
    this.beat = beatAt(n, this.first);
    // the other side from last time, if there is water there
    const s = (n ? -this.side : Math.sin(angleDiff(b.heading, Math.atan2(this.x - b.x, this.z - b.z))) >= 0 ? 1 : -1) as 1 | -1;
    const room = (k: number) => [0, 14, 28].every((f) => this.open(...this.at(f, k * (this.half + 7)), 2.6));
    this.side = room(s) || !room(-s) ? s : (-s as 1 | -1);
    if (this.beat !== 'astern' && !room(this.side)) this.beat = 'astern';
    this.step('come');
  }
  private step(p: Phase) {
    this.phase = p;
    this.pt = 0;
    this.teeth = 0;
  }
  /** A point `f` m ahead of you and `l` m to port. */
  private at(f: number, l: number): [number, number] {
    const b = this.g.boat, s = Math.sin(b.heading), c = Math.cos(b.heading);
    return [b.x + s * f + c * l, b.z + c * f - s * l];
  }
  /** Where he wants to be. */
  private station(): [number, number] {
    const beam = this.half, near = beam + 5.6;
    if (this.state === 'parley') return this.at(-0.5, this.side * (beam + 10.5));
    if (this.state === 'last') return this.at(2, this.side * near);
    // across your bow, from one side to the other, with his gun on you all the way
    if (this.beat === 'ahead') return this.at(16, this.side * (near - (this.phase === 'come' ? 0 : clamp(this.cross / 3.6, 0, 1) * 2 * near)));
    if (this.beat === 'ram') return this.at(3.5, this.side * (this.phase === 'wide' ? near + 4 : this.phase === 'lean' ? beam + 1.5 : near + 0.5));
    if (this.beat === 'abreast') return this.at(5, this.side * near);
    // astern: where you have been is always water
    const back = 20 + this.g.ship.length * 0.5;
    let run = 0, p = this.trail[this.trail.length - 1];
    if (!p) return this.at(-back, 0);
    for (let i = this.trail.length - 1; i > 0 && run < back; i--) {
      const a = this.trail[i], c = this.trail[i - 1];
      run += Math.hypot(a.x - c.x, a.z - c.z);
      p = c;
    }
    return [p.x, p.z];
  }

  private play(dt: number) {
    this.cross = this.beat === 'ahead' && this.phase !== 'come' ? this.cross + dt : 0;
    const g = this.g, b = g.boat, tip = g.env.pierTip;
    this.pt += dt;
    if (this.on_) this.chained(dt);
    if (this.state !== 'run') return this.lastIron();
    const home = Math.hypot(b.x - tip.x, b.z - tip.z);
    const free = this.phase !== 'fly' && this.phase !== 'lock' && !this.on_;
    if (free && (home < (this.first && this.n < HUNT.least ? HUNT.brink : HUNT.lamp) || this.t > HUNT.time)) return this.lamp();
    if (this.off() > 95 && this.t > 12 && !this.on_) return this.leave('away', true);
    if (g.vehicles.active) return;
    const [sx, sz] = this.station(), there = Math.hypot(sx - this.x, sz - this.z);
    switch (this.phase) {
      case 'come':
        if ((there < 6 || this.pt > 5) && this.pt > 0.9) {
          if (this.beat === 'abreast' && this.n <= 2) this.say(this.first ? 'sunday_pass' : 'sunday_come');
          if (this.beat === 'ram') {
            this.lockAt = b.heading;
            audio.raiderHorn();
            this.step('wide');
          } else if (this.pt > (this.beat === 'abreast' ? 2.6 : 1.2)) {
            this.lockAt = b.heading;
            this.step('aim');
          }
        }
        break;
      case 'aim': {
        // the line finds you
        const all = HUNT.aim * (g.store.hasRole('defender') ? HUNT.slow : 1);
        if (this.pt * 7 > this.teeth) {
          this.teeth++;
          audio.ratchet();
        }
        this.lay();
        if (this.pt > all) {
          this.lockAt = b.heading;
          audio.ratchet(true);
          g.haptic([20, 30, 40]);
          if (!this.said.has('turn')) {
            this.said.add('turn');
            g.ui.stamp('TURN!', 'The red line is his gun', RED);
          }
          this.step('lock');
        }
        break;
      }
      case 'lock':
        if (this.pt > HUNT.lock) {
          this.ship!.muzzle(this.from);
          const miss = this.missBy();
          this.hit = !dodged(angleDiff(this.lockAt, b.heading), miss, g.ship.beam);
          if (!this.hit && miss < g.ship.beam + 1.6) this.wide();
          pack.layer('harpoonFire', 0.8);
          audio.harpoon();
          this.ship!.gunner?.act('Attack');
          this.step('fly');
        }
        break;
      case 'fly':
        if (this.pt > HUNT.fly) {
          this.land();
          this.step('after');
        }
        break;
      case 'wide':
        if (this.pt > 1.15) this.step('lean');
        break;
      case 'lean':
        if (this.pt > 0.25 && this.gap() < 0.9) {
          this.bump(Math.abs(angleDiff(this.lockAt, b.heading)) > 0.35);
          this.step('after');
        } else if (this.pt > 2.2) {
          g.ui.toast('He leans on you, and you aren’t there.', { color: SUN_GOLD, life: 2 });
          this.step('after');
        }
        break;
      case 'after':
        if (!this.on_ && this.pt > 1.5) this.go(this.n + 1);
    }
  }

  /** Water between the two hulls (m). */
  private gap() {
    const b = this.g.boat, h = { x: b.x, z: b.z, heading: b.heading, length: this.g.ship.length, beam: this.half * 2 };
    const s = Math.sin(this.heading), c = Math.cos(this.heading);
    return Math.min(...[-5, 0, 5].map((k) => offHull(this.x + s * k, this.z + c * k, h))) - HEARSE.beam / 2;
  }

  private bump(ready: boolean) {
    const g = this.g, b = g.boat, soft = ready ? 0.45 : 1, away = -this.side;
    const [x, z] = this.at(1, this.side * this.half);
    g.flip.burst('sparks', v1.set(x, 1.1, z), 3.4);
    audio.hullHit(0.7 * soft);
    g.kick(0.36 * soft);
    g.haptic([70, 30, 90]);
    b.heading += away * 0.16 * soft;
    this.hurt(HUNT.damage.ram * soft, ready ? 'A scrape' : 'He leaned on her!');
    this.ship?.sunday?.act('Interact'); // (he lifts his hat)
  }

  /** Lay the line: from the gun, through where you are going to be. */
  private lay() {
    const b = this.g.boat, lead = HUNT.lock + HUNT.fly;
    this.ship!.muzzle(this.from);
    v1.set(b.x + Math.sin(b.heading) * b.speed * lead, 0, b.z + Math.cos(b.heading) * b.speed * lead);
    // it swings on to you rather than starting there
    const k = clamp(this.pt / 0.9, 0, 1), wob = (1 - k) * 0.5 * this.side;
    const dx = v1.x - this.from.x, dz = v1.z - this.from.z, d = Math.hypot(dx, dz) || 1, a = Math.atan2(dx, dz) + wob, far = d + 13;
    this.to.set(this.from.x + Math.sin(a) * far, 0, this.from.z + Math.cos(a) * far);
    this.laid.copy(this.from);
  }
  private missBy() {
    const b = this.g.boat;
    return offLine(b.x + Math.sin(b.heading) * b.speed * HUNT.fly, b.z + Math.cos(b.heading) * b.speed * HUNT.fly, this.laid.x, this.laid.z, this.to.x, this.to.z);
  }
  /** Turned out from under it, but only just: the iron goes by the side you turned away from. */
  private wide() {
    const b = this.g.boat, dx = this.to.x - this.from.x, dz = this.to.z - this.from.z, d = Math.hypot(dx, dz) || 1;
    const at = (b.x - this.from.x) * dz - (b.z - this.from.z) * dx > 0 ? -1 : 1, by = this.half + 1.7;
    this.to.x += (dz / d) * at * by;
    this.to.z -= (dx / d) * at * by;
  }

  private land() {
    const g = this.g, b = g.boat;
    if (this.hit) {
      const [x, z] = this.at(-g.ship.length * 0.36, (this.beat === 'astern' ? 0 : this.side) * this.half * 0.8);
      g.flip.burst('sparks', v1.set(x, 1.2, z), 2.6);
      pack.layer('harpoonHit', 0.9);
      g.hitStop(90);
      g.kick(0.3);
      g.haptic([60, 30, 120]);
      this.hurt(HUNT.damage.iron, 'Harpooned!');
      this.on_ = { t: 0, from: b.heading, turned: 0, last: b.heading };
      g.ui.stamp('HOOKED!', 'Turn hard. The chain won’t take it', RED);
      this.say('sunday_still');
      return;
    }
    const w = g.ocean.sample(this.to.x, this.to.z, g.renderT);
    g.flip.burst('splash', v1.set(this.to.x, w.y + 1.1, this.to.z), 3.6);
    g.foam.emit(v1.setY(w.y + 0.3), 20, '#ffffff', 2.5, 4, 1, 8, 0.6);
    audio.splash(true);
    g.kick(0.1);
    g.haptic(25);
    if (!this.said.has('near')) g.ui.toast('It goes by close enough to hear.', { color: SUN_GOLD, life: 2 });
    this.said.add('near');
  }

  private hurt(n: number, msg: string) {
    const g = this.g, m = bite(n, g.store.data.hull, g.store.stats.hullMax, this.first);
    if (m > 0.5) g.damage(m, msg);
  }

  /** On the chain: how far you have come round since it bit. */
  private chained(dt: number) {
    const g = this.g, b = g.boat, c = this.on_!;
    c.t += dt;
    c.turned += angleDiff(c.last, b.heading);
    c.last = b.heading;
    if (Math.random() < dt * 5) g.flip.burst('sparks', v1.copy(this.hookAt(v2)), 0.8);
    if (Math.abs(c.turned) > HUNT.part) {
      this.on_ = null;
      audio.clunk();
      audio.hullHit(0.25);
      g.flip.burst('sparks', this.hookAt(v1), 2.4);
      g.kick(0.16);
      g.haptic([30, 20, 60]);
      g.ui.stamp('IT PARTED!', '', SUN_GOLD);
      this.step('after');
    } else if (c.t > HUNT.hold) {
      this.on_ = null;
      this.held++;
      this.hurt(HUNT.damage.hold, 'He tore it out');
      this.step('after');
      if (!this.first && this.held >= HUNT.has) this.caught();
    }
  }
  /** Where his iron is in you (world). */
  private hookAt(out: THREE.Vector3) {
    const [x, z] = this.at(-this.g.ship.length * 0.42, (this.state === 'last' || this.beat !== 'astern' ? this.side : 0) * this.half * 0.7);
    return out.set(x, this.g.ocean.sample(x, z, this.g.renderT).y + 0.75, z);
  }

  // ───────── your turn ─────────
  /** In harpoon reach, and alongside or ahead of you (you can't shoot over your own stern). */
  inReach() {
    if (this.state !== 'run' || !this.ship || !this.g.store.stats.harpoon || this.beat === 'astern') return null;
    const b = this.g.boat, ahead = (this.x - b.x) * Math.sin(b.heading) + (this.z - b.z) * Math.cos(b.heading);
    return ahead > -5 && this.off() < Math.max(30, this.g.store.stats.harpoon * 1.4) ? this : null;
  }
  harpooned(grade: 'perfect' | 'hit') {
    const g = this.g, s = this.ship;
    if (!s || this.state !== 'run') return;
    this.hp = Math.max(0, this.hp - (grade === 'perfect' ? 2 : 1));
    const at = this.hp > 0 ? s.obj.localToWorld(new THREE.Vector3(this.side * -1.2, 1.6, 1.5)) : s.at(HEARSE.lamp, new THREE.Vector3());
    g.flip.burst('sparks', at, 3.6);
    setTimeout(() => pack.layer('harpoonHit', 0.8), 160);
    g.hitStop(grade === 'perfect' ? 120 : 70);
    g.kick(0.2);
    s.sunday?.act('Hurt');
    if (this.phase === 'aim' || this.phase === 'lock') this.step('after'); // it spoils his gunner's aim
    if (this.hp > 0) return g.ui.stamp(grade === 'perfect' ? 'PERFECT!' : 'HARPOONED!', this.hp === 1 ? 'His lamp is all he has left' : 'He didn’t like that', SUN_GOLD);
    s.lit = 0;
    audio.hullHit(0.8);
    g.store.data.raidersRepelled++;
    this.say('sunday_lamp');
    if (this.first) return this.lamp();
    const d = g.store.data.sunday, had = d.name;
    d.last = 'beaten';
    if (had && d.bare) {
      g.store.data.shipName = had;
      d.bare = false;
      g.rebuildShip();
    }
    d.name = null;
    g.store.commit();
    g.ui.stamp('HIS LAMP IS OUT', had ? `The ${had} has her name back` : 'He is running from you', SUN_GOLD);
    g.wrecks.spawnAt(this.x, this.z, 'rare', { sinkIn: 90, name: 'What Sunday dropped' });
    this.leave('beaten');
  }

  // ───────── the end of it ─────────
  /** The harbour lamp, or he has had enough. */
  private lamp() {
    const g = this.g;
    if (!this.first) return this.leave('away', true);
    this.state = 'last';
    this.on_ = null;
    this.stuck = false;
    const room = (k: number) => this.open(...this.at(2, k * (this.half + 6)), 2.4);
    if (!room(this.side) && room(-this.side)) this.side = -this.side as 1 | -1;
    this.beat = 'abreast';
    this.step('come');
  }
  /** One for the road: it hits whatever you do, and it stays there. */
  private lastIron() {
    const g = this.g, b = g.boat, [sx, sz] = this.station();
    if (!this.stuck && ((Math.hypot(sx - this.x, sz - this.z) < 5 && this.pt > 1) || this.pt > 4)) {
      this.stuck = true;
      this.pt = 0;
      this.ship!.muzzle(this.from);
      this.hookAt(this.to);
      this.hit = true;
      pack.layer('harpoonFire', 0.8);
      this.phase = 'fly';
      this.say('sunday_gift');
    } else if (this.stuck && this.phase === 'fly' && this.pt > HUNT.fly) {
      g.flip.burst('sparks', this.hookAt(v1), 3.4);
      pack.layer('harpoonHit', 1);
      audio.clunk();
      g.hitStop(110);
      g.kick(0.3);
      g.haptic([60, 30, 120]);
      g.store.data.sunday.iron = true;
      g.store.commit();
      g.rebuildShip();
      this.phase = 'after';
      this.pt = 0;
    } else if (this.stuck && this.phase === 'after' && this.pt > 1.5) {
      this.state = 'parley';
      this.t = 0;
      this.stuck = false;
      b.busy = true;
      pack.hunted = false;
    }
  }

  private parley() {
    const g = this.g, s = this.ship!;
    if (this.stuck || this.t < 2.4 || (g.ui.modalOpen && this.t < 8)) return;
    this.stuck = true;
    const p = s.sunday;
    if (p) {
      const walls = solids(s.obj);
      const b = g.boat;
      this.face = talkerOf(p, {
        span: [3.3, 3.5], drop: 0.35, walls: () => walls,
        arc: { yaw: Math.atan2(b.x - this.x, b.z - this.z), half: 1.1 },
        hull: { x: b.x, z: b.z, heading: b.heading, length: g.ship.length, beam: this.half },
      });
      p.act('Interact');
      g.face(this.face);
      g.ui.holdCards(1500);
    }
    setTimeout(() => this.state === 'parley' && pack.speak('sunday_card'), p ? 500 : 0);
    const c = sundayCard(g.store.data.shipName);
    const done = (line: VoiceId | null) => {
      pack.hush();
      g.face(null);
      g.boat.busy = false;
      if (line) this.say(line);
      this.leave('away');
      this.radio('wren_sunday_home', line ? 6 : 4, 'He turns back at the harbour lamp, as he always does.');
    };
    g.ui.revealChoice(c.kicker, c.title, c.text, [
      { label: 'How do you know Wren?', pick: () => done('sunday_wren') },
      { label: 'Come and get it', pick: () => done('sunday_come') },
      { label: 'Say nothing', pick: () => done(null) },
    ], this.face);
  }

  /** He has you. He is very careful with the screws. */
  private caught() {
    const g = this.g, d = g.store.data, s = d.sunday;
    this.say('sunday_caught');
    s.last = 'caught';
    if (d.shipName && !s.bare) {
      s.name = d.shipName;
      s.bare = true;
      g.rebuildShip();
      g.ui.stamp('HE TOOK HER NAME', `${d.shipName.toUpperCase()} is on his rack now`, RED);
    } else {
      const best = bestOfHold(d.cargo);
      if (best) {
        g.store.removeFrom(d.cargo, best, 1);
        g.ui.stamp('HE TOOK HIS PICK', item(best).name, RED);
      }
    }
    g.store.commit();
    this.leave('caught');
  }

  private leave(how: 'away' | 'caught' | 'beaten', word = false) {
    const g = this.g, d = g.store.data.sunday;
    if (this.state === 'reveal') {
      g.shot(null);
      g.ui.setTalking(false);
    }
    if (this.state !== 'omen') {
      d.last = how;
      if (this.first) this.count();
    }
    if (word) {
      this.say('sunday_lost');
      g.ui.stamp('YOU LOST HIM', 'He won’t cross the harbour lamp', SUN_GOLD);
      g.crewCheer(400);
    }
    g.store.commit();
    this.on_ = null;
    this.state = 'away';
    this.t = 0;
    pack.hunted = false;
    if (this.hush !== 1) audio.musicTo((this.hush = 1), 4);
    // back the way he came: away from you, over open water
    const spot = this.astern(120, Math.atan2(g.boat.x - this.x, g.boat.z - this.z)) ?? this.astern(120, g.boat.heading);
    this.to.set(spot?.x ?? this.x, 0, spot?.z ?? this.z);
    if (!this.ship) this.clear();
  }

  /** Nothing of him left (also: swamped, a new save, a reload). */
  clear() {
    const g = this.g;
    if (this.state === 'reveal') {
      g.shot(null);
      g.ui.setTalking(false);
    }
    if (this.face && g.talk.who === this.face) g.face(null);
    this.face = undefined;
    this.state = null;
    this.on_ = null;
    this.stuck = false;
    this.poll = 4;
    pack.hunted = false;
    if (this.hush !== 1) audio.musicTo((this.hush = 1), 3);
    audio.hearse(0);
    this.ship?.dispose();
    this.ship = null;
    if (this.kit) {
      const { line, mat, iron, chain } = this.kit;
      g.scene.remove(line, iron, chain);
      line.geometry.dispose();
      mat.map?.dispose();
      mat.dispose();
      iron.geometry.dispose();
      chain.geometry.dispose();
      (chain.material as THREE.Material).dispose();
      chain.dispose();
      this.kit = null;
    }
  }

  // ───────── his ship ─────────
  private sail(dt: number) {
    const g = this.g, b = g.boat, s = this.ship!;
    if (dt <= 0) return;
    const last = this.trail[this.trail.length - 1];
    if (!last || Math.hypot(last.x - b.x, last.z - b.z) > 2) this.trail.push({ x: b.x, z: b.z });
    if (this.trail.length > 60) this.trail.shift();
    let tx: number, tz: number, bx = Math.sin(b.heading) * b.speed, bz = Math.cos(b.heading) * b.speed, most = 9;
    if (this.state === 'omen') {
      // lying off, and looking for you with that lamp
      tx = this.x;
      tz = this.z;
      bx = bz = 0;
      const p = g.mode === 'foot' ? g.foot : b;
      this.heading += angleDiff(this.heading, Math.atan2(p.x - this.x, p.z - this.z) + Math.sin(this.t * 0.4) * 0.5) * (1 - Math.exp(-dt * 0.8));
    } else if (this.state === 'reveal') {
      tx = b.x;
      tz = b.z;
      most = this.off() > 26 + g.ship.length * 0.5 ? 11 : 2;
    } else if (this.state === 'away') {
      tx = this.to.x;
      tz = this.to.z;
      bx = bz = 0;
      most = Math.min(15, 5 + this.t * 3);
    } else {
      [tx, tz] = this.station();
      if ((this.state === 'run' || this.state === 'last') && this.beat !== 'astern') {
        // he comes round you, not over you
        const s = Math.sin(b.heading), c = Math.cos(b.heading), rx = this.x - b.x, rz = this.z - b.z, along = rx * s + rz * c, port = (rx * c - rz * s) * this.side;
        if (along < 0 && port < this.half + 5) {
          const k = clamp(-along / 8, 0, 1) * 6, f = clamp(along + 14, -14, 14);
          const [px, pz] = this.at(Math.min(f, 6), this.side * (this.half + 6.5 + k));
          tx = px;
          tz = pz;
        }
      }
      if (Math.hypot(tx - this.x, tz - this.z) > 45) most = 14;
    }
    let wx = (tx - this.x) * 1.1, wz = (tz - this.z) * 1.1;
    const w = Math.hypot(wx, wz);
    if (w > most) {
      wx *= most / w;
      wz *= most / w;
    }
    wx += bx;
    wz += bz;
    const v = Math.hypot(wx, wz), cap = 26;
    if (v > cap) {
      wx *= cap / v;
      wz *= cap / v;
    }
    const e = 1 - Math.exp(-dt * (this.phase === 'lean' ? 4 : 2.2));
    this.vx += (wx - this.vx) * e;
    this.vz += (wz - this.vz) * e;
    const nx = this.x + this.vx * dt, nz = this.z + this.vz * dt, ok = (x: number, z: number) => this.open(x, z, 2) || !this.open(this.x, this.z, 2);
    if (ok(nx, nz)) (this.x = nx), (this.z = nz);
    else if (ok(nx, this.z)) (this.x = nx), (this.vz *= 0.9);
    else if (ok(this.x, nz)) (this.z = nz), (this.vx *= 0.9);
    // two hulls don't go through each other
    const g0 = this.state === 'away' || this.state === 'omen' ? 1 : this.gap();
    if (g0 < 0.35) {
      const dx = this.x - b.x, dz = this.z - b.z, d = Math.hypot(dx, dz) || 1, by = Math.min(0.35 - g0, dt * 9);
      this.x += (dx / d) * by;
      this.z += (dz / d) * by;
    }
    const sp = Math.hypot(this.vx, this.vz);
    if (this.state !== 'omen') {
      const beside = this.state === 'parley' || (this.state !== 'away' && this.state !== 'reveal' && this.beat !== 'astern' && Math.hypot(tx - this.x, tz - this.z) < 14);
      const want = beside ? b.heading + clamp(angleDiff(b.heading, Math.atan2(this.vx, this.vz)), -0.5, 0.5) * clamp(sp / 4, 0, 1) : sp > 1.2 ? Math.atan2(this.vx, this.vz) : this.heading;
      this.heading += clamp(angleDiff(this.heading, want) * (1 - Math.exp(-dt * 3.4)), -2.2 * dt, 2.2 * dt);
    }
    const sea = g.ocean.sample(this.x, this.z, g.renderT), fx = Math.sin(this.heading), fz = Math.cos(this.heading);
    const side = sea.dx * fz - sea.dz * fx, push = clamp((Math.hypot(wx, wz) - sp) / 6, -1, 1);
    s.obj.position.set(this.x, sea.y - 0.05, this.z);
    s.obj.rotation.set(-(sea.dx * fx + sea.dz * fz) * 0.4 - 0.02 - clamp(sp / 16, 0, 1) * 0.05, this.heading, side * 0.45 + Math.sin(this.t * 1.7) * 0.025, 'YXZ');
    s.obj.updateMatrixWorld(true);
    const prey = g.mode === 'foot' ? v1.set(g.foot.x, 2, g.foot.z) : this.state === 'parley' && g.talk.who ? v1.copy(g.talk.at) : v1.set(b.x, 1.5, b.z);
    const revs = this.state === 'omen' ? 0.1 : this.state === 'parley' ? 0.12 : clamp(0.35 + sp / 26 + push * 0.4, 0, 1);
    s.update(dt, side * 0.6, revs, this.state === 'away' ? null : prey.clone(), g.camera.position);
    audio.hearse(clamp(1.15 - Math.hypot(this.x - g.camera.position.x, this.z - g.camera.position.z) / (this.state === 'omen' ? 150 : 95), 0.02, 1) * (this.state === 'away' ? clamp(1 - this.t / 12, 0.02, 1) : 1), revs);
    if (sp > 3) {
      for (const k of [1, -1]) if (Math.random() < dt * sp * 2.2) g.wakeFoam.emit(new THREE.Vector3(this.x + fx * 5.6 + fz * k * 1.7, sea.y + 0.3, this.z + fz * 5.6 - fx * k * 1.7), 1, '#ffffff', 1.4, 3, 0.9, 3, 0.7);
      if (Math.random() < dt * sp * 1.6) g.wakeFoam.emit(new THREE.Vector3(this.x - fx * 7.6, sea.y + 0.25, this.z - fz * 7.6), 2, '#ffffff', 1.5, 3, 1.2, 2, 0.8);
      g.ocean.addWake(this.x - fx * 7, this.z - fz * 7, Math.min(1, sp / 10), dt);
    }
    this.draw();
  }

  /** The line, the iron in the air, and the chain. */
  private draw() {
    const k = this.kit;
    if (!k) return;
    const g = this.g, aiming = this.state === 'run' && (this.phase === 'aim' || this.phase === 'lock') && !g.vehicles.active;
    k.line.visible = aiming;
    if (aiming) {
      const locked = this.phase === 'lock';
      const x0 = this.laid.x, z0 = this.laid.z, dx = this.to.x - x0, dz = this.to.z - z0, d = Math.hypot(dx, dz) || 1;
      const p = k.line.geometry.attributes.position as THREE.BufferAttribute, half = locked ? 0.85 : 0.5;
      for (let i = 0; i <= SEGS; i++) {
        const f = i / SEGS, x = x0 + dx * f, z = z0 + dz * f, y = g.ocean.sample(x, z, g.renderT).y + 0.32;
        for (const s of [0, 1]) p.setXYZ(i * 2 + s, x + (dz / d) * half * (s ? 1 : -1), y, z - (dx / d) * half * (s ? 1 : -1));
      }
      p.needsUpdate = true;
      const tex = k.mat.map!; // dashes that run at you while he is still aiming; one hard line once he isn't
      tex.repeat.set(0.5, locked ? 0.02 : d / 3.2);
      tex.offset.set(locked ? 0.5 : 0, locked ? 0 : this.pt * 2.4);
      k.mat.opacity = locked ? 1 : clamp(this.pt * 2.5, 0, 1) * 0.9;
    }
    const fly = this.phase === 'fly' && (this.state === 'run' || this.state === 'last');
    const reel = this.phase === 'after' && !this.hit && this.pt < 0.6;
    const held = !!this.on_ || (this.state === 'last' && this.stuck && this.phase === 'after') || (this.state === 'parley' && this.t < 0.7);
    k.iron.visible = fly || reel || (held && !g.store.data.sunday.iron);
    k.chain.visible = fly || reel || held;
    if (!k.chain.visible) return;
    const a = this.ship!.muzzle(v1), tip = v2;
    if (held) this.hookAt(tip);
    else {
      const f = fly ? Math.min(1, this.pt / HUNT.fly) : 1, end = this.hit ? this.hookAt(new THREE.Vector3()) : new THREE.Vector3(this.to.x, 0.2, this.to.z);
      tip.lerpVectors(a, end, f);
      tip.y += Math.sin(f * Math.PI) * 0.9 - (reel ? this.pt * 2 : 0);
      k.iron.position.copy(tip);
      k.iron.quaternion.setFromUnitVectors(Z, end.clone().sub(a).normalize());
    }
    if (held && k.iron.visible) {
      k.iron.position.copy(tip);
      k.iron.quaternion.setFromUnitVectors(Z, tip.clone().sub(a).setY(-0.6).normalize());
    }
    const sag = held ? 0.5 + 0.25 * Math.sin(this.pt * 9) : 0.7, dir = tip.clone().sub(a), len = dir.length();
    dir.normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(UP, dir), sc = new THREE.Vector3(1, clamp(len / LINKS / 0.3, 1, 2.6), 1), at = new THREE.Vector3();
    for (let i = 0; i < LINKS; i++) {
      const f = (i + 0.5) / LINKS;
      at.lerpVectors(a, tip, f).y -= Math.sin(f * Math.PI) * sag;
      m4.compose(at, q4.setFromAxisAngle(UP, i % 2 ? Math.PI / 2 : 0).premultiply(q), sc);
      k.chain.setMatrixAt(i, m4);
    }
    k.chain.instanceMatrix.needsUpdate = true;
  }
}
