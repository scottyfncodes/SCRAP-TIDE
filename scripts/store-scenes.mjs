// Shared by store-shots.mjs and store-capture.mjs: the seeded voyages and the scenes the store kit shows.
// Every save is a real version-9 save that migrate() fills out; nothing here reaches into the game's source.
export const STORE_ORIGIN = 'https://scraptide.vercel.app';
export const KEY = 'tidebreakers.save.v1';
const now = Date.now();
const disc = (ids) => Object.fromEntries(ids.map((id, i) => [id, { first: now - (ids.length - i) * 3.6e6, where: 'The Drift', count: 1 }]));
const LOGGED = ['doubloon', 'silver_piece', 'pearl', 'gold_ring', 'sea_emerald', 'gold_bar', 'turtle_idol', 'clay_whistle', 'sun_mask', 'journal_redfinch',
  'gannet_bell', 'dace_ledger', 'tattered_flag', 'conch', 'spiral_shell', 'sand_dollar', 'starfish', 'sea_glass', 'coral_branch', 'ship_bell', 'spyglass',
  'sextant', 'old_key', 'strange_coin', 'bottle_letter', 'gold_watch', 'diamond_ring', 'vinyl_record', 'polaroid', 'rig_badge', 'transistor_radio',
  'street_sign', 'traffic_light', 'ship_in_bottle', 'seed_packet', 'snow_globe', 'rubber_duck', 'algae_mat', 'sea_lettuce', 'seedling_tin', 'live_moss',
  'jar_of_soil', 'potted_green', 'fruit_vine'];

// a mid-game voyage (Ironwake, Stormwall reached) and an early one (sloop in the Drift)
export const mid = (extra) => ({
  version: 9, edition: 'full', quest: 'free', gold: 2840, vessel: 'ironwake', vesselsOwned: ['dinghy', 'sloop', 'brig', 'ironwake'],
  upgrades: ['engine_outboard', 'engine_twin', 'salvage_crane', 'harpoon_turret', 'compass_brass', 'radar_mast'],
  crew: ['pip'], hull: 160, fuel: 80, hauls: 41, raidersRepelled: 6, honours: ['h_first', 'h_10', 'h_25', 'h_40'],
  stats: { goldEarned: 9850, digs: 40, distance: 61234, trips: 30, playSec: 3.7 * 3600 },
  discoveries: disc(LOGGED), backupAt: now,
  flags: ['ending_spire', 'reached_spire', 'docked_helios', 'honours_seeded', 'summit_home', 'eyewall_chart'],
  firstHauls: ['sv_stump', 'sv_meridian_a', 'sv_spire'], settlementsVisited: ['driftholm', 'helios'],
  islandsVisited: ['harbor'], regionsSeen: ['shallows', 'emerald', 'stormwall'], beats: [], narr: {},
  cargo: [{ id: 'storm_rod', n: 4 }], goal: 12,
  ...extra,
});
export const early = (extra) => ({
  version: 9, edition: 'full', quest: 'free', gold: 340, vessel: 'sloop', vesselsOwned: ['dinghy', 'sloop'], upgrades: ['engine_outboard'],
  hull: 90, fuel: 30, hauls: 6, stats: { goldEarned: 620, digs: 6, distance: 5200, trips: 4, playSec: 1500 }, honours: ['h_first'],
  discoveries: disc(LOGGED.slice(0, 9)), backupAt: now, flags: ['honours_seeded'], firstHauls: ['sv_stump'], goal: 3, beats: [], narr: {},
  ...extra,
});
export const at = (x, z, heading) => ({ ship: { x, z, heading, anchored: false, docked: false } });

