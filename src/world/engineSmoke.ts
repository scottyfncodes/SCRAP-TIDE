// The outboard's smoke: old oil, burnt. Puffs in the same faceted toon as the distress flare's, coughed out one by one at
// the transom, thrown up, blown downwind and gone in a couple of seconds. They stay small and off to leeward, so they
// never stand between the captain and where she is going. One instanced draw call.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { toonGradient } from './materials';
import { WORLD } from '../data/world';

const PUFFS = 26, LIFE = 1.8;
/** oily at the pipe, thinned to the colour of the haze by the time it goes */
const OILY = new THREE.Color('#3b332d'), THIN = new THREE.Color('#a39a8c');
const WIND = new THREE.Vector3(Math.sin(WORLD.wind.dir), 0, Math.cos(WORLD.wind.dir));
/** One billow: a big lobe with smaller ones on its shoulders. */
const billow = () => mergeGeometries(([[0, 0, 0, 0.72], [0.55, 0.2, 0.12, 0.46], [-0.42, 0.34, 0.26, 0.44], [0.02, 0.1, -0.6, 0.42], [-0.3, -0.3, -0.24, 0.4]] as const).map(([x, y, z, r]) => new THREE.IcosahedronGeometry(r, 1).translate(x, y, z)))!;
interface Puff { at: THREE.Vector3; v: THREE.Vector3; t: number; size: number; spin: number }

export class EngineSmoke {
  readonly mesh: THREE.InstancedMesh;
  private puffs: Puff[] = Array.from({ length: PUFFS }, () => ({ at: new THREE.Vector3(), v: new THREE.Vector3(), t: LIFE, size: 0, spin: 0 }));
  private next = 0;
  private wait = 0;
  private run = 0;
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private s = new THREE.Vector3();
  private e = new THREE.Euler();
  private c = new THREE.Color();
  /** where the pipe was last frame: what leaves it keeps some of her way */
  private was: THREE.Vector3 | null = null;
  private way = new THREE.Vector3();

  constructor(scene: THREE.Object3D) {
    this.mesh = new THREE.InstancedMesh(billow(), new THREE.MeshToonMaterial({ gradientMap: toonGradient(), transparent: true, opacity: 0.62 }), PUFFS);
    for (let i = 0; i < PUFFS; i++) this.mesh.setColorAt(i, OILY);
    this.mesh.frustumCulled = false; // the puffs are far from the mesh's own origin
    this.mesh.visible = false;
    scene.add(this.mesh);
  }

  get live() {
    return this.puffs.filter((p) => p.t < LIFE).length;
  }

  /** `exhaust`: where it leaves the engine, or null when she is not running. `power` 0..1. */
  update(dt: number, exhaust: THREE.Vector3 | null, power = 1) {
    this.run = exhaust ? this.run + dt : 0;
    this.wait -= dt;
    this.way.set(0, 0, 0);
    if (exhaust && this.was && dt > 0) this.way.subVectors(exhaust, this.was).divideScalar(dt).setY(0).clampLength(0, 20);
    this.was = exhaust ? (this.was ?? new THREE.Vector3()).copy(exhaust) : null;
    if (exhaust && this.wait <= 0) {
      // it catches with a cough, then settles to a chug
      const cough = this.run < 0.7;
      this.wait = cough ? 0.07 : 0.13 - power * 0.05;
      const p = this.puffs[this.next];
      this.next = (this.next + 1) % PUFFS;
      p.at.copy(exhaust);
      p.v.copy(WIND).multiplyScalar(1.5 + Math.random() * 0.6).setY((cough ? 1.9 : 1.1) + Math.random() * 0.4).addScaledVector(this.way, 0.55);
      p.v.x += (Math.random() - 0.5) * 0.7;
      p.v.z += (Math.random() - 0.5) * 0.7;
      p.size = (cough ? 0.42 : 0.27) * (0.8 + Math.random() * 0.45);
      p.spin = Math.random() * 6;
      p.t = 0;
    }
    let any = false;
    this.puffs.forEach((p, i) => {
      p.t = Math.min(LIFE, p.t + dt);
      const k = p.t / LIFE;
      if (k < 1) {
        any = true;
        p.at.addScaledVector(p.v, dt);
        p.v.y *= 1 - 0.5 * dt;
        p.v.x += (WIND.x * 2 - p.v.x) * Math.min(1, 1.6 * dt);
        p.v.z += (WIND.z * 2 - p.v.z) * Math.min(1, 1.6 * dt);
        this.mesh.setColorAt(i, this.c.lerpColors(OILY, THIN, Math.min(1, k * 1.25)));
      }
      // out of the pipe small, a billow, then torn to nothing
      const r = k < 1 ? p.size * (0.35 + 1.4 * Math.sqrt(k)) * Math.min(1, (1 - k) * 2.2) : 0;
      this.q.setFromEuler(this.e.set(p.spin, p.spin + p.t * 1.4, 0));
      this.mesh.setMatrixAt(i, this.m.compose(p.at, this.q, this.s.set(r, r * 0.88, r)));
    });
    this.mesh.visible = any;
    if (any) this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor!.needsUpdate = true;
  }
}
