// The people of the Drift who had no body of their own: the traders of the Hollow and the rig, the strangers met at sea, and
// the wrong side of the law. They are made when the game is built (scripts/drift), from characters the licence keeps out of
// this repository, so any of them may be missing: then the part is played by a face from Driftholm, or by nobody.
import { characterModel, hasModel, loadModelFiles, RAIDER_FILE, type Character } from './assets';

/** Who stands in for whom. */
export const STAND_IN = {
  sal: null, nori: null, dace: null, vik: null,
  bett: 'tb_cast_mender', hal: 'tb_cast_docker', osric: 'tb_cast_docker', isobar: 'tb_cast_mender', nib: 'tb_cast_sprat', tam: 'tb_cast_hawker',
  quill: 'tb_cast_hawker', post: 'tb_cast_hawker', vetch: RAIDER_FILE, brother: 'tb_cast_docker',
  butcher: 'tb_cast_docker', bruiser: RAIDER_FILE, queen: null,
} as const;
export type DriftId = keyof typeof STAND_IN;
export const driftFile = (id: DriftId) => `tb_cast_drift_${id}`;
/** Fetch these people (once each). Resolves whether or not they came. */
export const loadDrift = (ids: readonly DriftId[]) => loadModelFiles(ids.map(driftFile));

/** Them, or whoever plays them until they have arrived. `own`: it is really them. */
export function driftPerson(id: DriftId): { c: Character; own: boolean } | null {
  const own = hasModel(driftFile(id)), file = own ? driftFile(id) : STAND_IN[id];
  const c = file && characterModel(file);
  return c ? { c, own } : null;
}
