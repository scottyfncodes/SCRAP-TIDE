// Modular vessel construction. Every functional upgrade and cosmetic maps to visible parts.
import * as THREE from 'three';
import { ironGeo } from '../world/hearse';
import { paint, xf, merge, vcMat, toonMat, canvasTex, weather } from '../world/materials';
import { buntingGeometry, pennantCount } from './bunting';
import { COSMETIC_MAP, IRONWAKE_AS_FOUND, paintColors, type VesselId } from '../data/ship';
import { item } from '../data/items';
import type { Store } from '../state/store';
import { model, crewModel, part, glowMat, kitGeo, sceneModel, tintModel, cullModel, extractModel, offsetModel, nodeOrigin, bakeModel, tintedPart, tagAccents, type Tint } from '../world/assets';
import type { HelmStation } from '../player/helm';

// ship fittings modelled in MeshCraft (creative/3d-finds/fittings_kit): anchor, paddle, the skiff's rudder and mast, trophies
const FITTINGS = 'tb_fittings_kit';
import { CREW_MAP } from '../data/crew';
import { refitStage } from '../data/renown';
/** how far a reforged skin hangs off its mast's axis (clear of the skiff's 7.5 cm scaffold pole and its 9.5 cm bands) */
export const SKIN_HANG = 0.1;

interface HullSpec {
  L: number; // length
  W: number; // half beam
  D: number; // depth below sheer
  sheer: number; // gunwale height at mid
  bowRise: number;
  transom: number; // stern width factor
}

const HULLS: Record<VesselId, HullSpec> = {
  dinghy: { L: 4.4, W: 0.92, D: 0.75, sheer: 0.55, bowRise: 0.3, transom: 0.72 },
  sloop: { L: 10, W: 1.9, D: 1.5, sheer: 1.2, bowRise: 0.7, transom: 0.65 },
  brig: { L: 12, W: 2.15, D: 1.65, sheer: 1.35, bowRise: 0.85, transom: 0.68 }, // the Salt Barge's frame (code-built stand-in)
  ironwake: { L: 13, W: 1.15, D: 1.5, sheer: 1.3, bowRise: 0.6, transom: 0.7 }, // per hull; two hulls
};
const CAT_OFFSET = 2.7; // Ironwake hull centre offset (x)
const KIT_SCALE: Record<VesselId, number> = { dinghy: 0.62, sloop: 1, brig: 1.1, ironwake: 1.25 };

// GITCRAFT TIDEBREAKERS Coastal Sloop (public/models/tb_coastal_sloop.glb). Its hull is lofted from HULLS.sloop, so it
// shares this file's frame exactly: metres, Y-up, bow +Z, y = 0 at the waterline, scale 1.
const SLOOP_FILE = 'tb_coastal_sloop';
const SLOOP_ROOF = 2.06; // top of the model's cabin roof
const SLOOP_FLAG_MATERIAL = 'GC_Cloth_0a2142'; // the model's masthead pennant (swapped for an equipped flag cosmetic)
// The outrigger floats + cross-beams, modelled for the sloop in MeshCraft (creative/3d-sloop/outriggers), in the same frame.
const OUTRIGGER_FILE = 'tb_sloop_outriggers';
// Captain at the helm: in the cockpit between the cabin's after wall (z -3.7) and the transom, beside the tiller.
// Seated on an upturned crate to starboard of it, left hand on the tiller.
const SLOOP_HELM = new THREE.Vector3(-0.33, 0, -4.3);
// ...and with the ship's wheel fitted: standing to starboard of the wheel, clear of its rim, left hand on a spoke
const SLOOP_WHEEL_HELM = new THREE.Vector3(-0.92, 0, -4.6);
// the model's stern lantern hangs 3 cm in front of the wheel hub; with the wheel fitted it moves onto the starboard rail
const SLOOP_LANTERN = 'GC_Plain_ff9f2e_e2';
const SLOOP_LANTERN_SHIFT = new THREE.Vector3(1.25, -0.69, -0.1);
const CONTAINER_FILE = 'tb_upg_container_cabin';
const CONTAINER_ROOF = 2.28; // its roof: the solar array, radar and spotlight stand 0.22 m higher on it
// the model's cabin (walls, roof, portholes), replaced by the Container Cabin
const SLOOP_CABIN = ['GC_Plank_f2ead8', 'GC_Plank_5e331b', 'GC_Metal_f4c542_m9'];
const inCabin = (c: THREE.Vector3) => Math.abs(c.x) < 1.2 && c.y > 0.95 && c.y < 2.2 && c.z > -3.9 && c.z < -1.3;

/**
 * The rest of the Trimaran's upgrades (MeshCraft, creative/3d-sloop/upgrades), modelled in the sloop's own frame and
 * laid out together so that none overlaps another, the helm, the wheel or the captain with everything fitted (an
 * overlap audit in Blender checks every pair, with the moving parts swept through their range). Static nodes join
 * the ship's batched kit mesh; `pivot` is a moving part the game turns. `roof` nodes stand on the cabin roof.
 */
const SLOOP_KIT: Record<string, { file: string; body?: string[]; pivot?: string; roof?: string[]; restY?: number }> = {
  solar_array: { file: 'tb_upg_solar_array', body: ['tb_upg_solar_array_mesh'], roof: ['tb_upg_solar_array_mesh'] },
  radar_mast: { file: 'tb_upg_radar_mast', body: ['tb_upg_radar_mast_mesh'], pivot: 'radar_scanner', roof: ['tb_upg_radar_mast_mesh', 'radar_scanner'] },
  deck_turbine: { file: 'tb_upg_deck_turbine', body: ['tb_upg_deck_turbine_mesh'], pivot: 'deck_turbine_rotor' },
  fishing_rig: { file: 'tb_upg_fishing_rig', body: ['tb_upg_fishing_rig_mesh'] },
  engine_outboard: { file: 'tb_upg_outboard', body: ['tb_upg_outboard_mesh'] },
  engine_twin: { file: 'tb_upg_twin_diesel', body: ['tb_upg_twin_diesel_mesh'] },
  harpoon_turret: { file: 'tb_upg_harpoon_turret', body: ['tb_upg_harpoon_turret_mesh'], pivot: 'harpoon_mount' },
  salvage_crane: { file: 'tb_upg_salvage_crane', pivot: 'salvage_crane', restY: -Math.PI / 2 },
  tank_drums: { file: 'tb_upg_fuel_drums', body: ['tb_upg_fuel_drums_mesh'] },
  cargo_net: { file: 'tb_upg_cargo_nets', body: ['tb_upg_cargo_nets_mesh'] },
  hull_armor: { file: 'tb_upg_armour_plating', body: ['tb_upg_armour_plating_mesh'] },
  deck_lights: { file: 'tb_upg_deck_lights', body: ['deck_lights_strings', 'deck_spotlight'], roof: ['deck_spotlight'] },
};

/**
 * The sloop's upgrade models (GITCRAFT TIDEBREAKERS 3D package), each modelled at its socket's origin. An owned
 * upgrade mounts as a child of its socket_* node; if its file failed to load, the code-built part is drawn instead.
 */
const SLOOP_UPGRADES: Record<string, { file: string; socket: string; at?: [number, number, number] }> = {
  sail_canvas: { file: 'tb_upg_canvas_mainsail', socket: 'socket_sail' },
  // the crates' rope hoop rises to 2.48 m on the centreline, through the boom (2.37 m): sit them 0.5 m to starboard
  cargo_crate: { file: 'tb_upg_cargo_crates', socket: 'socket_storage', at: [0.5, 0, 0] },
  // socket_navigation is 0.3 m inside the cabin's front wall: stand the binnacle just forward of it
  compass_brass: { file: 'tb_upg_brass_compass', socket: 'socket_navigation', at: [0, 0, 0.42] },
  rudder_ash: { file: 'tb_upg_wheel_rudder', socket: 'socket_steering' },
  hull_copper: { file: 'tb_upg_copper_hull', socket: 'socket_hull' },
};
const SLOOP_MAST_Z = 1.0; // the model's mast (socket_sail)

// The Patchwork Skiff (public/models/tb_patchwork_skiff.glb, MeshCraft, creative/3d-skiff): the starter boat as a
// scrap-welded raider skiff (mismatched strakes, riveted corrugated patches, a spiked bumper ram, oil-drum sponsons,
// tyre fenders, a car-seat helm). Lofted from HULLS.dinghy, so it shares this file's frame at scale 1: it replaces the
// procedural hull, floorboards and thwarts; the captain's seat, crew spots, mast step and upgrades keep their places.
const SKIFF_FILE = 'tb_patchwork_skiff';
/**
 * The reforged Patchwork Skiff (creative/3d-reforged/skiff, docs/reforged): a cut-down pickup bolted across a tanker's
 * saddle tank and three plastic drums, in the dinghy's frame at scale 1. The boat as found is one node; every upgrade,
 * the rudder and the refit dress are nodes of the same file, modelled in place, and the ones she has earned are baked
 * into her batched mesh (one draw call). The moving kit parts (crane, harpoon, turbine, radar) stand on welded seats
 * that are nodes too. Numbers here mirror the layout block at the top of build_skiff.py.
 */
/**
 * A reforged vessel (docs/reforged): one model file in the vessel's own frame, the boat as found plus a node per
 * upgrade, seat and refit stage, baked into her batched mesh as she earns them. The numbers mirror the layout block
 * at the top of the vessel's build script (creative/3d-reforged/<vessel>/build_<vessel>.py); change them together.
 */
interface ReforgedBase {
  file: string;
  body: string;
  /** the rudder node (baked, scaled about `rudderPivot` by the Wide-Blade Rudder) */
  rudder: string;
  rudderPivot: THREE.Vector3;
  /** a twin hull's second rudder: its node and pivot */
  rudder2?: { node: string; pivot: THREE.Vector3 };
  rudderGrow: number;
  /** the deck crew stand on, and the rail the bunting is dressed to */
  floor: number;
  rail: number;
  mastZ: number;
  /** where the mast is stepped, and its height by sail tier */
  mastBase: number;
  mastH: readonly [number, number, number];
  /** the mast is part of her own file (else the scaffold-pole fitting is stretched to height) */
  ownMast: boolean;
  nodes: Record<string, string>;
  /** the paint cosmetic's two roles (material names): colour 1, colour 2 */
  paint: readonly [string, string];
  /** crew stations: [x, z] on `floor`, or [x, z, y] */
  crew: readonly (readonly number[])[];
  /** wire from these points to the masthead (none when her file carries its own stays) */
  shrouds: readonly (readonly [number, number, number])[];
  trophies: readonly (readonly [number, number, number])[];
  anchor: readonly [number, number, number];
  /** her name, stencilled at [x, y, z] */
  nameplate: readonly [number, number, number];
  /** where the bunting from the masthead comes down, port side (mirrored to starboard) */
  bunting: readonly [number, number, number];
  /** where it is dressed from, when not the masthead (the barge's: her tug's mast, clear of the sign gantries) */
  buntingTop?: readonly [number, number, number];
  /** half-beam of her waterline footprint (collisions, the sea's cut-out) */
  halfBeam: number;
  /** the skiff's windscreen header and roll bar */
  head?: number;
  /**
   * a steering wheel of her own, in her file: its node, hub, the lean of its column back from vertical (toward the
   * driver) and the radius the hands hold; the game turns it about the column. The captain sits at `seat`, or (`stand`)
   * stands there.
   */
  wheel?: { node: string; hub: THREE.Vector3; tilt: number; radius: number; stand?: boolean };
  seat?: THREE.Vector3;
  /** guns of the broadside (the Brig's harpoon mounts on both rails): each [x, y, z] on a seat of her own, aimed abeam */
  broadside?: readonly (readonly [number, number, number])[];
  /**
   * a blunt hull's wake points (else the defaults, made for a pointed bow and a narrow transom): `stern`, her aft-most
   * point at the water (rudder included), behind which the stern foam starts; `bowSpray`, [half-width, z] where spray
   * leaves her bow, ahead of it rather than beside a slab side
   */
  stern?: number;
  bowSpray?: readonly [number, number];
}

/** One sign skin pivoting on the mast above the hull: the skiff's billboard, the Trimaran's pylon sign. */
interface SkinRig {
  /**
   * the sign skin she sails under: its lower edge, and by sail tier its fore edge, aft edge, height and (optionally)
   * its own lower edge
   */
  sailFoot: number;
  sail: readonly (readonly [number, number, number] | readonly [number, number, number, number])[];
  /**
   * the stock rig (no sail upgrade): a corner torn off its frame and hung from one pole (the skiff), or a smaller skin
   * lashed whole between a head tube and a foot boom, laced to the mast (the Trimaran)
   */
  stockSail?: 'torn' | 'lashed';
  /** running rigging down to this height: a sheet from the skin's aft foot and a tack line from its fore foot */
  rigTo?: number;
  /** the Cutter Rig's tarp jib: its tack, forward of the mast and below the skin's foot */
  jibTack: readonly [number, number];
  /** the sign the skin was cut from: a wide billboard, or a tall roadside pylon sign */
  skin: 'billboard' | 'pylon';
}

/**
 * A motorway "butterfly" sign structure used as a mast (the Salt Barge's): a column on a slew ring (in her file) and,
 * built here, a truss arm across its head with the motorway sign hung under it and, by sail tier, a billboard skin on a
 * second arm below. The whole structure turns with the trim; it sits athwartships at rest, faces aft, like a square
 * sail on its yard.
 */
export interface Gantry {
  /** the column's station, and its head: the top chord of the truss arm */
  z: number;
  top: number;
  /** the arm's half-length and depth */
  arm: number;
  depth: number;
  /** the motorway sign: half-width, height; its face colour and lettering (faded to what survived) */
  sign: readonly [number, number];
  face: string;
  legend: readonly string[];
  /** by sail tier, the billboard skin under the sign: [half-width, height], or null (none at that tier) */
  skins: readonly (readonly [number, number] | null)[];
}
interface GantryRig {
  gantries: readonly Gantry[];
  /** the Cutter Rig's jib: from the head of gantry `from` (its column) down to a tack at [z, y] on the stem */
  jib: { from: number; tack: readonly [number, number]; foot: number };
}
/**
 * A wind-turbine blade stood on its root as a rigid wing sail (the Ironwake's), turning on its own pitch bearing, with a
 * lorry's curtain side laced along its trailing edge as a flap. Built here, by sail tier: the stock rig is a snapped
 * blade, the Canvas Mainsail a whole one under a bigger flap, the Cutter Rig adds a shorter blade forward.
 */
export interface Blade {
  /** the bearing's station and the blade's foot; the root's radius (its bolt circle) and the widest chord */
  z: number;
  foot: number;
  root: number;
  chord: number;
  /** by sail tier, the length standing, or null (none at that tier); `snap` is the length of the whole blade it broke from */
  span: readonly (number | null)[];
  snap?: number;
  /** by sail tier, the flap: [foot height, height, width past the trailing edge], or null */
  flap: readonly (readonly [number, number, number] | null)[];
}
interface BladeRig {
  blades: readonly Blade[];
}
export type ReforgedSpec = ReforgedBase & (SkinRig | GantryRig | BladeRig);

export const REFORGED_SKIFF = {
  file: 'tb_patchwork_skiff',
  body: 'tb_patchwork_skiff_mesh',
  rudder: 'skiff_rudder',
  rudderGrow: 1.3,
  ownMast: false,
  skin: 'billboard',
  sail: [[-0.3, 1.12, 1.96], [-0.5, 1.5, 2.9], [-0.55, 1.65, 3.4]],
  jibTack: [-1.42, -0.5],
  floor: 0.43, // cab and bed floor: the old helm height
  mastBase: 0.43,
  rail: 0.88, // bed rail
  head: 1.64, // windscreen header and roll bar
  mastZ: 0.75,
  mastH: [3.6, 4.6, 5.2], // by sail tier: the sail flies above the cab frame, so the mast is taller than the old one
  sailFoot: 1.92,
  rudderPivot: new THREE.Vector3(0, 0.9, -2.25),
  /** upgrade id -> the node of the skiff file that is that upgrade */
  nodes: {
    engine_outboard: 'up_engine_outboard', engine_twin: 'up_engine_twin', hull_copper: 'up_hull_copper', hull_armor: 'up_hull_armor',
    cargo_crate: 'up_cargo_crate', cargo_net: 'up_cargo_net', tank_drums: 'up_tank_drums', compass_brass: 'up_compass',
    cabin_container: 'up_cabin', solar_array: 'up_solar', deck_lights: 'up_lights', fishing_rig: 'up_fishing',
    radar_mast: 'mount_radar', deck_turbine: 'mount_turbine', salvage_crane: 'mount_crane', harpoon_turret: 'mount_harpoon',
    // the vehicles' cradles (Phase 2): the runner rides over the starboard drums, the balloon over the port tank
    wr_runner: 'mount_runner', bl_balloon: 'mount_balloon',
  } as Record<string, string>,
  /** paint cosmetic: colour 1 repaints the truck's own panels, colour 2 her rail caps, bumpers and the tank's band */
  paint: ['GC_Steel_eae0c6_m3', 'GC_Steel_8e9a97_m3'],
  crew: [[0.3, 0.3], [0, -0.55], [-0.3, 0.3]],
  shrouds: [[0.6, 1.66, -0.1], [-0.6, 1.66, -0.1], [0, 1.0, 2.2]],
  trophies: [[0, 0.93, 1.9]], // the hood ornament
  anchor: [0.52, 0.56, 2.26], // hung on the bull bar
  nameplate: [0, 0.63, -2.075], // stencilled across the tailgate
  bunting: [0.7, 0.88 + 0.04 - 0.3, -1.98],
  halfBeam: 1.02, // her footprint is her two floats, wider than the old plank hull
} as const satisfies ReforgedSpec;

/**
 * The reforged Scrap Trimaran (creative/3d-reforged/trimaran, docs/reforged/reopened): the front two thirds of a
 * school bus on a floating-dock pontoon, two aircraft drop tanks for floats on highway guardrail laid across her old
 * axle lines, a street-lamp column for a mast, under the skin of a tall roadside sign. In the sloop's frame at scale
 * 1. She steers with the bus's own wheel, moved aft with the driver's seat (`trimaran_wheel`, turned by the game).
 */
export const REFORGED_TRIMARAN = {
  file: 'tb_scrap_trimaran',
  body: 'tb_scrap_trimaran_mesh',
  rudder: 'trimaran_rudder',
  rudderPivot: new THREE.Vector3(0, 0.5, -5.07),
  rudderGrow: 1.3,
  floor: 0.58, // the pontoon's aft deck
  rail: 1.43, // the aft deck's scaffold rail
  mastZ: 1.0,
  mastBase: 0.95, // the lamp column stands on the bus floor
  mastH: [8.65, 8.65, 8.65], // a lamp column does not grow: the sign does
  ownMast: true,
  skin: 'pylon',
  sailFoot: 3.75, // clear of the roof and everything on it
  // the stock skin is smaller and set lower (clear of the solar panels); the Canvas Mainsail is the whole sign
  sail: [[-0.25, 1.85, 3.2, 3.5], [-0.35, 2.2, 4.6], [-0.4, 2.5, 5.2]],
  stockSail: 'lashed',
  rigTo: 3.32, // the roof's crown
  jibTack: [-1.85, -0.35], // to the windscreen header: the jib stays above the roof
  /** the steering wheel: its node, hub and column axis (toward the driver), and the rim the captain holds */
  wheel: { node: 'trimaran_wheel', hub: new THREE.Vector3(0, 1.5, -3.75), tilt: (56 * Math.PI) / 180, radius: 0.31 },
  seat: new THREE.Vector3(0, 0.58, -4.3),
  nodes: {
    engine_outboard: 'up_engine_outboard', engine_twin: 'up_engine_twin', hull_copper: 'up_hull_copper', hull_armor: 'up_hull_armor',
    cargo_crate: 'up_cargo_crate', cargo_net: 'up_cargo_net', tank_drums: 'up_tank_drums', compass_brass: 'up_compass',
    cabin_container: 'up_cabin', solar_array: 'up_solar', deck_lights: 'up_lights', fishing_rig: 'up_fishing',
    radar_mast: 'mount_radar', deck_turbine: 'mount_turbine', salvage_crane: 'mount_crane', harpoon_turret: 'mount_harpoon',
    // the vehicles stow where they always did (src/game/vehicles.ts): the balloon on a pallet over the port tank, the
    // runner tied alongside the starboard tank
    wr_runner: 'mount_runner', bl_balloon: 'mount_balloon',
  } as Record<string, string>,
  /** paint cosmetic: colour 1 repaints the bus's yellow panels, colour 2 her black rub rails, bumper and trim */
  paint: ['GC_Steel_e2a12c_m3', 'GC_Steel_2b2e33_m3'],
  // two berths on the aft deck, either side of the helm (the roof is under the sails' sweep); the cabin refit's two
  // more are inside the bus, in its aisle, seen through the rear doorway
  crew: [[0.92, -4.35], [-0.92, -4.35], [0, -1.75, 0.95], [0, -1.02, 0.95]],
  shrouds: [], // her stays are in her file, from the roof's corners
  // the bonnet, either side of the harpoon's rim, and the top of the starboard guardrail
  trophies: [[0.55, 1.97, 3.12], [-0.55, 1.97, 3.12], [-2.9, 0.93, -1.55]],
  anchor: [0.95, 0.95, 4.33], // hung on the bumper
  nameplate: [0, 0.25, -4.97], // on the pontoon's transom
  bunting: [1.15, 1.43, -4.6],
  halfBeam: HULLS.sloop.W * 0.82, // the footprint she always had: collisions are unchanged
} as const satisfies ReforgedSpec;
export const TRIMARAN_FILE = REFORGED_TRIMARAN.file;

