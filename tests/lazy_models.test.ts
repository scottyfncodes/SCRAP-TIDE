// Lazy upgrade models: every upgrade model file is reachable from an upgrade, and a boat with no upgrades needs none.
import { describe, expect, it } from 'vitest';
import { UPGRADE_MODEL_FILES } from '../src/world/assets';
import { sloopUpgradeFiles } from '../src/ship/shipModel';
import { UPGRADES } from '../src/data/ship';

describe('lazy upgrade models', () => {
  it('a fresh Trimaran (no upgrades) needs no upgrade model files', () => {
    expect(sloopUpgradeFiles([])).toEqual([]);
  });
  // Phase 2, Batch 4: the Trimaran's crane, harpoon, turbine, radar, crate and compass come from the gear kit (fetched
  // by gearFiles); their old files stay on disk but are no longer fetched
  const REPLACED = ['tb_upg_salvage_crane', 'tb_upg_harpoon_turret', 'tb_upg_deck_turbine', 'tb_upg_radar_mast', 'tb_upg_cargo_crates', 'tb_upg_brass_compass'];
  it('every upgrade model file belongs to an upgrade, so buying it is what loads it', () => {
    const all = sloopUpgradeFiles(UPGRADES.map((u) => u.id)).sort();
    expect(all).toEqual(UPGRADE_MODEL_FILES.filter((f) => !REPLACED.includes(f)).sort());
  });
  it('buying one upgrade asks for only its own file', () => {
    expect(sloopUpgradeFiles(['radar_mast'])).toEqual([]);
    expect(sloopUpgradeFiles(['tank_drums'])).toEqual(['tb_upg_fuel_drums']);
    expect(sloopUpgradeFiles(['sail_canvas', 'sail_cutter'])).toEqual(['tb_upg_canvas_mainsail']); // the jib needs no file
  });
});
