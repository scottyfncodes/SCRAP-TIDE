# The first destination

Everyone's first voyage goes to the Sunken Tower. Filmed in one uninterrupted take on a phone-sized screen (real wheel
input, HUD on, no teleports), it had two problems no staged screenshot had ever shown:

1. **The horizon was covered.** Old Wren's radio card lay exactly over the band where every destination is, so for most
   of the first 25 seconds the player could not see where she was sending them. The capture scripts hide that card.
2. **The place had nothing to say.** "The top four floors of an office block. Somebody already took the chairs" was a
   sealed box, and salvaging it changed nothing in the world.

![Same route, same seconds: before on top, after below](route-before-after.jpg)

## What changed

- **The radio speaks from the water** between the boat and the helm (portrait), with the notices standing on it. A card
  or sheet, landscape and short screens keep the places they had.
- **The tower is opened up** (`src/world/firstTower.ts`): two gutted storeys you can see through, desks in rows without
  their chairs, and the strippers' hoist on the roof with a filing cabinet for a counterweight and the last chair on
  the hook, placed so it hangs on open sky the whole way over from the pier.
- **The chairs are on the end of Driftholm's pier**, with rods. The fourth fisher, a child called Sprat, sits on a crate.
- **The first haul changes it for good**: the last chair comes down and across to the boat, a lamp goes up on the hook,
  and the pier gets its fourth chair. It reads the save's `firstHauls`, so there is no new save data, and a save that
  already hauled here simply finds it done.

![The chair comes down, the lamp goes up, and both ends of the story from the pier at night and at sunset](after-the-haul.jpg)

## After the first playtest: saying why

The playtester was curious about the chair, saw it cross to the boat, saw the lamp go up, and **didn't understand why**;
saw the chairs on the pier and didn't connect the two. The chair vanished on the way aboard and turned up at home unseen,
and nobody ever said who it was for. So it now has a person at one end and a journey in the middle:

- Wren sets it up on the way out ("we've had every chair but one") and says what it is for as it comes aboard: Sprat has
  only ever had a crate, and the lamp is so the place can be found in the dark.
- The chair **rides home lashed to the tailgate**, in view all the way.
- Tying up, the camera goes to the end of the pier: the chair goes up, Sprat hops off the crate and into the row. The
  shops and the notices wait those seven seconds, and pressing HARBOR skips them.

![The chair home on the tailgate, Sprat on the crate, the throw, the last seat in the row](the-chair-goes-home.jpg)

## Cost

Built in code, nothing to download. About 2,000 more triangles and six more draw calls. The waterline outline, the
hazards, the salvage and the economy are untouched. `tests/firstTower.test.ts` covers the cut, the sight line, the
one-time swap and the row on the pier.

Filmed in headless Chromium with software rendering, not on a real phone.