/**
 * The reforged Salt Barge (creative/3d-reforged/barge, docs/reforged/reopened): a harbour bunker barge with a scrapped
 * tug's house landed on her stern deck, under two motorway sign gantries that turn on crane slew rings. In the Brig's
 * frame at scale 1. The captain stands at the tug's aft control station and steers with its wheel (`barge_wheel`).
 */
export const REFORGED_BARGE = {
  file: 'tb_salt_barge',
  body: 'tb_salt_barge_mesh',
  rudder: 'barge_rudder',
  rudderPivot: new THREE.Vector3(0, 0.4, -6.2),
  rudderGrow: 1.3,
  floor: 1.33, // the deck: the Brig's old deck height
  rail: 2.25, // the stern rail
  mastZ: 0.8, // the main gantry's column (the Brig's mainmast station)
  mastBase: 1.33,
  mastH: [9.42, 9.42, 9.42], // to the flag pole above the main gantry's arm: a sign column does not grow, its signs do
  ownMast: true,
  // the gantries (their columns are in her file): the arm's top chord, half-length and depth; the motorway sign under it;
  // by sail tier the billboard skin under that (the stock rig: a small skin on the main gantry only)
  gantries: [
    { z: 0.8, top: 9.92, arm: 2.5, depth: 0.5, sign: [2.2, 2.05], face: '#2f6b4f', legend: ['11', 'DOCKS', 'Port Wharf  ↑'], skins: [[1.5, 1.6], [2.0, 2.3], [2.2, 2.75]] },
    { z: 3.36, top: 8.38, arm: 2.1, depth: 0.45, sign: [1.8, 1.75], face: '#2f5e8e', legend: ['', 'SOUTH', '← Coast Rd'], skins: [null, [1.6, 2.0], [1.8, 2.3]] },
  ],
  jib: { from: 1, tack: [6.0, 2.6], foot: 3.45 }, // from the fore column's head to the stem, clear of the bow gun
  /** the tug's wheel: hub on its shaft out of the console, upright; the captain stands to it (the Ironwake's reach) */
  wheel: { node: 'barge_wheel', hub: new THREE.Vector3(0, 2.73, -4.51), tilt: 0, radius: 0.4, stand: true },
  seat: new THREE.Vector3(0, 1.28, -4.95),
  nodes: {
    engine_outboard: 'up_engine_outboard', engine_twin: 'up_engine_twin', hull_copper: 'up_hull_copper', hull_armor: 'up_hull_armor',
    cargo_crate: 'up_cargo_crate', cargo_net: 'up_cargo_net', tank_drums: 'up_tank_drums', compass_brass: 'up_compass',
    cabin_container: 'up_cabin', solar_array: 'up_solar', deck_lights: 'up_lights', fishing_rig: 'up_fishing',
    radar_mast: 'mount_radar', deck_turbine: 'mount_turbine', salvage_crane: 'mount_crane', harpoon_turret: 'mount_harpoon',
    // the vehicles hang where they always did (src/game/vehicles.ts), from davits of her own
    wr_runner: 'mount_runner', bl_balloon: 'mount_balloon',
  } as Record<string, string>,
  /** paint cosmetic: colour 1 repaints her black sides, colour 2 the tug's orange band and trim */
  paint: ['GC_Steel_30353a_m3', 'GC_Steel_d9733a_m3'],
  // three berths: beside the helm, amidships between the domes, on the foredeck; the cabin refit's two more on the
  // side decks by the tug's house
  crew: [[1.0, -4.9], [-0.35, 2.0], [0.3, 4.25], [1.6, -1.65], [-1.6, -3.3]],
  shrouds: [], // sign columns stand on their own
  // the wheelhouse roof, the windlass on the foredeck (under the jib's sweep), the port stern bitts
  trophies: [[-0.6, 4.23, -2.2], [0, 1.86, 4.85], [1.35, 1.735, -5.5]],
  anchor: [1.96, 0.85, 5.1], // hung at the port bow's hawse
  nameplate: [0, 1.85, -5.92], // a name board lashed to the stern rail
  bunting: [1.75, 1.33, -5.9],
  buntingTop: [0, 6.2, -2.45], // the tug's mast: a dressing line clear of the gantries
  halfBeam: HULLS.brig.W * 0.82, // the footprint she always had: collisions are unchanged
  broadside: [[1.62, 1.92, 0.6], [-1.62, 1.92, 0.6]],
  // a barge's wake: the stern foam starts behind her sign-blade rudder (to z -7.44 with the Wide-Blade Rudder), and the
  // bow spray leaves her blunt bow ahead of the headlog, not beside her slab sides
  stern: -7.45,
  bowSpray: [1.1, 6.9],
} as const satisfies ReforgedSpec;
export const BARGE_FILE = REFORGED_BARGE.file;

/**
 * The reforged Ironwake (creative/3d-reforged/ironwake, docs/reforged/reopened): a wind farm's crew-transfer catamaran
 * sailing on one of its turbine's blades, which stands in the turbine's cast hub on her deck; Bailey-bridge crossbeams, a
 * container crane's cab for a wheelhouse, a lorry's dash and wheel in the open, two blade tips for rudders. Her hulls
 * are HULLS.ironwake's own surface at CAT_OFFSET, so buoyancy, collisions and wake are unchanged.
 */
const IRON_Z = -HULLS.ironwake.L / 2 - 0.07;
export const REFORGED_IRONWAKE = {
  file: 'tb_ironwake',
  body: 'ironwake_body',
  rudder: 'ironwake_rudder_starboard',
  rudderPivot: new THREE.Vector3(-CAT_OFFSET, 1.75, IRON_Z),
  rudder2: { node: 'ironwake_rudder_port', pivot: new THREE.Vector3(CAT_OFFSET, 1.75, IRON_Z) },
  rudderGrow: 1.35,
  floor: 1.42, // the bridge deck
  rail: 2.32,
  mastZ: 0.8, // the hub (the old mast's station)
  mastBase: 1.42,
  mastH: [9.0, 12.5, 12.5], // to the flag's whip on the blade's tip
  ownMast: true,
  blades: [
    { z: 0.8, foot: 3.02, root: 0.56, chord: 2.0, span: [7.0, 10.6, 10.6], snap: 10.6, flap: [[5.0, 2.7, 1.05], [5.0, 5.4, 1.5], [5.0, 6.4, 1.65]] },
    { z: 3.95, foot: 2.26, root: 0.36, chord: 1.35, span: [null, null, 7.4], flap: [null, null, null] },
  ],
  /** the lorry's wheel, on the dash: the hub, height and reach the Ironwake always had */
  wheel: { node: 'ironwake_wheel', hub: new THREE.Vector3(1.3, 2.82, -5.32), tilt: 0, radius: 0.4, stand: true },
  seat: new THREE.Vector3(1.3, 1.37, -5.76),
  nodes: {
    engine_outboard: 'up_engine_outboard', engine_twin: 'up_engine_twin', hull_copper: 'up_hull_copper', hull_armor: 'up_hull_armor',
    cargo_crate: 'up_cargo_crate', cargo_net: 'up_cargo_net', tank_drums: 'up_tank_drums', compass_brass: 'up_compass',
    cabin_container: 'up_cabin', solar_array: 'up_solar', deck_lights: 'up_lights', fishing_rig: 'up_fishing',
    radar_mast: 'mount_radar', deck_turbine: 'mount_turbine', salvage_crane: 'mount_crane', harpoon_turret: 'mount_harpoon',
    // the vehicles hang where they always did (src/game/vehicles.ts), from davits of her own
    wr_runner: 'mount_runner', bl_balloon: 'mount_balloon',
  } as Record<string, string>,
  /** paint cosmetic: colour 1 repaints her steel sides, colour 2 the red-lead wale and roller yokes */
  paint: ['GC_Steel_a2a59c_m3', 'GC_Steel_8c4b3b_m3'],
  // four berths, and the cabin refit's two more (at the container's door, and by the hub)
  crew: [[2.2, -0.6], [-1.9, 1.7], [0.3, -5.5], [1.7, -3.0], [-2.5, -1.1], [1.7, 2.0]],
  shrouds: [], // a blade stands on its root
  // the port hull's hatch, both foredecks, the starboard hatch
  trophies: [[3.0, 1.47, 1.6], [-2.7, 1.67, 4.3], [2.7, 1.67, 4.3], [-3.0, 1.47, -0.9]],
  anchor: [3.3, 0.95, 4.9], // hung at the port bow
  nameplate: [0, 0.94, -6.12], // wired to the aft Bailey panel
  bunting: [3.4, 1.42, -5.7],
  halfBeam: HULLS.ironwake.W * 0.82, // the footprint she always had, per hull: collisions are unchanged
} as const satisfies ReforgedSpec;
export const IRONWAKE_FILE = REFORGED_IRONWAKE.file;
/** The reforged vessels: every hull in the fleet. */
const REFORGED: Partial<Record<VesselId, ReforgedSpec>> = { dinghy: REFORGED_SKIFF, sloop: REFORGED_TRIMARAN, brig: REFORGED_BARGE, ironwake: REFORGED_IRONWAKE };

/** Bake `nodes` of a model clone into `solid`/`glow`, scaled about `about` (a mast stretched to its height, a bigger rudder). */
function bakeScaled(root: THREE.Object3D, nodes: string[], about: THREE.Vector3, scale: THREE.Vector3, solid: THREE.BufferGeometry[], glow: THREE.BufferGeometry[]) {
  const s: THREE.BufferGeometry[] = [];
  const g: THREE.BufferGeometry[] = [];
  bakeModel(root, s, g, { only: nodes });
  const m = new THREE.Matrix4().makeTranslation(about.x, about.y, about.z).multiply(new THREE.Matrix4().makeScale(scale.x, scale.y, scale.z)).multiply(new THREE.Matrix4().makeTranslation(-about.x, -about.y, -about.z));
  for (const x of s) solid.push(x.applyMatrix4(m));
  for (const x of g) glow.push(x.applyMatrix4(m));
}

/**
 * The reforged gear kit (public/models/tb_gear_kit.glb, creative/3d-reforged/gear): the four upgrades that move, as
 * fleet-wide machines. Each is modelled about its own mounting flange (y up, +Z forward, metres) and stands on a seat
 * the vessel supplies; `fixed` nodes are baked into the hull batch, `moving` is the node the game turns (its origin is
 * its pivot). A vessel adopts the kit by giving each machine a seat: position, heading and scale.
 */
export const GEAR_FILE = 'tb_gear_kit';
export const GEAR: Record<string, { fixed: string[]; moving: string }> = {
  salvage_crane: { fixed: [], moving: 'gear_crane' }, // the whole crane slews on its base
  harpoon_turret: { fixed: ['gear_harpoon_base'], moving: 'gear_harpoon' },
  deck_turbine: { fixed: ['gear_turbine'], moving: 'gear_turbine_rotor' },
  radar_mast: { fixed: ['gear_radar'], moving: 'gear_radar_scanner' },
};
/** Where each machine stands on a vessel that uses the kit: [x, y, z], heading, scale, and the seat node under it. */
type GearSeat = { at: [number, number, number]; ry?: number; s?: number; base?: string };
const GEAR_SEATS: Partial<Record<VesselId, Record<string, GearSeat>>> = {
  dinghy: {
    salvage_crane: { at: [-0.42, REFORGED_SKIFF.floor + 0.15, -0.74], ry: -Math.PI / 2 }, // on mount_crane's wheel rim, jib out to starboard
    harpoon_turret: { at: [0, 1.14, 1.42] }, // on mount_harpoon's rim, through the bonnet
    deck_turbine: { at: [-0.6, REFORGED_SKIFF.rail + 0.06, -1.9] }, // in mount_turbine's collar, starboard tailgate corner
    radar_mast: { at: [0.6, REFORGED_SKIFF.rail + 0.06, -1.9] }, // in mount_radar's collar, port tailgate corner
  },
  // the reforged Trimaran: the crane on a wheel rim on the roof, the turbine in a collar at the roof's rear port corner,
  // the radar on the aft rail's port corner (clear of the sails' sweep), the harpoon on a rim through the bonnet
  sloop: {
    salvage_crane: { at: [-0.62, 3.37, -1.2], ry: -Math.PI / 2, s: 1.35 },
    harpoon_turret: { at: [0, 2.05, 3.55], s: 1.35 },
    deck_turbine: { at: [0.78, 3.24, -1.95], s: 1.35 },
    radar_mast: { at: [1.12, 1.4, -4.65], s: 1.35 },
  },
  // the reforged barge: the crane on her own hose crane's pedestal, jib out over the starboard side; the harpoon on a
  // pedestal behind the bow plate; the turbine on a pole at the starboard quarter; the radar on the tug house's roof
  brig: {
    salvage_crane: { at: [-1.45, 1.875, -1.4], ry: -Math.PI / 2, s: 1.5 },
    harpoon_turret: { at: [0, 1.92, 5.5], s: 1.4 },
    deck_turbine: { at: [-1.55, 2.75, -4.85], s: 1.5 },
    radar_mast: { at: [0.95, 3.09, -3.65], s: 1.4 },
  },
  // the reforged Ironwake: the crane on the starboard deck, jib out over the side; the harpoon on the catwalk's end; the
  // turbine and the radar on poles at the two quarters
  ironwake: {
    salvage_crane: { at: [-2.9, 2.085, 0.55], ry: -Math.PI / 2, s: 1.55 },
    harpoon_turret: { at: [0, 1.895, 5.0], s: 1.4 },
    deck_turbine: { at: [3.2, 2.78, -5.95], s: 1.5 },
    radar_mast: { at: [-3.2, 2.78, -5.95], s: 1.4 },
  },
};
/**
 * The bigger vessels (Phase 2, Batch 4) seat the same four machines on mounts from the kit, one tier each: how well the
 * mount is made is the fleet's progression (t1 rigged, t2 fitted, t3 engineered; creative/3d-reforged/gear). The kit
 * also carries their fittings: the crate, the compass, the fuel drums and the helm console.
 */
const FLEET_TIER: Partial<Record<VesselId, { tier: number; s: number }>> = { sloop: { tier: 1, s: 1.45 }, brig: { tier: 2, s: 1.6 }, ironwake: { tier: 3, s: 1.75 } };
const FLEET_FITTINGS = ['cargo_crate', 'compass_brass', 'tank_drums'];
/** The lazily loaded gear kit, if this vessel uses it and owns one of its machines (or, on the bigger vessels, a fitting). */
export function gearFiles(vessel: VesselId, owned: readonly string[]): string[] {
  // (the Trimaran keeps the fleet rule below: her reforged file seats the machines, the older model the fittings too)
  const seats = vessel === 'dinghy' ? GEAR_SEATS[vessel] : null;
  if (seats) return owned.some((id) => id in seats) ? [GEAR_FILE] : [];
  if (!FLEET_TIER[vessel]) return [];
  // the Brig and the Ironwake always carry the kit's helm console
  return vessel !== 'sloop' || owned.some((id) => id in GEAR || FLEET_FITTINGS.includes(id)) ? [GEAR_FILE] : [];
}

/** The upgrade model files the Trimaran needs for these owned upgrades (loaded lazily: see world/assets.ts). */
export function sloopUpgradeFiles(owned: readonly string[]): string[] {
  const files = new Set<string>();
  for (const id of owned) {
    if (id in GEAR || FLEET_FITTINGS.slice(0, 2).includes(id)) continue; // the gear kit carries these now (Batch 4)
    const f = SLOOP_UPGRADES[id]?.file ?? SLOOP_KIT[id]?.file ?? (id === 'cabin_container' ? CONTAINER_FILE : null);
    if (f) files.add(f);
  }
  return [...files];
}
// the model's base mainsail and its band (the jib, forward of the mast, shares the cloth material)
const SLOOP_SAIL_CLOTH = 'GC_Cloth_f1e6cc';
const SLOOP_SAIL_BAND = 'GC_Cloth_c0392b';
/** every cloth material of the sloop's sails: base mainsail + jib, the mainsail band, the Canvas Mainsail upgrade */
const SLOOP_CLOTH = [SLOOP_SAIL_CLOTH, SLOOP_SAIL_BAND, 'GC_Cloth_f6ead0'];
// the model's tiller: on the centreline between the cabin and the transom (rails share the material, far outboard)
const SLOOP_TILLER_WOOD = 'GC_Wood_9a5a2e';
const isTiller = (c: THREE.Vector3) => Math.abs(c.x) < 0.15 && c.y > 1.25 && c.y < 2.0 && c.z < -3.25 && c.z > -4.8;

/**
 * The models were built in Seafoam Green paint with Red Stripe sails; these are the materials that carry those
 * colours, so every paint and sail cosmetic recolours them (the cabin, deck, spars and fittings keep their own colours).
 */
function cosmeticTints(paint: string[], sail: string[]): Record<string, Tint> {
  return {
    GC_Plank_4fb39a: paint[0], // hull planking (and the outrigger floats)
    GC_Wood_f2ead8: paint[1], // trim band along the gunwale (and the floats)
    GC_Cloth_f1e6cc: sail[0], // mainsail + jib cloth
    GC_Cloth_c0392b: sail[1], // the mainsail's band
    // Canvas Mainsail upgrade: the sail cosmetic, with its second colour as a band where the base sail has one
    GC_Cloth_f6ead0: { base: sail[0], band: sail[1], from: 0.3, to: 0.5 },
    // Copper-Banded Hull: the sheathing stays copper; its rub-strakes are painted in the trim colour
    GC_Metal_c98a12_m9: paint[1],
    // Container Cabin: painted steel in the hull colour, corner posts and rails in the trim colour
    GC_Steel_4fb39a_m3: paint[0],
    GC_Steel_f2ead8_m3: paint[1],
  };
}

/** The sloop model with its socket_* nodes intact, or null (procedural fallback) if the GLB failed to load. */
function sloopModel() {
  const root = sceneModel(SLOOP_FILE, { shadows: true, side: THREE.DoubleSide });
  const boat = root?.getObjectByName('tidebreakers_coastal_sloop');
  if (!root || !boat) return null;
  root.updateMatrixWorld(true);
  const at = (n: string) => root.getObjectByName(n)?.getWorldPosition(new THREE.Vector3()) ?? null;
  const deck = at('socket_storage');
  const flag = at('socket_flag');
  if (!deck || !flag) return null;
  let pennant: THREE.Object3D | null = null;
  root.traverse((o) => {
    if (o.userData.srcMaterial === SLOOP_FLAG_MATERIAL) pennant = o;
  });
  return { root, deckY: deck.y, flag, pennant: pennant as THREE.Object3D | null };
}

const PATCH = [new THREE.Color('#a24b21'), new THREE.Color('#7f8a94'), new THREE.Color('#2f6fb0')];

