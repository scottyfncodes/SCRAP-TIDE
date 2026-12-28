// Collection milestones and the guided first-voyage quest chain.
import type { Category } from './items';

export interface MilestoneDef {
  id: string;
  name: string;
  desc: string;
  cond:
    | { kind: 'category'; category: Category; n: number }
    | { kind: 'chests'; n: number }
    | { kind: 'discoveries'; n: number }
    | { kind: 'hauls'; n: number }
    | { kind: 'flag'; flag: string };
  reward: { gold?: number; cosmetic?: string };
}

export const MILESTONES: MilestoneDef[] = [
  { id: 'm_first_chest', name: 'Dug It Up', desc: 'Dig up your first buried cache.', cond: { kind: 'chests', n: 1 }, reward: { gold: 25, cosmetic: 'paint_gilded' } },
  { id: 'm_beachcomber', name: 'Beachcomber', desc: 'Catalog 5 different Ocean Finds.', cond: { kind: 'category', category: 'ocean', n: 5 }, reward: { gold: 30, cosmetic: 'sail_shells' } },
  { id: 'm_wreck', name: 'Wreck Raider', desc: 'Catalog 3 different Salvage Recovery finds.', cond: { kind: 'category', category: 'wreck', n: 3 }, reward: { gold: 100, cosmetic: 'flag_wren' } },
  { id: 'm_curious', name: 'Curiouser', desc: 'Catalog 3 different Curiosities.', cond: { kind: 'category', category: 'curiosity', n: 3 }, reward: { gold: 60 } },
  { id: 'm_artifacts', name: 'Amateur Archaeologist', desc: 'Catalog 3 Relics of the Before.', cond: { kind: 'category', category: 'artifact', n: 3 }, reward: { gold: 150 } },
  { id: 'm_ten', name: 'Ten Discoveries', desc: 'Catalog 10 different discoveries.', cond: { kind: 'discoveries', n: 10 }, reward: { gold: 50 } },
  { id: 'm_twenty', name: 'Twenty Discoveries', desc: 'Catalog 20 different discoveries.', cond: { kind: 'discoveries', n: 20 }, reward: { gold: 120 } },
  { id: 'm_salvager', name: 'Scavenger', desc: 'Haul up 10 loads of salvage.', cond: { kind: 'hauls', n: 10 }, reward: { gold: 80, cosmetic: 'sail_billboard' } },
  { id: 'm_helios', name: 'Under the Flare', desc: 'Dock at Rig Helios.', cond: { kind: 'flag', flag: 'docked_helios' }, reward: { gold: 60, cosmetic: 'flag_helios' } },
  { id: 'm_stormwall', name: 'Through the Wall', desc: 'Reach the Meridian Spire inside the Stormwall.', cond: { kind: 'flag', flag: 'reached_spire' }, reward: { gold: 400, cosmetic: 'paint_storm' } },
  { id: 'm_thirty', name: 'Archivist of the Drowned', desc: 'Catalog 30 different discoveries.', cond: { kind: 'discoveries', n: 30 }, reward: { gold: 250 } },
  // the Last Summit (the $10 pass, Phase 1)
  { id: 'm_eye', name: 'Into the Eye', desc: 'Cross the eyewall to the Last Summit.', cond: { kind: 'flag', flag: 'summit_eye' }, reward: { gold: 150, cosmetic: 'sail_eye' } },
  { id: 'm_queen', name: 'Queen’s Bane', desc: 'Sink the Iron Queen.', cond: { kind: 'flag', flag: 'queen_sunk' }, reward: { gold: 300, cosmetic: 'flag_queen' } },
  { id: 'm_summit', name: 'Land', desc: 'Stand on the Last Summit.', cond: { kind: 'flag', flag: 'summit_land' }, reward: { gold: 500, cosmetic: 'paint_summit' } },
];

// Guided onboarding. Each step is checked by the game against live state.
export type QuestStepId =
  | 'steer'
  | 'leave_dock'
  | 'first_haul'
  | 'bank_haul'
  | 'reach_turtle'
  | 'anchor'
  | 'ashore'
  | 'find_bottle'
  | 'read_map'
  | 'dig_x'
  | 'return_harbor'
  | 'sell'
  | 'catalog'
  | 'upgrade'
  | 'free';

export interface QuestStep {
  id: QuestStepId;
  text: string;
  hint: string;
}

