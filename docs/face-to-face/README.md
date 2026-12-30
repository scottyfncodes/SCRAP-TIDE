# Face to face

SCRAP TIDE has more than twenty people in it. Every one is modelled, rigged and animated, and they are the best-written
part of the game. Filmed on a phone-sized screen, one thing was wrong with all of them: **the moment anybody spoke, a
centred card covered them and the sea went dark.** You could see Bett Crick pedalling her swan in circles from 80 m away.
You could not see her when she told you why.

So the rule is now: **when somebody in this game talks to you, you see them.**

![The same meeting. Left three: before. Right three: after](before-after.jpg)

## What changed

- **A talk is a cut** (`src/game/talk.ts`). The camera goes to the speaker, at their height, in the open part of the
  screen, with the card under them (beside them on a phone on its side). It tries a few dozen angles and takes the one
  with the sun on their face and nothing in front of it. The helm and the radio go quiet until you answer.
- **Strangers act out what they say.** The swan really is turning left when you meet it. Fix the rudder and it sails off
  dead straight; wish Bett luck and it turns left again. The camera stays where it is and watches them go.
- **The crew ask first.** Their stories used to open by themselves, in the middle of steering. Now one of them says "Got a
  second, Captain?" and HEAR JUNO waits with the other actions until it suits you. The others look round at whoever is
  talking.
- **Port people have a word for you in port.** Their stories used to arrive as a card wherever you were at sea. Now they
  are marked WANTS A WORD at their own stall. A few of the crew's moments happen at the place they are about.
- **Fewer cards.** Renown, milestones and honours are small notices now. A full-screen card means a person or a haul.

![Marlo on the first docking, Kai just out of the water, Ines, Foreman Dace, Nib, Vetch](people.jpg)

## Found on the way

- Going ashore beside Driftholm's pier could put the camera inside a stilt house. That row was solid for hulls only; one
  list (`WATERFRONT` in `src/world/decks.ts`) now serves both, and `tests/followCam.test.ts` sweeps the whole front.
- On foot on an upright phone the radio card covered the captain. It now speaks from the sky.

## Kept

No new save data (`beats` as before), nothing to download, and no choice, price or reward changed.
The preview links work: `?meet=swan`, `?ship=trimaran&cast=juno,kai`.

Filmed in headless Chromium with software rendering, not on a real phone.

## Gameplay design review

**Promise.** You are somebody in a drowned world, on a boat you built from its rubbish.
**Verdict.** The boat and the sea keep that promise from the first minute (played). The people now keep it too.
**The 1%.** A stranger waves, you choose to spend daylight on them, and you watch what your choice did as they sail off.
**What is fun.** The first tower, in and out in under a minute (played). Seeing each part on the boat (played).
**What repeats.** The long beat home upwind: minutes with little to decide (played). Salvage is one timing game in many
places (read).
**What's missing.** Nothing that needs a new system. The strangers rarely turn up twice, so kindness is seldom repaid in
person (read).
**Do this next, one thing.** Let two or three strangers come back changed by what you did, in the same shot.
**Considered, not recommended.** More vessels, more upgrades, a second salvage game: there is plenty to do already.
**Ask a player.** "Who do you remember?" If nobody names anyone after half an hour, this did not work.