/** Lofted hull surface with plank striping and scrap patches. Bow points +z. */
function hullGeometry(h: HullSpec, color: string, trim: string) {
  const nu = 22;
  const nv = 12;
  const pos: number[] = [];
  const col: number[] = [];
  const c1 = new THREE.Color(color);
  const c2 = new THREE.Color(color).multiplyScalar(0.86);
  const ct = new THREE.Color(trim);
  const P = (u: number, v: number) => {
    // u: 0 stern → 1 bow, v: -1..1 port→starboard around the bottom
    const width = h.W * (u < 0.45 ? h.transom + (1 - h.transom) * Math.sin((u / 0.45) * Math.PI * 0.5) : Math.cos(((u - 0.45) / 0.55) * Math.PI * 0.5) ** 0.85);
    const sheerY = h.sheer + h.bowRise * Math.pow(u, 3) + 0.08 * Math.pow(1 - u, 2);
    const keel = h.D * (1 - 0.6 * Math.pow(Math.max(0, u - 0.6) / 0.4, 2)) * (0.85 + 0.15 * Math.sin(u * Math.PI));
    const a = Math.abs(v);
    const x = width * Math.sign(v) * Math.pow(a, 0.75);
    const y = sheerY - keel * (1 - Math.pow(a, 2.2));
    const z = (u - 0.5) * h.L;
    return new THREE.Vector3(x, y, z);
  };
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      const u0 = i / nu, u1 = (i + 1) / nu;
      const v0 = -1 + (2 * j) / nv, v1 = -1 + (2 * (j + 1)) / nv;
      const a = P(u0, v0), b = P(u1, v0), c = P(u1, v1), d = P(u0, v1);
      const plank = (Math.floor(Math.abs((v0 + v1) / 2) * 6) % 2) === 0 ? c1 : c2;
      const isTrim = Math.abs(v0) > 0.82 || Math.abs(v1) > 0.82;
      // scrap patchwork: riveted plates of rust, steel and old paint welded over the planks
      const ph = Math.sin(i * 12.9898 + Math.floor(j / 2) * 78.233) * 43758.5453;
      const r = ph - Math.floor(ph);
      const patch = r < 0.09 ? PATCH[0] : r < 0.16 ? PATCH[1] : r < 0.21 ? PATCH[2] : null;
      const cc = isTrim ? ct : patch && Math.abs(v0) < 0.8 ? patch : plank;
      for (const p of [a, b, c, a, c, d]) {
        pos.push(p.x, p.y, p.z);
        col.push(cc.r, cc.g, cc.b);
      }
    }
  }
  // transom (flat stern board)
  const sternTop = P(0, -1), sternTop2 = P(0, 1);
  const ring: THREE.Vector3[] = [];
  for (let j = 0; j <= nv; j++) ring.push(P(0, -1 + (2 * j) / nv));
  const center = new THREE.Vector3(0, (sternTop.y + P(0, 0).y) / 2, -h.L / 2);
  for (let j = 0; j < nv; j++) {
    for (const p of [center, ring[j + 1], ring[j]]) {
      pos.push(p.x, p.y, p.z);
      col.push(c2.r, c2.g, c2.b);
    }
  }
  void sternTop2;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('sway', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3), 1));
  g.computeVertexNormals();
  return { g, P };
}

/**
 * `banner` (the reforged skiff's sail tier, 0..2): the cloth is a billboard skin still laced into its frame. Hemmed and
 * eyeleted all round, a ghost of the advert it carried, tarp patches zip-tied over the tears, and from tier 1 the
 * frame's cross-battens showing through. Drawn at 512 px; the cosmetic's own pattern is underneath, unchanged.
 */
function sailTexture(cosmeticId: string, patched: boolean, banner?: number, skin: 'billboard' | 'pylon' | 'curtain' = 'billboard') {
  const cos = COSMETIC_MAP[cosmeticId] ?? COSMETIC_MAP.sail_plain;
  const px = banner === undefined ? 256 : 512;
  return canvasTex(px, px, (ctx) => {
    if (banner !== undefined) ctx.scale(2, 2);
    const [a, b] = cos.colors;
    ctx.fillStyle = a;
    ctx.fillRect(0, 0, 256, 256);
    if (cos.id === 'sail_stripe') {
      ctx.fillStyle = b;
      ctx.fillRect(0, 100, 256, 40);
    } else if (cos.id === 'sail_sunset') {
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, a);
      g.addColorStop(1, b);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      for (let i = 0; i < 4; i++) ctx.fillRect(0, 30 + i * 60, 256, 10);
    } else if (cos.id === 'sail_tarp') {
      // stitched tarps: blue panels with orange and grey patches
      const cols = ['#2f6fb0', '#3a7fc0', '#e8742a', '#9aa9b4', '#2f6fb0', '#e8742a'];
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        ctx.fillStyle = cols[(i * 3 + j * 5) % cols.length];
        ctx.fillRect(i * 64 + 2, j * 64 + 2, 60, 60);
      }
    } else if (cos.id === 'sail_billboard') {
      // a salvaged billboard: faded ad text and a sun
      ctx.fillStyle = '#e9d7b0';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#f2b825';
      ctx.beginPath();
      ctx.arc(70, 80, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = b;
      ctx.font = 'bold 44px sans-serif';
      ctx.fillText('SUNNY', 120, 96);
      ctx.fillText('DAYS', 120, 146);
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('MERIDIAN BEACH RESORT', 14, 220);
      ctx.fillStyle = 'rgba(162,75,33,0.35)';
      for (let i = 0; i < 6; i++) ctx.fillRect(20 + i * 40, 0, 6, 256);
    } else if (cos.id === 'sail_shells') {
      ctx.fillStyle = b;
      for (let i = 0; i < 9; i++) {
        const x = 40 + (i % 3) * 88, y = 40 + Math.floor(i / 3) * 88;
        ctx.beginPath();
        ctx.moveTo(x, y + 22);
        for (let k = 0; k <= 6; k++) {
          const ang = Math.PI + (k / 6) * Math.PI;
          ctx.lineTo(x + Math.cos(ang) * 22, y + Math.sin(ang) * 22 + 6);
        }
        ctx.closePath();
        ctx.fill();
      }
    }
    // seams
    ctx.strokeStyle = 'rgba(80,60,30,0.18)';
    ctx.lineWidth = 2;
    for (let x = 32; x < 256; x += 42) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
    if (banner !== undefined) {
      // what the billboard sold, sun-bleached to a ghost (the plain and striped cloths; the others carry their own art)
      if ((cos.id === 'sail_plain' || cos.id === 'sail_stripe') && skin === 'pylon') {
        // a roadside pylon sign (the Trimaran's): a motel's red header and an arrow pointing in off the highway. The
        // skin is nearly twice as tall as it is wide, so the lettering is drawn squat to come out upright on it.
        ctx.fillStyle = 'rgba(176,66,48,0.32)';
        ctx.fillRect(0, 0, 256, 58);
        ctx.save();
        ctx.scale(1, 0.55);
        ctx.fillStyle = 'rgba(236,224,194,0.55)';
        ctx.font = '900 84px Impact, "Saira Stencil One", sans-serif';
        ctx.fillText('MOTEL', 14, 86);
        ctx.fillStyle = 'rgba(176,66,48,0.2)';
        ctx.beginPath();
        for (const [x, y] of [[40, 250], [150, 250], [150, 205], [226, 290], [150, 375], [150, 330], [40, 330]] as const) ctx.lineTo(x, y);
        ctx.fill();
        ctx.fillStyle = 'rgba(22,84,96,0.16)';
        ctx.font = '900 54px Impact, "Saira Stencil One", sans-serif';
        ctx.fillText('VACANCY', 20, 430);
        ctx.restore();
      } else if ((cos.id === 'sail_plain' || cos.id === 'sail_stripe') && skin === 'curtain') {
        // a lorry's curtain side, stood on end (the Ironwake's flap): the haulier's name running up it, a swoosh of his
        // colour. The flap is about 3.5 times as tall as it is wide, so along its length everything is drawn squeezed.
        ctx.save();
        ctx.translate(256, 256);
        ctx.rotate(-Math.PI / 2);
        ctx.scale(1 / 3.5, 1);
        ctx.fillStyle = 'rgba(38,84,122,0.5)';
        ctx.fillRect(0, -84, 900, 30);
        ctx.fillStyle = 'rgba(194,84,52,0.42)';
        ctx.fillRect(0, -48, 900, 12);
        ctx.fillStyle = 'rgba(38,84,122,0.62)';
        ctx.font = '900 150px Impact, "Saira Stencil One", sans-serif';
        ctx.fillText('NORTH SEA', 26, -106, 560);
        ctx.fillText('FRT', 640, -106, 220);
        ctx.restore();
      } else if (cos.id === 'sail_plain' || cos.id === 'sail_stripe') {
        ctx.fillStyle = 'rgba(160,77,48,0.15)';
        ctx.beginPath();
        ctx.arc(196, 70, 64, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(22,84,96,0.17)';
        ctx.font = '900 118px Impact, "Saira Stencil One", sans-serif';
        ctx.fillText('OPE', -14, 196);
        ctx.fillStyle = 'rgba(22,84,96,0.13)';
        ctx.fillRect(0, 214, 256, 16);
      }
      // tarp patches over the tears: pool blue and cone orange, zip-tied through punched holes
      const tarps: [number, number, number, number, number, string][] = banner === 0
        ? [[130, 150, 96, 70, -0.06, '#5a9fbf'], [26, 44, 58, 44, 0.08, '#d9733a'], [70, 196, 64, 38, 0.03, '#d6cdb6']]
        : [[150, 168, 84, 60, -0.05, '#5a9fbf'], [20, 96, 46, 40, 0.07, '#d9733a']];
      for (const [x, y, w, h2, r, c] of tarps) {
        ctx.save();
        ctx.translate(x + w / 2, y + h2 / 2);
        ctx.rotate(r);
        ctx.fillStyle = c;
        ctx.fillRect(-w / 2, -h2 / 2, w, h2);
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(-w / 2, -h2 / 2, w, 5);
        ctx.fillStyle = 'rgba(30,30,30,0.7)';
        for (let i = 0; i <= 4; i++) for (const yy of [-h2 / 2 + 4, h2 / 2 - 4]) ctx.fillRect(-w / 2 + 4 + (i * (w - 10)) / 4, yy - 1, 3, 3);
        for (let i = 1; i <= 2; i++) for (const xx of [-w / 2 + 4, w / 2 - 6]) ctx.fillRect(xx, -h2 / 2 + (i * h2) / 3, 3, 3);
        ctx.restore();
      }
    }
    grimeCloth(ctx, 256, 256, cos.id.length * 7 + 3);
    if (banner !== undefined) {
      // the frame's cross-battens behind the skin, laced at intervals
      if (banner >= 1) {
        for (const y of [85, 171]) {
          ctx.fillStyle = 'rgba(52,64,74,0.5)';
          ctx.fillRect(0, y - 2, 256, 4);
          ctx.fillStyle = 'rgba(236,224,194,0.75)';
          for (let x = 12; x < 256; x += 30) ctx.fillRect(x, y - 4, 3, 8);
        }
      }
      // hem and eyelets all round
      ctx.strokeStyle = 'rgba(52,64,74,0.42)';
      ctx.lineWidth = 7;
      ctx.strokeRect(3.5, 3.5, 249, 249);
      for (let i = 0; i < 9; i++) {
        const t = 12 + i * 29;
        for (const [x, y] of [[t, 8], [t, 248], [8, t], [248, t]]) {
          // every eyelet has rusted, and wept down the cloth
          const run = 14 + ((i * 53 + x * 7 + y * 3) % 46), weep = ctx.createLinearGradient(0, y, 0, y + run);
          weep.addColorStop(0, 'rgba(126,52,16,0.72)');
          weep.addColorStop(1, 'rgba(126,52,16,0)');
          ctx.fillStyle = weep;
          ctx.fillRect(x - 2.2, y, 4.4, run);
          ctx.fillStyle = '#8a4a26';
          ctx.beginPath();
          ctx.arc(x, y, 3.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#2e3a44';
          ctx.beginPath();
          ctx.arc(x, y, 1.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    if (patched) {
      const patches = banner !== undefined ? [] : ([[60, 70, 50, 40, '#d8c39a'], [150, 160, 60, 46, '#c9b48a'], [120, 40, 34, 30, '#e3d1a8']] as const);
      for (const [x, y, w, h, c] of patches) {
        ctx.fillStyle = c;
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = '#7a5534';
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
        ctx.setLineDash([]);
      }
      // seagull-shaped hole
      ctx.fillStyle = 'rgba(0,0,0,0)';
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.moveTo(180, 90);
      ctx.quadraticCurveTo(195, 75, 210, 90);
      ctx.quadraticCurveTo(225, 75, 240, 90);
      ctx.lineTo(210, 98);
      ctx.closePath();
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
  });
}

/**
 * A motorway sign's face (the barge's gantries): its colour, a white border, the lettering it carried (an exit number
 * tab, a destination in capitals, another in mixed case with its arrow), sun-bleached, peeled in places and streaked by
 * the rain off its hangers. Drawn at 512 x 256; the sign is a little over twice as wide as it is tall.
 */
function motorwaySignTexture(face: string, legend: readonly string[], seed: number) {
  return canvasTex(512, 256, (ctx) => {
    ctx.fillStyle = face;
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = 'rgba(236,231,218,0.92)';
    ctx.lineWidth = 9;
    ctx.strokeRect(14, 14, 484, 228);
    const [tab, big, small] = legend;
    ctx.fillStyle = 'rgba(236,231,218,0.88)';
    if (tab) {
      ctx.fillRect(30, 30, 64, 46);
      ctx.fillStyle = face;
      ctx.font = '900 38px "Saira Stencil One", Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(tab, 62, 68);
      ctx.fillStyle = 'rgba(236,231,218,0.88)';
    }
    ctx.textAlign = 'left';
    ctx.font = '900 76px "Saira Stencil One", Impact, sans-serif';
    ctx.fillText(big, tab ? 118 : 44, 118, 430);
    ctx.font = '700 52px "Barlow", "Saira", sans-serif';
    ctx.fillText(small, 44, 200, 440);
    // peeled reflective sheeting: the face colour gone to bare aluminium in patches
    let r = seed * 9301 + 49297;
    const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = `rgba(168,174,171,${0.55 + rnd() * 0.3})`;
      const x = 40 + rnd() * 420, y = 30 + rnd() * 190;
      ctx.beginPath();
      ctx.ellipse(x, y, 10 + rnd() * 26, 6 + rnd() * 14, rnd() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    grimeCloth(ctx, 512, 256, seed);
  });
}

/**
 * The reforged barge's rig: on each motorway sign gantry a truss arm across the column's head, the motorway sign hung
 * under it and (by sail tier) a billboard skin under that, in a second arm. Each gantry is one rigid assembly that the
 * game turns about its column with the trim (`userData.rest`: athwartships at rest, facing aft, like a yard), plus its
 * skin as a sail of its own (the same turn about the same column, and a little billow). The Cutter Rig adds a jib from
 * the fore column's head to the stem. Returned in the order the game trims them; all are rooted on their column's axis.
 */
function gantryRig(rf: ReforgedBase & GantryRig, sailId: string, sailTier: number, lit: boolean): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  const tier = Math.min(2, sailTier);
  const AFT = -0.4; // the panels hang this far aft of the column, clear of it as the skins fill
  const skinMat = weather(new THREE.MeshToonMaterial({ map: sailTexture(sailId, tier === 0, tier, 'billboard'), side: THREE.DoubleSide, transparent: true, alphaTest: 0.5 }), 0.7);
  const pipe = (a: THREE.Vector3, b: THREE.Vector3, r: number, color: string, n = 6) => {
    const d = b.clone().sub(a);
    const g = new THREE.CylinderGeometry(r, r, d.length(), n);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
    const m = a.clone().add(b).multiplyScalar(0.5);
    return paint(g.translate(m.x, m.y, m.z), color);
  };
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const GALV = '#a3aaa6', GALV_DK = '#7e8682', ALU = '#a8aeab', IRON = '#4a4f57', ROPE = '#c9a46b';
  rf.gantries.forEach((g, gi) => {
    const solid: THREE.BufferGeometry[] = [];
    const glow: THREE.BufferGeometry[] = [];
    const yHi = g.top, yLo = g.top - g.depth, zA = AFT * 0.5;
    // the truss arm: two chords, a zig-zag web, end posts, and the head clamp round the column
    for (const y of [yHi, yLo]) solid.push(pipe(V(-g.arm, y, zA), V(g.arm, y, zA), 0.045, GALV));
    const bays = 10;
    for (let k = 0; k < bays; k++) {
      const x0 = -g.arm + (2 * g.arm * k) / bays, x1 = -g.arm + (2 * g.arm * (k + 1)) / bays;
      solid.push(pipe(V(x0, k % 2 ? yHi : yLo, zA), V(x1, k % 2 ? yLo : yHi, zA), 0.026, GALV, 5));
    }
    for (const x of [-g.arm, g.arm]) solid.push(pipe(V(x, yLo, zA), V(x, yHi, zA), 0.035, GALV, 5));
    solid.push(paint(xf(new THREE.CylinderGeometry(0.23, 0.23, g.depth + 0.12, 10), 0, (yHi + yLo) / 2, 0), GALV_DK));
    solid.push(paint(xf(new THREE.BoxGeometry(0.5, g.depth, 0.06), 0, (yHi + yLo) / 2, zA * 0.6), IRON));
    // the sign, hung from the lower chord on four flat-bar hangers
    const [sw, sh] = g.sign;
    const sTop = yLo - 0.08, sBot = sTop - sh;
    for (const f of [-0.75, -0.25, 0.25, 0.75]) solid.push(paint(xf(new THREE.BoxGeometry(0.06, 0.16, 0.025), f * sw, yLo - 0.04, (zA + AFT) / 2, -0.6, 0, 0), IRON));
    // its back: bare aluminium in a channel frame, three Z-bar stiffeners
    solid.push(paint(xf(new THREE.BoxGeometry(2 * sw, sh, 0.035), 0, (sTop + sBot) / 2, AFT), ALU));
    for (const t of [0.2, 0.5, 0.8]) solid.push(paint(xf(new THREE.BoxGeometry(2 * sw - 0.1, 0.06, 0.05), 0, sBot + sh * t, AFT + 0.04), GALV_DK));
    for (const x of [-sw + 0.02, sw - 0.02]) solid.push(paint(xf(new THREE.BoxGeometry(0.04, sh, 0.06), x, (sTop + sBot) / 2, AFT + 0.01), GALV_DK));
    // the lamps that lit it at night, on brackets off its lower edge (lit again with Deck Lights)
    for (const f of [-0.55, 0, 0.55]) {
      solid.push(pipe(V(f * sw, sBot + 0.02, AFT - 0.03), V(f * sw, sBot - 0.1, AFT - 0.42), 0.02, IRON, 4));
      solid.push(paint(xf(new THREE.BoxGeometry(0.26, 0.08, 0.16), f * sw, sBot - 0.13, AFT - 0.47, 0.5, 0, 0), '#3a3f45'));
      if (lit) glow.push(paint(xf(new THREE.BoxGeometry(0.22, 0.02, 0.12), f * sw, sBot - 0.1, AFT - 0.49, 0.5, 0, 0), '#ffc46b'));
    }
    // the billboard skin under it, by tier: lashed to a conduit boom at the stock tier, framed in tube from the Canvas Mainsail
    const skin = g.skins[tier];
    if (skin) {
      const [kw, kh] = skin;
      const kTop = sBot - 0.23, kBot = kTop - kh;
      solid.push(pipe(V(-kw - 0.14, kTop, AFT), V(kw + 0.14, kTop, AFT), 0.04, GALV)); // the second arm
      for (const x of [-0.6 * kw, 0.6 * kw]) solid.push(pipe(V(x, sBot, AFT), V(x, kTop, AFT), 0.025, IRON, 5));
      if (tier === 0) {
        solid.push(pipe(V(-kw - 0.06, kBot, AFT), V(kw + 0.12, kBot, AFT), 0.026, '#9aa3a0')); // a conduit boom at the foot
        for (let k = 0; k <= 6; k++) for (const y of [kTop - 0.05, kBot + 0.04]) solid.push(paint(xf(new THREE.TorusGeometry(0.035, 0.008, 3, 6), -kw + (2 * kw * k) / 6, y, AFT), ROPE));
      } else {
        solid.push(pipe(V(-kw - 0.06, kBot, AFT), V(kw + 0.06, kBot, AFT), 0.032, '#9aa3a0'));
        for (const x of [-kw, kw]) solid.push(pipe(V(x, kBot, AFT), V(x, kTop, AFT), 0.026, x < 0 ? '#a24b21' : GALV));
      }
      // braces from the skin's foot corners in to the column, where they are made off: the whole structure turns as one
      for (const x of [-kw, kw]) solid.push(pipe(V(x, kBot + 0.02, AFT), V(Math.sign(x) * 0.2, kBot - 1.0, -0.05), 0.011, ROPE, 4));
      const shape = new THREE.Shape();
      shape.moveTo(-kw, kBot);
      shape.lineTo(kw, kBot);
      shape.lineTo(kw, kTop);
      shape.lineTo(-kw, kTop);
      shape.closePath();
      const sg = new THREE.ShapeGeometry(shape, 1);
      planeUVs(sg);
      subdivideForBillow(sg);
      const base = sg.userData.base as Float32Array;
      for (let i = 2; i < base.length; i += 3) base[i] = AFT + 0.02;
      (sg.attributes.position as THREE.BufferAttribute).copyArray(base);
      sg.userData.billow = -0.22; // vinyl stretched in a frame: it fills (aft, away from the column), but not like cloth
      const sk = new THREE.Mesh(sg, skinMat);
      sk.position.set(0, 0, g.z);
      sk.userData.rest = -Math.PI / 2;
      sk.castShadow = true;
      out.push(sk);
    }
    const asm = new THREE.Mesh(merge(solid), vcMat({ side: THREE.DoubleSide }));
    asm.position.set(0, 0, g.z);
    asm.userData.rest = -Math.PI / 2;
    asm.castShadow = true;
    // the face, toward the helm: a textured plate just aft of the back
    const face = new THREE.Mesh(new THREE.PlaneGeometry(2 * sw, sh), toonMat('#ffffff', { map: motorwaySignTexture(g.face, g.legend, 7 + gi * 13) }, 0.55));
    face.rotation.y = Math.PI;
    face.position.set(0, (sTop + sBot) / 2, AFT - 0.02);
    asm.add(face);
    if (glow.length) asm.add(new THREE.Mesh(merge(glow), glowMat()));
    out.push(asm);
  });
  if (tier >= 2) {
    // the Cutter Rig's jib: a tarp from the fore column's head down to the stem, its foot made off on the column
    const g = rf.gantries[rf.jib.from];
    const head = g.top - g.depth - 0.12, ahead = rf.jib.tack[0] - g.z;
    const js = new THREE.Shape();
    js.moveTo(-0.2, rf.jib.foot);
    js.lineTo(-ahead, rf.jib.tack[1]);
    js.lineTo(-0.2, head);
    js.closePath();
    const jg = new THREE.ShapeGeometry(js, 1);
    planeUVs(jg);
    subdivideForBillow(jg);
    const jib = new THREE.Mesh(jg, skinMat);
    jib.position.set(0, 0, g.z);
    jib.castShadow = true;
    out.push(jib);
  }
  return out;
}

/** Give a flat skin a back of its own with the print turned round, so its lettering reads from either side. */
function twoFaced(g: THREE.BufferGeometry) {
  const flat = g.index ? g.toNonIndexed() : g;
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]] as const) {
    const a = Array.from(flat.getAttribute(name).array), back: number[] = [];
    for (let t = 0; t < a.length; t += size * 3) for (const v of [0, 2, 1]) for (let k = 0; k < size; k++) {
      const x = a[t + v * size + k];
      back.push(name === 'normal' ? -x : name === 'uv' && k === 0 ? 1 - x : x);
    }
    g.setAttribute(name, new THREE.Float32BufferAttribute([...a, ...back], size));
  }
  g.setIndex(null);
}

const smooth01 = (t: number) => THREE.MathUtils.smoothstep(t, 0, 1);
/** A blade's section at `t` (0 the root, 1 the tip): its chord, thickness, and how far it has gone from round to foil. */
export function bladeSection(b: Blade, t: number) {
  const foil = smooth01((t - 0.03) / 0.17);
  const chord = t < 0.2 ? 2 * b.root + (b.chord - 2 * b.root) * foil : b.chord * (1 - 0.7 * ((t - 0.2) / 0.8) ** 0.9);
  const thick = 2 * b.root * (1 - foil) + chord * (0.27 - 0.12 * t) * foil;
  // the bearing's axis runs up the middle of the root and a third of the way back along the foil
  return { foil, chord, thick, lead: -chord * (0.5 - 0.16 * foil), trail: chord * (0.5 + 0.16 * foil) };
}

/** The Ironwake's rig (see BladeRig): each blade one rigid mesh, its flap a sail of its own turning with it. */
function bladeRig(rf: ReforgedBase & BladeRig, sailId: string, sailTier: number, lit: boolean): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  const tier = Math.min(2, sailTier);
  const GRP = '#dedace', WORN = '#a9a596', RED = '#c2443a', TAPE = '#7c8584', GALV = '#a3aaa6', IRON = '#4a4f57', ROPE = '#c9a46b';
  const N = 12;
  const pipe = (ax: number, ay: number, bx: number, by: number, r: number, color: string, n = 5) => {
    const d = new THREE.Vector3(bx - ax, by - ay, 0);
    const g = new THREE.CylinderGeometry(r, r, d.length(), n);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
    return paint(g.translate((ax + bx) / 2, (ay + by) / 2, 0), color);
  };
  for (const b of rf.blades) {
    const span = b.span[tier];
    if (!span) continue;
    const whole = b.snap ?? span, cut = span / whole, broken = cut < 0.999;
    // x runs aft along the chord, y up the blade, z across it: the game turns the mesh about its own y axis
    const ring = (t: number, grow = 0, jag = 0) => {
      const s = bladeSection(b, t);
      return Array.from({ length: N }, (_, i) => {
        const a = (i / N) * Math.PI * 2, c = -Math.cos(a), k = Math.sin(a);
        const x = c < 0 ? -c * s.lead : c * s.trail;
        // the foil thins to its trailing edge
        const z = (k * s.thick * 0.5) * (1 - 0.72 * s.foil * Math.max(0, c));
        return new THREE.Vector3(x * (1 + grow), b.foot + t * whole + (jag ? jag * Math.abs(Math.sin(i * 2.3 + 0.7)) : 0), z * (1 + grow) + Math.sign(z) * grow * 0.3);
      });
    };
    const solid: THREE.BufferGeometry[] = [];
    const loft = (rings: THREE.Vector3[][], color: (band: number, i: number) => string, cap = false) => {
      for (let r = 0; r < rings.length - 1; r++) {
        const by = new Map<string, number[]>();
        for (let i = 0; i < N; i++) {
          const j = (i + 1) % N, A = rings[r][i], B = rings[r][j], C = rings[r + 1][j], D = rings[r + 1][i];
          const col = color(r, i);
          if (!by.has(col)) by.set(col, []);
          by.get(col)!.push(...[A, B, C, A, C, D].flatMap((v) => [v.x, v.y, v.z]));
        }
        for (const [col, p] of by) solid.push(paint(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)), col));
      }
      if (cap) {
        const top = rings[rings.length - 1], m = top.reduce((a, v) => a.add(v), new THREE.Vector3()).multiplyScalar(1 / N);
        const p = top.flatMap((v, i) => [v, top[(i + 1) % N], m]).flatMap((v) => [v.x, v.y, v.z]);
        solid.push(paint(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)), broken ? '#8f7a55' : RED));
      }
    };
    // the stations: closer where it changes shape; the two red bands near the tip have edges of their own
    const ts = [0, 0.035, 0.08, 0.13, 0.2, 0.32, 0.45, 0.58, 0.7, 0.79, 0.85, 0.91, 0.965, 1].filter((t) => t < cut - 0.02);
    ts.push(cut);
    const red = (t0: number) => t0 === 0.79 || t0 === 0.91;
    // the leading edge (the first and last faces round the section) is worn grey by years of rain past a third of its length
    loft(ts.map((t, i) => ring(t, 0, broken && i === ts.length - 1 ? 0.55 : 0)), (r, i) => (red(ts[r]) ? RED : (i === 0 || i === N - 1) && ts[r] >= 0.32 ? WORN : GRP), true);
    if (broken) {
      // the snapped end: splintered laminate standing out of the break
      for (const [x, h, r] of [[-0.3, 0.95, 0.05], [-0.05, 1.25, 0.06], [0.25, 0.8, 0.05], [0.5, 1.05, 0.04]] as const) solid.push(paint(xf(new THREE.ConeGeometry(r * 1.6, h, 4), x, b.foot + span + h * 0.4, 0, 0, 0, x * -0.25), x < 0 ? '#a8946c' : WORN));
    }
    // a wrap of repair tape, and the worse-for-wear one above it
    for (const [t0, t1] of [[0.405, 0.44], [0.452, 0.466]] as const) loft([ring(t0, 0.02), ring(t1, 0.02)], () => TAPE);
    // the saw-tooth strip off its trailing edge that kept it quiet, some teeth gone
    for (let k = 0; k < 11; k++) {
      const t = 0.6 + k * 0.017;
      if (t > cut - 0.05 || k === 3 || k === 8) continue;
      const x = bladeSection(b, t).trail - 0.03, y = b.foot + t * whole;
      if (b.flap[tier]) continue; // the flap is laced where the teeth were
      const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([x, y - 0.08, 0, x + 0.2, y, 0, x, y + 0.08, 0], 3));
      solid.push(paint(g, IRON));
    }
    // the root's steel collar and the pitch crank that turns it
    solid.push(paint(xf(new THREE.CylinderGeometry(b.root + 0.05, b.root + 0.07, 0.16, 14), 0, b.foot + 0.08, 0), IRON));
    solid.push(paint(xf(new THREE.BoxGeometry(0.34, 0.1, 0.16), b.root + 0.18, b.foot + 0.1, 0), RED));
    const flap = b.flap[tier];
    const trailAt = (y: number) => bladeSection(b, (y - b.foot) / whole).trail;
    if (flap) {
      const [y0, h, w] = flap, y1 = y0 + h, GAP = 0.09;
      const lead0 = trailAt(y0) + GAP, lead1 = trailAt(y1) + GAP;
      const leech0 = lead0 + w, leech1 = lead1 + w * 0.72;
      const at = (f: number): [number, number, number] => [lead0 + (lead1 - lead0) * f, leech0 + (leech1 - leech0) * f, y0 + h * f];
      // battens of scaffold tube clamped through the blade, and the tube down the free edge
      const bats = tier === 0 ? [0, 1] : [0, 0.34, 0.68, 1];
      for (const f of bats) {
        const [a, c, y] = at(f);
        solid.push(pipe(a - GAP - 0.34, y, c + 0.1, y, 0.04, f === 0.34 ? '#a24b21' : GALV));
        solid.push(paint(xf(new THREE.BoxGeometry(0.26, 0.14, bladeSection(b, (y - b.foot) / whole).thick * 0.62), a - GAP - 0.22, y, 0), IRON));
      }
      solid.push(pipe(leech0, y0 - 0.04, leech1, y1 + 0.04, 0.032, GALV));
      for (let k = 0; k <= 8; k++) {
        const [a, , y] = at(0.04 + (0.92 * k) / 8);
        solid.push(paint(xf(new THREE.TorusGeometry(0.075, 0.014, 3, 6), a - 0.03, y, 0, Math.PI / 2, 0, 0), ROPE));
      }
      const shape = new THREE.Shape();
      shape.moveTo(lead0, y0);
      shape.lineTo(leech0, y0);
      shape.lineTo(leech1, y1);
      shape.lineTo(lead1, y1);
      shape.closePath();
      const g = new THREE.ShapeGeometry(shape, 1);
      planeUVs(g);
      twoFaced(g);
      subdivideForBillow(g);
      g.userData.billow = 0.4; // vinyl between battens: it fills a little
      const m = new THREE.Mesh(g, weather(new THREE.MeshToonMaterial({ map: sailTexture(sailId, tier === 0, tier, 'curtain'), transparent: true, alphaTest: 0.5 }), 0.7));
      m.position.set(0, 0, b.z);
      m.rotation.y = Math.PI / 2;
      m.castShadow = true;
      out.push(m);
    }
    const asm = new THREE.Mesh(merge(solid), vcMat({ side: THREE.DoubleSide }));
    asm.position.set(0, 0, b.z);
    asm.rotation.y = Math.PI / 2;
    asm.castShadow = true;
    // the red obstruction lamp off its tower, on the tip: lit again with Deck Lights
    const tip = b.foot + span + (broken ? 0.5 : 0);
    if (lit) asm.add(new THREE.Mesh(merge([paint(xf(new THREE.CylinderGeometry(0.09, 0.09, 0.2, 8), bladeSection(b, cut).lead * 0.4, tip + 0.1, 0), '#ff5a3c')]), glowMat()));
    out.push(asm);
  }
  return out;
}

