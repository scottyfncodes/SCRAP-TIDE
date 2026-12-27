// The three scenes the voyage turns on, letterboxed (Game.ending, UI.ending): the Spire, the Last Summit, and the last
// one, at home. Words only: who is on the pier at the end depends on who you brought with you and who you stopped for.
import type { CrewId } from './strangers';

export type EndingId = 'spire' | 'summit' | 'home';

export interface EndingLine {
  who: CrewId | 'wren' | 'marlo' | null;
  name: string;
  text: string;
  /** the camera cuts to the scene's second place on this line */
  cut?: boolean;
}

export interface EndingScript {
  kicker: string;
  title: string;
  lines: EndingLine[];
  epilogue: string[];
  button: string;
}

/** What each of the crew does on the water tank. */
const CREW_AT_THE_TREE: Record<CrewId, { name: string; text: string }> = {
  bram: { name: 'Bram', text: 'Bram carries it up the ladder, because he has the biggest hands and he won’t drop it. It takes him a quarter of an hour. Nobody hurries him.' },
  juno: { name: 'Juno', text: 'Juno is under the tank checking the valve before anybody asks. “If that thing goes thirsty on my watch,” she says, from underneath, “I’ll never live it down.”' },
  tomas: { name: 'Tomas', text: 'Tomas has brought fish heads for the roots, and won’t be argued with. “You feed things,” he says. “That’s all it ever was.”' },
  kai: { name: 'Kai', text: 'Kai has the binoculars on it from four feet away. “It’s got another leaf, Captain. It didn’t have that one this morning.”' },
  mara: { name: 'Mara', text: 'Mara opens the chart and draws the Summit in. For the first time since you’ve known her, she doesn’t pencil it first.' },
  ines: { name: 'Ines', text: 'Ines hangs her shield on the ladder and sits down under it. Nobody asked her to stand guard. Nobody tells her she can stop.' },
};

/** The strangers who come back only if you were good to them the first time (data/strangers.ts), and turn out for this. */
const FRIENDS: { met: string; name: string; text: string }[] = [
  { met: 'nib_back', name: 'Nib · On the pier watch', text: '“Gull,” Nib writes. Then they look up, cross it out and write “TREE”, and underline it until the pencil breaks.' },
  { met: 'vetch_back', name: 'Vetch · School boat driver', text: 'Vetch has brought the whole school boat. Eleven children look at one small tree, and not one of them says a word.' },
  { met: 'swan_home', name: 'Bett and Hal Dunmore', text: 'Bett and Hal have pedalled all the way from the Hollow. Mostly in a straight line.' },
  { met: 'osric_back', name: 'Osric Pell', text: 'Osric turns his radio up until the whole harbour has it. For once, nobody asks him to turn it down.' },
];

export function endingScript(which: EndingId, c: { crew: string[]; met: Record<string, unknown>; reward: number; next?: string }): EndingScript {
  const gold = c.reward ? ` <b>+${c.reward} gold.</b>` : '';
  if (which === 'spire')
    return {
      kicker: 'The Stormwall is broken',
      title: 'Past the edge of every chart',
      lines: [
        { who: null, name: 'The Meridian Spire', text: 'Sixty-one years of storm, and the old mast still stands. At the top, pinned under glass, is a chart somebody left for whoever came next.' },
        { who: 'wren', name: 'Wren · on the radio', text: 'Captain? You’re breaking up. Tell me you’re holding what I think you’re holding.' },
        { who: 'wren', name: 'Wren · on the radio', text: '“The Last Summit.” Are the sevens crossed? …Then I know whose hand that is. Bring it home. Please.' },
      ],
      epilogue: [`You broke through the Stormwall and took the Summit chart from the Spire.${gold}`, `The Captain’s Log goes on: <b>${c.next ?? ''}</b>`],
      button: 'Sail home',
    };
  if (which === 'summit')
    return {
      kicker: 'The Last Summit',
      title: 'Something is growing',
      lines: [
        { who: null, name: 'The Last Summit', text: 'You sit up there until the sun comes. No wind. The rock is warm. One bent tree, and a scatter of seedlings under it that nobody planted.' },
        { who: null, name: 'The Last Summit', text: 'Somebody was here, though. They stacked stones on the weather side to keep the wind off, and cut two letters in the biggest one. R.F.' },
        { who: 'wren', name: 'Wren · on the radio', text: 'Captain. Say that again. Slowly.' },
        { who: 'wren', name: 'Wren · on the radio', text: 'He found it. He found it, and he stopped to build it a wall. …Bring one home, Captain. He’d want you to. I’ll put the kettle on.' },
      ],
      epilogue: [`Sixty-one years after the water there is still a hill the sea never took, and things grow on it.${gold}`, `One line left in the Captain’s Log: <b>${c.next ?? ''}</b>`],
      button: 'Take it home',
    };
  const crew = (Object.keys(CREW_AT_THE_TREE) as CrewId[]).filter((id) => c.crew.includes(id)).slice(0, 2);
  const friends = FRIENDS.filter((f) => c.met[f.met]).slice(0, 2);
  return {
    kicker: 'Driftholm · Year 61 After the Water',
    title: 'Year One',
    lines: [
      { who: null, name: 'Driftholm', text: 'Somebody rings the pier bell before you’re past the reef. By the time you tie up, the whole of Driftholm is standing out there, and nobody is talking.' },
      { who: 'marlo', name: 'Marlo', text: '“I built one boat for that wall, and she never came back.” He puts his hand flat on her hull and leaves it there. “Well. There you are.”' },
      { who: null, name: 'Driftholm', text: 'It goes on top of the water tank: the highest roof there is, where every boat coming in will see it.', cut: true },
      ...crew.map((id) => ({ who: id, ...CREW_AT_THE_TREE[id] })),
      ...friends.map((f) => ({ who: null, name: f.name, text: f.text })),
      { who: 'wren', name: 'Wren', text: '“I was his navigator, and I stayed ashore.” She firms the soil down with both thumbs, and takes her time over it. “There, Dad. That’s us home.”' },
    ],
    epilogue: [`Wren has painted out the number on the harbour board and written a new one. Nobody has argued with her.${gold}`, 'The sea is yours: every wreck still drifting, the Daily Tide, the Catalog, the raiders who never learn.'],
    button: 'Keep sailing',
  };
}

/** Wren, when the Spire's chart comes home to her: who R.F. was. */
export const CHART_HOME = {
  title: 'He always crossed his sevens',
  text: 'Wren smooths the chart flat with both hands, and doesn’t read it. She doesn’t need to. She drew it. This is his copy.<br><br>“R.F. Redfinch,” she says. “He named a trawler after me when I was six, so he’d have somebody to shout at. Then he had Marlo build him the Tidebreaker, and he sailed her at that wall. I was his navigator. I told him it couldn’t be done, and I didn’t go.”<br><br>She taps the mark in the north-east. “<b>That’s where my father went.</b> He never drew a thing without hiding a copy, so the way through is out there somewhere. Find his log, Captain, and I’ll find you the way.”',
};

/** Wren, when the crane brings up the Tidebreaker's bell. */
export const TIDEBREAKER_FOUND = {
  title: '“She’s there?”',
  text: 'For a long time there’s nothing on the radio but the set humming.<br><br>“Black and gold, with a bell? Look inside the lip.” There are two names scratched there. His, and under it, smaller, hers.<br><br>“Then he got through. All these years I’ve had him on the bottom, on the wrong side of that wall.” A breath. “If he got that far he’ll have gone up, Captain. He never could leave a hill alone. <b>Look up.</b>”',
};
