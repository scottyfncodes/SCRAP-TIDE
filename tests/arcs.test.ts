// Character arcs (design bible PR 2.3).
import { describe, expect, it } from 'vitest';
import { ARCS, ARC_MAP, A_WORD, portBeat, readyBeats, seaBeat, type ArcCtx } from '../src/data/arcs';
import { CHARACTERS } from '../src/data/characters';
import { COSMETIC_MAP } from '../src/data/ship';

const ctx = (o: Partial<ArcCtx> & { crew?: string[] } = {}): ArcCtx => ({
  aboard: (id) => (o.crew ?? []).includes(id), port: null, flags: [], has: () => false, owns: () => false, regions: ['shallows'],
  done: [], discoveries: 0, standing: {}, items: () => 0, mapsDone: [], met: {}, ...o,
});

describe('character arcs', () => {
  it('every crew member has three beats, every NPC at least one, and chains are sound', () => {
    for (const c of CHARACTERS) {
      const n = ARCS.filter((b) => b.who === c.id).length;
      if (c.kind === 'crew') expect(n, c.id).toBeGreaterThanOrEqual(3);
      else expect(n, c.id).toBeGreaterThanOrEqual(1);
    }
    for (const b of ARCS) {
      if (b.after) {
        expect(ARC_MAP[b.after], b.id).toBeDefined();
        expect(ARC_MAP[b.after].who, b.id).toBe(b.who);
      }
    }
    expect(new Set(ARCS.map((b) => b.id)).size).toBe(ARCS.length);
  });
  it('crew beats fire only while that person is aboard, and in order', () => {
    expect(readyBeats([], ctx({ has: (u) => u === 'engine_outboard' }))[0]).toBeUndefined();
    const c = ctx({ crew: ['juno'], has: (u) => u === 'engine_outboard', port: 'helios' });
    expect(readyBeats([], c)[0]?.id).toBe('juno_1');
    expect(readyBeats(['juno_1'], c)[0]?.id).toBe('juno_2');
    expect(readyBeats(['juno_1', 'juno_2'], c)).toEqual([]); // the plate waits for the Ironwake
  });
  it('Juno at Helios is the first NPC choice; Odessa’s colours are a real flag', () => {
    expect(ARC_MAP.juno_2.effect).toBe('vik_choice');
    expect(COSMETIC_MAP.flag_tidebreaker?.slot).toBe('flag');
  });
  // told face to face: nobody interrupts, and nothing can be told somewhere it can't be heard
  it('every beat has somewhere to be heard: at sea from the crew, or at a counter of the port it needs', () => {
    const counters: Record<string, string> = { pip: 'driftholm', marlo: 'driftholm', wren: 'driftholm', odessa: 'driftholm', sal: 'hollow', nori: 'hollow', dace: 'helios', vik: 'helios' };
    for (const b of ARCS) {
      const crew = CHARACTERS.find((c) => c.id === b.who)!.kind === 'crew';
      const at = b.at ?? (crew ? null : b.who);
      if (at) {
        expect(counters[at], b.id).toBeDefined();
        expect(b.near, b.id).toBeUndefined();
        // it is ready only while you lie in that trader's port, so their list can never miss it
        expect(b.when.toString(), b.id).toContain(counters[at]);
      } else {
        expect(A_WORD[b.who], b.id).toBeTruthy();
        expect(b.when.toString(), b.id).not.toContain('port');
      }
    }
  });
  it('a story about a place waits until you are there; the others only wait for quiet', () => {
    const c = ctx({ crew: ['kai'], flags: ['kai_going_under'] });
    expect(seaBeat([], c, 900, 900)?.id).toBe('kai_1');
    expect(seaBeat(['kai_1'], c, 900, 900)).toBeNull();
    expect(seaBeat(['kai_1'], c, -90, 60)?.id).toBe('kai_2');
    expect(seaBeat(['kai_1'], ctx({ flags: ['kai_going_under'] }), -90, 60)).toBeNull(); // not aboard
  });
  it('one crew member waiting for their place never holds up another', () => {
    const c = ctx({ crew: ['kai', 'bram'], flags: ['kai_going_under'] });
    expect(seaBeat(['kai_1'], c, 900, 900)?.id).toBe('bram_1');
  });
  it('in port each trader keeps their own, and Juno’s at the rig is told in front of Vik', () => {
    const c = ctx({ port: 'driftholm', discoveries: 10 });
    expect(portBeat([], c, 'pip')?.id).toBe('pip_1');
    expect(portBeat([], c, 'odessa')?.id).toBe('odessa_1');
    expect(portBeat([], c, 'marlo')).toBeNull();
    expect(portBeat(['juno_1'], ctx({ crew: ['juno'], port: 'helios' }), 'vik')?.id).toBe('juno_2');
    expect(seaBeat(['juno_1'], ctx({ crew: ['juno'], port: 'helios' }), 0, 0)).toBeNull();
  });
});
