// Character arcs (design bible PR 2.3): three beats per character, each pinned to a place or deed that already
// exists. A beat is told once, face to face (game/talk.ts), and never interrupts: at sea one of the crew asks for a word when
// it is quiet (near the place it is about, if it is about a place); in port you hear it from the person at their counter.
// Crew beats only while they are aboard, so choosing a crew is choosing which stories you see. Some beats change the game: Vik's confession is the first choice an NPC asks of
// you (price or principle), and it changes a price, a part and a crew perk.

export interface ArcCtx {
  aboard: (id: string) => boolean;
  port: string | null; // docked settlement id
  flags: string[];
  has: (upgrade: string) => boolean;
  owns: (vessel: string) => boolean;
  regions: string[];
  done: string[]; // contracts done
  discoveries: number;
  standing: Partial<Record<string, number>>;
  items: (id: string) => number;
  mapsDone: string[];
  met: Record<string, { c: string }>; // strangers met at sea, and what you chose (data/strangers.ts)
}

export interface ArcBeat {
  id: string;
  who: string; // character id
  after?: string; // the beat before it
  when: (c: ArcCtx) => boolean;
  /** told in port, at this trader's counter (people of the ports are found at their own) */
  at?: string;
  /** who you are looking at while it is told, if not whose story it is */
  see?: string;
  /** only within `r` m of the place it is about */
  near?: { x: number; z: number; r: number };
  title: string;
  text: string;
  effect?: 'cache_going_under' | 'mara_survey' | 'juno_plate' | 'tidebreaker_colours' | 'museum' | 'vik_choice' | 'hold_way' | 'ledger_choice';
}

const B = (b: ArcBeat) => b;
/** The places the crew's stories belong to (data/world.ts). */
const GOING_UNDER = { x: -60, z: 40, r: 110 }, MERIDIAN = { x: 500, z: -440, r: 190 }, HOLD = { x: 350, z: 625, r: 190 }, CANOPY = { x: -318, z: -312, r: 190 }, SPIRE = { x: -210, z: -1040, r: 190 };

