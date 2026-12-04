// D10 cold-start meter (docs/perf/D10.md §20, `?dev=perf&diag=4&phase=cold`): installed on the WebGL context before
// the game exists, so it sees every shader the page compiles from the very first, including the loading screen's
// renderer.compile. It counts programs linked and the time the page is blocked inside the compile and link calls, and
// records every frame from then on, with the programs linked in it. Development only; loaded on that link alone.
export interface BootMeter {
  installedAt: number;
  links: number;
  /** ms spent inside compileShader, linkProgram and getProgramParameter (where a driver that compiles lazily blocks) */
  syncMs: number;
  /** every frame since install: [time it ended (ms since navigation), its length (ms), programs linked in it] */
  frames: [number, number, number][];
  /** snapshots taken at named moments (main.ts marks 'init', when the loading screen's work is done) */
  marks: Record<string, { at: number; links: number; syncMs: number }>;
  mark(name: string): void;
}

export function installBootMeter(gl: WebGL2RenderingContext): BootMeter {
  const m: BootMeter = {
    installedAt: performance.now(),
    links: 0,
    syncMs: 0,
    frames: [],
    marks: {},
    mark: (name) => (m.marks[name] = { at: performance.now(), links: m.links, syncMs: m.syncMs }),
  };
  let inFrame = 0;
  const timed = <K extends 'compileShader' | 'linkProgram' | 'getProgramParameter'>(name: K, link = false) => {
    const f = (gl[name] as (...a: unknown[]) => unknown).bind(gl);
    (gl as unknown as Record<string, unknown>)[name] = (...a: unknown[]) => {
      const t = performance.now();
      const r = f(...a);
      m.syncMs += performance.now() - t;
      if (link) {
        m.links++;
        inFrame++;
      }
      return r;
    };
  };
  timed('compileShader');
  timed('linkProgram', true);
  timed('getProgramParameter');
  let last = performance.now();
  const tick = (now: number) => {
    m.frames.push([Math.round(now), Math.round((now - last) * 10) / 10, inFrame]);
    inFrame = 0;
    last = now;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return m;
}
