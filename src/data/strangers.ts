// Strangers: the people you meet at sea. About once a trip somebody in one of the small craft hails you and wants
// something. You choose, usually with the squall clock as the price, and some of them turn up again on a later trip
// because of what you did. The Drift keeps count: enough kindness, or enough of the other thing, and word gets round.
// Plain data and pure functions (tests/strangers.test.ts); game/strangers.ts puts them on the water.
import type { WreckTier } from './loot';
import type { PortId } from './contracts';

export type Craft = 'craft_car' | 'craft_swan' | 'craft_barriers';
export type CrewId = 'juno' | 'tomas' | 'kai' | 'mara' | 'bram' | 'ines';
/** Who you meet (world/drift.ts: their body, and who stands in for them until it has arrived). */
export type Face = 'bett' | 'hal' | 'osric' | 'vetch' | 'nib' | 'isobar' | 'tam' | 'brother' | 'quill' | 'post';

export interface Price {
  gold?: number;
  fuel?: number;
  time?: number; // seconds the squall gains on you
}
export interface Outcome {
  w?: number; // weight among a choice's outcomes (1)
  text: string;
  gold?: number;
  items?: { id: string; n: number }[]; // into the hold: yours once you dock
  fuel?: number;
  hull?: number;
  time?: number; // seconds given back before the squall
  wreck?: WreckTier; // marked on the radar, somewhere near
  raiders?: boolean; // Rustfang turn up
  standing?: { port: PortId; n: number };
}
export interface Choice {
  id: string;
  label: string;
  sub?: string;
  cost?: Price;
  /** how the Drift remembers it: kind (1) or hard (-1) */
  heart?: 1 | -1;
  out: Outcome[];
  /** how they go once you have chosen (left out: off about their business): on round in their circle, or nowhere */
  leaves?: 'round' | 'stays';
  /** what changes if this one of your crew is aboard: they say so on the button, and it costs or comes to something else */
  crew?: { id: CrewId; sub: string; cost?: Price; out?: Outcome[] };
}
export interface MeetCtx {
  trip: number; // trips finished so far
  met: Record<string, Met>;
  engine: boolean;
}
/** What a save remembers of a meeting: the choice, and the trip it happened on. */
export interface Met {
  c: string;
  t: number;
}
export interface Stranger {
  id: string;
  craft: Craft;
  face: Face | null; // null: nobody aboard
  /** going round and round to the left when you come upon them */
  circles?: true;
  hail: string; // the line under the banner when they come into sight
  who: string;
  title: string;
  text: string;
  /** may be met again, this many trips after the last time (left out: once in a save) */
  again?: number;
  /** only after an earlier meeting ended with one of these choices */
  after?: { id: string; c: string[] };
  when?: (c: MeetCtx) => boolean;
  choices: Choice[];
}

/** The squall gains this much for a tow, a repair, a search. */
const AWHILE = 30;
const LONG = 45;

