// ?cast=tomas,juno (or ?cast=all) with a ?ship= preview puts those people aboard its in-memory copy of the save, so the crew
// can be seen at work on any vessel. The real save is never touched.
import { beforeEach, describe, expect, it } from 'vitest';

const mem = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
};
(globalThis as any).window = globalThis;

const { Store } = await import('../src/state/store');
const { previewCast } = await import('../src/state/preview');
const { CREW } = await import('../src/data/crew');

describe('the ?cast= ship preview', () => {
  beforeEach(() => mem.clear());
  it('takes crew ids in any case, everyone with "all", and nothing it does not know', () => {
    expect(previewCast('')).toBeNull();
    expect(previewCast('?ship=skiff')).toBeNull();
    expect(previewCast('?cast=Tomas,%20JUNO&ship=brig')).toEqual(['tomas', 'juno']);
    expect(previewCast('?cast=all')).toEqual(CREW.map((c) => c.id));
    expect(previewCast('?cast=nobody')).toBeNull();
  });
  it('signs on Tomas and Juno, as many as the vessel has berths for', () => {
    expect(new Store({ preview: 'sloop', castCrew: ['tomas', 'juno'] }).data.crew).toEqual(['tomas', 'juno']);
    const skiff = new Store({ preview: 'dinghy', castCrew: ['tomas', 'juno'] });
    expect(skiff.data.crew).toEqual(['tomas', 'juno'].slice(0, Math.max(1, skiff.stats.berths)));
  });
  it('is a sandbox: the real save keeps its own crew', () => {
    const real = new Store();
    real.data.crew = ['kai'];
    real.saveNow();
    const visit = new Store({ preview: 'brig', castCrew: ['tomas', 'juno'] });
    expect(visit.sandbox).toBe(true);
    expect(visit.data.crew).toEqual(['tomas', 'juno']);
    visit.saveNow();
    expect(new Store().data.crew).toEqual(['kai']);
  });
  it('without the cast flag a preview keeps the save\'s crew', () => {
    const real = new Store();
    real.data.crew = ['kai'];
    real.saveNow();
    expect(new Store({ preview: 'brig' }).data.crew).toEqual(['kai']);
  });
});