export const ARCS: ArcBeat[] = [
  // Juno: her father's tug
  B({ id: 'juno_1', who: 'juno', when: (c) => c.aboard('juno') && c.has('engine_outboard'), title: '“Her name is Cough.”',
    text: 'Juno pats the outboard. “Every engine needs a name, so it knows when it’s in trouble. This one’s Cough. Be nice to her.”' }),
  B({ id: 'juno_2', who: 'juno', after: 'juno_1', at: 'vik', when: (c) => c.aboard('juno') && c.port === 'helios', title: '“Those are Dad’s.”', effect: 'vik_choice',
    text: 'Juno stops dead in front of Vik’s Twin Diesel Drive. Two diesels “pulled from a harbour tug”. She knows the welds. She knows the dent in the left head. Her father’s tug went missing three winters ago.' }),
  B({ id: 'juno_3', who: 'juno', after: 'juno_2', at: 'marlo', when: (c) => c.aboard('juno') && c.owns('ironwake') && c.port === 'driftholm', title: 'A plate from the tug', effect: 'juno_plate',
    text: 'Before the Ironwake launches, Juno welds one last plate inside the hull: steel from her father’s tug, the name still ghosted in the rust. “Family goes through the Wall together.” Her repairs at sea are twice as fast inside the Stormwall.' }),
  // Tomas: the roof and the soil
  B({ id: 'tomas_1', who: 'tomas', at: 'sal', see: 'sal', when: (c) => c.aboard('tomas') && c.port === 'hollow', title: 'Sal, at the dock',
    text: 'Old Sal looks her brother up and down. “Bring him back fat or don’t bring him back.” Tomas grins. It’s the nicest thing she’s said to him in forty years.' }),
  B({ id: 'tomas_2', who: 'tomas', after: 'tomas_1', when: (c) => c.aboard('tomas') && c.regions.includes('emerald'), title: 'The cold current',
    text: '“Feel that? Cold water, coming up from the deep. Fish follow it.” Tomas trails a hand over the side for a long time. “Somewhere the fish haven’t heard of me.”' }),
  B({ id: 'tomas_3', who: 'tomas', after: 'tomas_2', near: CANOPY, when: (c) => c.aboard('tomas') && c.flags.includes('seen_canopy'), title: 'Soil',
    text: 'Tomas has been up Canopy Rise on his own. There’s real dirt under his nails and he isn’t washing it off. He doesn’t say anything for a while. Then: “Take something green home to the Hollow roof, Captain. Forty people should see this.”' }),
  // Kai: Going Under
  B({ id: 'kai_1', who: 'kai', when: (c) => c.aboard('kai'), title: 'Eleven days',
    text: 'Kai counts out loud in their sleep. Eleven. Always eleven. “Days,” they say, when you ask. “On the raft. If I’m counting, I’m still there.” Then they go back to watching the water, for anybody else who might be.' }),
  B({ id: 'kai_2', who: 'kai', after: 'kai_1', near: GOING_UNDER, when: (c) => c.aboard('kai') && c.flags.includes('kai_going_under'), title: 'That was ours', effect: 'cache_going_under',
    text: 'Kai has swum across to Going Under and back. They’re dripping on your deck with a tin box: a whistle, a coil of good rope, and a photograph they don’t show anyone. “Somebody cut the mooring lines. Clean cuts.”' }),
  B({ id: 'kai_3', who: 'kai', after: 'kai_2', near: SPIRE, when: (c) => c.aboard('kai') && c.flags.includes('reached_spire'), title: '“Land, Captain.”',
    text: 'Kai came down off the Spire an hour ago and still hasn’t put the binoculars away. “Land. Actual land. I counted the peaks. There are three.”' }),
  // Mara: the chart nobody drew
  B({ id: 'mara_1', who: 'mara', when: (c) => c.aboard('mara'), title: 'A share of the haul',
    text: 'Mara writes every haul in a notebook, her share in red. “Don’t look at me like that. Charts cost paper. Paper costs more than you.”' }),
  B({ id: 'mara_2', who: 'mara', after: 'mara_1', near: MERIDIAN, when: (c) => c.aboard('mara') && c.flags.includes('seen_meridian'), title: 'Chalk on the roofs', effect: 'mara_survey',
    text: 'Mara has been up on the Meridian roofs. Her own chalk marks are still there, on three of them, fifteen years old. Under the third was a survey tin she’d left herself: a Photograph of Dry Land, wrapped in oilcloth. “Pip would sell his own boat for that.”' }),
  B({ id: 'mara_3', who: 'mara', after: 'mara_2', at: 'wren', see: 'wren', when: (c) => c.aboard('mara') && c.port === 'driftholm' && c.flags.includes('reached_spire'), title: 'Wren and Mara',
    text: 'Old Wren and Mara bend over the summit chart for an hour without speaking. Then Wren hands her the pen. “Your hand’s steadier. Mine was, once.”' }),
  // Bram: the Gannet
  B({ id: 'bram_1', who: 'bram', when: (c) => c.aboard('bram'), title: 'The Gannet',
    text: 'Bram carves a little boat out of driftwood every night and throws it overboard every morning. “She was called the Gannet. Say it sometimes.”' }),
  B({ id: 'bram_2', who: 'bram', after: 'bram_1', when: (c) => c.aboard('bram') && c.aboard('ines'), title: '“Ferro?”',
    text: 'Bram stops halfway through a knot. “I know that armour. I know that face. You were on the skiff that took my boat.” Ines doesn’t look away. “I left the same night. I’m sorry, Bram.” He finishes the knot.' }),
  B({ id: 'bram_3', who: 'bram', after: 'bram_1', near: HOLD, when: (c) => c.aboard('bram') && c.flags.includes('seen_hold'), title: 'The gate', effect: 'hold_way',
    text: 'Rustfang Hold’s gate is a wall of hull plate. Bram points at one panel, painted over, a G still showing. “That gate’s made from my boat. And everything they couldn’t use, they dumped under it. I know the back way in, under the chains. Bring a crane.”' }),
  // Ines: a quiet voyage
  B({ id: 'ines_1', who: 'ines', when: (c) => c.aboard('ines'), title: 'A quiet voyage',
    text: 'Ines oils the harpoon every evening whether it was fired or not. “The day you need it is the day you didn’t oil it.”' }),
  B({ id: 'ines_2', who: 'ines', after: 'ines_1', when: (c) => c.aboard('ines') && c.flags.includes('met_raiders'), title: 'One of us',
    text: 'He yelled it right across the water: “Ferro! You were one of us!” Ines put a harpoon through his gunwale. Now she’s coiling the line, very neatly. “Was,” she says. “Past tense.”' }),
  B({ id: 'ines_3', who: 'ines', after: 'ines_2', near: HOLD, when: (c) => c.aboard('ines') && c.flags.includes('seen_hold'), title: 'The gaps in the gate', effect: 'hold_way',
    text: '“Don’t look at the gate. Look at the gaps in it.” Ines draws you the Hold from memory: where the skiffs tie up, where the watch sleeps, where they dump what they can’t sell. “Under the gate. Go in at dawn, with a crane.”' }),
  // Pip: the museum
  B({ id: 'pip_1', who: 'pip', when: (c) => c.port === 'driftholm' && c.discoveries >= 10, title: 'A shelf',
    text: '“Ten discoveries!” Pip has built a shelf out of a door. “For the old world. Not for sale. Well. Not for sale to most people.”' }),
  B({ id: 'pip_2', who: 'pip', after: 'pip_1', when: (c) => c.port === 'driftholm' && c.done.includes('c_pip_photo'), title: 'Dry land',
    text: 'Pip holds the Photograph of Dry Land next to his own. Same hill. Same tree. Taken from the other side. He has to sit down.' }),
  B({ id: 'pip_3', who: 'pip', after: 'pip_1', when: (c) => c.port === 'driftholm' && c.discoveries >= 25, title: 'The Driftholm Museum', effect: 'museum',
    text: 'The shelf is now a stall on the pier with a painted sign: THE DRIFTHOLM MUSEUM · THINGS THE SEA GAVE BACK. Pip has named one shelf after you.' }),
  // Marlo: the Wren's builder
  B({ id: 'marlo_1', who: 'marlo', when: (c) => c.port === 'driftholm' && c.has('sail_canvas') && c.has('rudder_ash'), title: 'Proper lines',
    text: '“Sail and a rudder. Now she looks like she means it.” Marlo almost smiles. Almost.' }),
  B({ id: 'marlo_2', who: 'marlo', after: 'marlo_1', when: (c) => c.port === 'driftholm' && c.owns('sloop'), title: 'Old drawings',
    text: 'To size the Trimaran’s floats Marlo unrolls drawings older than you, stamped WREN · REDFINCH. He rolls them back up fast. “Different boat. Different fool.”' }),
  B({ id: 'marlo_3', who: 'marlo', after: 'marlo_2', when: (c) => c.port === 'driftholm' && c.owns('ironwake'), title: 'This one will',
    text: '“I built one boat for that wall. She didn’t come back.” Marlo slaps the Ironwake’s hull. “This one will. Bring her back, or don’t come back yourself.”' }),
  // Old Wren: Redfinch
  B({ id: 'wren_1', who: 'wren', when: (c) => c.port === 'driftholm' && c.items('journal_redfinch') > 0, title: 'His handwriting',
    text: 'Wren reads the journal page twice. “That’s him. He always crossed his sevens.”' }),
  B({ id: 'wren_2', who: 'wren', after: 'wren_1', when: (c) => c.port === 'driftholm' && c.mapsDone.includes('redfinch_map'), title: 'My hand on the left half',
    text: '“That’s my hand on the left half of his chart. I drew it for him. I was his navigator. The boat was named for me.” A long breath. “I didn’t go.”' }),
  B({ id: 'wren_bell', who: 'wren', when: (c) => c.port === 'driftholm' && c.flags.includes('summit_tree') && c.items('tidebreaker_bell') > 0, title: '“He made it.”',
    text: 'Wren has the Tidebreaker’s bell on her table, among the charts. She hasn’t polished it. She rings it once, very quietly, to hear what it sounds like indoors. “He made it,” she tells you. “The stubborn old fool made it.”' }),
  // Odessa: colours worth fearing
  B({ id: 'odessa_1', who: 'odessa', when: (c) => c.port === 'driftholm' && c.discoveries >= 5, title: 'Damp',
    text: '“Still damp, darling. But less damp. I’m proud of you. Don’t tell anyone.”' }),
  B({ id: 'odessa_2', who: 'odessa', after: 'odessa_1', when: (c) => c.port === 'driftholm' && c.done.includes('c_odessa_red'), title: 'Flare-red',
    text: 'Odessa boils the Helios crude down to a red so deep it looks wet. “Now that’s a colour that says try it.”' }),
  B({ id: 'odessa_3', who: 'odessa', after: 'odessa_1', when: (c) => c.port === 'driftholm' && c.flags.includes('reached_spire'), title: 'Tidebreaker colours', effect: 'tidebreaker_colours',
    text: 'Odessa has been sewing for a week: a flag of hazard stripes with a breaking wave across them. “Only people who’ve been through the Wall fly this one. That’s you, darling.” (New flag: Tidebreaker Colours.)' }),
  // Old Sal, Nori, Dace: the ports
  B({ id: 'sal_1', who: 'sal', when: (c) => c.port === 'hollow' && c.done.includes('c_sal_record'), title: '“Louder.”',
    text: 'The record crackles, then a voice sings about dry days. Forty people stop what they’re doing on the roof. Sal closes her eyes. “…Turn it up. No. Louder.”' }),
  // Bett and Hal, as the Hollow tells it (data/strangers.ts: the swan)
  B({ id: 'sal_hal', who: 'sal', when: (c) => c.port === 'hollow' && ['strip', 'leave'].includes(c.met.swan_empty?.c) && !c.met.hal, title: 'The man at the end of the dock',
    text: 'There’s a lamp at the end of the Hollow’s dock, and a man standing under it. “Hal Dunmore,” says Sal. “A girl was coming to ask him something. He asks every boat that ties up if they’ve seen a swan.” She looks at you a little longer than she needs to. “He hasn’t got to you yet.”' }),
  B({ id: 'sal_nine', who: 'sal', when: (c) => c.port === 'hollow' && c.met.hal?.c === 'tell', title: 'Nine drafts',
    text: 'Hal found her on the fourth night, on the roof of a petrol station, trying to light a wet blanket and swearing at it. “Nine drafts she wrote,” says Sal, “and when he got there she just said, ‘Well?’” At the end of the dock two people are sharing one lamp. One of them waves at you. The other thinks about it, and then does too.' }),
  B({ id: 'sal_lamp', who: 'sal', when: (c) => c.port === 'hollow' && c.met.hal?.c === 'nothing', title: 'Still lit',
    text: 'Hal doesn’t ask the boats any more. Sal fills the lamp herself now, every evening, and trims it, and won’t talk about it. “Somebody might come in late,” she says. She says it to the lamp.' }),
  B({ id: 'pip_nib', who: 'pip', when: (c) => c.port === 'driftholm' && c.met.nib?.c === 'map', title: 'By gull',
    text: 'Nib got home on the third day, standing up in a fish crate, steering by a gull. “Somebody bought my map,” they told the whole pier, “so I had to do it properly.” They won’t look at you. Pip has already started charging people to see the crate.' }),
  B({ id: 'nori_1', who: 'nori', when: (c) => c.port === 'hollow' && c.done.includes('c_nori_nails'), title: 'A floor that floats',
    text: 'Nori stamps on the new deck to show it holds. “Three more winters. Maybe four. I’ll take four.”' }),
  B({ id: 'vik_1', who: 'vik', when: (c) => c.port === 'helios' && (c.flags.includes('twin_at_cost') || c.flags.includes('juno_diesel')), title: 'Proper kit',
    text: 'Vik has hung a photograph above his bench: a harbour tug, and a man with Juno’s jaw at the wheel. “So I remember where proper kit comes from,” he says, to nobody.' }),
  B({ id: 'bram_4', who: 'bram', after: 'bram_3', when: (c) => c.aboard('bram') && c.items('gannet_bell') > 0, title: 'The Gannet’s Bell',
    text: 'Bram holds the bell in both hands and rings it once. A low note, lower than the Wren’s. “There she is.” He hangs it on your rail himself. (Mount it as a trophy from the Ship panel.)' }),
  B({ id: 'dace_2', who: 'dace', when: (c) => c.port === 'helios' && c.items('dace_ledger') > 0, title: 'The ledger', effect: 'ledger_choice',
    text: 'Fifteen years of payments from Rig Helios to Rustfang Hold, every one signed “D.”. You put the ledger on Dace’s counter. The rig goes quiet around you.' }),
  B({ id: 'dace_1', who: 'dace', when: (c) => c.port === 'helios' && (c.standing.helios ?? 0) >= 5, title: 'Rig rules',
    text: 'Dace shakes your hand on the flare deck where everyone can see. “Rig rules: you’re one of ours now. Anybody gives you trouble on this platform, they give it to me.”' }),
];

