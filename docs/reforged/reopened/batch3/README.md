# Batch 3: the Ironwake, and everybody else's boats

With these, nothing afloat in the game is a generic boat: each one starts from an object you could have pointed at
before the flood.

## The Ironwake

![Before and after, every upgrade fitted](before-after.jpg)

A wind farm's crew-transfer catamaran, sailing on one of its own turbine's blades.

| Part | What it was |
|---|---|
| Hulls | her own galvanised steel, turbine number 41 on the sides, rubber rollers on the bows for leaning on a tower |
| Rig | a turbine blade standing in its cast hub, turning on the pitch bearing. **Stock:** a snapped blade. **Canvas Mainsail:** a whole one, under a lorry's curtain side. **Cutter Rig:** a second blade forward |
| Crossbeams | military Bailey-bridge panels |
| Wheelhouse | a container crane's operator cab |
| Helm | a lorry's dash and four-spoke wheel; the HUD wheel is the same one |
| Rudders | two blade tips |

**Unchanged:** stats, price, unlock, saves, footprint, helm position, where the runner and balloon hang, her As Found
colours. Bought paints and sails still show on her.

**Fixed on the way:** the sea was cut away *between* a twin hull's floats as well as under them, so the seabed showed
through as a brown sheet, and her bows hung clear of the water. Each float now has its own cut-out and sits in it.

![Trimaran, Salt Barge, Ironwake; the Ironwake at night and in a storm](fleet.jpg)

## The small craft

![A hatchback at Gullstep, the roadworks raft at Tin Can Rest, a wreck going down](small-craft.jpg)

They replace the plank `scrap_boat` at Driftholm, the outposts, Rooftop Hollow, Rig Helios and Rustfang Hold, and as
drifting wrecks: a **hatchback on plastic drums**, a **swan pedalo**, and a **raft of roadworks barriers with a portable
toilet for a wheelhouse**. Away from Driftholm they ride the sea that is drawn (they used to bob on a timer, and waves
washed over them). Wrecks go down by the stern instead of floating keel up.

## Cost

| | Before | Now |
|---|---|---|
| Ironwake file | 185 KB | 178 KB |
| Ironwake as found, triangles | 5,912 | 10,502 |
| Small craft file | in the outpost kit | +28 KB with the world |

The same phone-portrait frame, fully fitted (the whole scene, sea and town included):

| | Draw calls | Triangles |
|---|---|---|
| Ironwake before | 98 | 556,851 |
| **Ironwake now** | **100** | **561,455** (+0.8 %) |
| Trimaran | 100 | 557,346 |
| Salt Barge | 107 | 556,882 |

That is software rendering: it counts work, not frame rate. **No real phone has been measured.**

Sources: `creative/3d-reforged/ironwake`, `creative/3d-reforged/scavenger`. Tests: `tests/ironwake.test.ts`,
`tests/scavenger.test.ts`.