// each scene: a save, optional setup inside the page, sim seconds to run before the shot, and a joystick
export const SCENES = [
  { id: '01_title', save: early({ ship: { x: 6, z: 168, heading: 3.14, anchored: false, docked: true, dockedAt: 'driftholm' } }), title: true },
  // a beam reach out of Driftholm (the wind blows toward -0.62π; heading π is north)
  { id: '02_the_drift', save: early(at(-20, 90, 2.76)), joy: { x: 0.1, y: 1 }, sim: 6 },
  { id: '03_the_winch', save: mid(at(255, 628, 0.9)), sim: 2,
    setup: (g) => { g.ui.openWinch({ title: 'Hull of the Meridian Star', sub: 'A supertanker, standing on her stern. Rustfang raiders call it theirs.', window: 0.22, speed: 1.65, pulls: 3, crane: true }); } },
  { id: '04_legendary_haul', save: mid(at(255, 628, 0.9)), sim: 2,
    setup: (g) => { g.ui.stamp('PERFECT HAUL!', '3 perfect pulls'); g.ui.revealChest('Hull of the Meridian Star', [{ id: 'ship_in_bottle', n: 1 }, { id: 'sextant', n: 1 }, { id: 'gold_bar', n: 1 }, { id: 'engine_parts', n: 2 }, { id: 'wire', n: 3 }], 'PERFECT HAUL!', 'legendary'); }, wait: 2600 },
  // Rustfang raiders: the game's own raider event, off the standing tanker, as the first wave runner darts in; the
  // camera turns to keep it and the tanker in frame. (The eyewall itself is left out: in its heavy seas the follow
  // camera dips into the crests, an existing Stormwall trait noted in docs/ten-dollar/PHASE5.md.)
  { id: '05_raiders', save: mid(at(330, 520, -0.43)), joy: { x: 0, y: 0.6 }, sim: 2,
    setup: (g) => {
      g.events.trigger('raiders');
      const near = () => Math.min(...g.raiderRun.riders.map((r) => Math.hypot(r.x - g.boat.x, r.z - g.boat.z)));
      for (let i = 0; i < 300 && near() > 28; i++) g.update(0.05);
      const r = g.raiderRun.riders.reduce((a, c) => (Math.hypot(c.x - g.boat.x, c.z - g.boat.z) < Math.hypot(a.x - g.boat.x, a.z - g.boat.z) ? c : a));
      g.camYaw = Math.atan2(r.x - g.boat.x, r.z - g.boat.z) - 0.35;
      for (let i = 0; i < 4; i++) g.update(0.05);
      if (window.__still) g.hitStopT = 4;
    }, wait: 300 },
  // the Queen lining up a charge (her red lane on the water): the boat broadside to her, the camera off her line
  { id: '06_the_iron_queen', save: mid({ goal: 14, flags: [...mid({}).flags, 'summit_eye', 'met_queen'], firstHauls: ['sv_stump', 'sv_spire', 'sv_tidebreaker', 'sv_observatory', 'sv_seedvault'], ...at(590, -800, 3.1) }), sim: 2,
    setup: (g) => {
      const q = () => g.summit.queen;
      for (let i = 0; i < 1200 && !(q() && q().state === 'windup' && q().t > 1); i++) g.update(0.05);
      const Q = q();
      if (Q) { const a = Math.atan2(Q.x - g.boat.x, Q.z - g.boat.z); g.boat.heading = a + Math.PI / 2; g.camYaw = a - 0.5; }
      for (let i = 0; i < 6; i++) g.update(0.05);
    }, wait: 1500 },
  // inside the calm eye, bow and camera on the Summit island (SUMMIT in src/data/summit.ts: 560, -876)
  { id: '07_the_last_summit', save: mid({ goal: 13, flags: [...mid({}).flags, 'summit_eye'], ...at(560 + 55, -876 + 75, 3.8) }), sim: 1,
    setup: (g) => { const a = Math.atan2(560 - g.boat.x, -876 - g.boat.z); g.boat.heading = a; g.camYaw = a; for (let i = 0; i < 30; i++) g.update(0.05); }, wait: 1200 },
  { id: '08_salvage_log', save: mid(at(6, 150, 3.1)), sim: 1, setup: (g) => g.ui.openPanel('catalog'), wait: 1500 },
  // a real Daily Tide end: today's run is marked active, then banked through the game's own scoring and share text
  { id: '09_daily_tide', save: early(at(40, 120, 2.2)), sim: 2,
    setup: (g) => {
      const d = g.store.data.daily, day = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
      Object.assign(d, { active: day(0), last: day(1), streak: 6, runs: 11, perfects: 4, legendary: 1 });
      g.events.beaten = 3;
      g.events.seen = ['raiders', 'rogue_wave', 'creature'];
      g.endDaily(1840, false);
    }, wait: 4200 },
];

export const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
export const NOISE = /ReadPixels|READ-usage|GPU stall|swiftshader/i;


/** Seed a save, load the game and wait for its title screen. */
export async function boot(page, url, save) {
  // the Salvage Log has been opened before: only the two latest finds still wear a NEW tag
  const seen = Object.keys(save.discoveries ?? {}).slice(0, -2);
  await page.addInitScript(([k, s, seen]) => {
    if (sessionStorage.getItem('seeded')) return;
    localStorage.setItem(k, JSON.stringify(s));
    localStorage.setItem('tidebreakers.seen', JSON.stringify(seen));
    sessionStorage.setItem('seeded', '1');
  }, [KEY, save, seen]);
  // the build is served under the game's public address, so anything it derives from location (the Daily Tide
  // share link) reads as it will for players; every request is answered by the local build
  const local = new URL(url);
  await page.route(`${STORE_ORIGIN}/**`, async (route) => {
    const u = new URL(route.request().url());
    route.fulfill({ response: await route.fetch({ url: `${local.origin}${u.pathname}${u.search}` }) });
  });
  await page.goto(`${STORE_ORIGIN}${local.pathname}${local.search}`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('.title-screen .act', { timeout: 300000 });
}

/** Close whatever cards are up (welcome-back, milestones the seeded voyage earns on its first frames). */
export async function clearCards(page) {
  for (let i = 0; i < 8; i++) { const b = await page.$('.reveal .r-ok'); if (!b) break; await b.click().catch(() => {}); await page.waitForTimeout(450); }
}

/** Leave the title screen and close any welcome-back cards. */
export async function setSail(page) {
  await page.click('.title-screen .act');
  await page.waitForTimeout(1200);
  await clearCards(page);
}