export const ARC_MAP: Record<string, ArcBeat> = Object.fromEntries(ARCS.map((b) => [b.id, b]));

/** Every beat that is ready to be told (in order, per character). */
export const readyBeats = (seen: string[], c: ArcCtx) => ARCS.filter((b) => !seen.includes(b.id) && (!b.after || seen.includes(b.after)) && b.when(c));

/** What there is to hear at a trader's counter, theirs or one of your crew's. */
export const portBeat = (seen: string[], c: ArcCtx, npc: string): ArcBeat | null => readyBeats(seen, c).find((b) => (b.at ?? b.who) === npc) ?? null;

/** Which of the crew wants a word out here at (x, z). */
export const seaBeat = (seen: string[], c: ArcCtx, x: number, z: number): ArcBeat | null =>
  readyBeats(seen, c).find((b) => !b.at && c.aboard(b.who) && (!b.near || Math.hypot(b.near.x - x, b.near.z - z) < b.near.r)) ?? null;

/** How each of them asks for it. */
export const A_WORD: Record<string, string> = {
  juno: 'Got a second, Captain? Nothing’s on fire.',
  tomas: 'When you’ve a minute. No rush. Fish don’t rush.',
  kai: 'Captain? Can I tell you something?',
  mara: 'A word, Captain. This one’s free.',
  bram: 'Captain. When it suits you.',
  ines: 'It’s quiet. Good time to talk.',
};