/**
 * The First Voyage, 8 steps (was 13; design bible PR 1.2). Same route and the same treasure dig, but every step is now
 * something you do in the world: steering is learned by casting off, the anchor by going ashore, the map by digging,
 * and the first salvage happens on the way home. Retired ids stay in QuestStepId so old saves load: see liveStep().
 */
export const FIRST_VOYAGE: QuestStep[] = [
  // loop pass (Phase 1): the first haul comes first, in sight of the pier, then home to bank it and buy a part.
  // Turtle Atoll and the bottle follow with a better boat.
  { id: 'leave_dock', text: 'Cast off from Driftholm', hint: 'Drag the wheel at the bottom of the screen toward where you want to go. The drowned tower east of the pier is worth a look.' },
  { id: 'first_haul', text: 'Salvage the Sunken Tower', hint: 'Steer to the gold marker, slow down beside the tower and tap SALVAGE.' },
  { id: 'bank_haul', text: 'Bank it: dock at the pier', hint: 'Loot only counts once you dock. Steer back to the raft pier and tap DOCK.' },
  { id: 'upgrade', text: 'Sell to Pip, refit with Marlo', hint: 'Sell your haul, then pick your first part: Marlo fits it at his welcome price.' },
  { id: 'reach_turtle', text: 'Sail to Turtle Atoll', hint: 'Old Wren wants the bottle from Turtle Atoll. Follow the gold marker west.' },
  { id: 'ashore', text: 'Go ashore', hint: 'Sail up to the island. When GO ASHORE appears, tap it: she drops her own anchor.' },
  { id: 'find_bottle', text: 'Search the beach', hint: 'Something is glinting on the south beach.' },
  { id: 'dig_x', text: 'Read the scrap, find the X, dig', hint: 'Study the map: the landmarks are real. Stand where the clue says. Your shovel tells you when the sand is loose.' },
  { id: 'return_harbor', text: 'Sail home and bank the find', hint: 'Dock at the raft pier before the squall catches you.' },
  { id: 'free', text: 'The world drowned. You didn’t.', hint: 'Follow the Captain’s Log: salvage, refit, push further out.' },
];

/** Steps cut from the First Voyage, and the live step a save sitting on one of them continues from. */
export const RETIRED_STEPS: Partial<Record<QuestStepId, QuestStepId>> = {
  steer: 'leave_dock',
  anchor: 'ashore',
  read_map: 'dig_x',
  sell: 'upgrade',
  catalog: 'upgrade',
};

/** The step a saved quest id continues from: itself if it is live, its successor if it was retired. */
export function liveStep(id: string | undefined): QuestStepId {
  if (id && FIRST_VOYAGE.some((q) => q.id === id)) return id as QuestStepId;
  return (id && RETIRED_STEPS[id as QuestStepId]) || FIRST_VOYAGE[0].id;
}

/** After the first voyage: the Captain's Log, a chain of goals that always points at the next big unlock. */
export interface GoalDef {
  id: string;
  text: string;
  hint: string;
  reward: number;
  target?: { x: number; z: number }; // waypoint while this goal is active
}