export const STRANGERS: Stranger[] = [
  // ── the swan ──
  { id: 'swan', craft: 'craft_swan', face: 'bett', circles: true, hail: 'A swan. Somebody is pedalling it.', who: 'Bett Crick · Pedalling', title: 'The long way to the Hollow',
    text: '“Don’t laugh. I’m going to Rooftop Hollow to ask Hal Dunmore to marry me, and I’ve been going round in a circle since Tuesday.” The rudder is hanging off by one bolt.',
    choices: [
      { id: 'fix', label: 'Fix her rudder', sub: 'You’ve done worse with less', cost: { time: AWHILE }, heart: 1, out: [{ text: 'It takes a hubcap and most of your patience. She sets off dead straight, not looking back, practising something under her breath.' }],
        crew: { id: 'juno', sub: 'Juno is already in the water with a spanner', cost: {}, out: [{ text: 'Juno has it done before you’ve found a hubcap. “Righty-tighty,” she tells Bett, very seriously. The swan sets off dead straight, and Juno watches it a good deal longer than the rudder needs.' }] } },
      { id: 'sell', label: 'Sell her a rudder', sub: 'She has a little money', heart: -1, out: [{ text: 'She counts it out in coins. All of them. “It was for the ring,” she says, “but he won’t mind.”', gold: 45 }] },
      { id: 'wish', label: 'Wish her luck', leaves: 'round', out: [{ text: '“Thank you!” she shouts, already turning left again.' }] },
    ] },
  { id: 'swan_home', craft: 'craft_swan', face: 'bett', after: { id: 'swan', c: ['fix'] }, hail: 'You know that swan.', who: 'Bett Dunmore · Married', title: 'He said yes',
    text: '“He said yes before I’d stopped pedalling. Forty people came down to the dock. We kept you some cake, but that was weeks ago, so we ate it.” She holds out a tin. “This is from all of us instead.”',
    choices: [
      { id: 'take', label: 'Take the tin', out: [{ text: 'A pearl, a coil of good rope and a drawing of your boat with everybody waving. The Hollow asks after you now.', items: [{ id: 'pearl', n: 1 }, { id: 'rope', n: 3 }], standing: { port: 'hollow', n: 2 } }] },
      { id: 'keep', label: '“Put it in the new house”', heart: 1, out: [{ text: 'She laughs until the swan rocks. “Then at least take this. Hal saw it go down off his own roof.” She marks your chart.', wreck: 'rare', standing: { port: 'hollow', n: 3 } }] },
    ] },
  { id: 'swan_empty', craft: 'craft_swan', face: null, circles: true, after: { id: 'swan', c: ['wish', 'sell'] }, hail: 'You know that swan. Nobody is pedalling.', who: 'A swan, adrift', title: 'Still turning left',
    text: 'The pedals are going round on their own in the swell. There’s a flask, a blanket, and a page of writing, crossed out and started again nine times. No sign of her. The rail has a fresh scrape, about the height of another boat.',
    choices: [
      { id: 'look', label: 'Search for her', cost: { time: LONG }, heart: 1, out: [{ text: 'You find her two swells over, furious, sitting on a fridge door. “I had it under control.” You take her in to the edge of the Hollow. Hal is already in the water.', standing: { port: 'hollow', n: 2 } }],
        crew: { id: 'kai', sub: 'Kai has already seen her', cost: { time: 10 } } },
      { id: 'strip', label: 'Strip the swan', leaves: 'stays', heart: -1, out: [{ text: 'Good plastic, some wire. You leave the page.', items: [{ id: 'plastic', n: 4 }, { id: 'wire', n: 3 }] }] },
      { id: 'leave', label: 'Leave it turning', leaves: 'round', out: [{ text: 'It goes on round, very slowly, as if it’s thinking it over.' }] },
    ] },
  { id: 'hal', craft: 'craft_car', face: 'hal', after: { id: 'swan_empty', c: ['strip', 'leave'] }, hail: 'A hatchback with a lamp on it, going very slowly', who: 'Hal Dunmore · Looking', title: '“Have you seen a swan?”',
    text: '“Big one. White. Somebody pedalling it, probably in a circle.” He’s asked this so often that he’s stopped waiting for the answer. “She was coming to ask me something. I’d already decided.”',
    choices: [
      { id: 'tell', label: 'Show him where you left it', sub: 'And tell him that you left it', cost: { time: LONG }, heart: 1, out: [{ text: 'You tell him all of it. He doesn’t say anything about the part that’s yours. He turns the car round and goes, and he doesn’t slow down for the first swell, or the second.' }],
        crew: { id: 'mara', sub: 'Mara has worked out where it will have drifted to', cost: { time: 15 } } },
      { id: 'nothing', label: '“No. Sorry.”', heart: -1, out: [{ text: '“No,” he agrees. “Thanks for stopping, though. Most don’t.” He writes your boat down in a little book, under Asked.' }] },
    ] },

  // ── the man with no fuel ──
  { id: 'osric', craft: 'craft_car', face: 'osric', when: (c) => c.engine, hail: 'A hatchback, dead in the water', who: 'Osric Pell · Out of fuel', title: '“It said a quarter tank.”',
    text: '“It’s said a quarter tank for eleven years. I should have wondered.” The wipers are going. He can’t turn them off. “You couldn’t spare a drop?”',
    choices: [
      { id: 'give', label: 'Fill him up', cost: { fuel: 12 }, heart: 1, out: [{ text: 'The engine catches. So does the radio, loudly. He drives off with one arm out of the window, waving until you can’t see him.' }],
        crew: { id: 'juno', sub: 'Juno says half of that will do, if she can look at the engine', cost: { fuel: 6 } } },
      { id: 'charge', label: 'Sell him a drop', cost: { fuel: 6 }, out: [{ text: '“That’s robbery,” he says, quite cheerfully, and pays.', gold: 35 }] },
      { id: 'radio', label: 'Trade: a drop for his radio', sub: 'It’s the only thing he likes', cost: { fuel: 6 }, heart: -1, out: [{ text: 'He unscrews it slowly. It’s very quiet when he’s done. “I’ll remember this,” he says, to the hole in the dash.', items: [{ id: 'transistor_radio', n: 1 }] }] },
      { id: 'no', label: 'You need it yourself', leaves: 'stays', out: [{ text: '“Fair enough. Someone’ll be along.” He puts his feet up on the dash. The wipers go on.' }] },
    ] },
  { id: 'osric_back', craft: 'craft_car', face: 'osric', after: { id: 'osric', c: ['give'] }, hail: 'You can hear his radio from here', who: 'Osric Pell · Full tank', title: '“A quarter tank! Really!”',
    text: 'He’s so pleased to see you he nearly rams you. “I’ve been looking for you all over. I found a whole tanker lorry lying on its side in the shallows and I thought: who do I know who’d like some of that?”',
    choices: [
      { id: 'fuel', label: 'Fill the tank', out: [{ text: 'He pumps until it’s running out of the breather. “That’s us even. No, that’s me ahead. I’ll find you again.”', fuel: 999, items: [{ id: 'fuel_can', n: 2 }] }] },
      { id: 'parts', label: 'Ask what else was in the lorry', out: [{ text: 'An entire toolbox, it turns out. He was using it as a seat.', items: [{ id: 'engine_parts', n: 3 }] }] },
    ] },
  { id: 'osric_toll', craft: 'craft_car', face: 'osric', after: { id: 'osric', c: ['radio'] }, hail: 'A hatchback, sitting right in your way', who: 'Osric Pell · Remembering', title: 'A very quiet car',
    text: '“You know what you hear, with no radio? Everything. I heard Rustfang’s engines a mile off. Got talking to them. They’re just behind me, as it happens.” He nods at your hold. “They needn’t come over.”',
    choices: [
      { id: 'pay', label: 'Buy him a new radio', cost: { gold: 60 }, out: [{ text: 'He takes the money, looks at it, and his shoulders come down. “I didn’t like them anyway,” he says. “They only talk about boats.”' }] },
      { id: 'sorry', label: 'Tell him you were wrong', sub: 'You were', heart: 1, out: [
        { w: 2, text: 'He thinks about that for a while. “Well,” he says at last. “Nobody’s ever said that to me.” He drives off to tell Rustfang you went north.' },
        { w: 1, text: '“You were,” he agrees, and leans on the horn.', raiders: true }] },
      { id: 'call', label: 'Let them come', heart: -1, out: [{ text: 'He leans on the horn. Out past him, three engines answer.', raiders: true }],
        crew: { id: 'ines', sub: 'Ines stands up', out: [{ text: 'That’s all she does. Osric looks at the shield, and at who is holding it. His hand comes off the horn. “Another time,” he says. Out past him, three engines go quiet, and then go home.' }] } },
    ] },

  // ── the deserter ──
  { id: 'vetch', craft: 'craft_barriers', face: 'vetch', when: (c) => c.trip >= 3, hail: 'A raft with its lamp out. Rustfang colours, torn off', who: 'Vetch · Used to be Rustfang', title: '“I just want to stop.”',
    text: 'They’ve scraped the paint off one shoulder and half the other. “Six years. Yesterday they wanted me to burn a school boat, so I took this instead and went. They’re not far behind me.”',
    choices: [
      { id: 'draw', label: 'Draw them off', sub: 'Rustfang will be after your hold instead', heart: 1, out: [{ text: 'You run your colours up where they’ll see them. Behind you, very quietly, a portable toilet slips away into the haze.', raiders: true }],
        crew: { id: 'ines', sub: 'Ines knows those colours. They know her', out: [{ text: 'Ines runs up your colours, then hangs her shield under them. Three wave runners come out of the haze, slow down, and have a short talk among themselves. They remember somewhere else to be. “I used to paint those,” she tells Vetch. “It washes off.”' }] } },
      { id: 'point', label: 'Point them to the Hollow', sub: 'They’ll have to explain the jacket', out: [{ text: '“They’ll never have me.” They might. Sal has had worse on that roof. You give them a name to ask for.', standing: { port: 'hollow', n: 1 } }],
        crew: { id: 'bram', sub: 'Rustfang took Bram’s boat. He hasn’t said anything yet', out: [{ text: 'Bram looks at Vetch for a long while. Then he takes off his coat, which would fit three of them, and puts it round their shoulders, over the colours. “Tell Sal that Bram sent you.” He doesn’t want to talk about it after. He’s humming, though.', standing: { port: 'hollow', n: 3 } }] } },
      { id: 'sell', label: 'Sell them back', leaves: 'stays', heart: -1, out: [{ text: 'Rustfang pay well, and on the spot, and don’t say thank you. Vetch doesn’t say anything either. They look at you the whole time.', gold: 120 }] },
    ] },
  { id: 'vetch_back', craft: 'craft_barriers', face: 'vetch', after: { id: 'vetch', c: ['draw', 'point'] }, hail: 'A raft, painted fresh. Badly', who: 'Vetch · School boat driver', title: 'New colours',
    text: 'They’ve painted the raft yellow, or tried to. “I drive it now. The school boat. They made me sit an exam.” They lower their voice. “I still know where the old crew hides things. I’d like it if somebody robbed them.”',
    choices: [
      { id: 'mark', label: 'Mark it on the chart', out: [{ text: '“Under the hull, wrapped in a flag. If anyone asks, you found it yourself.”', wreck: 'legendary' }] },
      { id: 'school', label: 'Give something for the school', cost: { gold: 40 }, heart: 1, out: [{ text: 'They count it twice and write you a receipt. “They’ll name a bench after you.” A child has drawn on the back of the receipt. It’s a map.', wreck: 'legendary', standing: { port: 'hollow', n: 2 } }] },
    ] },

  // ── the runaway ──
  { id: 'nib', craft: 'craft_swan', face: 'nib', when: (c) => c.trip >= 2, hail: 'A very small captain', who: 'Nib · Aged nine, or eleven', title: '“I’ve gone to sea.”',
    text: '“I’ve got a boat and a map and I’m not going back.” The boat is a swan. The map is drawn in felt-tip and has a lot of skulls on it. There’s half a sandwich, and it isn’t a big half.',
    choices: [
      { id: 'home', label: 'Tow them home', sub: 'They’ll be cross', cost: { time: LONG }, heart: 1, out: [{ text: 'They are furious the whole way, then asleep. Somebody on the pier picks them up without waking them and can’t speak to you for a minute.', standing: { port: 'driftholm', n: 3 } }],
        crew: { id: 'tomas', sub: 'Tomas has a way with captains this size', cost: { time: 15 }, out: [{ text: 'Tomas asks, one fisher to another, if the captain could possibly show him the way to Driftholm. He’s very lost. Nib tows you. It’s the proudest thing you’ve ever seen, and there’s somebody on the pier who can’t speak for a minute.', standing: { port: 'driftholm', n: 3 } }] } },
      { id: 'mate', label: 'Salute, captain to captain', sub: 'And share the good sandwiches', cost: { time: 10 }, heart: 1, out: [{ text: 'You eat together, very formally. Nib allows that the sea is “quite big” and that a captain might reasonably check in at home. They set off toward the pier in a dignified way.', standing: { port: 'driftholm', n: 1 } }] },
      { id: 'map', label: 'Buy the map', cost: { gold: 15 }, out: [
        { w: 2, text: 'Under the skulls, it’s a good map. Nib watches everything.', wreck: 'rare' },
        { w: 1, text: 'It’s a map of Nib’s bedroom. There is a skull on the wardrobe.' }] },
    ] },
  { id: 'nib_back', craft: 'craft_swan', face: 'nib', after: { id: 'nib', c: ['home', 'mate'] }, hail: 'A swan, flying your colours', who: 'Nib · On the pier watch', title: 'Reporting, Captain',
    text: '“I’m allowed out as far as the red buoy. This isn’t the red buoy.” Nib opens a notebook with your boat drawn on the cover. “I’ve written down everything I saw this week. It’s mostly gulls.”',
    choices: [
      { id: 'report', label: 'Hear the report', out: [{ text: 'Gull. Gull. Gull. “Ship on fire, sank.” Gull. You ask to go back one.', wreck: 'rare' }] },
      { id: 'badge', label: 'Make them a proper lookout', sub: 'They’ll want it in writing', cost: { gold: 20 }, heart: 1, out: [{ text: 'Nib reads it three times, folds it small and looks at the sky for a while. “There’s weather,” they say, in a new voice. “But it’s slow. You’ve longer than you think.”', time: 60, standing: { port: 'driftholm', n: 1 } }] },
    ] },

  // ── people you meet again and again ──
  { id: 'glass', craft: 'craft_barriers', face: 'isobar', again: 4, hail: 'A raft with a barometer nailed to the door', who: 'Mother Isobar · Weather', title: 'She taps the glass',
    text: '“Squall behind you. You knew that. What you don’t know is how it’s feeling.” She taps the barometer and listens to it, like a doctor. “I could have a word.”',
    choices: [
      { id: 'pay', label: 'Pay for the good forecast', cost: { gold: 20 }, out: [{ text: '“Steer a hair south of where you want to go and it’ll miss you by an hour.” You do. It does, nearly.', time: 60 }] },
      { id: 'bet', label: 'Bet her she’s wrong', out: [
        { w: 1, text: 'You sit and watch the sky together. Nothing happens. She pays up with very bad grace.', gold: 40 },
        { w: 1, text: 'You’re still laughing when the wind gets up. She holds out her hand without looking round.', gold: -25, time: -20 }],
        crew: { id: 'mara', sub: 'Mara has read the same glass, and is smiling', out: [{ text: '“It’s stuck,” says Mara. “It’s been stuck since spring.” She raps it once, hard, and the needle falls over. Mother Isobar pays up, and then asks her, rather quietly, how she did that.', gold: 40 }] } },
      { id: 'on', label: 'Trust your own nose', out: [{ text: '“They all say that.” She writes something in a long, long book.' }] },
    ] },
  { id: 'crates', craft: 'craft_car', face: 'tam', again: 3, hail: 'A hatchback, riding very low at the back', who: 'Honest Tam · Sealed crates', title: '“No looking. That’s the fun.”',
    text: 'Three crates in the boot, nailed shut. One’s heavy. One rattles. One is warm, which Tam won’t discuss. “Twenty-five each. No refunds, no crying.”',
    choices: [
      { id: 'heavy', label: 'The heavy one', sub: 'Probably just metal', cost: { gold: 25 }, out: [
        { w: 3, text: 'Metal. Good metal, though.', items: [{ id: 'alloy_plate', n: 2 }, { id: 'scrap_metal', n: 3 }] },
        { w: 1, text: 'Another, slightly smaller crate. Inside that, engine parts, packed by somebody who loved them.', items: [{ id: 'engine_parts', n: 2 }] }] },
      { id: 'rattle', label: 'The one that rattles', sub: 'Could be anything', cost: { gold: 25 }, out: [
        { w: 3, text: 'Nails. It was always going to be nails.', items: [{ id: 'iron_nails', n: 5 }] },
        { w: 2, text: 'A stopped watch, knocking about in a biscuit tin.', items: [{ id: 'gold_watch', n: 1 }] },
        { w: 1, text: 'Somebody’s diamond, in somebody’s ring. Tam makes a small noise and turns it into a cough.', items: [{ id: 'diamond_ring', n: 1 }] }] },
      { id: 'warm', label: 'The warm one', sub: 'Tam takes a step back', cost: { gold: 25 }, out: [
        { w: 3, text: 'Compost. In the middle of it, green and very pleased with itself, a seedling.', items: [{ id: 'seedling_tin', n: 1 }] },
        { w: 2, text: 'A battery that has been thinking about this moment for years. You get it over the side just in time. Mostly.', hull: -14 }] },
      { id: 'no', label: 'Not today', out: [{ text: '“Suit yourself. They’re getting warmer.”' }] },
    ] },
  { id: 'halves', craft: 'craft_barriers', face: 'brother', again: 4, when: (c) => c.trip >= 2, hail: 'A raft, tied to something too big for it', who: 'Two brothers · Not speaking', title: 'Stuck fast',
    text: 'Half a caravan on a chain, and it’s winning. One brother is on the raft. The other is in the caravan and won’t come out. “Pull us clear and we’ll split it,” says the first. “He doesn’t get a say.”',
    choices: [
      { id: 'half', label: 'Pull, and take half', cost: { time: AWHILE }, out: [{ text: 'It comes up all at once. They argue about which half is yours. You leave with it while they’re busy.', gold: 30, items: [{ id: 'scrap_metal', n: 4 }, { id: 'electronics', n: 2 }] }] },
      { id: 'free', label: 'Pull, and take nothing', sub: 'They look like they need it', cost: { time: AWHILE }, heart: 1, out: [{ text: 'The brother in the caravan opens the window. “That was decent,” he says, to you, and then, after a struggle, to his brother: “Wasn’t it.”', standing: { port: 'driftholm', n: 1 } }],
        crew: { id: 'bram', sub: 'Bram has already taken his boots off', cost: { time: 5 }, out: [{ text: 'Bram goes over the side, gets underneath it, and stands up. Both brothers stop arguing. Nobody says anything for some time. “It’s only half a caravan,” says Bram.', standing: { port: 'driftholm', n: 2 } }] } },
      { id: 'cut', label: 'Cut the chain, keep the caravan', leaves: 'stays', heart: -1, out: [
        { w: 2, text: 'You let the brother out first. You’re not a monster. They stand on the raft, side by side, agreeing about you.', items: [{ id: 'scrap_metal', n: 6 }, { id: 'electronics', n: 3 }, { id: 'wire', n: 3 }] },
        { w: 1, text: 'The caravan swings round and has the last word with your hull.', hull: -18, items: [{ id: 'scrap_metal', n: 4 }] }] },
    ] },
  { id: 'lights', craft: 'craft_car', face: null, again: 5, when: (c) => c.trip >= 3, hail: 'A car with its lights on. Nobody answers', who: 'Nobody', title: 'The lights are on',
    text: 'Engine cold. Lights on. A mug on the roof, still steaming. Either somebody left in a great hurry, or somebody would like you to think so.',
    choices: [
      { id: 'board', label: 'Go straight aboard', leaves: 'stays', sub: 'Quick, before anyone comes back', out: [
        { w: 3, text: 'A good hold, badly packed, and nobody to say whose. You don’t finish the tea.', items: [{ id: 'canvas', n: 3 }, { id: 'engine_parts', n: 1 }, { id: 'sea_emerald', n: 1 }] },
        { w: 2, text: 'The mug is a very good touch. Behind you, three engines start.', raiders: true }] },
      { id: 'circle', label: 'Go round it first', leaves: 'stays', sub: 'Slowly', cost: { time: 25 }, out: [
        { w: 3, text: 'Nobody behind it, nobody under it. Just somebody who left in a hurry. You go through it at your leisure.', items: [{ id: 'canvas', n: 3 }, { id: 'engine_parts', n: 1 }, { id: 'sea_emerald', n: 1 }] },
        { w: 2, text: 'Three wave runners, tucked in behind it, engines off. You see them first. They see you see them. Everyone waves, and you leave.' }],
        crew: { id: 'kai', sub: 'Kai can see round it from here', cost: {} } },
      { id: 'leave', label: 'Leave it be', leaves: 'stays', out: [{ text: 'You look back once. The lights are off.' }] },
    ] },
  { id: 'clinic', craft: 'craft_barriers', face: 'quill', again: 4, when: (c) => c.trip >= 1, hail: 'A raft flying a red cross on a bath towel', who: 'Dr Quill · Boats and people', title: 'The floating clinic',
    text: '“Boats, people, one gull. Same principle: stop the leak, then ask how it happened.” She looks past you at your hull and winces. “Do you want that seen to? I ask everyone. I don’t charge. I should.”',
    choices: [
      { id: 'mend', label: 'Let her patch the hull', cost: { time: 20 }, out: [{ text: 'She works fast and tuts the whole way round. “Come back if it weeps.”', hull: 60 }],
        crew: { id: 'juno', sub: 'Juno holds the other end', cost: { time: 5 }, out: [{ text: 'They don’t speak. They hand each other things. It’s the fastest repair you’ve ever seen, and at the end Dr Quill looks at Juno the way people look at a boat they can’t afford. “If you ever get bored,” she says.', hull: 90 }] } },
      { id: 'give', label: 'Pay her what it’s worth', cost: { gold: 30, time: 20 }, heart: 1, out: [{ text: 'She stares at the money, then goes back round the hull and does it again, properly. “Take two of these. Not for you. For her.”', hull: 999, items: [{ id: 'hull_patch', n: 2 }] }] },
      { id: 'no', label: 'Leave her to the gull', out: [{ text: '“Next!” says Dr Quill. There is only the gull.' }] },
    ] },

  // ── word gets round ──
  { id: 'word_kind', craft: 'craft_car', face: 'post', when: (c) => hearts(c.met).kind >= 5, hail: 'They were waiting for you', who: 'A hatchback full of post', title: 'Word gets round',
    text: '“You’re the one with the boat.” The back seat is all parcels, and every one has your boat drawn on it. No two drawings agree. “Everybody you ever stopped for, I think. I’ve had to leave a jar of pickles behind. Sorry about the pickles.”',
    choices: [
      { id: 'open', label: 'Open them all', out: [{ text: 'Patches. Fuel. A gold watch, wound and going. A note that only says “He’s learning to swim.” You read that one twice.', gold: 250, fuel: 999, hull: 999, items: [{ id: 'gold_watch', n: 1 }, { id: 'hull_patch', n: 2 }], standing: { port: 'driftholm', n: 2 } }] },
      { id: 'pass', label: 'Keep one, pass the rest on', sub: 'There’s always somebody', heart: 1, out: [{ text: 'You keep the snow globe. There’s a tiny town in it, and dry land under the town. The car goes off to find somebody else who stopped.', items: [{ id: 'snow_globe', n: 1 }], standing: { port: 'hollow', n: 4 } }] },
    ] },
  { id: 'word_hard', craft: 'craft_barriers', face: 'brother', when: (c) => hearts(c.met).hard >= 4, hail: 'A raft, square across your bow', who: 'Four people you’ve met', title: 'Word gets round',
    text: 'You know some of the faces. Nobody’s shouting. “We’re not Rustfang,” says the one in front. “We just thought somebody ought to tell you what people say.”',
    choices: [
      { id: 'pay', label: 'Pay them all back', cost: { gold: 150 }, heart: 1, out: [{ text: 'It takes a while, and nobody makes it easy. At the end somebody hands you a mug of tea. It’s terrible. You drink all of it.', time: 60, standing: { port: 'driftholm', n: 3 } }] },
      { id: 'hear', label: 'Hear them out', cost: { time: AWHILE }, heart: 1, out: [{ text: 'It isn’t long. It feels long. The raft moves aside.' }] },
      { id: 'push', label: 'Push through', heart: -1, out: [{ text: 'They let you. That’s the worst of it. Something scrapes all the way down your side, and somewhere behind them a horn starts up.', hull: -15, raiders: true }] },
    ] },
];
export const STRANGER_MAP: Record<string, Stranger> = Object.fromEntries(STRANGERS.map((s) => [s.id, s]));

