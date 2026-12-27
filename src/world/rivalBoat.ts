// The rival scavenger's boat: the Butcher (creative/3d-reforged/scavenger), a butcher's delivery van on two rows of oil
// drums under the shop's own awning, with a Driftholm dockhand at the tiller. Until the model arrives (or if it never
// does) the outpost kit's scrap boat sails instead, under a red rag.
import * as THREE from 'three';
import { model, characterModel, type Character } from './assets';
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
  const mate = characterModel('tb_cast_docker');
  const poser = mate && new HelmPoser(mate.root); // bind pose, before any clip plays
  const life = mate && new Life(mate.root);
  if (mate && poser?.ok) {
    mate.root.position.copy(VAN_HELM.seat);
    obj.add(mate.root);
    mate.actions.Idle?.play();
    Object.assign(r, { mate, poser, life });
  }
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
  const g = new THREE.Group();
  const hull = model('tb_outpost_kit', 'scrap_boat', { shadows: true });
  if (hull) {
    hull.scale.setScalar(1.3);
    g.add(hull);
  } else {
    const m = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1, 6), new THREE.MeshToonMaterial({ color: 0x5a4636 }));
    m.position.y = 0.3;
    g.add(m);
  }
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 5, 6), new THREE.MeshToonMaterial({ color: 0x4a3524 }));
  mast.position.y = 2.8;
  g.add(mast);
  const sail = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 3), new THREE.MeshToonMaterial({ color: 0xa03a22, side: THREE.DoubleSide }));
  sail.position.set(0, 3.2, -0.6);
  sail.rotation.y = Math.PI / 2;
  g.add(sail);
  return g;
}