export const GOALS: GoalDef[] = [
  { id: 'g_salvage', text: 'Salvage the Sunken Tower', hint: 'The office block north-east of Driftholm. Slow down beside it and tap SALVAGE.', reward: 30, target: { x: 92, z: 150 } },
  { id: 'g_engine', text: 'Install a Salvaged Outboard', hint: 'Marlo can fit one: scrap metal and wire from salvage sites.', reward: 40 },
  { id: 'g_crew', text: 'Recruit your first crew member', hint: 'Kai is adrift on a raft north of Driftholm (follow the marker): slow down beside it and tap RESCUE. Or hire Juno at Driftholm or Tomas at Rooftop Hollow.', reward: 40 },
  { id: 'g_hollow', text: 'Trade at Rooftop Hollow', hint: 'Forty fishers on a drowned roof, west past Turtle Atoll. Every port sells different things and pays extra for different finds: see what Sal wants.', reward: 40, target: { x: -228, z: -48 } },
  { id: 'g_trimaran', text: 'Commission the Scrap Trimaran', hint: 'The only way across the open swell. Marlo needs gold, driftwood, scrap, canvas and nails. Short of a plank? Pip and Sal keep a few on the shelf.', reward: 80 },
  { id: 'g_helios', text: 'Reach Rig Helios', hint: 'An oil platform far to the west, past the swell. Engines, radar and harpoons for sale.', reward: 60, target: { x: -540, z: 170 } },
  { id: 'g_meridian', text: 'Salvage Old Meridian', hint: 'The drowned city to the north-east. Its rooftops hold the best old-world finds.', reward: 80, target: { x: 500, z: -440 } },
  { id: 'g_raiders', text: 'Drive off a Rustfang raider', hint: 'Fit a Harpoon Turret first: Vik sells them at Rig Helios. Then go looking around the tanker graveyard to the south, or wait. They’ll come to you.', reward: 100, target: { x: 270, z: 650 } },
  { id: 'g_brig', text: 'Commission the Salt Barge', hint: 'Motorway signs over the Graveyard. Vik builds her at Rig Helios from prize steel: canvas, rope, alloy plate and engine parts.', reward: 100, target: { x: -540, z: 170 } },
  { id: 'g_ironwake', text: 'Build the Ironwake Expedition Cat', hint: 'Alloy plate, engine parts and electronics. The only hull that survives the Stormwall.', reward: 150 },
  { id: 'g_spire', text: 'Pierce the Stormwall: take the chart from the Spire', hint: 'Due north, through the storm that never ends. The chart is at the top of the Meridian Spire: SALVAGE it (the crane lifts it).', reward: 300, target: { x: -210, z: -1040 } },
  // the Last Summit (the $10 pass, Phase 1; data/summit.ts): the chapter after the Spire. A save that sat on the old
  // terminal goal (index 10, "to be continued") continues from the first of these, which took its index.
  { id: 'g_chart_home', text: 'Bring the Summit chart home to Wren', hint: 'Dock at Driftholm with the chart aboard or in your vault. She will know what it means.', reward: 150, target: { x: 6, z: 168 } },
  { id: 'g_pages', text: 'Find the Tidebreaker’s three log pages', hint: 'Wren’s father hid the way through the eyewall in three pages: on Turtle Atoll, Lantern Rock and Canopy Rise. Go ashore and look for an oilskin bundle.', reward: 150, target: { x: -150, z: 70 } },
  { id: 'g_eyewall', text: 'Buy Wren’s Eyewall Chart', hint: 'From the three pages she can draw a way through the lightning round the Summit: 1,500 gold, circuit boards, engine parts and wire, at her table in Driftholm.', reward: 100, target: { x: 6, z: 168 } },
  { id: 'g_eye', text: 'Cross the eyewall to the Last Summit', hint: 'North-east, deep in the Stormwall. Lightning walks the water: when a ring lights up ahead, turn out of it. Lightning Rods (workbench) take a strike each.', reward: 200, target: { x: 560, z: -876 } },
  { id: 'g_summit_wrecks', text: 'Salvage the Summit’s three wrecks', hint: 'The Tidebreaker, the Observatory Dome and the Seed Vault Door, in the calm eye. All heavy: bring the crane.', reward: 250, target: { x: 498, z: -858 } },
  { id: 'g_queen', text: 'Sink the Iron Queen', hint: 'Rustfang’s flagship followed your wake into the eye. Turn out of her charges, then HARPOON her while she wallows. Needs a Harpoon Turret (Rig Helios).', reward: 400, target: { x: 560, z: -876 } },
  { id: 'g_summit', text: 'Climb the Last Summit', hint: 'Land on the summit and climb. Something up there is growing on its own: take it aboard.', reward: 500, target: { x: 560, z: -876 } },
  { id: 'g_home', text: 'Bring it home to Driftholm', hint: 'One seedling off the last hill in the world. Wren has the kettle on. Dock at the raft pier.', reward: 500, target: { x: 6, z: 168 } },
  { id: 'g_done', text: 'The Captain’s Log is complete', hint: 'The world drowned. You didn’t. The sea is yours: the Daily Tide, the Catalog, every wreck still out there.', reward: 0 },
];

/** The Log goals of the Last Summit chapter, in order: the postgame (data/summit.ts). */
export const SUMMIT_GOALS = ['g_chart_home', 'g_pages', 'g_eyewall', 'g_eye', 'g_summit_wrecks', 'g_queen', 'g_summit', 'g_home'] as const;
/** The three Summit wrecks the Log counts. */
/** the Tidebreaker's log pages: Wren draws the Eyewall Chart from them */
export const TB_PAGES = ['tb_log_wind', 'tb_log_lightning', 'tb_log_way'] as const;
export const SUMMIT_SITES = ['sv_tidebreaker', 'sv_observatory', 'sv_seedvault'] as const;

