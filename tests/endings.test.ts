// The last scenes (src/data/endings.ts): who is on the pier depends on who you brought and who you stopped for.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { endingScript, type EndingId } from '../src/data/endings';
import { STRANGERS } from '../src/data/strangers';

const run = (which: EndingId, crew: string[] = [], met: Record<string, unknown> = {}, reward = 0) => endingScript(which, { crew, met, reward, next: 'Next thing' });
const names = (s: ReturnType<typeof run>) => s.lines.map((l) => l.name);

describe('the endings', () => {
  it('a captain who sailed alone still gets a whole last scene', () => {
    const s = run('home');
    expect(names(s)).toEqual(['Driftholm', 'Marlo', 'Driftholm', 'Wren']);
    expect(s.title).toBe('Year One');
  });
  it('the crew and the strangers you were good to turn out, never more than two of each, and Wren has the last word', () => {
    const met = { nib_back: {}, vetch_back: {}, swan_home: {}, osric_back: {} };
    const s = run('home', ['juno', 'kai', 'mara', 'ines', 'tomas', 'bram'], met);
    expect(s.lines).toHaveLength(8);
    expect(s.lines.at(-1)!.who).toBe('wren');
    expect(run('home', ['ines']).lines.map((l) => l.who)).toContain('ines');
    expect(run('home', ['ines']).lines.map((l) => l.who)).not.toContain('kai');
    for (const id of Object.keys(met)) {
      expect(STRANGERS.some((x) => x.id === id), id).toBe(true);
      expect(run('home', [], { [id]: {} }).lines).toHaveLength(5);
    }
  });
  it('the camera goes to the tree once, and only at home', () => {
    expect(run('home', ['juno']).lines.filter((l) => l.cut)).toHaveLength(1);
    expect([...run('spire').lines, ...run('summit').lines].some((l) => l.cut)).toBe(false);
  });
  it('the Spire keeps Wren’s secret for Wren to tell', () => {
    expect(run('spire').lines.map((l) => l.text).join(' ')).not.toMatch(/father|dad/i);
  });
  it('no reward, no reward line (an old save replaying a scene was paid long ago)', () => {
    for (const w of ['spire', 'summit', 'home'] as const) {
      expect(run(w).epilogue.join()).not.toMatch(/gold/);
      expect(run(w, [], {}, 300).epilogue.join()).toMatch(/\+300 gold/);
    }
  });
});

describe('the seedling off the Last Summit', () => {
  const game = readFileSync(new URL('../src/game/game.ts', import.meta.url), 'utf8');
  it('cannot be sold or planted somewhere else before it is home', () => {
    for (const sig of ['  sell(id: string', '  plantGreen(']) {
      const i = game.indexOf(sig);
      expect(i, sig).toBeGreaterThan(0);
      expect(game.slice(i, game.indexOf('\n  }\n', i)), sig).toContain('this.promised(id)');
    }
  });
});
