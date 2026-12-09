// Save codes and the never-wipe slots (the $10 pass, Phase 2).
import { beforeEach, describe, expect, it } from 'vitest';
import { encodeSave, decodeSave, invalidSave, checksum } from '../src/state/saveCode';

const mem = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
(globalThis as any).window = globalThis;
const { Store, freshSave, PREIMPORT_KEY, SAVE_VERSION } = await import('../src/state/store');
const KEY = 'tidebreakers.save.v1', BAK = 'tidebreakers.save.v1.bak';

const voyage = () => ({ ...freshSave(), gold: 4321, goal: 7, quest: 'free', vessel: 'brig', vesselsOwned: ['dinghy', 'sloop', 'brig'], flags: ['docked_helios'], cargo: [{ id: 'gold_bar', n: 2 }] });

describe('save codes', () => {
  it('round-trip a whole voyage, compressed, starting with SCRAPTIDE', async () => {
    const v = voyage();
    const code = await encodeSave(v);
    expect(code.startsWith('SCRAPTIDE.1.z.')).toBe(true);
    expect(code.length).toBeLessThan(JSON.stringify(v).length); // the deflate earns its keep
    const r = await decodeSave(code);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data).toEqual(JSON.parse(JSON.stringify(v)));
  });
  it('survive whitespace and line breaks from a notes app or an email', async () => {
    const code = await encodeSave(voyage());
    const mangled = `  ${code.slice(0, 40)}\n${code.slice(40, 90)} \r\n${code.slice(90)}\n`;
    expect((await decodeSave(mangled)).ok).toBe(true);
  });
  it('reject a code cut short, a typo, or something else entirely, with a reason', async () => {
    const code = await encodeSave(voyage());
    const short = await decodeSave(code.slice(0, -6));
    expect(short.ok).toBe(false);
    if (!short.ok) expect(short.error).toMatch(/incomplete|typo/);
    const typo = code.slice(0, -3) + (code.at(-3) === 'A' ? 'B' : 'A') + code.slice(-2);
    expect((await decodeSave(typo)).ok).toBe(false);
    for (const junk of ['', 'hello', 'SCRAPTIDE.2.z.abc.def', 'SCRAPTIDE.1.q.abc.def', '{"gold":5}']) expect((await decodeSave(junk)).ok, junk).toBe(false);
  });
  it('reject a well-formed code that holds no voyage', async () => {
    const payloadOf = async (o: unknown) => {
      const c = await encodeSave(o as object);
      return decodeSave(c);
    };
    expect((await payloadOf({ hello: 'there' })).ok).toBe(false);
    expect((await payloadOf({ ...voyage(), gold: 'lots' })).ok).toBe(false);
    expect((await payloadOf({ ...voyage(), cargo: [{ id: 'gold_bar', n: 'many' }] })).ok).toBe(false);
    expect((await payloadOf({ ...voyage(), flags: 'all' })).ok).toBe(false);
    expect((await payloadOf({ ...voyage(), stats: { goldEarned: '9' } })).ok).toBe(false);
    expect((await payloadOf({ ...voyage(), ship: { x: 'a', z: 0, heading: 0 } })).ok).toBe(false);
  });
  it('accept an old (v1) save in a code: the store migration brings it up to date', () => {
    expect(invalidSave({ version: 1, gold: 15, goal: 2, cargo: [], flags: [] })).toBeNull();
  });
  it('the checksum is stable and sensitive', () => {
    expect(checksum('abc')).toBe(checksum('abc'));
    expect(checksum('abc')).not.toBe(checksum('abd'));
  });
});

describe('restoring never wipes a voyage', () => {
  beforeEach(() => mem.clear());
  it('a restore keeps the voyage it replaces, and one tap puts it back', () => {
    mem.set(KEY, JSON.stringify({ ...voyage(), gold: 111 }));
    const s = new Store();
    expect(s.canUndoImport).toBe(false);
    expect(s.importSave({ ...voyage(), gold: 999, version: 3 })).toBe(true);
    expect(JSON.parse(mem.get(KEY)!).gold).toBe(999);
    expect(JSON.parse(mem.get(KEY)!).version).toBe(SAVE_VERSION); // migrated on the way in
    expect(JSON.parse(mem.get(PREIMPORT_KEY)!).gold).toBe(111);
    expect(JSON.parse(mem.get(BAK)!).gold).toBe(111);
    const after = new Store();
    expect(after.data.gold).toBe(999);
    expect(after.canUndoImport).toBe(true);
    expect(after.undoImport()).toBe(true);
    expect(new Store().data.gold).toBe(111);
    expect(mem.has(PREIMPORT_KEY)).toBe(false);
  });
  it('the page that restored or undid never saves its old voyage over the new one before it reloads', () => {
    // the game keeps running for the 0.7 s before the reload, and saves again on pagehide (src/game/game.ts)
    mem.set(KEY, JSON.stringify({ ...voyage(), gold: 111, ship: { x: 1, z: 2, heading: 0, anchored: false, docked: false } }));
    const s = new Store();
    expect(s.importSave({ ...voyage(), gold: 999, ship: { x: 50, z: 60, heading: 1, anchored: false, docked: false } })).toBe(true);
    s.data.ship = { x: 1, z: 2, heading: 0, anchored: false, docked: false }; // persistShip(): the old boat's position
    s.commit();
    s.saveNow();
    expect(JSON.parse(mem.get(KEY)!).ship).toMatchObject({ x: 50, z: 60 });
    expect(JSON.parse(mem.get(BAK)!).gold).toBe(111);
    // and the undo, from a page that is still playing the restored voyage
    const t = new Store();
    expect(t.undoImport()).toBe(true);
    t.data.gold = 999;
    t.commit();
    t.saveNow();
    expect(JSON.parse(mem.get(KEY)!).gold).toBe(111);
    expect(new Store().data.gold).toBe(111);
  });
  it('“Start a new voyage” keeps the old one in the same slot', () => {
    mem.set(KEY, JSON.stringify({ ...voyage(), gold: 222 }));
    const s = new Store();
    s.reset();
    expect(s.data.gold).toBe(15);
    expect(JSON.parse(mem.get(PREIMPORT_KEY)!).gold).toBe(222);
    expect(s.undoImport()).toBe(true);
    expect(new Store().data.gold).toBe(222);
  });
  it('a preview visit never imports', () => {
    mem.set(KEY, JSON.stringify(voyage()));
    const s = new Store({ preview: 'ironwake' });
    expect(s.importSave(voyage())).toBe(false);
    expect(mem.has(PREIMPORT_KEY)).toBe(false);
  });
  it('an old save without backupAt loads with it at 0 (never backed up)', () => {
    const { backupAt: _, ...old } = voyage();
    mem.set(KEY, JSON.stringify(old));
    expect(new Store().data.backupAt).toBe(0);
  });
});