/**
 * Who is aboard: whoever the card names. For Word gets round, the hard way, it is the people you have met, those you let down
 * in front; but not Bett (who may never have got home) nor Vetch (sold back to Rustfang).
 */
export function facesOf(s: Stranger, met: MeetCtx['met']): Face[] {
  if (s.id !== 'word_hard') return s.face ? [s.face] : [];
  const known = STRANGERS.flatMap((x) => {
    const c = x.choices.find((o) => o.id === met[x.id]?.c);
    return c && c.heart !== 1 && x.face && x.face !== 'bett' && x.face !== 'vetch' ? [{ face: x.face, h: c.heart ?? 0 }] : [];
  });
  return [...new Set([...known.sort((p, q) => p.h - q.h).map((k) => k.face), s.face!])].slice(0, 4);
}

/** How the Drift remembers you: kind and hard choices, added up over a save's meetings. */
export function hearts(met: Record<string, Met>): { kind: number; hard: number } {
  let kind = 0, hard = 0;
  for (const [id, m] of Object.entries(met)) {
    const h = STRANGER_MAP[id]?.choices.find((c) => c.id === m.c)?.heart;
    if (h === 1) kind++;
    else if (h === -1) hard++;
  }
  return { kind, hard };
}

// ── what they do about it when you aren't being asked anything ──

