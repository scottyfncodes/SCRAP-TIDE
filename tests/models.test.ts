// Every GITCRAFT model the game loads ships in public/models, is a valid glTF 2.0 binary, carries COLOR_0
// vertex colours (the game's toon pipeline) and contains every node the code asks for by name.
import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { MODEL_FILES, CREW_FILES, CHARACTER_FILES } from '../src/world/assets';

function glbJson(path: string) {
  const b = readFileSync(path);
  expect(b.readUInt32LE(0)).toBe(0x46546c67); // 'glTF'
  expect(b.readUInt32LE(4)).toBe(2);
  const len = b.readUInt32LE(12);
  expect(b.readUInt32LE(16)).toBe(0x4e4f534a); // JSON chunk
  return JSON.parse(b.subarray(20, 20 + len).toString('utf8'));
}

// nodes the game code asks for by name (drowned.ts, shipModel.ts, game.ts, raiders.ts)
const NEEDED: Record<string, string[]> = {
  tb_tower_glass: ['tower_glass_body'],
  tb_tower_brick: ['tower_brick_body'],
  tb_tower_spire: ['tower_spire_body'],
  tb_tower_stump: ['tower_stump_body'],
  tb_oil_rig: ['oil_rig_body'],
  tb_tanker_wreck: ['tanker_body'],
  tb_containers: ['container_red', 'container_blue', 'container_yellow', 'container_teal'],
  tb_settlement_kit: ['mod_shack', 'mod_market', 'mod_turbine', 'mod_turbine_rotor', 'mod_water', 'mod_walkway'],
  tb_boat_kit: ['engine_outboard', 'engine_twin', 'radar_mast', 'salvage_crane', 'harpoon_turret', 'deck_turbine', 'deck_turbine_rotor', 'solar_array',
    'cabin_container', 'fuel_drums', 'spotlight', 'fishing_rig', 'outrigger', 'deck_lights', 'armor_plate', 'nav_console'],
  tb_raider_skiff: ['raider_body'],
  // the vehicles (loop pass Phase 4, creative/3d-vehicles): pivots the game turns or hides
  tb_waverunner: ['tb_waverunner', 'waverunner_bars', 'waverunner_sled'],
  tb_balloon: ['tb_balloon', 'balloon_envelope', 'balloon_burner', 'balloon_winch', 'balloon_stowed'],
  tb_debris_kit: ['cache_crate', 'buoy', 'debris_patch', 'oil_drum', 'castaway_raft'],
  tb_trawler_wreck: ['trawler_body'],
  tb_port_crane: ['crane_body'],
  tb_flotsam_kit: ['barrel_raft', 'net_tangle', 'bell_buoy', 'hull_shard'],
  tb_atoll_kit: ['atoll_wall', 'atoll_wall_burnt', 'atoll_gate', 'watchtower', 'water_tank', 'propeller', 'container_home'],
  tb_outpost_kit: ['pontoon', 'rain_catcher', 'net_tower', 'market_stall', 'sinking_platform', 'dead_tree', 'scrap_heap', 'salvage_barge', 'scrap_boat'],
  tb_butcher_van: ['butcher_van'],
  tb_flora_kit: ['flora_algae', 'flora_seaweed', 'flora_seedling', 'flora_moss', 'flora_potted', 'flora_flowering', 'flora_fruit', 'flora_sapling',
    'greenhouse', 'garden_plot', 'last_tree'],
  // upgrades attach to these sockets later; the hull/sail/flag/deck sockets must survive every re-export
  tb_coastal_sloop: ['tidebreakers_coastal_sloop', 'tidebreakers_coastal_sloop_mesh', 'socket_flag', 'socket_hull', 'socket_navigation', 'socket_sail',
    'socket_steering', 'socket_storage'],
  // the Patchwork Skiff starter boat (creative/3d-reforged/skiff): the boat as found, in the dinghy's frame; its
  // rudder, upgrades and refit dress are nodes of the same file (tests/reforged.test.ts checks those)
  tb_patchwork_skiff: ['tb_patchwork_skiff', 'tb_patchwork_skiff_mesh', 'skiff_rudder'],
  tb_sloop_scrap: ['tb_sloop_scrap', 'tb_sloop_scrap_mesh'],
  tb_sloop_outriggers: ['tb_sloop_outriggers', 'outrigger_port', 'outrigger_starboard'],
  tb_upg_canvas_mainsail: ['upgrade_canvas_mainsail'],
  tb_upg_cargo_crates: ['upgrade_lashed_cargo_crates'],
  tb_upg_brass_compass: ['upgrade_brass_compass'],
  tb_upg_wheel_rudder: ['upgrade_ship_s_wheel_ash_rudder'],
  tb_upg_copper_hull: ['upgrade_copper_banded_hull'],
  // MeshCraft upgrade models (creative/3d-sloop/upgrades): the static bodies and moving pivots buildShip asks for
  tb_upg_container_cabin: ['tb_upg_container_cabin', 'tb_upg_container_cabin_mesh'],
  tb_upg_solar_array: ['tb_upg_solar_array_mesh'],
  tb_upg_radar_mast: ['tb_upg_radar_mast_mesh', 'radar_scanner'],
  tb_upg_deck_turbine: ['tb_upg_deck_turbine_mesh', 'deck_turbine_rotor'],
  tb_upg_fishing_rig: ['tb_upg_fishing_rig_mesh'],
  tb_upg_outboard: ['tb_upg_outboard_mesh'],
  tb_upg_twin_diesel: ['tb_upg_twin_diesel_mesh'],
  tb_upg_harpoon_turret: ['tb_upg_harpoon_turret_mesh', 'harpoon_mount'],
  tb_upg_salvage_crane: ['salvage_crane'],
  tb_upg_fuel_drums: ['tb_upg_fuel_drums_mesh'],
  tb_upg_cargo_nets: ['tb_upg_cargo_nets_mesh'],
  tb_upg_armour_plating: ['tb_upg_armour_plating_mesh'],
  tb_upg_deck_lights: ['deck_lights_strings', 'deck_spotlight'],
  // GITCRAFT asset modernization (docs/asset-modernization): the Ironwake, the coast + landmark kits, finds + fittings
  tb_ironwake: ['tidebreakers_ironwake', 'ironwake_hulls', 'ironwake_deck', 'ironwake_wheelhouse', 'ironwake_mast', 'ironwake_rudder_port', 'ironwake_rudder_starboard'],
  tb_coast_kit: ['dead_palm_a', 'dead_palm_b', 'dead_palm_c', 'dead_palm_d', 'rock_a', 'rock_b', 'rock_c', 'rock_d', 'scrub_a', 'scrub_b', 'grass_tuft', 'driftwood',
    'bollard', 'pier_lamp', 'barrel', 'cargo_crate', 'pier_section', 'finger_section', 'fence_panel', 'flagpole'],
  tb_landmark_kit: ['skull_rock', 'lighthouse', 'hut', 'wreck', 'sun_arch', 'pillar_ring', 'spring', 'slipway'],
  tb_finds_kit: ['chest_small_body', 'chest_small_lid', 'chest_grand_body', 'chest_grand_lid', 'chest_sea_body', 'chest_sea_lid', 'crate_find_body', 'crate_find_lid',
    'msg_bottle', 'msg_bottle_glass', 'dig_mound', 'crab_body', 'crab_legs', 'gull_body', 'gull_wing', 'pickup_conch__a', 'pickup_starfish__a', 'pickup_sanddollar__a',
    'pickup_plank__a', 'pickup_rope__a', 'pickup_bottle__a', 'pickup_coral__a', 'pickup_gem__a'],
  tb_fittings_kit: ['anchor', 'paddle', 'skiff_rudder', 'skiff_mast', 'trophy_base', 'trophy_idol__a', 'trophy_bell__a', 'trophy_mask__a', 'trophy_spyglass__a',
    'trophy_flag__a', 'trophy_whistle__a', 'trophy_relic__a'],
};

