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
- **The chairs are on the end of Driftholm's pier**, with rods. The fourth fisher sits on a crate.
- **The first haul changes it for good**: the last chair comes down and across to the boat, a lamp goes up on the hook,
  and the pier has its fourth chair. It reads the save's `firstHauls`, so there is no new save data, and a save that
  already hauled here simply finds it done.

![The chair comes down, the lamp goes up, and both ends of the story from the pier at night and at sunset](after-the-haul.jpg)

## Cost

Built in code, nothing to download. About 2,000 more triangles and six more draw calls. The waterline outline, the
hazards, the salvage and the economy are untouched. `tests/firstTower.test.ts` covers the cut, the sight line, the
one-time swap and the row on the pier.

Filmed in headless Chromium with software rendering, not on a real phone.