const chose = (met: Record<string, Met>, id: string, ...c: string[]) => !!met[id] && c.includes(met[id].c);

/** The end of the dock at Rooftop Hollow: Hal waiting under his lamp, only the lamp, or the two of them. */
export function atTheHollow(met: Record<string, Met>): 'waiting' | 'lamp' | 'together' | null {
  if (met.swan_home || chose(met, 'swan_empty', 'look') || chose(met, 'hal', 'tell')) return 'together';
  if (chose(met, 'hal', 'nothing')) return 'lamp';
  return chose(met, 'swan_empty', 'leave', 'strip') ? 'waiting' : null;
}

/** Vetch, the next time Rustfang come for your hold: on their radio, turning one of them round; or back among them. */
export function vetchInRaid(met: Record<string, Met>, trip: number): 'friend' | 'sold' | null {
  if (!met.vetch || trip <= met.vetch.t) return null;
  return chose(met, 'vetch', 'sell') ? 'sold' : 'friend';
}

/** Osric, the first time you are swamped after meeting him: he tows you in, or he slows down, looks, and drives on. */
export function osricAtSinking(met: Record<string, Met>): 'tows' | 'passes' | null {
  if (chose(met, 'osric', 'give')) return 'tows';
  return chose(met, 'osric', 'radio') && !chose(met, 'osric_toll', 'pay', 'sorry') ? 'passes' : null;
}