/** Years of salt, sun and diesel smoke on canvas: mildew blotches, water stains, rust drips from the grommets and grimy edges. */
export function grimeCloth(ctx: CanvasRenderingContext2D, w: number, h: number, seed = 1) {
  let r = seed * 9301 + 49297;
  const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 14; i++) {
    const x = rnd() * w, y = rnd() * h, rad = 10 + rnd() * 46;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    const col = rnd() > 0.5 ? '70,58,36' : '52,60,40';
    g.addColorStop(0, `rgba(${col},${0.10 + rnd() * 0.16})`);
    g.addColorStop(0.7, `rgba(${col},${0.05 + rnd() * 0.06})`);
    g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // tide-mark rings where water dried on the cloth
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 4; i++) {
    ctx.strokeStyle = `rgba(90,70,40,${0.12 + rnd() * 0.12})`;
    ctx.beginPath();
    ctx.ellipse(rnd() * w, rnd() * h, 12 + rnd() * 30, 8 + rnd() * 20, rnd() * 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  // rust drips
  for (let i = 0; i < 6; i++) {
    const x = 10 + rnd() * (w - 20), len = 20 + rnd() * 90;
    const g = ctx.createLinearGradient(0, 0, 0, len);
    g.addColorStop(0, 'rgba(120,52,18,0.45)');
    g.addColorStop(1, 'rgba(120,52,18,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 2 + rnd() * 3, len);
  }
  // where it has lain wet: stains with an edge to them, darkest at the rim, the way a coffee ring dries
  for (let i = 0; i < 5; i++) {
    const x = rnd() * w, y = h * (0.35 + rnd() * 0.65), rx = w * (0.07 + rnd() * 0.13), ry = h * (0.05 + rnd() * 0.12);
    ctx.beginPath();
    for (let a = 0; a < 26; a++) {
      const k = 0.72 + rnd() * 0.5;
      ctx.lineTo(x + Math.cos((a / 26) * Math.PI * 2) * rx * k, y + Math.sin((a / 26) * Math.PI * 2) * ry * k);
    }
    ctx.closePath();
    ctx.fillStyle = `rgba(74,54,30,${0.13 + rnd() * 0.12})`;
    ctx.fill();
    ctx.strokeStyle = 'rgba(66,42,20,0.3)';
    ctx.stroke();
  }
  // grimy edges and a soot-darkened foot
  const e = ctx.createLinearGradient(0, 0, 0, h);
  e.addColorStop(0, 'rgba(30,24,18,0.18)');
  e.addColorStop(0.2, 'rgba(30,24,18,0)');
  e.addColorStop(0.75, 'rgba(30,24,18,0)');
  e.addColorStop(1, 'rgba(30,24,18,0.5)');
  ctx.fillStyle = e;
  ctx.fillRect(0, 0, w, h);
}

function flagTexture(id: string) {
  const cos = COSMETIC_MAP[id];
  return canvasTex(128, 80, (ctx) => {
    const [a, b] = cos.colors;
    ctx.fillStyle = a;
    ctx.fillRect(0, 0, 128, 80);
    if (id === 'flag_harbor') {
      ctx.fillStyle = b;
      ctx.fillRect(0, 30, 128, 20);
      ctx.beginPath();
      ctx.arc(40, 40, 14, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'flag_tidebreaker') {
      // hazard stripes, and a breaking wave across them
      ctx.fillStyle = b;
      for (let k = -4; k < 10; k++) {
        ctx.beginPath();
        ctx.moveTo(k * 18, 80);
        ctx.lineTo(k * 18 + 9, 80);
        ctx.lineTo(k * 18 + 49, 0);
        ctx.lineTo(k * 18 + 40, 0);
        ctx.fill();
      }
      ctx.fillStyle = a;
      ctx.fillRect(0, 26, 128, 28);
      ctx.strokeStyle = '#d9d2bf';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(8, 48);
      ctx.bezierCurveTo(40, 20, 70, 20, 82, 36);
      ctx.bezierCurveTo(74, 30, 62, 34, 66, 44);
      ctx.stroke();
    } else if (id === 'flag_helios') {
      ctx.fillStyle = b;
      ctx.beginPath();
      ctx.arc(64, 40, 16, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.fillRect(64 + Math.cos(a) * 22 - 3, 40 + Math.sin(a) * 22 - 3, 6, 6);
      }
    } else if (id === 'flag_wren') {
      ctx.fillStyle = b;
      ctx.beginPath();
      ctx.arc(64, 34, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = a;
      ctx.fillRect(56, 30, 5, 6);
      ctx.fillRect(67, 30, 5, 6);
      ctx.strokeStyle = b;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(40, 54);
      ctx.lineTo(88, 72);
      ctx.moveTo(88, 54);
      ctx.lineTo(40, 72);
      ctx.stroke();
      // tatters
      ctx.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 5; i++) ctx.fillRect(118 - i * 3, i * 16, 12, 6);
      ctx.globalCompositeOperation = 'source-over';
    }
  });
}

/** Small 3D representation of an item for trophy displays. */
export function trophyGeometry(id: string): THREE.BufferGeometry {
  const d = item(id);
  const [a, b] = d.colors;
  const parts: THREE.BufferGeometry[] = [];
  // the GITCRAFT trophy on its plinth, in the item's own colours (plants use the flora kit below)
  const living = ['plant', 'bloom', 'fruitvine', 'sapling'].includes(d.icon);
  const base = part(FITTINGS, 'trophy_base');
  const node = ({ idol: 'trophy_idol', bell: 'trophy_bell', mask: 'trophy_mask', spyglass: 'trophy_spyglass', sextant: 'trophy_sextant', flag: 'trophy_flag',
    whistle: 'trophy_whistle' } as Record<string, string>)[d.icon] ?? 'trophy_relic';
  const piece = !living && base ? tintedPart(FITTINGS, node, a, b) : null;
  if (piece && base) return merge([base.geo.clone(), piece]);
  if (living && base) parts.push(base.geo.clone());
  else parts.push(paint(xf(new THREE.CylinderGeometry(0.22, 0.26, 0.14, 10), 0, 0.07, 0), '#5a3a1e'));
  switch (d.icon) {
    case 'idol':
      parts.push(paint(xf(new THREE.SphereGeometry(0.2, 10, 8), 0, 0.3, 0, 0, 0, 0, [1.2, 0.6, 1]), a));
      parts.push(paint(xf(new THREE.SphereGeometry(0.08, 8, 6), 0, 0.33, 0.2), b));
      break;
    case 'bell':
      parts.push(paint(xf(new THREE.CylinderGeometry(0.08, 0.2, 0.3, 10), 0, 0.32, 0), a));
      parts.push(paint(xf(new THREE.TorusGeometry(0.06, 0.02, 4, 8), 0, 0.5, 0), b));
      break;
    case 'mask':
      parts.push(paint(xf(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 12), 0, 0.38, 0, Math.PI / 2, 0, 0), a));
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        parts.push(paint(xf(new THREE.ConeGeometry(0.05, 0.14, 4), Math.cos(ang) * 0.27, 0.38 + Math.sin(ang) * 0.27, 0, 0, 0, ang - Math.PI / 2), a));
      }
      break;
    case 'spyglass':
    case 'sextant':
      parts.push(paint(xf(new THREE.CylinderGeometry(0.05, 0.08, 0.5, 8), 0, 0.3, 0, 0, 0, 1.1), a));
      parts.push(paint(xf(new THREE.TorusGeometry(0.08, 0.02, 4, 8), 0.1, 0.36, 0), b));
      break;
    case 'flag':
      parts.push(paint(xf(new THREE.CylinderGeometry(0.015, 0.015, 0.6, 4), -0.1, 0.4, 0), '#3b3b3b'));
      parts.push(paint(xf(new THREE.BoxGeometry(0.3, 0.2, 0.01), 0.05, 0.58, 0), a));
      break;
    case 'whistle':
      parts.push(paint(xf(new THREE.SphereGeometry(0.13, 8, 6), 0, 0.25, 0, 0, 0, 0, [1.4, 1, 1]), a));
      parts.push(paint(xf(new THREE.ConeGeometry(0.05, 0.12, 6), 0.2, 0.27, 0, 0, 0, -Math.PI / 2), b));
      break;
    case 'plant':
    case 'bloom':
    case 'fruitvine':
    case 'sapling': {
      // living trophies are the real GITCRAFT flora models: a green plant riding on deck is a statement
      const [node, sc] = ({ plant: ['flora_potted', 0.42], bloom: ['flora_flowering', 0.46], fruitvine: ['flora_fruit', 0.26], sapling: ['flora_sapling', 0.24] } as const)[d.icon];
      const k = kitGeo('tb_flora_kit', node, 0, 0.14, 0, 0, sc);
      parts.push(k ? k.geo : paint(xf(new THREE.IcosahedronGeometry(0.16, 1), 0, 0.28, 0), a));
      break;
    }
    default:
      parts.push(paint(xf(new THREE.IcosahedronGeometry(0.16, 1), 0, 0.28, 0), a));
  }
  return merge(parts);
}

export interface ClothRig {
  pivot: THREE.Vector3; // the mast foot, in the ship group's frame
  meshes: { mesh: THREE.Mesh; base: THREE.Matrix4; toParent: THREE.Matrix4 }[]; // world-in-group at rest; group → parent
}

export interface ShipParts {
  group: THREE.Group;
  sails: THREE.Mesh[];
  /**
   * The Trimaran model's own sail cloth, rigged to shiver about the mast when it luffs (null on other boats). The
   * meshes stay where they are in the model; their matrices are driven directly, so no new Object3D is created (each
   * one would draw Math.random for its uuid and shift the seeded simulations).
   */
  cloth: ClothRig | null;
  flag: THREE.Mesh | null;
  anchor: THREE.Object3D;
  rope: THREE.Mesh;
  seat: THREE.Vector3; // the captain's root at the helm (the boards under the pelvis)
  /** the helm station: where the captain's pelvis, feet and hands go, and what they steer with (player/helm.ts) */
  helm: HelmStation;
  /** the tiller, when it is a part of its own: swung about its pivot as she turns (null: a wheel, or a fixed tiller) */
  tiller: THREE.Object3D | null;
  /**
   * a steering wheel that turns as she does (the Trimaran's bus wheel): spun about its own z, which runs down its
   * column, by -steer x helm.wheel.turn, so its rim goes round under the captain's hands (null on other boats)
   */
  wheel: THREE.Object3D | null;
  wake: THREE.Vector3; // stern point
  /** where bow spray leaves a blunt bow: [half-width, z] (null: the default, for a pointed bow) */
  bowSpray: readonly [number, number] | null;
  length: number;
  beam: number;
  /** the hull's footprint at the waterline (half-length, half-beam of one hull, twin-hull centre offset) */
  waterline: { halfLen: number; halfBeam: number; twin: number };
  rotors: THREE.Object3D[];
  crew: { id: string; root: THREE.Object3D; mixer: THREE.AnimationMixer; actions: Record<string, THREE.AnimationAction> }[];
  lamp: THREE.PointLight | null;
  harpoon: THREE.Object3D | null;
  crane: THREE.Object3D | null;
  radar: THREE.Object3D | null;
  engine: THREE.Object3D | null;
}

export function buildShip(store: Store): ShipParts {
  const s = store.data;
  const vessel = s.vessel;
  const h = HULLS[vessel];
  const paintCos = COSMETIC_MAP[s.equipped.paint] ?? COSMETIC_MAP.paint_driftwood;
  // vessel-aware: unpainted, the Ironwake is bare steel (and so is the code-built stand-in shown while her file loads)
  const [hullColor, trimColor] = paintColors(paintCos.id, vessel);
  const asFound = paintCos.id === 'paint_driftwood';
  const group = new THREE.Group();
  const parts: THREE.BufferGeometry[] = [];
  const hullOut = hullGeometry(h, hullColor, trimColor);
  const cat = vessel === 'ironwake';
  const ironGlow: THREE.BufferGeometry[] = [];
  // the sloop is the GITCRAFT model: it replaces the lofted hull, deck, cabin, rails, helm, mast, rudder, sails and pennant
  // the reforged Trimaran (docs/reforged/reopened) once her file has loaded; until then (or if it fails) the older
  // sloop model stands in, as it always did
  const trimaran = vessel === 'sloop' ? sceneModel(TRIMARAN_FILE, { shadows: true, side: THREE.DoubleSide }) : null;
  const glb = vessel === 'sloop' && !trimaran?.getObjectByName('stage_worked') ? sloopModel() : null;
  // the reforged Salt Barge once her file has loaded; until then (or if it fails) the code-built Brig stands in
  const barge = vessel === 'brig' ? sceneModel(BARGE_FILE, { shadows: true, side: THREE.DoubleSide }) : null;
  // the reforged Ironwake once her file has loaded; until then (or if it fails) the code-built cat stands in
  const iron = cat ? sceneModel(IRONWAKE_FILE, { shadows: true, side: THREE.DoubleSide }) : null;
  // how far the model's deck sits from the procedural one, so deck-mounted parts and the captain stand on it
  const lift = glb ? glb.deckY - (h.sheer - 0.05) : 0;
  if (glb) group.add(glb.root);
  const skiff = vessel === 'dinghy' ? sceneModel(SKIFF_FILE, { shadows: true, side: THREE.DoubleSide }) : null;
  // the reforged skiff is baked into the batched hull further down (only what she has earned); an older file is a live scene
  // a reforged vessel: her model (the boat as found plus a node per upgrade, baked below) and her spec; null on a
  // vessel not reforged yet, or while her file is still on its way (an older skiff file is a live scene)
  const rfModel = [skiff, trimaran, barge, iron].find((m) => m?.getObjectByName('stage_worked')) ?? null;
  const rf = rfModel ? REFORGED[vessel] ?? null : null;
  if (skiff && !rf) group.add(skiff);
  // outrigger floats: the MeshCraft model when it loaded, else the kit floats placed further down
  const outriggers = glb ? sceneModel(OUTRIGGER_FILE, { shadows: true, side: THREE.DoubleSide }) : null;
  if (outriggers) group.add(outriggers);
  // the Scrap Trimaran's welded dress: corrugated patches, a spiked bumper ram, gunwale spikes, tyres and chain, modelled
  // clear of every upgrade body (creative/3d-sloop/scrap), so it rides on the sloop whatever is fitted
  const scrap = glb ? sceneModel('tb_sloop_scrap', { shadows: true }) : null;
  if (scrap) group.add(scrap);
  // owned upgrades mount on the model's sockets; `fitted` marks the ones whose model loaded (else: code-built part)
  const fitted: Record<string, boolean> = {};
  // the bigger vessels' fittings and machine seats from the gear kit (Batch 4), once it has loaded (else: the old parts)
  const tier = FLEET_TIER[vessel];
  const fleet = !!tier && !!nodeOrigin(GEAR_FILE, 'fleet_crate');
  // (they join the kit batch at the end: one more draw call at most, none if the vessel has kit parts anyway)
  const fleetSolid: THREE.BufferGeometry[] = [];
  const fleetGlow: THREE.BufferGeometry[] = [];
  const fleetPart = (node: string, at: THREE.Vector3, ry = 0, sc = 1) => {
    const p = fleet ? part(GEAR_FILE, node) : null;
    if (!p) return false;
    const m4 = new THREE.Matrix4().compose(at, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(sc, sc, sc));
    fleetSolid.push(p.geo.clone().applyMatrix4(m4));
    if (p.glow) fleetGlow.push(p.glow.clone().applyMatrix4(m4));
    return true;
  };
  let container: THREE.Object3D | null = null;
  if (glb) {
    for (const [id, u] of Object.entries(SLOOP_UPGRADES)) {
      if (!store.has(id)) continue;
      // the crate and the compass are fleet fittings now: the job box and the dash compass, at the same sockets
      if (fleet && (id === 'cargo_crate' || id === 'compass_brass')) {
        const sk = glb.root.getObjectByName(u.socket);
        if (sk) {
          glb.root.updateMatrixWorld(true);
          const at = group.worldToLocal(sk.localToWorld(new THREE.Vector3(...(u.at ?? [0, 0, 0]))));
          if (fleetPart(id === 'cargo_crate' ? 'fleet_crate' : 'fleet_compass', at, 0, id === 'cargo_crate' ? 1.1 : 1)) {
            fitted[id] = true;
            continue;
          }
        }
      }
      const socket = glb.root.getObjectByName(u.socket);
      const m = socket && sceneModel(u.file, { shadows: true, side: THREE.DoubleSide });
      if (!socket || !m) continue;
      m.name = `upgrade_${id}`;
      if (u.at) m.position.set(...u.at);
      socket.add(m);
      fitted[id] = true;
    }
    // the canvas mainsail (its model, or the code-built sail standing in for it) replaces the model's base
    // mainsail, keeping the jib; the wheel replaces the model's tiller
    if (store.has('sail_canvas')) {
      cullModel(glb.root, SLOOP_SAIL_CLOTH, 'mainsail', (c) => c.z < SLOOP_MAST_Z);
      cullModel(glb.root, SLOOP_SAIL_BAND, 'band', () => true);
    }
    // Cutter Rig + Jib: the model's jib (its cloth forward of the mast) only shows once that upgrade is owned
    if (!store.has('sail_cutter')) cullModel(glb.root, SLOOP_SAIL_CLOTH, 'jib', (c) => c.z >= SLOOP_MAST_Z);
    if (fitted.rudder_ash) {
      cullModel(glb.root, SLOOP_TILLER_WOOD, 'tiller', isTiller);
      offsetModel(glb.root, SLOOP_LANTERN, SLOOP_LANTERN_SHIFT);
    }
    // Container Cabin: replaces the model's cabin on the same footprint
    if (store.has('cabin_container')) {
      const c = sceneModel(CONTAINER_FILE, { shadows: true, side: THREE.DoubleSide });
      if (c) {
        c.name = 'upgrade_cabin_container';
        group.add(c);
        for (const mat of SLOOP_CABIN) cullModel(glb.root, mat, 'cabin', inCabin);
        container = c;
        fitted.cabin_container = true;
      }
    }
  }
  const sailCos = COSMETIC_MAP[s.equipped.sail] ?? COSMETIC_MAP.sail_plain;
  const tints = cosmeticTints(paintCos.colors, sailCos.colors);
  if (glb) tintModel(glb.root, tints);
  if (outriggers) tintModel(outriggers, tints);
  if (skiff) tintModel(skiff, tints);
  // unpainted (the default cosmetic), the reforged skiff keeps the colours she was found in; bought paint goes over them
  if (rfModel && rf && !asFound) tintModel(rfModel, { [rf.paint[0]]: hullColor, [rf.paint[1]]: trimColor });
  // the Ironwake's unpainted steel carries rust along the waterline, up to ~0.3 m above the water, wavering along her length
  if (rfModel && rf && cat && asFound)
    tintModel(rfModel, { [rf.paint[0]]: { base: hullColor, band: IRONWAKE_AS_FOUND.rust, from: -1, to: 0.3, metres: true, ragged: 0.1 }, [rf.paint[1]]: trimColor });
  if (container) tintModel(container, tints);
  const roofTop = container ? CONTAINER_ROOF : SLOOP_ROOF;
  // Ironwake: two hulls; P() then measures from the outer side of each hull
  const P = cat
    ? (u: number, v: number) => {
        const p = hullOut.P(u, v);
        p.x += (v < 0 ? -1 : 1) * CAT_OFFSET;
        return p;
      }
    : hullOut.P;
  const stage = refitStage(s.upgrades.length);
  if (rfModel && rf) {
    const best = (slot: 'engine' | 'hull') => store.bestInSlot(slot)?.id;
    const show: string[] = [rf.body];
    for (const [id, n] of Object.entries(rf.nodes)) {
      // an engine or hull upgrade replaces the one before it; everything else adds
      if (id.startsWith('engine_') ? best('engine') === id : id === 'hull_copper' ? store.has('hull_copper') : store.has(id)) show.push(n);
    }
    // (the skiff's solar panels are baked below, lifted onto her cabin roof when she has one)
    if (vessel === 'dinghy') show.splice(show.indexOf('up_solar'), show.includes('up_solar') ? 1 : 0);
    if (stage.id !== 'stripped') show.push('stage_worked');
    if (stage.id === 'fitted') show.push('stage_fitted');
    bakeModel(rfModel, parts, ironGlow, { only: show });
    if (vessel === 'dinghy' && store.has('solar_array')) bakeScaled(rfModel, ['up_solar'], new THREE.Vector3(0, store.has('cabin_container') ? -0.045 : 0, 0), new THREE.Vector3(1, 1, 1), parts, ironGlow);
  }
  if (cat && !rf) {
    const port = hullOut.g.clone();
    port.translate(-CAT_OFFSET, 0, 0);
    hullOut.g.translate(CAT_OFFSET, 0, 0);
    parts.push(hullOut.g, port);
    // bridge deck between the hulls, on cross-beams
    parts.push(paint(xf(new THREE.BoxGeometry(CAT_OFFSET * 2 + 0.6, 0.3, h.L * 0.72), 0, h.sheer - 0.05, -0.4), '#3a4148', 0.06));
    for (const z of [-3.8, 0, 3.8]) parts.push(paint(xf(new THREE.BoxGeometry(CAT_OFFSET * 2 + 1.6, 0.35, 0.5), 0, h.sheer - 0.35, z), '#a24b21'));
  } else if (!glb && !skiff && !rf) parts.push(hullOut.g);
  const wood = '#a3784c';
  const woodDark = '#6e4b2a';

  // copper bands along waterline
  if (store.has('hull_copper') && !fitted.hull_copper && !rf) {
    for (let i = 0; i < 18; i++) {
      for (const side of [-1, 1]) {
        const u = 0.04 + i * 0.052;
        const p = P(u, side * 0.62);
        const p2 = P(u + 0.05, side * 0.62);
        const len = p.distanceTo(p2);
        const box = new THREE.BoxGeometry(0.05, 0.16 * (h.D / 0.75) * 0.6, len * 1.05);
        const mid = p.clone().add(p2).multiplyScalar(0.5);
        const yaw = Math.atan2(p2.x - p.x, p2.z - p.z);
        parts.push(paint(xf(box, mid.x + side * 0.02, mid.y, mid.z, 0, yaw, 0), i % 2 ? '#d07a3a' : '#b8652c'));
      }
    }
  }

  let mastH: number;
  let mastZ: number;
  const seat = new THREE.Vector3();
  const sailTier = store.bestInSlot('sail')?.tier ?? 0;

  if (vessel === 'dinghy') {
    // floorboards + thwarts (the skiff model has its own pallet floor, plank thwart and car-seat helm)
    if (!skiff) {
    parts.push(paint(xf(new THREE.BoxGeometry(h.W * 1.1, 0.06, h.L * 0.7), 0, h.sheer - h.D * 0.72, -0.1), wood, 0.05));
    parts.push(paint(xf(new THREE.BoxGeometry(h.W * 1.75, 0.08, 0.35), 0, h.sheer - 0.2, 0.55), wood));
    parts.push(paint(xf(new THREE.BoxGeometry(h.W * 1.5, 0.08, 0.4), 0, h.sheer - 0.18, -1.3), wood));
    // little storage box under aft seat
    parts.push(paint(xf(new THREE.BoxGeometry(0.7, 0.35, 0.36), 0, h.sheer - 0.42, -1.3), woodDark));
    }
    // paddle resting across the gunwale (a scavenged oar, blade cut from a road sign)
    // (reforged: it lies on the bed floor beside the helm, until a job box takes the space)
    const paddle = rf ? (store.has('cargo_crate') ? null : kitGeo(FITTINGS, 'paddle', 0.36, rf.floor + 0.05, -0.8, Math.PI + 0.04)) : kitGeo(FITTINGS, 'paddle', 0.45, h.sheer + 0.05, -0.4, Math.PI + 0.15);
    if (paddle) parts.push(paddle.geo);
    else if (!rf) {
      parts.push(paint(xf(new THREE.CylinderGeometry(0.035, 0.035, 2.2, 5), 0.45, h.sheer + 0.05, -0.4, Math.PI / 2, 0.15, 0), '#c9a074'));
      parts.push(paint(xf(new THREE.BoxGeometry(0.22, 0.03, 0.55), 0.6, h.sheer + 0.05, 0.62, 0, 0.15, 0), '#c9a074'));
    }
    mastH = rf ? rf.mastH[Math.min(2, sailTier)] : sailTier >= 2 ? 4.6 : sailTier >= 1 ? 4.0 : 3.0;
    mastZ = 0.75;
    seat.set(0, h.sheer - 0.12, -1.3);
  } else {
    // decked sloop: deck, cabin, bowsprit, rails, helm
    const deckY = h.sheer - 0.05;
    if (!glb && !rf) {
      const deck: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 16; i++) {
        const u = 0.03 + i * 0.058;
        const p = P(u, 1);
        const w = Math.max(0.2, Math.abs(p.x) * 1.92);
        deck.push(paint(xf(new THREE.BoxGeometry(w, 0.1, h.L * 0.058), 0, deckY + (p.y - h.sheer) * 0.6, p.z), i % 2 ? wood : '#97704a', 0.05));
      }
      parts.push(...deck);
      if (!store.has('cabin_container')) {
        // a wheelhouse knocked together from doors and a car roof
        parts.push(paint(xf(new THREE.BoxGeometry(2.2, 1.2, 2.8), 0, deckY + 0.6, -2.4), cat ? '#7f8a94' : '#c9a074', 0.04));
        parts.push(paint(xf(new THREE.BoxGeometry(2.5, 0.18, 3.1), 0, deckY + 1.25, -2.4), cat ? '#2f6fb0' : '#7a4a2a'));
        for (const sx of [-1, 1]) parts.push(paint(xf(new THREE.BoxGeometry(0.05, 0.5, 0.6), sx * 1.11, deckY + 0.7, -2.2), '#2a4058'));
      }
      parts.push(paint(xf(new THREE.CylinderGeometry(0.1, 0.14, 3.2, 6), 0, h.sheer + h.bowRise + 0.1, h.L / 2 + 1.0, Math.PI / 2 - 0.2, 0, 0), woodDark));
      // rails
      for (let i = 0; i < 14; i++) {
        for (const side of [-1, 1]) {
          const u = 0.06 + i * 0.066;
          const p = P(u, side);
          parts.push(paint(xf(new THREE.CylinderGeometry(0.04, 0.04, 0.55, 4), p.x * 0.97, p.y + 0.27, p.z), woodDark));
        }
      }
      for (const side of [-1, 1]) {
        for (let i = 0; i < 13; i++) {
          const u = 0.06 + i * 0.066;
          const a = P(u, side), b = P(u + 0.066, side);
          const len = a.distanceTo(b);
          const mid = a.clone().add(b).multiplyScalar(0.5);
          parts.push(paint(xf(new THREE.BoxGeometry(0.09, 0.07, len * 1.05), mid.x * 0.97, mid.y + 0.55, mid.z, 0, Math.atan2(b.x - a.x, b.z - a.z), 0), trimColor));
        }
      }
      // helm wheel at the stern
      parts.push(paint(xf(new THREE.TorusGeometry(0.45, 0.05, 5, 12), 0, deckY + 1.0, -4.2, 0, 0, 0), woodDark));
      for (let k = 0; k < 4; k++) parts.push(paint(xf(new THREE.BoxGeometry(0.04, 1.0, 0.04), 0, deckY + 1.0, -4.2, 0, 0, (k / 4) * Math.PI), woodDark));
      parts.push(paint(xf(new THREE.BoxGeometry(0.2, 0.9, 0.2), 0, deckY + 0.45, -4.25), woodDark));
    }
    mastH = rf ? rf.mastH[Math.min(2, sailTier)] : (sailTier >= 2 ? 10.5 : sailTier >= 1 ? 9.5 : 8.5) * (cat ? 1.2 : 1);
    mastZ = rf ? rf.mastZ : glb ? SLOOP_MAST_Z : 0.8;
    seat.set(0, deckY + 0.05 + lift, cat ? -4.6 : -3.6);
    if (rf?.seat) seat.copy(rf.seat); // the bus's driver's seat, aft of its wheel; the tug's aft control station
    // on the model the old seat is inside the cabin; sit at the helm in the cockpit instead
    if (glb) {
      const helm = fitted.rudder_ash ? SLOOP_WHEEL_HELM : SLOOP_HELM;
      seat.set(helm.x, glb.deckY + 0.05, helm.z);
    }
  }

  // mast: on the skiff a length of rusty scaffold pipe
  // with a strip of hazard tape (fittings kit, modelled 3 m tall and stretched the same way); else code-built
  const mastBase = rf ? rf.mastBase : h.sheer - h.D * 0.6;
  const skiffMast = skiff ? part(FITTINGS, 'skiff_mast') : null;
  if (skiffMast && rf) {
    // the scaffold-pole mast keeps its marker band, but not as yellow-and-black hazard tape: bleached white over red,
    // like the surveyor's pole her turbine stands on
    const g = skiffMast.geo.clone().applyMatrix4(new THREE.Matrix4().makeTranslation(0, mastBase, mastZ).multiply(new THREE.Matrix4().makeScale(1, mastH / 3, 1)));
    const c = g.attributes.color as THREE.BufferAttribute;
    const white = new THREE.Color('#ede6d6'), red = new THREE.Color('#c2443a');
    for (let i = 0; i < c.count; i++) {
      const r = c.getX(i), gg = c.getY(i), b = c.getZ(i);
      if (r > 0.6 && gg > 0.35 && b < 0.2) c.setXYZ(i, white.r, white.g, white.b); // was tape yellow
      else if (r < 0.03 && gg < 0.03 && b < 0.03) c.setXYZ(i, red.r, red.g, red.b); // was tape black
    }
    parts.push(g);
  } else if (skiffMast) parts.push(skiffMast.geo.clone().applyMatrix4(new THREE.Matrix4().makeTranslation(0, mastBase, mastZ).multiply(new THREE.Matrix4().makeScale(1, mastH / 3, 1))));
  else if (!glb && !rf?.ownMast) parts.push(paint(xf(new THREE.CylinderGeometry(0.06 * (vessel !== 'dinghy' ? 2.2 : 1), 0.08 * (vessel !== 'dinghy' ? 2.2 : 1), mastH, 7), 0, h.sheer - h.D * 0.6 + mastH / 2, mastZ), skiff ? '#6d6a66' : woodDark));
  if (skiff && !skiffMast) {
    parts.push(paint(xf(new THREE.CylinderGeometry(0.085, 0.085, 0.16, 7), 0, h.sheer + 0.5, mastZ), '#f4c542'));
    parts.push(paint(xf(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 7), 0, h.sheer + 0.5, mastZ), '#1b1b1f'));
    parts.push(paint(xf(new THREE.CylinderGeometry(0.075, 0.075, 0.5, 7), 0, h.sheer + 1.3, mastZ), '#a24b21'));
  }
  if (rf) {
    // standing rigging: wire from the roll bar's shoulders and the bull bar to the masthead
    for (const [x, y, z] of rf.shrouds) {
      const a = new THREE.Vector3(x, y, z), b = new THREE.Vector3(0, mastBase + mastH - 0.3, mastZ), d = b.clone().sub(a);
      const g = new THREE.CylinderGeometry(0.008, 0.008, d.length(), 4);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
      const m = a.add(b).multiplyScalar(0.5);
      parts.push(paint(g.translate(m.x, m.y, m.z), '#8c8a86'));
    }
  }

  // rudder
  const bigRudder = store.has('rudder_ash');
  // on the model, the code-built ash rudder only stands in when the wheel & rudder model failed to load
  const codeRudder = bigRudder && !fitted.rudder_ash;
  const rs = (vessel !== 'dinghy' ? 2 : 1) * (bigRudder ? 1.35 : 1);
  if (rfModel && rf) {
    // a cut road sign on a scaffold stock (a node of her file: half a stop sign on the skiff, a road-works diamond on
    // the Trimaran; two blade tips on the Ironwake), bigger with the Wide-Blade Rudder
    for (const r of [{ node: rf.rudder, pivot: rf.rudderPivot }, ...(rf.rudder2 ? [rf.rudder2] : [])])
      bakeScaled(rfModel, [r.node], r.pivot, new THREE.Vector3(1, 1, 1).multiplyScalar(bigRudder ? rf.rudderGrow : 1), parts, ironGlow);
  } else if (skiff && part(FITTINGS, 'skiff_rudder')) {
    // the skiff's rudder: a cut-down steel sign on a pipe stock, bigger with the Ash Rudder
    parts.push(kitGeo(FITTINGS, 'skiff_rudder', 0, h.sheer, -h.L / 2, 0, bigRudder ? 1.35 : 1)!.geo);
  } else if (!glb || codeRudder) parts.push(paint(xf(new THREE.BoxGeometry(0.07, 0.75 * rs, 0.42 * rs), 0, h.sheer - 0.55 * rs, -h.L / 2 - 0.16 * rs), bigRudder ? '#d9c08c' : woodDark));
  // (no fixed tiller any more: the skiff's is a part of its own, below, and swings in the captain's hand; the decked
  // code-built hulls steer by the stern wheel the captain now stands at)

  // ── the helm station (player/helm.ts): where the captain's pelvis, feet and hands go on this boat ──
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const at = (dx: number, dy2: number, dz: number) => V(seat.x + dx, seat.y + dy2, seat.z + dz);
  let helm: HelmStation;
  let tiller: THREE.Object3D | null = null;
  let wheel: THREE.Object3D | null = null;
  /** a pipe or pole between two points, for the code-built tiller */
  const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, color: string) => {
    const d = b.clone().sub(a);
    const g = new THREE.CylinderGeometry(r, r, d.length(), 6);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()));
    const m = a.clone().add(b).multiplyScalar(0.5);
    g.translate(m.x, m.y, m.z);
    return paint(g, color);
  };
  if (vessel === 'dinghy') {
    // Seated in the stern (the model's car seat), right hand on a bent-pipe tiller that comes round the seat back
    // from the rudder stock; left foot braced forward, left hand on the knee.
    const low = skiff ? 0 : -0.26; // the code-built skiff has a low thwart instead of the car seat
    const pivot = V(0, seat.y + 0.47 + low, -h.L / 2 - 0.05);
    const grip = at(-0.36, 0.59 + low, -0.04);
    const elbow = V(-0.36, 0.1, 0.33), tip = V(grip.x - pivot.x, grip.y - pivot.y, grip.z - pivot.z + 0.1);
    const pipe = bigRudder ? '#c9a074' : '#6d6a66';
    const tm = new THREE.Mesh(
      merge([
        rod(V(0, -0.3, 0), V(0, 0.02, 0), 0.028, '#4a4f57'),
        rod(V(0, 0, 0), elbow, 0.024, pipe),
        rod(elbow, tip, 0.024, pipe),
        rod(tip.clone().add(V(0, 0, -0.26)), tip.clone().add(V(0, 0, 0.01)), 0.034, '#7a2a22'), // rag-wrapped grip
        paint(xf(new THREE.SphereGeometry(0.04, 6, 4), tip.x, tip.y, tip.z + 0.02), bigRudder ? '#d4a64a' : '#1b1b1f'),
      ]),
      vcMat()
    );
    tm.position.copy(pivot);
    tm.castShadow = true;
    group.add(tm);
    tiller = tm;
    helm = {
      stance: 'sit', seat, hips: at(0, 0.47 + low, -0.1), yaw: 0, footL: at(0.27, 0, 0.38), footR: at(-0.2, 0, 0.2),
      tiller: { hand: 'R', pivot, grip, swing: 0.14 }, restL: at(0.16, 0.52 + low, 0.16), restR: at(-0.2, 0.5 + low, 0.2),
    };
  } else if (rf?.wheel && rf.seat && rfModel) {
    // A reforged vessel's own wheel, turned about its column: the Trimaran's bus wheel, moved aft onto the pontoon deck
    // with the driver's seat (seated, feet either side of the column, hands at ten to two); the barge's tug wheel at
    // its aft control station (standing to it, hands on the rim at ten to two, the Ironwake's reach).
    const w: NonNullable<ReforgedSpec['wheel']> = rf.wheel;
    const solid: THREE.BufferGeometry[] = [];
    const lit: THREE.BufferGeometry[] = [];
    bakeModel(rfModel, solid, lit, { only: [w.node] });
    if (solid.length) {
      // a frame at the hub: x to port, y up the rim's plane (forward, a little up), z = x * y (down the column)
      const up = V(0, Math.cos(w.tilt), Math.sin(w.tilt));
      const basis = new THREE.Matrix4().makeBasis(V(1, 0, 0), up, V(1, 0, 0).cross(up)).setPosition(w.hub);
      const g = merge(solid).applyMatrix4(basis.clone().invert());
      tagAccents(g);
      const mesh = new THREE.Mesh(g, vcMat({ side: THREE.DoubleSide, accent: true }));
      mesh.castShadow = true;
      const holder = new THREE.Group();
      holder.applyMatrix4(basis);
      holder.add(mesh);
      group.add(holder);
      wheel = mesh;
    }
    helm = w.stand
      ? {
          stance: 'stand', seat, hips: at(0, 0.86, 0), yaw: 0, footL: at(0.15, 0.05, 0.05), footR: at(-0.15, 0.05, -0.06),
          wheel: { hub: w.hub, radius: w.radius, left: 2.25, right: -2.25, turn: 0.45, tilt: w.tilt }, restL: at(0.22, 0.9, 0.05), restR: at(-0.22, 0.9, 0.05),
        }
      : {
          stance: 'sit', seat, hips: at(0, 0.52, 0.02), yaw: 0, footL: at(0.14, 0, 0.5), footR: at(-0.14, 0, 0.44),
          wheel: { hub: w.hub, radius: w.radius, left: 1.5, right: -1.5, turn: 0.4, tilt: w.tilt },
          restL: at(0.2, 0.6, 0.25), restR: at(-0.2, 0.6, 0.25),
        };
  } else if (glb && !fitted.rudder_ash) {
    // Trimaran, tiller: seated on an upturned crate to starboard of it, left hand on the tiller. The model's tiller
    // is lifted out as its own part so it swings; the crate is welded scrap like the rest of her.
    const geo = extractModel(glb.root, SLOOP_TILLER_WOOD, 'tiller', isTiller);
    let pivot = V(0, glb.deckY + 0.4, -4.72), grip = V(0, glb.deckY + 0.62, -4.12);
    if (geo) {
      geo.computeBoundingBox();
      const bb = geo.boundingBox!, pos = geo.attributes.position;
      let yA = 0, nA = 0, yF = 0, nF = 0;
      for (let i = 0; i < pos.count; i++) {
        if (pos.getZ(i) < bb.min.z + 0.12) (yA += pos.getY(i)), nA++;
        if (pos.getZ(i) > bb.max.z - 0.12) (yF += pos.getY(i)), nF++;
      }
      yA /= nA || 1;
      yF /= nF || 1;
      pivot = V(0, yA, bb.min.z + 0.05);
      // hold it where the hand falls: a forearm's length ahead of the seat, wherever that is along the tiller
      const k = THREE.MathUtils.clamp((seat.z + 0.16 - bb.min.z) / (bb.max.z - bb.min.z || 1), 0.2, 0.95);
      grip = V(0, yA + (yF - yA) * k + 0.02, bb.min.z + (bb.max.z - bb.min.z) * k);
      geo.translate(-pivot.x, -pivot.y, -pivot.z);
      const tm = new THREE.Mesh(geo, vcMat({ side: THREE.DoubleSide }));
      tm.position.copy(pivot);
      tm.castShadow = true;
      group.add(tm);
      tiller = tm;
    }
    const cy = glb.deckY;
    parts.push(paint(xf(new THREE.BoxGeometry(0.46, 0.4, 0.4), seat.x, cy + 0.2, seat.z - 0.08), '#8a6a44', 0.06));
    parts.push(paint(xf(new THREE.BoxGeometry(0.5, 0.04, 0.44), seat.x, cy + 0.42, seat.z - 0.08), '#6e4b2a'));
    for (const sx of [-1, 1]) parts.push(paint(xf(new THREE.BoxGeometry(0.04, 0.42, 0.05), seat.x + sx * 0.2, cy + 0.2, seat.z + 0.13), '#5a3d22'));
    parts.push(paint(xf(new THREE.BoxGeometry(0.34, 0.05, 0.3), seat.x, cy + 0.465, seat.z - 0.08), '#7a2a22', 0.04)); // a folded tarp to sit on
    helm = {
      stance: 'sit', seat, hips: at(0, 0.54, -0.05), yaw: 0, footL: at(0.13, 0.05, 0.4), footR: at(-0.13, 0.05, 0.3),
      tiller: { hand: 'L', pivot, grip, swing: tiller ? 0.17 : 0 }, restL: at(0.14, 0.56, 0.2), restR: at(-0.13, 0.57, 0.22),
    };
  } else if (glb) {
    // Trimaran, ship's wheel: there is no room between the wheel and the transom, so the captain stands beside it,
    // turned a little toward it, left hand on the rim and the right thumb hooked in the belt.
    helm = {
      stance: 'stand', seat, hips: at(0, 0.86, 0), yaw: 0.3, footL: at(0.13, 0.05, 0.1), footR: at(-0.12, 0.05, -0.08),
      wheel: { hub: V(0, glb.deckY + 1.05, -4.72), radius: 0.52, left: -1.25, turn: 0.4 }, restL: at(0.2, 0.9, 0.05), restR: at(-0.22, 0.9, 0.06),
    };
  } else {
    // code-built decked hulls (the stand-ins while a vessel's file loads): standing behind the stern wheel, both hands on it
    const wz = -4.2;
    seat.set(0, seat.y, wz - 0.42);
    helm = {
      stance: 'stand', seat, hips: at(0, 0.86, 0), yaw: 0, footL: at(0.15, 0.05, 0.05), footR: at(-0.15, 0.05, -0.06),
      wheel: { hub: V(0, seat.y + 0.95, wz), radius: 0.45, left: 1.95, right: -1.95, turn: 0.5 }, restL: at(0.22, 0.9, 0.05), restR: at(-0.22, 0.9, 0.05),
    };
  }

  // storage upgrades
  if (store.has('cargo_crate') && !fitted.cargo_crate && !rf && fleetPart('fleet_crate', new THREE.Vector3(0, h.sheer + lift, -0.6), 0, 1.3)) fitted.cargo_crate = true;
  if (store.has('cargo_crate') && !fitted.cargo_crate && !rf) {
    const sc = vessel !== 'dinghy' ? 1.5 : 1;
    const cz = vessel !== 'dinghy' ? -0.6 : -1.75;
    const cy = h.sheer + lift;
    parts.push(paint(xf(new THREE.BoxGeometry(0.85 * sc, 0.55 * sc, 0.55 * sc), 0, cy + 0.12 * sc, cz), '#b48a5a', 0.05));
    parts.push(paint(xf(new THREE.BoxGeometry(0.9 * sc, 0.08, 0.6 * sc), 0, cy + 0.4 * sc, cz), '#7a5534'));
    parts.push(paint(xf(new THREE.BoxGeometry(0.06, 0.6 * sc, 0.62 * sc), 0.2 * sc, cy + 0.12 * sc, cz), '#d9b77a'));
    parts.push(paint(xf(new THREE.BoxGeometry(0.06, 0.6 * sc, 0.62 * sc), -0.2 * sc, cy + 0.12 * sc, cz), '#d9b77a'));
  }
  if (store.has('cargo_net') && !rf && !(glb && part(SLOOP_KIT.cargo_net.file, SLOOP_KIT.cargo_net.body![0], true))) {
    for (const side of [-1, 1]) {
      const p = P(0.45, side);
      for (let k = 0; k < 3; k++) parts.push(paint(xf(new THREE.SphereGeometry(0.22 * (vessel !== 'dinghy' ? 1.6 : 1), 7, 5), p.x + side * 0.12, p.y - 0.18, p.z - 0.4 + k * 0.4, 0, 0, 0, [0.7, 1, 1]), k % 2 ? '#d9b77a' : '#c9a46a', 0.1));
    }
  }
  // compass binnacle on bow
  if (store.has('compass_brass') && !fitted.compass_brass && !rf && vessel !== 'dinghy' && fleetPart('fleet_compass', new THREE.Vector3(0, h.sheer + 0.05 + lift, glb ? -1.25 : -3.3), Math.PI, 1.1)) fitted.compass_brass = true;
  if (store.has('compass_brass') && !fitted.compass_brass && !rf) {
    // (on the model, the old spot is inside the cabin: stand in front of it, at socket_navigation)
    const bz = glb ? -1.25 : vessel !== 'dinghy' ? -3.3 : 1.55;
    const by = (vessel !== 'dinghy' ? h.sheer + 0.05 : h.sheer - 0.05) + lift;
    parts.push(paint(xf(new THREE.CylinderGeometry(0.1, 0.13, 0.3, 8), 0, by + 0.15, bz), '#6e4b2a'));
    parts.push(paint(xf(new THREE.SphereGeometry(0.16, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0, by + 0.3, bz), '#d4a64a'));
    parts.push(paint(xf(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 12), 0, by + 0.31, bz), '#b8862b'));
  }
  // trophies
  const trophyPos = rf
    ? rf.trophies.map(([x, y, z]) => new THREE.Vector3(x, y, z)) // (the skiff's hood ornament; the Trimaran's bonnet and guardrail)
    : cat
    ? [new THREE.Vector3(0, h.sheer + 0.15, 4.2), new THREE.Vector3(-1.6, h.sheer + 0.15, 2.8), new THREE.Vector3(1.6, h.sheer + 0.15, 2.8), new THREE.Vector3(0, h.sheer + 0.15, 1.6)]
    : glb
      ? [new THREE.Vector3(0, glb.deckY, 3.2), new THREE.Vector3(-0.6, roofTop, -2.6), new THREE.Vector3(0.6, roofTop, -2.6)]
      : vessel !== 'dinghy'
      ? [new THREE.Vector3(0, h.sheer + 0.05, 3.2), new THREE.Vector3(-0.9, h.sheer + 1.3, -2.4), new THREE.Vector3(0.9, h.sheer + 1.3, -2.4)]
      : [new THREE.Vector3(0, h.sheer + 0.02, 1.85)];
  for (let i = 0; i < trophyPos.length; i++) {
    const t = s.trophies[i];
    if (!t) continue;
    const g = trophyGeometry(t);
    const p = trophyPos[i];
    parts.push(xf(g, p.x, p.y, p.z, 0, 0, 0, vessel !== 'dinghy' ? 1.5 : 1.1));
  }

  // anchor (hangs at bow when stowed)
  const anchor = new THREE.Group();
  const anchorMesh = model(FITTINGS, 'anchor', { shadows: true }) ?? new THREE.Mesh(
    merge([
      paint(xf(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 5), 0, 0, 0), '#4a4a4a'),
      paint(xf(new THREE.TorusGeometry(0.22, 0.04, 4, 10, Math.PI), 0, -0.28, 0, 0, 0, Math.PI), '#4a4a4a'),
      paint(xf(new THREE.TorusGeometry(0.07, 0.025, 4, 8), 0, 0.33, 0), '#4a4a4a'),
    ]),
    vcMat()
  );
  anchor.add(anchorMesh);
  const bow = P(0.97, 1);
  anchor.position.set(0.35 * (vessel !== 'dinghy' ? 2 : 1), bow.y - 0.1, bow.z - 0.25);
  if (rf) anchor.position.set(...rf.anchor); // hung on the skiff's bull bar, the bus's bumper
  anchor.scale.setScalar(vessel !== 'dinghy' ? 1.8 : 1);
  group.add(anchor);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 4), toonMat('#c9a46a'));
  rope.visible = false;
  group.add(rope);

  if (parts.length) {
    const hullGeo = merge(parts);
    // the reforged skiff's drums, cone, crates and floats are plastic: they fade, but they never rust
    if (rf) tagAccents(hullGeo);
    const hull = new THREE.Mesh(hullGeo, vcMat({ side: THREE.DoubleSide, accent: !!rf }));
    hull.castShadow = true;
    hull.receiveShadow = true;
    group.add(hull);
  }
  if (ironGlow.length) group.add(new THREE.Mesh(merge(ironGlow), glowMat()));

  // sails
  const sails: THREE.Mesh[] = [];
  const sc = vessel !== 'dinghy' ? 2.2 : 1;
  // code-built sails: always without the model; on the model only as the canvas mainsail's fallback
  const brig = vessel === 'brig';
  const codeSail = !brig && !rf && (!glb || (sailTier >= 1 && !fitted.sail_canvas));
  if (rf && 'sail' in rf) {
    // A reforged rig: not a sail on spars but a sign's skin still in its frame, pivoting on the mast above the hull (a
    // billboard over the skiff's cab, a tall roadside pylon sign over the Trimaran's roof). Tier 0 is a torn corner of
    // it hung from one pole; the Canvas Mainsail is the whole panel in a welded tube frame; the Cutter Rig is a bigger
    // panel and a tarp jib (to the skiff's bull bar, to the bus's windscreen header).
    const sailMat = weather(new THREE.MeshToonMaterial({ map: sailTexture(s.equipped.sail, sailTier === 0, sailTier, rf.skin), side: THREE.DoubleSide, transparent: true, alphaTest: 0.5 }), 0.7);
    const [x0, x1, H, ownFoot] = rf.sail[Math.min(2, sailTier)];
    const foot = ownFoot ?? rf.sailFoot;
    // the stock rig: torn and hung from one pole, or (the Trimaran) a whole smaller skin lashed between two
    const torn = sailTier === 0 && rf.stockSail !== 'lashed';
    const lashed = sailTier === 0 && rf.stockSail === 'lashed';
    const shape = new THREE.Shape();
    if (torn) {
      // ragged along the foot, where it tore off the frame
      for (const [i, [x, y]] of ([[-0.25, 0.14], [0.26, 0], [0.6, 0.12], [x1, 0.02], [x1 - 0.07, H - 0.1], [x0, H]] as const).entries()) i ? shape.lineTo(x, y) : shape.moveTo(x, y);
    } else {
      shape.moveTo(x0, 0);
      shape.lineTo(x1, 0);
      shape.lineTo(x1, H);
      shape.lineTo(x0, H);
    }
    shape.closePath();
    const g = new THREE.ShapeGeometry(shape, 1);
    planeUVs(g);
    // hung SKIN_HANG off the mast, but turning about the mast itself: the game swings the sail to the wind (and flogs
    // it) by turning this mesh, and turned about a point beside the mast the skin swept through the pole
    subdivideForBillow(g);
    g.translate(0, 0, SKIN_HANG);
    g.userData.base = Float32Array.from(g.attributes.position.array as Float32Array);
    g.userData.mast = SKIN_HANG; // and its flutter never brings the cloth nearer the mast than that (animateShip)
    const m = new THREE.Mesh(g, sailMat);
    m.position.set(0, foot, mastZ);
    m.rotation.y = Math.PI / 2;
    m.castShadow = true;
    sails.push(m);
    // the frame: scaffold tube along the head (and, on the whole panel, all round), with the parrel that holds it to the mast
    const tubeAt = (ax: number, ay: number, bx: number, by: number, r: number, color: string) => {
      const d = new THREE.Vector3(bx - ax, by - ay, 0);
      const t = new THREE.CylinderGeometry(r, r, d.length(), 6);
      t.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
      return paint(t.translate((ax + bx) / 2, (ay + by) / 2, 0), color);
    };
    const frame: THREE.BufferGeometry[] = [];
    if (torn) frame.push(tubeAt(x0 - 0.12, H + 0.01, x1 + 0.04, H - 0.11, 0.028, '#8c8a86'));
    else if (lashed) {
      // a length of scaffold along the head and a conduit boom along the foot, the skin laced to both through its
      // eyelets, and its luff laced to the mast; no side tubes yet: that frame is the Canvas Mainsail
      frame.push(tubeAt(x0 - 0.12, H, x1 + 0.12, H, 0.03, '#8c8a86'), tubeAt(x0 - 0.06, 0, x1 + 0.16, 0, 0.026, '#9aa3a0'));
      for (let k = 0; k <= 6; k++) {
        const x = x0 + ((x1 - x0) * k) / 6;
        for (const y of [0.04, H - 0.04]) frame.push(paint(xf(new THREE.TorusGeometry(0.035, 0.008, 3, 6), x, y, 0, 0, Math.PI / 2, 0), '#c9a46b'));
      }
    } else {
      frame.push(tubeAt(x0 - 0.1, H, x1 + 0.1, H, 0.032, '#8c8a86'), tubeAt(x0 - 0.1, 0, x1 + 0.1, 0, 0.032, '#9aa3a0'));
      frame.push(tubeAt(x0, 0, x0, H, 0.024, '#a24b21'), tubeAt(x1, 0, x1, H, 0.024, '#8c8a86'));
    }
    for (const y of torn ? [H - 0.06] : lashed ? [0.04, H * 0.35, H * 0.7, H - 0.04] : [0.04, H - 0.04]) frame.push(paint(xf(new THREE.TorusGeometry(0.11, 0.018, 4, 10), 0, y, -0.1, Math.PI / 2, 0, 0), '#c9a46b'));
    if (rf.rigTo !== undefined) {
      // running rigging, so the skin is plainly worked from below: a sheet from the aft end of its foot down to the
      // roof, and a tack line from its fore foot down beside the mast
      const down = rf.rigTo - foot;
      frame.push(tubeAt(x1 + 0.1, 0, x1 * 0.62, down, 0.011, '#c9a46b'), tubeAt(x0 + 0.02, 0, 0.05, down, 0.011, '#c9a46b'));
    }
    const fm = new THREE.Mesh(merge(frame).translate(0, 0, SKIN_HANG), vcMat()); // with the skin (the parrels round the mast)
    fm.castShadow = true;
    m.add(fm);
    if (sailTier >= 2) {
      const top = mastBase + mastH - 0.4 - rf.sailFoot; // (the jib sets from the full rig's foot)
      const js = new THREE.Shape();
      js.moveTo(-0.12, 0.1);
      js.lineTo(rf.jibTack[0], rf.jibTack[1]);
      js.lineTo(-0.12, top);
      js.closePath();
      const jg = new THREE.ShapeGeometry(js, 1);
      planeUVs(jg);
      subdivideForBillow(jg);
      const jib = new THREE.Mesh(jg, sailMat);
      jib.position.set(0, rf.sailFoot, mastZ + 0.02);
      jib.rotation.y = Math.PI / 2;
      jib.castShadow = true;
      sails.push(jib);
    }
  }
  if (rf && 'blades' in rf) sails.push(...bladeRig(rf, s.equipped.sail, sailTier, store.has('deck_lights')));
  if (rf && 'gantries' in rf) sails.push(...gantryRig(rf, s.equipped.sail, sailTier, store.has('deck_lights')));
  if (brig && !rf) {
    // the code-built Brig (the reforged barge's stand-in while her file loads): two masts of square sails cut from
    // billboards, a course and a topsail on each, with yards.
    // The equipped sail cosmetic paints them; a better sail upgrade means bigger sails.
    const sailMat = weather(new THREE.MeshToonMaterial({ map: sailTexture(s.equipped.sail, false), side: THREE.DoubleSide, transparent: true, alphaTest: 0.5 }), 0.7);
    const spar = toonMat('#4a3a2a');
    const foreZ = h.L * 0.28;
    parts.push(paint(xf(new THREE.CylinderGeometry(0.11, 0.15, mastH * 0.9, 7), 0, mastBase + (mastH * 0.9) / 2, foreZ), woodDark));
    const grow = sailTier >= 2 ? 1.12 : sailTier >= 1 ? 1.05 : 1;
    for (const [z, hm] of [[mastZ, mastH], [foreZ, mastH * 0.9]] as const) {
      for (const [w, ht, y] of [[4.6, 3.0, 0.3], [3.5, 2.3, 0.62]] as const) {
        const W = w * grow, H = ht * grow;
        const g = new THREE.PlaneGeometry(W, H, 4, 3);
        planeUVs(g);
        subdivideForBillow(g);
        const m = new THREE.Mesh(g, sailMat);
        m.position.set(0, mastBase + hm * y + H / 2, z + 0.12);
        m.castShadow = true;
        sails.push(m);
        const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, W + 0.5, 5), spar);
        yard.rotation.z = Math.PI / 2;
        yard.position.set(0, H / 2 + 0.05, 0);
        m.add(yard);
      }
    }
  }
  if (codeSail) {
    const sailMat = weather(new THREE.MeshToonMaterial({ map: sailTexture(s.equipped.sail, sailTier === 0), side: THREE.DoubleSide, transparent: true, alphaTest: 0.5 }), 0.7);
    if (sailTier === 0) {
      // stubby patched lateen-ish triangle
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.lineTo(1.2 * sc, 0.1);
      shape.lineTo(0, 2.4 * sc);
      shape.closePath();
      const g = new THREE.ShapeGeometry(shape, 1);
      planeUVs(g);
      subdivideForBillow(g);
      const m = new THREE.Mesh(g, sailMat);
      m.position.set(0, mastBase + 0.45 * sc + (vessel !== 'dinghy' ? 1.2 : 0), mastZ - 0.05);
      m.rotation.y = Math.PI / 2;
      m.castShadow = true;
      sails.push(m);
    } else {
      // gaff mainsail: trapezoid, bigger at higher tiers
      const H = (sailTier >= 2 ? 3.6 : 3.1) * sc * (vessel !== 'dinghy' ? 1.25 : 1);
      const Wb = (sailTier >= 2 ? 2.2 : 1.9) * sc;
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.lineTo(Wb, 0);
      shape.lineTo(Wb * 0.75, H * 0.92);
      shape.lineTo(0, H);
      shape.closePath();
      const g = new THREE.ShapeGeometry(shape, 1);
      planeUVs(g);
      subdivideForBillow(g);
      const m = new THREE.Mesh(g, sailMat);
      m.position.set(0, mastBase + 0.55 * sc, mastZ - 0.06);
      m.rotation.y = Math.PI / 2;
      m.castShadow = true;
      sails.push(m);
      // boom + gaff spars
      const spar = toonMat('#6e4b2a');
      const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.035 * sc, 0.035 * sc, Wb + 0.2, 5), spar);
      m.add(boom);
      boom.rotation.set(0, 0, Math.PI / 2);
      boom.position.set(Wb / 2, 0, 0);
      const gaff = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * sc, 0.03 * sc, Wb * 0.8, 5), spar);
      gaff.rotation.set(0, 0, Math.PI / 2 - 0.1);
      gaff.position.set(Wb * 0.37, H * 0.96, 0);
      m.add(gaff);
      if (sailTier >= 2) {
        const js = new THREE.Shape();
        js.moveTo(0, 0);
        js.lineTo(-1.5 * sc, 0);
        js.lineTo(0, (mastH - 0.6) * 0.9);
        js.closePath();
        const jg = new THREE.ShapeGeometry(js, 1);
        planeUVs(jg);
        subdivideForBillow(jg);
        const jib = new THREE.Mesh(jg, sailMat);
        jib.position.set(0, mastBase + 0.5 * sc, mastZ + 0.1);
        jib.rotation.y = Math.PI / 2;
        jib.castShadow = true;
        sails.push(jib);
      }
    }
  }
  sails.forEach((m) => group.add(m));

  // flag at masthead
  let flag: THREE.Mesh | null = null;
  if (s.equipped.flag !== 'flag_none') {
    const fg = new THREE.PlaneGeometry(0.7 * sc, 0.42 * sc, 6, 1);
    fg.translate(0.35 * sc, 0, 0);
    flag = new THREE.Mesh(fg, weather(new THREE.MeshToonMaterial({ map: flagTexture(s.equipped.flag), side: THREE.DoubleSide, transparent: true, alphaTest: 0.5 }), 0.6));
    flag.position.set(0, mastBase + mastH - 0.2, mastZ);
    if (glb) {
      // fly the equipped flag from the model's masthead, streaming aft, in place of its plain pennant
      flag.position.set(glb.flag.x, glb.flag.y - 0.21 * sc, glb.flag.z);
      flag.rotation.y = Math.PI / 2;
      if (glb.pennant) glb.pennant.visible = false;
    }
    flag.userData.base = Float32Array.from(fg.attributes.position.array as Float32Array);
    group.add(flag);
  }

  // ── GITCRAFT MeshCraft boat kit: every installed upgrade is a real model on its socket ──
  const K = KIT_SCALE[vessel];
  const beam = cat ? CAT_OFFSET + h.W : h.W;
  const dy = vessel === 'dinghy' ? h.sheer - 0.15 : h.sheer + (cat ? 0.12 : -0.02) + lift;
  const rotors: THREE.Object3D[] = [];
  // static kit parts are baked into one toon mesh + one glow mesh (2 draw calls for every upgrade);
  // parts that move (crane, harpoon, turbine) stay separate objects
  const kitSolid: THREE.BufferGeometry[] = [];
  const kitGlow: THREE.BufferGeometry[] = [];
  const DYNAMIC = new Set(['salvage_crane', 'harpoon_turret', 'deck_turbine']);
  const kit = (node: string, x: number, y: number, z: number, ry = 0, sc: number | [number, number, number] = K) => {
    const scv = Array.isArray(sc) ? new THREE.Vector3(...sc) : new THREE.Vector3(sc, sc, sc);
    if (!DYNAMIC.has(node)) {
      const pr = part('tb_boat_kit', node);
      if (!pr) return null;
      const m4 = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), scv);
      kitSolid.push(pr.geo.clone().applyMatrix4(m4));
      if (pr.glow) kitGlow.push(pr.glow.clone().applyMatrix4(m4));
      const anchor = new THREE.Object3D();
      anchor.position.set(x, y, z);
      return anchor;
    }
    const m = model('tb_boat_kit', node, { shadows: true });
    if (!m) return null;
    m.position.set(x, y, z);
    m.rotation.y = ry;
    m.scale.copy(scv);
    group.add(m);
    return m;
  };
  // the MeshCraft upgrade models on the sloop: static nodes join the kit batch, a moving part becomes its own group.
  // Returns the moving part (or a marker), or null when the file failed to load (the caller then draws the kit part).
  const roofLift = roofTop - SLOOP_ROOF;
  const fit = (id: string): THREE.Object3D | null => {
    const u = SLOOP_KIT[id];
    if (!glb || !u) return null;
    const bodies = (u.body ?? []).map((n) => ({ n, p: part(u.file, n, true) }));
    if (bodies.some((b) => !b.p)) return null;
    let obj: THREE.Object3D | null = null;
    if (u.pivot) {
      const g = model(u.file, u.pivot, { shadows: true, side: THREE.DoubleSide });
      const at = nodeOrigin(u.file, u.pivot);
      if (!g || !at) return null;
      g.position.copy(at);
      if (u.roof?.includes(u.pivot)) g.position.y += roofLift;
      if (u.restY) g.rotation.y = u.restY;
      obj = g;
    } else obj = new THREE.Object3D();
    obj.name = `upgrade_${id}`;
    group.add(obj);
    for (const b of bodies) {
      const m4 = new THREE.Matrix4().makeTranslation(0, u.roof?.includes(b.n) ? roofLift : 0, 0);
      kitSolid.push(b.p!.geo.clone().applyMatrix4(m4));
      if (b.p!.glow) kitGlow.push(b.p!.glow.clone().applyMatrix4(m4));
    }
    fitted[id] = true;
    return obj;
  };
  // a reforged gear machine on this vessel's seat: its fixed nodes join the hull batch, its moving node is returned
  // (null when the vessel has no seat for it, or the kit has not arrived yet: the old kit part then stands in)
  // the bigger vessels' seats: where their old machines stood, on the tier's mount (low for crane and harpoon, a mast
  // for turbine and radar). The Trimaran's come from its own machines' files; the others' from the old kit spots.
  const fleetSeats: Record<string, GearSeat> = {};
  if (fleet && tier) {
    const T = `seat_t${tier.tier}`, S = tier.s, LOW = 0.45 * S, MAST = 0.75 * S;
    if (glb) {
      Object.assign(fleetSeats, {
        salvage_crane: { at: [-1.15, 1.09 + LOW, 0.3], ry: -Math.PI / 2, s: S, base: `${T}_low` },
        harpoon_turret: { at: [2.95, 1.56 + LOW, 0.98], s: S * 0.85, base: `${T}_low` },
        deck_turbine: { at: [0.95, glb.deckY + MAST, -3.8], s: S, base: `${T}_mast` },
        radar_mast: { at: [-0.62, roofTop + MAST * 0.8, -1.85], s: S * 0.9, base: `${T}_mast` },
      });
    } else {
      Object.assign(fleetSeats, {
        salvage_crane: { at: [-beam * 0.55, dy + LOW, h.L * 0.06], ry: -Math.PI / 2, s: S, base: `${T}_low` },
        harpoon_turret: { at: [0, dy + LOW, h.L * 0.36], s: S, base: `${T}_low` },
        deck_turbine: { at: [beam * 0.62, dy + MAST, -h.L * 0.43], s: S, base: `${T}_mast` },
        radar_mast: { at: [beam * 0.45, dy + MAST, -h.L * 0.3], s: S, base: `${T}_mast` },
      });
    }
  }
  const gear = (id: string): THREE.Object3D | null => {
    const seat = rf ? GEAR_SEATS[vessel]?.[id] : fleetSeats[id];
    const def = GEAR[id];
    const mv = seat && part(GEAR_FILE, def.moving);
    const pivot = seat && nodeOrigin(GEAR_FILE, def.moving);
    if (!seat || !mv || !pivot) return null;
    const sc = seat.s ?? 1, ry = seat.ry ?? 0;
    const m4 = new THREE.Matrix4().compose(new THREE.Vector3(...seat.at), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(sc, sc, sc));
    for (const n of seat.base ? [...def.fixed, seat.base] : def.fixed) {
      const p = part(GEAR_FILE, n);
      if (!p) continue;
      kitSolid.push(p.geo.clone().applyMatrix4(m4));
      if (p.glow) kitGlow.push(p.glow.clone().applyMatrix4(m4));
    }
    const g = new THREE.Group();
    g.name = `upgrade_${id}`;
    if (!mv.geo.attributes.accent) tagAccents(mv.geo);
    const mesh = new THREE.Mesh(mv.geo, vcMat({ side: THREE.DoubleSide, accent: true }));
    mesh.castShadow = true;
    g.add(mesh);
    if (mv.glow) g.add(new THREE.Mesh(mv.glow, glowMat()));
    g.position.copy(pivot).applyMatrix4(m4);
    g.rotation.y = ry;
    g.scale.setScalar(sc);
    group.add(g);
    return g;
  };
  const engineUp = store.bestInSlot('engine');
  const engine = engineUp && rf
    ? new THREE.Object3D() // the engine is a node of her own file, baked with the hull
    : engineUp
    ? engineUp.visual === 'engine_twin'
      ? fit('engine_twin') ?? kit('engine_twin', 0, dy, fitted.rudder_ash ? -5.3 : -h.L / 2 + 0.6 * K) // kit: stern pod clear of the wheel
      : fit('engine_outboard') ?? kit('engine_outboard', cat ? CAT_OFFSET : 0, h.sheer - 0.25, -h.L / 2 - 0.05)
    : null;
  if (engineUp?.visual === 'engine_outboard' && cat && !rf) kit('engine_outboard', -CAT_OFFSET, h.sheer - 0.25, -h.L / 2 - 0.05);
  if (vessel === 'sloop' && !outriggers && !rf) {
    // the Trimaran's outrigger floats (welded fuel tanks): the kit fallback
    kit('outrigger', h.W * 0.85, h.sheer - 0.6, -0.4, 0, 1.15);
    kit('outrigger', -h.W * 0.85, h.sheer - 0.6, -0.4, Math.PI, 1.15);
  }
  // a reforged vessel: the moving kit parts stand on her welded seats (mount_* nodes, baked with the hull). Until the
  // gear kit arrives, the old kit parts stand on the same seats (on the skiff, at the numbers she has always used).
  const SK = REFORGED_SKIFF;
  const seatKit = (id: string, node: string) => {
    const st = GEAR_SEATS[vessel]?.[id];
    return st ? kit(node, st.at[0], st.at[1], st.at[2], st.ry ?? 0, K) : null;
  };
  const radar = store.has('radar_mast') ? gear('radar_mast') ?? (rf ? (vessel === 'dinghy' ? kit('radar_mast', 0.6, SK.rail + 0.06, -1.9, 0, 0.46) : seatKit('radar_mast', 'radar_mast')) : fit('radar_mast') ?? kit('radar_mast', beam * 0.45, dy, -h.L * 0.3)) : null;
  if (radar && (fitted.radar_mast || radar.name === 'upgrade_radar_mast')) radar.userData.spin = true;
  const crane = store.has('salvage_crane') ? gear('salvage_crane') ?? (rf ? (vessel === 'dinghy' ? kit('salvage_crane', -0.42, SK.floor + 0.15, -0.74, -Math.PI / 2, 0.55) : seatKit('salvage_crane', 'salvage_crane')) : fit('salvage_crane') ?? kit('salvage_crane', -beam * 0.55, dy, h.L * 0.06, -Math.PI / 2)) : null;
  const harpoon = store.has('harpoon_turret') ? gear('harpoon_turret') ?? (rf ? (vessel === 'dinghy' ? kit('harpoon_turret', 0, 1.15, 1.42, 0, 0.56) : seatKit('harpoon_turret', 'harpoon_turret')) : fit('harpoon_turret') ?? kit('harpoon_turret', 0, dy + (vessel === 'sloop' ? 0.25 : 0), h.L * 0.36)) : null;
  // the brig's broadside: a harpoon on each rail as well as the bow
  if (vessel === 'brig' && store.has('harpoon_turret') && rf?.broadside) {
    // the reforged barge: a gun on each broadside bitt's flange (mount_harpoon), aimed abeam (only the bow gun aims)
    const hp = part(GEAR_FILE, 'gear_harpoon');
    const pivot = nodeOrigin(GEAR_FILE, 'gear_harpoon');
    if (hp && pivot) {
      for (const [x, y, z] of rf.broadside) {
        const m4 = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.sign(x) * Math.PI / 2), new THREE.Vector3(1.4, 1.4, 1.4));
        kitSolid.push(hp.geo.clone().applyMatrix4(new THREE.Matrix4().makeTranslation(pivot.x, pivot.y, pivot.z)).applyMatrix4(m4));
        if (hp.glow) kitGlow.push(hp.glow.clone().applyMatrix4(new THREE.Matrix4().makeTranslation(pivot.x, pivot.y, pivot.z)).applyMatrix4(m4));
      }
    }
  } else if (vessel === 'brig' && store.has('harpoon_turret')) {
    for (const side of [-1, 1]) {
      // the broadside guns: the kit's harpoon on the Brig's bollard seats, fixed abeam (only the bow gun aims)
      const at = new THREE.Vector3(side * beam * 0.82, dy + 0.45 * 1.4, 0.6), ry = side * Math.PI / 2;
      const hp = nodeOrigin(GEAR_FILE, 'gear_harpoon');
      // (the gun bolts straight to the bollard's flange: no chair base under it, a quarter fewer triangles per gun)
      const ok = fleet && hp && fleetPart('seat_t2_low', at, ry, 1.4);
      if (ok && hp) fleetPart('gear_harpoon', new THREE.Vector3(0, 0.05, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry).add(at), ry, 1.4);
      else kit('harpoon_turret', side * beam * 0.82, dy, 0.6, side * Math.PI / 2);
    }
  }
  if (store.has('cabin_container') && !fitted.cabin_container && !rf) kit('cabin_container', 0, dy, vessel === 'dinghy' ? -0.9 : -2.3, 0, vessel === 'dinghy' ? 0.5 : K);
  const roofY = store.has('cabin_container') ? (container ? CONTAINER_ROOF : dy + 2.0 * (vessel === 'dinghy' ? 0.5 : K)) : glb ? SLOOP_ROOF : dy + 1.35;
  if (store.has('solar_array') && !rf && !fit('solar_array')) kit('solar_array', 0, vessel === 'dinghy' ? dy : roofY, vessel === 'dinghy' ? -1.5 : -2.3, Math.PI, vessel === 'dinghy' ? 0.45 : K * 0.9);
  const turbineRotor = store.has('deck_turbine') ? gear('deck_turbine') ?? fit('deck_turbine') : null;
  if (turbineRotor) rotors.push(turbineRotor);
  else if (store.has('deck_turbine')) {
    const t = rf ? (vessel === 'dinghy' ? kit('deck_turbine', -0.6, SK.rail + 0.06, -1.9, 0, 0.56) : seatKit('deck_turbine', 'deck_turbine')) : kit('deck_turbine', beam * 0.62, dy, -h.L * 0.43);
    const rotor = model('tb_boat_kit', 'deck_turbine_rotor');
    if (t && rotor) {
      rotor.position.set(0, 2.65, 0);
      t.add(rotor);
      rotors.push(rotor);
    }
  }
  if (store.has('tank_drums') && !rf && !fit('tank_drums') && !fleetPart('fleet_drums', new THREE.Vector3(-beam * 0.5, dy, -h.L * 0.22), Math.PI / 2, K)) kit('fuel_drums', -beam * 0.5, dy, -h.L * 0.22, Math.PI / 2, vessel === 'dinghy' ? 0.5 : K);
  if (store.has('fishing_rig') && !rf && !fit('fishing_rig')) kit('fishing_rig', -beam * 0.55, dy, -h.L * 0.42, Math.PI, vessel === 'dinghy' ? 0.55 : K);
  if (store.has('cargo_net')) fit('cargo_net'); // (its code-built fallback is drawn with the hull, above)
  let lamp: THREE.PointLight | null = null;
  if (store.has('deck_lights')) {
    if (!rf && !fit('deck_lights')) {
      kit('spotlight', 0.25 * K, dy, h.L * 0.44, 0);
      for (const side of [-1, 1]) {
        kit('deck_lights', side * beam * 0.98, dy + 0.85 * K, -h.L * 0.05, Math.PI / 2, [K * (h.L / 9), K, K]);
      }
    }
    lamp = new THREE.PointLight(0xffc46b, 0, 18 * K, 1.6);
    lamp.position.set(0, dy + 2.2, 0);
    group.add(lamp);
  }
  if (store.has('hull_armor') && !rf && !fit('hull_armor')) {
    for (const side of [-1, 1]) {
      for (let i = 0; i < (cat ? 6 : vessel === 'sloop' ? 5 : 3); i++) {
        const u = 0.18 + i * (cat ? 0.12 : vessel === 'sloop' ? 0.14 : 0.2);
        const p = P(u, side * 0.9);
        kit('armor_plate', p.x + side * 0.05, h.sheer - 0.45 * K, p.z, side > 0 ? 0 : Math.PI, K * (vessel === 'dinghy' ? 0.9 : 1.2));
      }
    }
  }
  // the kit helm console + wheel was placed for the code-built cabin; on the model it half-buries in the cabin's
  // after wall and its flat top reads as a slab on the roof. The model steers with its own tiller (the wheel
  // upgrade will mount on socket_steering), so it is left off there.
  // the Brig and the Ironwake hang their vehicles from davits at the rail (src/game/vehicles.ts stowSpots), the runner
  // to starboard, the balloon's tank to port, instead of leaving them afloat alongside
  if ((vessel === 'brig' || cat) && !rf) {
    if (store.has('wr_runner')) fleetPart('fleet_davits', new THREE.Vector3(-beam * 0.98, dy, -0.4), Math.PI);
    if (store.has('bl_balloon')) fleetPart('fleet_davits', new THREE.Vector3(beam * 0.98, dy, -0.6));
  }
  if (vessel !== 'dinghy' && !glb && !rf && !fleetPart('fleet_console', new THREE.Vector3(0.9 * K, dy, -h.L * 0.38), Math.PI, K)) kit('nav_console', 0.9 * K, dy, -h.L * 0.38, Math.PI);

  // ── refit stages (data/renown.ts): the boat looks more lived-in and more dangerous as parts go on her ──
  const rail = (u: number, side: number) => {
    const p = P(u, side);
    p.y += lift;
    return p;
  };
  const sk = vessel === 'dinghy' ? 0.6 : vessel === 'sloop' ? 1 : 1.15;
  if (stage.id !== 'stripped' && !rf) {
    // old car tyres lashed along both rails as fenders
    const tyres = vessel === 'dinghy' ? [0.3, 0.62] : [0.25, 0.45, 0.65];
    for (const side of [-1, 1]) for (const u of tyres) {
      const p = rail(u, side * 0.97);
      kitSolid.push(paint(xf(new THREE.TorusGeometry(0.3 * sk, 0.12 * sk, 6, 12), p.x + side * 0.1 * sk, p.y - 0.42 * sk, p.z, 0, Math.PI / 2, 0), '#1e1f21', 0.04));
      kitSolid.push(paint(xf(new THREE.CylinderGeometry(0.02, 0.02, 0.4 * sk, 4), p.x + side * 0.06 * sk, p.y - 0.12 * sk, p.z), '#8c7a55'));
    }
  }
  if (stage.id === 'fitted' && !rf) {
    // a welded ram on the bow: a road-sign plate with three spikes, rivets showing
    const bow = rail(1, 0);
    bow.y = (P(0.97, 1).y + P(0.97, 0).y) / 2 + lift;
    kitSolid.push(paint(xf(new THREE.ConeGeometry(0.55 * sk, 1.1 * sk, 4), bow.x, bow.y, bow.z + 0.15 * sk, Math.PI / 2, Math.PI / 4, 0), '#7f8a94', 0.06));
    for (const dx of [-0.32, 0, 0.32]) {
      kitSolid.push(paint(xf(new THREE.ConeGeometry(0.07 * sk, 0.8 * sk, 5), bow.x + dx * sk, bow.y + (dx ? -0.1 : 0.18) * sk, bow.z + 0.75 * sk, Math.PI / 2, 0, 0), '#a24b21'));
    }
    // hubcaps riveted along the rails
    for (const side of [-1, 1]) for (const u of vessel === 'dinghy' ? [0.45] : [0.35, 0.55, 0.75]) {
      const p = rail(u, side);
      kitSolid.push(paint(xf(new THREE.CylinderGeometry(0.22 * sk, 0.22 * sk, 0.05, 10), p.x + side * 0.04, p.y - 0.2 * sk, p.z, 0, 0, Math.PI / 2), '#a7b0b5', 0.05));
    }
    // a lantern at the prow
    const lan = rail(0.9, 0);
    lan.y = P(0.9, 1).y + lift;
    kitSolid.push(paint(xf(new THREE.CylinderGeometry(0.04, 0.04, 0.9 * sk, 4), lan.x, lan.y + 0.45 * sk, lan.z), '#2b2f36'));
    kitGlow.push(paint(xf(new THREE.BoxGeometry(0.2 * sk, 0.26 * sk, 0.2 * sk), lan.x, lan.y + 0.95 * sk, lan.z), '#ffc46b'));
  }
  // journey bunting dressed from the masthead to both stern quarters (so it frames her from the chase camera): one
  // pennant per two discoveries, split between the lines, and festoon bulbs once she's refitted
  {
    const top = glb ? new THREE.Vector3(glb.flag.x, glb.flag.y - 0.3 * sc, glb.flag.z) : rf?.buntingTop ? new THREE.Vector3(...rf.buntingTop) : new THREE.Vector3(0, mastBase + mastH - 0.25, mastZ);
    const n = pennantCount(store.discoveryCount);
    for (const side of [-1, 1]) {
      const q = rf ? new THREE.Vector3(side * rf.bunting[0], rf.bunting[1], rf.bunting[2]) : rail(0.1, side);
      q.y += (vessel === 'dinghy' ? 0.5 : 0.8) * sk;
      const bunt = buntingGeometry(top, q, side < 0 ? Math.ceil(n / 2) : Math.floor(n / 2), sk, stage.id !== 'stripped');
      if (bunt.solid) kitSolid.push(bunt.solid);
      if (bunt.glow) kitGlow.push(bunt.glow);
    }
  }
  // her name, painted on a scrap plate across the stern
  if (s.shipName && !s.sunday.bare) {
    const tex = canvasTex(512, 96, (c) => {
      c.fillStyle = '#d9d2bf';
      c.fillRect(0, 0, 512, 96);
      c.fillStyle = '#1a1a17';
      c.font = '900 58px "Saira Stencil One", Impact, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(s.shipName.toUpperCase(), 256, 52, 480);
      c.strokeStyle = '#8c8068';
      c.lineWidth = 6;
      c.strokeRect(3, 3, 506, 90);
    });
    const plateW = vessel === 'dinghy' ? 1.2 : vessel === 'sloop' ? 2.2 : 3.2;
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(plateW, plateW * 0.19), toonMat('#ffffff', { map: tex }, 0.5));
    const st = P(0.02, 0);
    plate.position.set(0, (cat ? dy + 0.25 : (P(0, 1).y + st.y) / 2 + lift + 0.05), -h.L / 2 - (cat ? 0.6 : 0.06));
    if (rf) plate.position.set(...rf.nameplate); // stencilled across the skiff's tailgate, the pontoon's transom
    plate.rotation.y = Math.PI;
    plate.name = 'nameplate';
    group.add(plate);
  }
  // Captain Sunday (game/hunt.ts): the four screw holes and the clean patch where her name was; and his iron, still in her
  if (s.sunday.bare || s.sunday.iron) {
    const w = vessel === 'dinghy' ? 1.2 : vessel === 'sloop' ? 2.2 : 3.2, st = P(0.02, 0);
    const at = rf ? new THREE.Vector3(...rf.nameplate) : new THREE.Vector3(0, cat ? dy + 0.25 : (P(0, 1).y + st.y) / 2 + lift + 0.05, -h.L / 2 - (cat ? 0.6 : 0.06));
    if (s.sunday.bare) {
      kitSolid.push(paint(xf(new THREE.BoxGeometry(w, w * 0.19, 0.02), at.x, at.y, at.z), '#a9977a'));
      for (const x of [-1, 1]) for (const y of [-1, 1]) kitSolid.push(paint(xf(new THREE.BoxGeometry(0.05, 0.05, 0.03), at.x + x * w * 0.46, at.y + y * w * 0.07, at.z - 0.01), '#1a1512'));
    }
    if (s.sunday.iron) kitSolid.push(ironGeo().toNonIndexed().scale(0.8, 0.8, 0.8).rotateX(0.42).rotateY(-0.5).translate(at.x + w * 0.52, at.y + 0.3, at.z - 0.42));
  }

  kitSolid.push(...fleetSolid);
  kitGlow.push(...fleetGlow);
  if (kitSolid.length) {
    const kitGeoAll = merge(kitSolid);
    const gearKit = !!rf || fleet;
    if (gearKit) tagAccents(kitGeoAll); // the gear kit's plastics (reels, crates, the drill) fade but never rust
    const km = new THREE.Mesh(kitGeoAll, gearKit ? vcMat({ side: THREE.DoubleSide, accent: true }) : vcMat());
    km.castShadow = true;
    km.receiveShadow = true;
    group.add(km);
  }
  if (kitGlow.length) group.add(new THREE.Mesh(merge(kitGlow), glowMat()));

  // crew members ride on deck (creative/3d-cast; game/company.ts gives them something to do)
  const spots: readonly (readonly number[])[] = rf
    ? rf.crew
    : cat
    ? [[-1.8, 2.5], [1.8, 1.0], [-1.2, -1.2], [2.2, -3.6], [-2.4, -4.2], [0.8, 4.4]]
    : vessel === 'sloop' || vessel === 'brig'
      ? [[-0.9, 1.6], [0.9, 0.2], [-0.8, -0.8], [0.9, 2.6]]
      : [[0, 0.6], [0, -0.3]];
  const crew: ShipParts['crew'] = [];
  s.crew.forEach((id, i) => {
    const def = CREW_MAP[id];
    const spot = spots[i % spots.length];
    const c = def && crewModel(def.role);
    if (!c) return;
    c.root.position.set(spot[0], rf ? spot[2] ?? rf.floor : dy - (vessel === 'dinghy' ? 0.1 : 0), spot[1]);
    c.root.rotation.y = i % 2 ? -0.6 : 0.6;
    c.root.scale.setScalar(vessel === 'dinghy' ? 0.85 : 1);
    group.add(c.root);
    crew.push({ id, ...c });
  });

  // the model's sail cloth (its base mainsail and jib, their band, or the Canvas Mainsail upgrade) is baked with the
  // hull material by material; rig those meshes to shake about the mast when the sail luffs (see animateShip)
  let cloth: ClothRig | null = null;
  if (glb) {
    group.updateMatrixWorld(true); // the group has no parent yet, so world = the group's own frame
    const meshes: ClothRig['meshes'] = [];
    group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || !SLOOP_CLOTH.includes(m.userData.srcMaterial) || !m.parent) return;
      meshes.push({ mesh: m, base: m.matrixWorld.clone(), toParent: m.parent.matrixWorld.clone().invert() });
    });
    if (meshes.length) {
      const mast = glb.root.getObjectByName('socket_sail')?.getWorldPosition(new THREE.Vector3()) ?? new THREE.Vector3(0, 0, SLOOP_MAST_Z);
      cloth = { pivot: new THREE.Vector3(mast.x, 0, mast.z), meshes };
      for (const c of meshes) c.mesh.matrixAutoUpdate = false;
    }
  }

  return {
    group,
    sails,
    cloth,
    flag,
    anchor,
    rope,
    seat,
    helm,
    tiller,
    wheel,
    wake: new THREE.Vector3(0, 0, rf?.stern ?? -h.L / 2),
    bowSpray: rf?.bowSpray ?? null,
    length: h.L,
    beam,
    // (the reforged skiff's footprint is her two floats, wider than the old plank hull)
    waterline: { halfLen: h.L * 0.47, halfBeam: rf ? rf.halfBeam : h.W * 0.82, twin: cat ? CAT_OFFSET : 0 },
    rotors,
    crew,
    lamp,
    harpoon,
    crane,
    radar,
    engine,
  };
}

