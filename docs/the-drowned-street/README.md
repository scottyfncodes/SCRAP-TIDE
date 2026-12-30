# The drowned street

The old films this game loves have one picture in common: the hero goes over the side, and there is a whole city down there.
SCRAP TIDE said so in words ("the cities are under your keel now") and never showed it. The first voyage crossed seventy
metres of plain green water. Now it crosses Harbour Street.

![From the wheel on the first voyage, from above, and by night](from-above.jpg)

## Look over the side

A street runs along the sea bed from off the pier to the foot of the Sunken Tower, exactly under the way out. It is nine
metres down and the water over it is clear: roofs, a zebra crossing, a number 14 bus, street lamps still lit, and a picture
house with its sign on.

- **The traffic is fish.** They keep to their lane, queue at the red light, and go on the green.
- **The tower goes all the way down.** What you salvage from on top is the top of a building with a front door, and its hall
  light is on.
- **The last bus still runs.** Something very large follows the route of the Fourteen, over the roofs, about every dive.

## Go down

Once you have worked the tower there is a **DIVE** button over the road: a red telephone box on a chain, with you in it and Old
Wren on the line. Fifty-five seconds of air, a street to swing along, nine things still where somebody left them. Each is there
once. Coming up is a button, or the air running out: you are hauled up with what you have, and it never costs you anything.

![Down the chain, the REGAL, the Fourteen coming through](the-dive.jpg)

## Bring it home

One of the nine is the reel in the picture house: *Dry Land*. Tie up at Driftholm with it and they hang a sail between two
telegraph poles off the end of the pier, in front of the row of office chairs, and show it. It is a road, with fields either
side. Nobody in the front row has ever seen one. It stays up afterwards, and you can see it from the sea at night.

![The first showing, and the screen from the water after dark](dry-land.jpg)

## Where it lives

| | |
|---|---|
| where the street is, the lights, the fish, what is left and where, the air | `src/data/street.ts` (no three.js), `tests/street.test.ts` |
| the street, the fish, the Fourteen | `src/world/street.ts` |
| the box, the swing, the hooking | `src/game/dive.ts` |
| the screen and the film | `src/world/pictures.ts` |
| the clear water over it | `src/world/ocean.ts` (`uStreet`), the trench in `src/world/environment.ts` |
| Wren on the telephone | `creative/audio/voice/street/`, `public/audio/vo/` |

`heightAt` is not changed: depth, waves, collision and every boat behave as they did. Only the drawn sea bed is dug down. The
street, the box and the film are geometry and shaders made in code, so the only download is Wren's six lines.

What this doesn't prove: how it runs on a real phone, and whether you want to go back down. Those need a person.