describe('GITCRAFT models in public/models', () => {
  const files = [...MODEL_FILES, ...CREW_FILES.map((r) => `tb_crew_${r}`), ...CHARACTER_FILES];
  it.each(files)('%s is a valid, vertex-coloured glTF with its nodes', (name) => {
    const path = `public/models/${name}.glb`;
    expect(existsSync(path), path).toBe(true);
    expect(statSync(path).size).toBeLessThan(400_000);
    const j = glbJson(path);
    expect(j.asset.version).toBe('2.0');
    const names = new Set((j.nodes ?? []).map((n: { name?: string }) => n.name));
    for (const n of NEEDED[name] ?? []) expect(names.has(n), `${name} missing node ${n}`).toBe(true);
    for (const m of j.meshes ?? []) for (const p of m.primitives) expect(p.attributes.COLOR_0, `${name}/${m.name}`).toBeDefined();
  });
  it('the sloop and its outriggers keep the paint/sail material names the cosmetic tint recolours', () => {
    const names = (f: string) => new Set((glbJson(`public/models/${f}.glb`).materials ?? []).map((m: { name: string }) => m.name));
    const sloop = names('tb_coastal_sloop');
    for (const m of ['GC_Plank_4fb39a', 'GC_Wood_f2ead8', 'GC_Cloth_f1e6cc', 'GC_Cloth_c0392b']) expect(sloop.has(m), `sloop ${m}`).toBe(true);
    const out = names('tb_sloop_outriggers');
    for (const m of ['GC_Plank_4fb39a', 'GC_Wood_f2ead8']) expect(out.has(m), `outriggers ${m}`).toBe(true);
    // what buildShip culls / tints on the upgrades: the base sail + tiller materials, the canvas cloth, the rub-strakes
    expect(sloop.has('GC_Wood_9a5a2e')).toBe(true);
    expect(names('tb_upg_canvas_mainsail').has('GC_Cloth_f6ead0')).toBe(true);
    expect(names('tb_upg_copper_hull').has('GC_Metal_c98a12_m9')).toBe(true);
    // the Container Cabin's painted steel and trim, the lantern the wheel moves aside, the cabin it replaces
    for (const mt of ['GC_Steel_4fb39a_m3', 'GC_Steel_f2ead8_m3']) expect(names('tb_upg_container_cabin').has(mt), mt).toBe(true);
    for (const mt of ['GC_Plain_ff9f2e_e2', 'GC_Plank_f2ead8', 'GC_Plank_5e331b']) expect(sloop.has(mt), mt).toBe(true);
  });
  it('the Ironwake keeps the materials its paint cosmetic and Ash Rudder tint', () => {
    const mats = new Set((glbJson('public/models/tb_ironwake.glb').materials ?? []).map((m: { name: string }) => m.name));
    for (const m of ['TBI_Paint', 'TBI_Trim', 'TBI_Wood_dk']) expect(mats.has(m), m).toBe(true);
  });
  it('kits flattened with part() ship unquantized (a quantized node would bake its dequantization scale away)', () => {
    for (const f of ['tb_coast_kit', 'tb_landmark_kit', 'tb_finds_kit', 'tb_fittings_kit']) {
      expect(glbJson(`public/models/${f}.glb`).extensionsUsed ?? [], f).not.toContain('KHR_mesh_quantization');
    }
  });
  it('the cast are people, not block toys: one skinned primitive, 4k+ triangles, a sculpted head, smooth normals', () => {
    const NEED: Record<string, string[]> = { tb_jury_captain: ['Idle', 'Walk', 'Sit', 'Dig', 'Cheer'], tb_jury_raider: ['Idle', 'Attack'], tb_npc_trader: ['Idle', 'Interact'],
      tb_npc_elder: ['Idle', 'Interact'], tb_npc_dockhand: ['Idle', 'Interact'] };
    for (const f of [...CHARACTER_FILES, ...CREW_FILES.map((r) => `tb_crew_${r}`)]) {
      const j = glbJson(`public/models/${f}.glb`);
      const prims = j.meshes.flatMap((m: { primitives: unknown[] }) => m.primitives);
      expect(prims.length, `${f} draws in one call`).toBe(1);
      const p = prims[0] as { attributes: Record<string, number>; indices: number };
      expect(p.attributes.NORMAL, `${f} keeps smooth normals`).toBeDefined();
      expect(p.attributes.JOINTS_0 !== undefined && p.attributes.WEIGHTS_0 !== undefined, f).toBe(true);
      expect(j.accessors[p.indices].count / 3, `${f} triangles`).toBeGreaterThan(4000);
      const clips = (j.animations ?? []).map((a: { name: string }) => a.name);
      for (const c of NEED[f] ?? ['Idle', 'Walk', 'Interact', 'Attack', 'Cheer']) expect(clips, `${f} clip ${c}`).toContain(c);
      // skinned mesh at the scene root (glTF ignores a skinned mesh's parent transform)
      const meshNode = j.nodes.findIndex((n: { mesh?: number }) => n.mesh !== undefined);
      expect(j.nodes.some((n: { children?: number[] }) => (n.children ?? []).includes(meshNode)), `${f} mesh is a root node`).toBe(false);
    }
  });
  it('crew characters are rigged with Mixamo-named bones and an Idle clip', () => {
    for (const r of CREW_FILES) {
      const j = glbJson(`public/models/tb_crew_${r}.glb`);
      expect(j.skins?.length).toBeGreaterThan(0);
      expect((j.animations ?? []).map((a: { name: string }) => a.name)).toContain('Idle');
      expect(j.nodes.some((n: { name?: string }) => /mixamorig:Hips|Hips/.test(n.name ?? ''))).toBe(true);
    }
  });
});