function planeUVs(g: THREE.BufferGeometry) {
  g.computeBoundingBox();
  const bb = g.boundingBox!;
  const p = g.attributes.position;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = (p.getX(i) - bb.min.x) / (bb.max.x - bb.min.x || 1);
    uv[i * 2 + 1] = (p.getY(i) - bb.min.y) / (bb.max.y - bb.min.y || 1);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

/** Replace a simple shape geometry with a subdivided one so it can billow. */
function subdivideForBillow(g: THREE.BufferGeometry) {
  // Loop subdivision-lite: split each triangle into 16 smaller ones.
  const src = g.index ? g.toNonIndexed() : g;
  const p = src.attributes.position;
  const uv = src.attributes.uv;
  const outP: number[] = [];
  const outUV: number[] = [];
  const N = 5;
  for (let t = 0; t < p.count; t += 3) {
    const A = [p.getX(t), p.getY(t), uv.getX(t), uv.getY(t)];
    const B = [p.getX(t + 1), p.getY(t + 1), uv.getX(t + 1), uv.getY(t + 1)];
    const Cc = [p.getX(t + 2), p.getY(t + 2), uv.getX(t + 2), uv.getY(t + 2)];
    const at = (i: number, j: number) => {
      const a = 1 - (i + j) / N, b = i / N, c = j / N;
      return [0, 1, 2, 3].map((k) => A[k] * a + B[k] * b + Cc[k] * c);
    };
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N - i; j++) {
        const tri = [at(i, j), at(i + 1, j), at(i, j + 1)];
        for (const v of tri) {
          outP.push(v[0], v[1], 0);
          outUV.push(v[2], v[3]);
        }
        if (i + j < N - 1) {
          const tri2 = [at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
          for (const v of tri2) {
            outP.push(v[0], v[1], 0);
            outUV.push(v[2], v[3]);
          }
        }
      }
    }
  }
  g.setIndex(null);
  g.setAttribute('position', new THREE.Float32BufferAttribute(outP, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(outUV, 2));
  g.deleteAttribute('normal');
  g.computeVertexNormals();
  g.userData.base = Float32Array.from(outP);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < outP.length; i += 3) {
    minX = Math.min(minX, outP[i]);
    maxX = Math.max(maxX, outP[i]);
    minY = Math.min(minY, outP[i + 1]);
    maxY = Math.max(maxY, outP[i + 1]);
  }
  g.userData.bb = [minX, minY, maxX - minX || 1, maxY - minY || 1];
}

