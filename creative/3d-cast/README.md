# The cast

Sixteen people, designed rather than generated (style guide §14, `docs/visual-audit/`). This folder is the only source of
characters in the game; the body generator before it (`creative/3d-characters/scripts/survivors.py`) is kept as history.

## Who they are

| | Outline | Kit, all found and all working | What they do |
|---|---|---|---|
| **Captain** | a wide T: the sailcloth sun hat over a life vest | cone-orange vest, tow rope, handheld VHF, red scarf, goggles on the hat band | shades their eyes and looks the horizon over; digs, steers, cheers a fist up |
| **Juno**, mechanic | tall and narrow, a welding mask flipped up like a peak | car battery on the back, jumper cables, a wrench as long as a forearm | tightens something, wipes the wrench, spins it |
| **Tomas**, fisher | a stoop under a sou'wester, a long gaff | yellow oilskin, a cord of trawl floats | leans on the gaff, mends a line |
| **Kai**, lookout | small, a pointed hood and a cape | an orange life-raft canopy, binoculars | sweeps the horizon, points |
| **Mara**, navigator | the tallest aboard: a long coat, a white hard hat, rolled charts fanned over a shoulder | rig helmet, a coat of laminated charts, a marking board | takes a bearing, marks it down |
| **Bram**, salvager | a barrel: the widest shoulders aboard | old diving dress, copper corselet, two fire extinguishers for air, a china cup | hauls with one hand and never spills the cup |
| **Ines**, defender | square armour, a spear and a round shield | road signs for a shield and a backplate, split tyre, cat's-eye studs | stands guard, checks the horizon |
| **Marlo**, shipwright | a block in a long apron | welding mask, a long apron, a scrap of road sign on the shoulder | arms folded, sizing up your boat |
| **Pip**, trader | round, a bowler and coat tails | brass scales, a waistcoat | weighs, tips the hat, bows |
| **Old Wren**, charts | a bell of a robe, a tall crook with a lantern | storm lantern, shawl | warms their hands, points the way |
| **Odessa**, curios | a great fan of a skirt, a stacked headwrap | skirts sewn from flags, hoops made of washers, a paintbrush | conducts with the brush |
| **Docker** | a crate on one shoulder | a crate of the day's fish, striped jersey | shifts the load, waves |
| **Mender** | seated, a net spilling to the planks | crate, net, floats | mends, holds the needle up to the light |
| **Hawker** | a basket balanced on the head | the morning's fish | sways under it, calls |
| **Sprat** | a child in a paper hat and a lifebuoy | both, and a lath for a sword | salutes the captain |
| **Rustfang raider** | hunched, a red crest and a long blade | gas mask, tyre shoulder, fuel on the back | shifts from foot to foot, then swings |

**And the one who comes after them.** Captain Sunday of Rustfang (`rustfang.py`, `tb_cast_sunday`), who collects the names
off other people's boats: a stovepipe hat with a red band, a long black coat lined in red, a brass monocle, a
cane and very good manners. He is built by the same script to the same budget, is downloaded only when he is about, and is
drawn a third larger than life so he can be read standing on the roof of his hearse (`docs/the-hunt/`).

## How a person is built (`scripts/`)

- `body.py` the workshop: skeleton from that person's own measurements (22 Mixamo-named bones the game depends on, plus up to
  three `dangle_*` bones for what hangs off them), cut-plate heads and hands, coats, skinning, one mesh in vertex colours.
- `moves.py` the animator: poses by where hands, feet and eyes *are* (solved with IK, so a hand on a hip is on the hip), with
  overlap between hips, chest, head and arms. `miss_m` in the build log says how far any hand was from its target.
- `crew.py`, `harbour.py`, `rustfang.py` the people: a `BODY`, a `wear` and a `move` each.
- `cast.py` builds one of them inside MeshCraft.

In the game, `src/player/life.ts` lays gaze, planted feet, balance and swinging cloth over the clips, `src/game/company.ts`
decides what the crew do, and `src/world/townsfolk.ts` does the same for Driftholm.

## Reproduce

```bash
~/.gitcraft/runtime/scripts/install-3d.sh          # once per machine: Blender 5.2 + MeshCraft (a few minutes)
npm i --no-save @gltf-transform/core@4.1.0 @gltf-transform/functions@4.1.0 @gltf-transform/extensions@4.1.0
creative/3d-cast/scripts/build.sh captain juno     # some of them; no names builds everybody (under a minute)
npm run dev                                        # then open /?ship=brig&cast=kai,bram,ines to see them at work
```

`build.sh` runs MeshCraft `run_script`, exports with the `three-web-toon` profile, applies the mobile pass
(`creative/3d-characters/scripts/optimize_char_cheer.mjs`), validates the file that ships, copies it to
`public/models/tb_cast_<person>.glb` and records both hashes. Logs are in `<person>/logs/`. The files are deliberately not
meshopt-compressed: the host already serves them with Brotli, and uncompressed they come out smaller (the captain: 111 KB
gzipped against 140 KB).

## Budgets

One skinned draw, at most 7,000 triangles, 400 KB and 25 bones a person: checked by `tests/cast.test.ts`, which also measures
that no two outlines are alike.
