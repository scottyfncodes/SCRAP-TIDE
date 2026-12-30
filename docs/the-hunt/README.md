# The hunt

A playtester said the game was fun and exciting but "too clean for what the vibe is supposed to be", and hoped it would
live up to the films it loves. Filmed end to end, the way home from Turtle Atoll was two quiet minutes of open water: the
one stretch of the First Voyage where nothing wanted anything from you. Those films are chases. So now it is one.

![The bell, the lamp, the red line, alongside, the chain, the man himself](the-way-home.jpg)

## Captain Sunday

A church bell where there is no church. The haze closes in. One headlamp.

He is Rustfang's collector of names: a stovepipe hat, a long black coat lined in red, a cane, beautiful manners, and a hearse
welded onto hulls with forty-one other people's name-boards on the rack. He was the best pupil Old Wren ever had. He is never
rude and he is never in a hurry, and he does not cross the harbour lamp.

- **He hunts, he doesn't spawn.** Astern in your wake, then alongside, then across your bow, then he leans on you. Each shot
  is laid out first: a dashed red line on the water while the gun swings, solid when it locks. Turn, and it goes by.
- **Sail on and you are on his chain**, slowed, with the way out in your hands: turn hard and it parts.
- **The first meeting never costs you the voyage.** It can't take the hull under 40 %, and it always ends the same way: his
  iron in your transom, and him on his roof, reading your stern aloud. You choose what to say back.
- **After that he wants the board.** On later voyages, now and then, on the way home with something aboard. Hooked twice, he
  unscrews your name and drives off with it: the bare patch and four screw holes stay on your stern. Put three harpoons in him
  and his lamp goes out, he drops what he was carrying, and you get your name back. Or just outrun him to the lamp.

![Later hunts: the line, the chain, and his lamp going out](after-that.jpg)

![His iron in your transom; and your stern after he has had the board off it](your-stern.jpg)

## Where it lives

| | |
|---|---|
| when he comes, what a dodge is, what he may take | `src/data/hunt.ts` (no three.js), `tests/hunt.test.ts` |
| the chase, the shots, the meeting | `src/game/hunt.ts` |
| the hearse, the gun, the rack of names | `src/world/hearse.ts` |
| the man | `creative/3d-cast/scripts/rustfang.py`, `public/models/tb_cast_sunday.glb` (fetched when he is first due) |
| his voice, and Wren's about him | `creative/audio/voice/sunday/`, `public/audio/vo/` |

The haze is the sky's and the sea's own fog drawn in, so it adds nothing to draw. `/?ship=skiff&event=sunday` sends him after
a preview boat; it never touches a save.

What this doesn't prove: how it runs on a real phone, and whether it is as frightening as it looks. Those need a person.