/** Trips before somebody you've met can turn up again because of it. */
export const BACK_AFTER = 2;

/** Who could be out there on this trip. */
export function whoIsOut(c: MeetCtx): Stranger[] {
  return STRANGERS.filter((s) => {
    const last = c.met[s.id];
    if (last && (s.again === undefined || c.trip - last.t < s.again)) return false;
    if (s.after) {
      const m = c.met[s.after.id];
      if (!m || !s.after.c.includes(m.c) || c.trip - m.t < BACK_AFTER) return false;
    }
    return !s.when || s.when(c);
  });
}

/** Who you meet this trip: the swan first of all; people coming back, or word getting round, before anyone new. */
export function pickStranger(c: MeetCtx, rng: () => number): Stranger | null {
  const out = whoIsOut(c);
  if (!out.length) return null;
  if (!Object.keys(c.met).length) return STRANGER_MAP.swan;
  const owed = out.filter((s) => s.after || s.id.startsWith('word_'));
  const from = owed.length && rng() < 0.65 ? owed : out;
  return from[Math.floor(rng() * from.length)];
}

export function rollOutcome(c: Choice, rng: () => number): Outcome {
  let r = rng() * c.out.reduce((a, o) => a + (o.w ?? 1), 0);
  for (const o of c.out) if ((r -= o.w ?? 1) < 0) return o;
  return c.out[c.out.length - 1];
}

/** The choice as it stands with this crew aboard: `who` is the one who changes it, if anybody does. */
export function withCrew(c: Choice, aboard: string[]): Choice & { who?: CrewId } {
  if (!c.crew || !aboard.includes(c.crew.id)) return c;
  return { ...c, who: c.crew.id, sub: c.crew.sub, cost: c.crew.cost ?? c.cost, out: c.crew.out ?? c.out };
}

/** What a choice asks of you, for its button. */
export function priceText(p?: Price): string {
  if (!p) return '';
  return [p.gold ? `${p.gold} gold` : '', p.fuel ? `${p.fuel} fuel` : '', p.time ? `the squall gains ${p.time} s` : ''].filter(Boolean).join(' · ');
}
export function canPay(p: Price | undefined, d: { gold: number; fuel: number }): boolean {
  return (p?.gold ?? 0) <= d.gold && (p?.fuel ?? 0) <= d.fuel;
}
