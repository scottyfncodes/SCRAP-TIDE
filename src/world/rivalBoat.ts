// The rival scavenger's boat: the Butcher (creative/3d-reforged/scavenger), a butcher's delivery van on two rows of oil
// drums under the shop's own awning, with the Butcher at the tiller (or, until he has arrived, a Driftholm dockhand). Until the model arrives (or if it never
// does) a plain hull stands in.
import * as THREE from 'three';
import { model, type Character } from './assets';
import { driftPerson, loadDrift } from './drift';
import { heroize } from './hero';
import { HelmPoser, helmTargets, newTargets, type HelmStation } from '../player/helm';
import { Life } from '../player/life';

export const VAN = 'tb_butcher_van';
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Standing on the van's floor to starboard of the outboard, left hand on its tiller (the model's own metres). */
export const VAN_HELM: HelmStation = {
  stance: 'stand', seat: V(0.14, 0.69, -2.12), hips: V(0.14, 1.58, -2.12), yaw: 0,
  footL: V(0.28, 0.77, -2.02), footR: V(0.0, 0.77, -2.2),
  tiller: { hand: 'L', pivot: V(0.46, 1.42, -2.68), grip: V(0.46, 1.58, -2.12), swing: 0 },
  restL: V(0.4, 1.55, -2.1), restR: V(-0.44, 2.2, -2.06), // steadying the crate of fish on the shoulder
};

export interface RivalBoat {
  obj: THREE.Group;
  /** null until the cast has streamed in, and aboard the stand-in */
  mate: Character | null;
  poser: HelmPoser | null;
  life: Life | null;
}

export function buildRival(): RivalBoat {
  const obj = new THREE.Group();
  const van = model(VAN, 'butcher_van', { shadows: true });
  if (!van) {
    obj.add(standIn());
    return { obj, mate: null, poser: null, life: null };
  }
  obj.add(van);
  const r: RivalBoat = { obj, mate: null, poser: null, life: null };
  // he comes aboard once he has been fetched, which is well before you can make him out
  loadDrift(['butcher']).then(() => {
    const mate = driftPerson('butcher')?.c;
    if (!mate) return;
    const poser = new HelmPoser(mate.root), life = new Life(mate.root); // bind pose, before any clip plays
    if (!poser.ok) return;
    mate.root.position.copy(VAN_HELM.seat);
    heroize(mate.root);
    obj.add(mate.root);
    mate.actions.Idle?.play();
    Object.assign(r, { mate, poser, life });
  });
  // she moves: her wear has to ride along with her, not slide over her (the hero materials pin it to the model)
  heroize(obj);
  return r;
}

const targets = newTargets();
/** Keep the hand on the tiller for this frame, once the boat has been placed. */
export function updateRivalMate(r: RivalBoat, dt: number, t: number) {
  if (!r.mate || !r.poser) return;
  r.life?.undo();
  r.poser.undo();
  r.mate.mixer.update(dt);
  r.poser.apply(r.mate.root, helmTargets(VAN_HELM, 0, 1, targets, r.obj.rotation.z, 0, t));
  r.life?.apply(dt, {}); // the coat and whatever hangs off it swing with the boat
}

function standIn() {
  const m = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.6, 6), new THREE.MeshToonMaterial({ color: 0x2f5a4c }));
  m.position.y = 0.9;
  return m;
}