const _rig = new THREE.Matrix4(), _m = new THREE.Matrix4();

/**
 * Billow sails based on wind fill (0..1), flutter flags, spin turbines and radar. `luff` (0..1) is how hard the sails
 * are luffing (pointing too close to the wind): the belly collapses and the cloth flogs, worst at the trailing edge.
 * `windRel` (the wind's direction relative to the bow, radians) streams the flag downwind.
 */
export function animateShip(p: ShipParts, t: number, fill: number, luff = 0, windRel = Math.PI) {
  for (const r of p.rotors) r.rotation.z = t * 9;
  if (p.radar?.userData.spin) p.radar.rotation.y = t * 1.6; // the MeshCraft radar's scanner sweeps
  for (const s of p.sails) {
    const g = s.geometry;
    const base = g.userData.base as Float32Array | undefined;
    if (!base) continue;
    const pos = g.attributes.position;
    const bb = g.userData.bb as [number, number, number, number];
    const [minX, minY, w, hgt] = bb;
    const hang = g.userData.mast as number | undefined;
    for (let i = 0; i < pos.count; i++) {
      const x = (base[i * 3] - minX) / w;
      const y = (base[i * 3 + 1] - minY) / hgt;
      const belly = Math.sin(x * Math.PI) * Math.sin(Math.min(1, y * 1.2) * Math.PI * 0.9 + 0.1);
      const slack = (1 - fill) * Math.sin(t * 9 + x * 8 + y * 5) * 0.06;
      // luffing: the belly empties and a ripple runs aft from the mast, the free trailing edge shaking hardest
      const flog = luff * Math.sin(t * 17 - x * 7 + y * 2.5) * x * (0.5 + 0.5 * y) * w * 0.16;
      // (a framed skin billows less, or the other way: `billow`; one hung clear of its mast keeps its offset: base z)
      let d = (belly * (0.12 + fill * 0.45) * (1 - 0.8 * luff) * (w * 0.35) + slack + flog) * (g.userData.billow ?? 1);
      // a skin hung beside its mast (at local x 0, `mast` metres off it) does not flutter toward the mast within half a
      // metre of it (the cloth's facets are ~0.3 m across, so a facet over the mast must keep both ends off it), and
      // flutters freely again a metre out
      if (hang) d = Math.max(d, -hang * Math.min(1, Math.max(0, (Math.abs(base[i * 3]) - 0.5) / 0.5)));
      pos.setZ(i, base[i * 3 + 2] + d);
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
  }
  if (p.cloth) {
    // the model's sails are rigid meshes: a luffing sail shivers about the mast and its belly empties (squashed
    // toward the centreline). Applied in the ship's frame about the mast foot, then mapped back into each mesh's parent.
    const { pivot, meshes } = p.cloth;
    _rig.makeTranslation(pivot.x, pivot.y, pivot.z)
      .multiply(_m.makeRotationY(luff * 0.05 * Math.sin(t * 15)))
      .multiply(_m.makeScale(1 - luff * (0.35 + 0.25 * Math.sin(t * 11)), 1, 1))
      .multiply(_m.makeTranslation(-pivot.x, -pivot.y, -pivot.z));
    for (const c of meshes) {
      c.mesh.matrix.multiplyMatrices(c.toParent, _rig).multiply(c.base);
      c.mesh.matrixWorldNeedsUpdate = true;
    }
  }
  if (p.flag) {
    // the flag streams downwind from its hoist (+x is the fly; rotation.y = π/2 points it aft)
    p.flag.rotation.y = windRel - Math.PI / 2;
    const pos = p.flag.geometry.attributes.position;
    const base = p.flag.userData.base as Float32Array;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3];
      pos.setZ(i, Math.sin(x * 6 - t * 9) * 0.08 * x * 2);
    }
    pos.needsUpdate = true;
  }
}
