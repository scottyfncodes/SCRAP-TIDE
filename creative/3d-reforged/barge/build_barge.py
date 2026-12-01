"""Salt Barge, reforged (MeshCraft run_script): the third vessel, built to the Scrap Trimaran's benchmark.

WHAT SHE WAS: a harbour bunker barge, the kind that fuelled ships alongside. Each part has a job:
- the hull: the barge itself, slab black sides, a raked bow and stern, red-oxide deck. Her tank domes, the yellow
  pipework and the manifold with its valve wheels are still on deck, and the hose crane still stands by them;
- the house: a harbour tug's deckhouse and wheelhouse, lifted off a scrapped tug and landed on her stern deck on a
  bolted grillage of I-beams. Cream with an orange band, a black stack, lifebuoys, a mast with its towing lights;
- the helm: the tug's AFT CONTROL STATION, its console and wheel, moved down onto the deck behind the house, where
  the captain stands in the open. Its steering cable runs aft to a quadrant on the rudder stock;
- the masts: two motorway "butterfly" sign structures, each a single column on a crane's slew ring, so the whole
  structure turns like a mast. The signs themselves and billboard skins are built in code (src/ship/shipModel.ts):
  only the columns and their bearings are in this file;
- the fenders: truck tyres on chains all down both sides and across the bow, as on the tug;
- the bow: plate cut from Rustfang boats, still in their red, welded in as a bulwark;
- the rudder: a piece of a motorway sign on a pipe stock.
Colour: barge black (paint colour 1) and the tug's orange band (paint colour 2), a red-oxide deck, a cream house,
crane-yellow pipework and slew rings, galvanised columns. Rust only where water runs: below the scuppers, at the
waterline, round the hawse.

Frame: the Brig's (HULLS.brig in src/ship/shipModel.ts): metres, y = 0 at the waterline, bow = game +Z, +x = PORT,
scale 1. Hull length 12 m (z -6..6). Her footprint stays the Brig's (half-beam 1.76 at the waterline): collisions,
the sea's cut-out and the wake are unchanged. The layout block below is mirrored by REFORGED_BARGE in shipModel.ts
(tests/barge.test.ts checks that they agree). The runner and balloon hang where they always did (src/game/vehicles.ts
stowSpots), now from davits of her own.

Nodes: `tb_salt_barge_mesh` is the boat as found. `barge_wheel` is the tug's wheel (the game turns it about its
shaft), `barge_rudder` the rudder (scaled by the Wide-Blade Rudder), `stage_*` the refit dress, `up_*` one per
upgrade, `mount_*` the seats for the moving gear-kit machines (the harpoon's include the two broadside bollards) and
the two vehicle davits. See README.md beside this.
"""
import math, os, sys, json, random
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "..", "3d-sloop", "upgrades"))
sys.path.insert(0, os.path.join(HERE, ".."))
import _sloopkit
from _sloopkit import *
from _forge import *
from engine.procedural.builders import HULLS

_sloopkit.H = HULLS["sloop"]   # (the kit's hull helpers are not used: every part here is placed in game metres)
rnd = random.Random(2077)
root, m = start("tb_salt_barge")

# ------------------------------------------------------------------ layout (game metres) -- mirrored in shipModel.ts
L2 = 6.0                          # half length: stern z -6, bow z 6
HB = 1.84                         # half-beam of the slab sides (her waterline footprint stays 1.76)
KY = -0.7                         # flat bottom
DK = 1.30                         # deck plate (top at DECK)
DECK = DK + 0.03                  # what crew and fittings stand on: 1.33, the Brig's old deck height
BOW_K, BOW_Y = 4.3, 0.55          # the bow rake runs from the bottom at z 4.3 up to the headlog at y 0.55
STERN_K, STERN_Y = -5.45, -0.1    # the stern rake, from the bottom at z -5.45 up to the transom at y -0.1
MAIN_Z, FORE_Z = 0.8, 3.36        # the two sign columns (the Brig's mast stations)
MAIN_TOP, FORE_TOP = 9.92, 8.38   # column heads: the truss arm's top chord (the arms are built in code)
MAIN_R, FORE_R = 0.16, 0.14
FINIAL = 10.75                    # the main column's flag pole (her masthead: the flag flies clear of the arm)
HX0, HX1, HZ0, HZ1, HY1 = -1.32, 1.32, -3.9, -1.9, 2.9      # tug deckhouse: half-width, aft, fore, roof
WX, WZ0, WZ1, WY1 = 1.05, -3.4, -2.15, 4.15                 # wheelhouse on it: half-width, aft, fore, roof
MAST_Z, MAST_TOP = -2.45, 6.25    # the tug's mast on the wheelhouse roof (the bunting comes down from it)
SEAT = (0.0, DECK - 0.05, -4.95)  # where the captain stands at the aft control station
HUB = (0.0, SEAT[1] + 1.45, SEAT[2] + 0.44)   # the wheel's hub: shaft straight aft out of the console
WHEEL_R = 0.40
RUDDER_PIVOT = (0.0, 0.4, -6.2)
DAVIT_RN = (-3.107, -0.4)         # where the runner hangs (stowSpots: beam 2.15 * 0.98 + 1.0 outboard)
DAVIT_BL = (3.107, -0.6)          # and the balloon's tank
GUNS = ((1.62, 0.6), (-1.62, 0.6))  # the broadside bollards (port, starboard)
BOW_GUN = (0.0, 5.5)


# ------------------------------------------------------------------ materials (palette roles; names matter in game)
black = mat("#30353A", "steel", 0.7, 0.3)       # GC_Steel_30353a_m3: barge black        <- paint colour 1
orange = mat("#D9733A", "steel", 0.6, 0.3)      # GC_Steel_d9733a_m3: the tug's band, trim <- paint colour 2
boot = mat("#8C3B32", "steel", 0.8, 0.31)       # boot-top red
algae = mat("#2E4A3E", "plain", 0.95)
deckc = mat("#8C4B3B", "metal", 0.85, 0.3)      # red-oxide non-slip deck
deckd = mat("#6E3B30", "metal", 0.85, 0.31)     # worn walkway, darker where boots go
cream = mat("#E6DCC2", "steel", 0.6, 0.31)      # the tug's house
creamd = mat("#CFC4A8", "steel", 0.65, 0.32)    # its shadowed panels, a repainted door
yellow = mat("#E5B23A", "steel", 0.6, 0.33)     # crane yellow: pipework, slew rings, the hose crane
redv = mat("#C2443A", "plastic", 0.6)           # valve wheels, the fire point
redp = mat("#B5392E", "steel", 0.75, 0.32)      # Rustfang paint on the prize plate
oxide = mat("#A24B21", "metal", 0.85, 0.3)
scab = mat("#8A4526", "metal", 0.9, 0.2)        # rust where water runs
glass = mat("#34404A", "plain", 0.9)
galv = mat("#A3AAA6", "metal", 0.5, 0.6)
galv_dk = mat("#7E8682", "metal", 0.55, 0.6)
iron = mat("#4A4F57", "metal", 0.6, 0.7)
steel = mat("#6F7F76", "metal", 0.55, 0.6)
rubber = mat("#2E3033", "rubber", 0.95)
markw = mat("#E8E2D2", "plain", 0.7)            # draft marks, stencils
signg = mat("#2F6B4F", "steel", 0.6, 0.34)      # motorway green (the rudder blade)
rope = mat("#C9A46B", "cloth", 0.9)
canvas = mat("#C8B99A", "cloth", 0.9)
blanket = mat("#5A7FA0", "cloth", 0.9)
honey = mat("#C99A5B", "wood", 0.8)
copper = mat("#D08A4A", "metal", 0.5, 0.8)
verd = mat("#6FA3A0", "metal", 0.6, 0.81)
cells = mat("#27425C", "plain", 0.3, 0.4)
lens = mat("#E6E0CC", "plain", 0.3)
leaf = mat("#5E7D3A", "plain", 0.9)
pool = mat("#5A9FBF", "plastic", 0.6)
cone = mat("#D9733A", "plastic", 0.6)
buoy = mat("#C2443A", "plastic", 0.6)
bleach = mat("#EDE6D6", "plastic", 0.6)
glow = m.glow                                   # amber emissive: joins the game's glow mesh and shines at night

P = []          # the boat as found
N = {}          # named nodes


def node(name):
    return N.setdefault(name, [])


def side_x(s, out=0.0):
    return s * (HB + out)


# ================================================================== THE HULL: a bunker barge
outline = [(STERN_K, KY), (BOW_K, KY), (L2, BOW_Y), (L2, DK), (-L2, DK), (-L2, STERN_Y)]
for s in (1, -1):
    P.append(panel("side", black, outline, lambda z, y, s=s: (s * HB, y, z), 0.04))
    # the boot top (red), and weed below it where she sits
    P.append(panel("boot", boot, [(-L2 + 0.02, -0.06), (5.15, -0.06), (5.45, 0.16), (-L2 + 0.02, 0.16)], lambda z, y, s=s: (s * (HB + 0.022), y, z), 0.01))
    P.append(panel("weed", algae, [(-5.87, -0.22), (4.93, -0.22), (5.15, -0.06), (-L2 + 0.02, -0.06)], lambda z, y, s=s: (s * (HB + 0.02), y, z), 0.01))
    # the rubbing band: half-round steel along the sheer, and the deck-edge angle above it
    P.append(box("rub_band", galv_dk, (s * (HB + 0.04), 1.02, 0.0), (0.08, 0.11, 2 * L2 - 0.5)))
    P.append(box("deck_edge", black, (s * (HB - 0.03), DECK + 0.06, 0.0), (0.06, 0.12, 2 * L2)))
    # welded plate seams, a little proud, every 1.5 m
    for z in (-4.5, -3.0, -1.5, 0.0, 1.5, 3.0):
        P.append(box("seam", iron, (s * (HB + 0.021), 0.6, z), (0.012, 1.3, 0.025)))
    # scuppers at the deck edge, and the rust run down from them: the only rust on her sides
    for z in (-3.3, -0.6, 2.2, 4.4):
        P.append(box("scupper", rubber, (s * (HB + 0.022), DK - 0.08, z), (0.01, 0.08, 0.18)))
        ln = 0.5 + rnd.random() * 0.45
        P.append(box("scupper_rust", scab, (s * (HB + 0.023), DK - 0.12 - ln / 2, z + rnd.uniform(-0.03, 0.03)), (0.008, ln, 0.07 + rnd.random() * 0.04)))
    # draft marks at bow and stern: ticks and two numerals' worth of bars
    for z in (BOW_K - 0.2, STERN_K + 0.4):
        for k, y in enumerate((0.3, 0.55, 0.8)):
            P.append(box("draft_mark", markw, (s * (HB + 0.023), y, z), (0.008, 0.05, 0.16 if k % 2 else 0.09)))
    # the company's name, painted out and still legible as blocks under the black: HARBOUR FUEL
    for k in range(7):
        w = 0.16 if k != 3 else 0.08
        P.append(box("ghost_letter", galv_dk, (s * (HB + 0.021), 0.62, -3.1 + k * 0.24), (0.006, 0.28, w)))
# repairs you can read: a side plate replaced in red primer and welded in (starboard), a riveted patch over a
# holed plate (port quarter), and the dent a quay gave her bow plate
P.append(panel("new_plate", boot, [(-1.45, 0.22), (0.05, 0.22), (0.05, 0.98), (-1.45, 0.98)], lambda z, y: (-(HB + 0.024), y, z), 0.012))
for z0, z1, y0, y1 in ((-1.45, 0.05, 0.22, 0.22), (-1.45, 0.05, 0.98, 0.98), (-1.45, -1.45, 0.22, 0.98), (0.05, 0.05, 0.22, 0.98)):
    P.append(rod("new_plate_weld", iron, (-(HB + 0.03), y0, z0), (-(HB + 0.03), y1, z1), 0.012, 4))
P.append(panel("patch", galv_dk, [(-4.6, 0.35), (-3.85, 0.3), (-3.8, 0.82), (-4.55, 0.86)], lambda z, y: (HB + 0.026, y, z), 0.012))
P += bolts("patch_rivets", iron, [(HB + 0.034, y, z) for z, y in ((-4.52, 0.42), (-3.9, 0.38), (-3.86, 0.76), (-4.48, 0.8), (-4.2, 0.36), (-4.18, 0.82))], 0.035, (1, 0, 0))
P.append(box("dent_shadow", iron, (HB + 0.022, 0.9, 4.75), (0.006, 0.18, 0.5)))
# bottom, bow rake and headlog, stern rake and transom
P.append(box("bottom", black, (0, KY + 0.02, (STERN_K + BOW_K) / 2), (HB * 2, 0.04, BOW_K - STERN_K)))
P.append(sheet("bow_rake", black, lambda u, v: (HB * (2 * v - 1), KY + (BOW_Y - KY) * u, BOW_K + (L2 - BOW_K) * u), 1, 1, 0.04))
P.append(box("headlog", black, (0, (BOW_Y + DK) / 2, L2 - 0.02), (HB * 2, DK - BOW_Y, 0.04)))
P.append(sheet("stern_rake", black, lambda u, v: (HB * (2 * v - 1), KY + (STERN_Y - KY) * u, STERN_K + (-L2 - STERN_K) * u), 1, 1, 0.04))
P.append(box("transom", black, (0, (STERN_Y + DK) / 2, -L2 + 0.02), (HB * 2, DK - STERN_Y, 0.04)))
P.append(box("transom_boot", boot, (0, 0.05, -L2 - 0.005), (HB * 2 - 0.05, 0.22, 0.01)))
for x in (-1.2, 0.0, 1.2):    # the transom's own rust runs, under the rudder head and the bitts
    P.append(box("transom_rust", scab, (x + 0.1, 0.75, -L2 - 0.006), (0.06, 0.55, 0.006)))
# the deck: red-oxide plate, a worn walkway round the house, and the hatch to the pump room
P.append(box("deck", deckc, (0, DK + 0.015, 0), (HB * 2 - 0.02, 0.03, 2 * L2 - 0.02)))
for s in (1, -1):
    P.append(box("walkway", deckd, (s * 1.58, DECK + 0.002, -2.9), (0.42, 0.006, 2.4)))
P.append(box("pump_hatch", steel, (0.0, DECK + 0.06, -1.55), (0.9, 0.12, 0.5)))
P += bolts("hatch_dogs", iron, [(x, DECK + 0.13, z) for x in (-0.4, 0.4) for z in (-1.75, -1.35)], 0.05, (0, 1, 0))

# ------------------------------------------------------------------ bitts, fairleads, the stern rail
def bitts(name, x, z, ry=0.0, parts=None):
    q = parts if parts is not None else P
    q.append(box(name + "_base", iron, (x, DECK + 0.02, z), (0.32, 0.04, 0.7), ry=ry))
    for d in (-0.2, 0.2):
        dx, dz = math.sin(ry) * d, math.cos(ry) * d
        q.append(cyl(name, black, (x + dx, DECK + 0.2, z + dz), 0.09, 0.36, 6))
        q.append(cyl(name + "_cap", black, (x + dx, DECK + 0.39, z + dz), 0.12, 0.03, 6))


for s in (1, -1):
    bitts("stern_bitts", s * 1.35, -5.5)
    bitts("bow_bitts", s * 1.3, 5.25)
    for z in (-5.85, 5.65):
        P.append(box("fairlead", iron, (s * (HB - 0.08), DECK + 0.12, z), (0.12, 0.2, 0.3)))
# the stern rail: galvanised pipe stanchions round the transom and the quarters
RAIL_Y = DECK + 0.92
rail_pts = [(1.72, -4.6), (1.72, -5.86), (-1.72, -5.86), (-1.72, -4.6)]
P.append(tube("stern_rail", galv, [(x, RAIL_Y, z) for x, z in fillet(rail_pts, 0.25, 2)], 0.028, 5))
P.append(tube("stern_rail_mid", galv, [(x, DECK + 0.5, z) for x, z in fillet(rail_pts, 0.25, 2)], 0.018, 4))
for x, z in [(1.72, -4.6), (1.72, -5.3), (1.3, -5.86), (0.45, -5.86), (-0.45, -5.86), (-1.3, -5.86), (-1.72, -5.3), (-1.72, -4.6)]:
    P.append(rod("stanchion", galv, (x, DECK, z), (x, RAIL_Y, z), 0.022, 5))
    P.append(cyl("stanchion_foot", iron, (x, DECK + 0.02, z), 0.05, 0.04, 5))

# ================================================================== THE CARGO DECK: domes, pipework, manifold, hose
DOMES = [(1.15, 0.05), (-1.15, 0.05), (1.15, 2.05), (-1.15, 2.05), (1.12, 4.35), (-1.12, 4.35)]
for x, z in DOMES:
    P.append(cyl("dome", cream, (x, DECK + 0.14, z), 0.36, 0.28, 9))
    P.append(cyl("dome_lid", galv, (x, DECK + 0.31, z), 0.25, 0.06, 9))
    P.append(cyl("dome_hinge", iron, (x + 0.27 * (1 if x > 0 else -1), DECK + 0.3, z), 0.03, 0.12, 5, "z"))
    # the tank vent: a gooseneck with its flame screen
    vx = x + (0.38 if x > 0 else -0.38)
    P.append(tube("vent", galv, [(vx, DECK, z - 0.28), (vx, DECK + 0.55, z - 0.28), (vx, DECK + 0.7, z - 0.18), (vx, DECK + 0.55, z - 0.08)], 0.035, 5))
# two yellow pipelines from the manifold forward to the domes, on stands, with a tee to each dome
for s in (1, -1):
    px = s * 0.7
    P.append(rod("pipeline", yellow, (px, DECK + 0.22, -0.95), (px, DECK + 0.22, 4.35), 0.055, 7))
    for z in (-0.5, 0.9, 1.6, 2.9, 3.7):
        P.append(box("pipe_stand", iron, (px, DECK + 0.08, z), (0.18, 0.16, 0.05)))
    for x, z in DOMES:
        if (x > 0) == (s > 0):
            P.append(rod("tee", yellow, (px, DECK + 0.22, z), (x - s * 0.35, DECK + 0.22, z), 0.04, 6))
            P.append(cyl("tee_flange", yellow, (x - s * 0.37, DECK + 0.22, z), 0.07, 0.03, 8, "x"))
# the manifold across the deck, with a riser from each line, a valve wheel at each, flanged and blanked ends
MZ = -0.95
P.append(rod("manifold", yellow, (1.62, DECK + 0.62, MZ), (-1.62, DECK + 0.62, MZ), 0.075, 8))
for x in (-0.7, 0.7):
    P.append(rod("riser", yellow, (x, DECK + 0.22, MZ), (x, DECK + 0.62, MZ), 0.06, 8))
for k, x in enumerate((-1.3, -0.3, 0.3, 1.3)):
    P.append(rod("valve_stem", galv, (x, DECK + 0.62, MZ), (x, DECK + 0.98, MZ), 0.018, 5))
    P.append(ring("valve_wheel", redv if k % 2 else yellow, (x, DECK + 0.98, MZ), 0.15, 0.022, (0, 1, 0), 8, 3))
    P.append(cyl("valve_body", yellow, (x, DECK + 0.62, MZ), 0.1, 0.18, 8, "x"))
for s in (1, -1):
    P.append(cyl("manifold_flange", yellow, (s * 1.66, DECK + 0.62, MZ), 0.13, 0.05, 10, "x"))
    P.append(cyl("manifold_blank", iron, (s * 1.7, DECK + 0.62, MZ), 0.13, 0.03, 10, "x"))
    P.append(box("drip_tray", iron, (s * 1.55, DECK + 0.04, MZ), (0.5, 0.08, 0.6)))
    P.append(rod("manifold_leg", iron, (s * 1.45, DECK, MZ), (s * 1.45, DECK + 0.58, MZ), 0.03, 6))
# NO SMOKING: a white plate with a red ring and bar, on a post by the manifold
P.append(rod("sign_post", galv, (0.0, DECK, MZ + 0.25), (0.0, DECK + 1.25, MZ + 0.25), 0.025, 6))
P.append(box("nosmoke_plate", bleach, (0.0, DECK + 1.12, MZ + 0.28), (0.36, 0.36, 0.015)))
P.append(ring("nosmoke_ring", redv, (0.0, DECK + 1.12, MZ + 0.29), 0.13, 0.018, (0, 0, 1), 14, 3))
P.append(box("nosmoke_bar", redv, (0.0, DECK + 1.12, MZ + 0.292), (0.25, 0.03, 0.006), rz=0.78))
# the hose reel (port, aft of the manifold), its hose run out to the manifold's port end
RLZ = -1.42
P.append(cyl("hose_reel", orange, (1.12, DECK + 0.45, RLZ), 0.37, 0.05, 14, "x"))
P.append(cyl("hose_reel_b", orange, (0.62, DECK + 0.45, RLZ), 0.37, 0.05, 14, "x"))
P.append(cyl("hose_wound", rubber, (0.87, DECK + 0.45, RLZ), 0.3, 0.46, 14, "x"))
for x in (0.6, 1.14):
    P.append(rod("reel_frame", iron, (x, DECK, RLZ - 0.33), (x, DECK + 0.45, RLZ), 0.03, 5))
    P.append(rod("reel_frame", iron, (x, DECK, RLZ + 0.33), (x, DECK + 0.45, RLZ), 0.03, 5))
P.append(tube("hose", rubber, [(0.87, DECK + 0.16, RLZ + 0.12), (1.15, DECK + 0.05, -1.22), (1.42, DECK + 0.08, -1.08), (1.56, DECK + 0.42, MZ - 0.06), (1.66, DECK + 0.6, MZ - 0.02)], 0.055, 7))

# ================================================================== THE MASTS: two motorway sign columns on slew rings
def column(z, r, top, extra_top=None):
    q = []
    # the crane's slew ring: a yellow pedestal, the bearing's bolt circle, the column's base flange on it
    q.append(cyl("slew_pedestal", yellow, (0, DECK + 0.16, z), 0.58, 0.32, 12))
    q.append(cyl("slew_bearing", iron, (0, DECK + 0.34, z), 0.52, 0.05, 12))
    q.append(cyl("slew_race", yellow, (0, DECK + 0.4, z), 0.48, 0.07, 12))
    q += bolts("slew_bolts", iron, [(0.44 * math.cos(a), DECK + 0.44, z + 0.44 * math.sin(a)) for a in [k * math.pi / 4 for k in range(8)]], 0.05, (0, 1, 0))
    q.append(cyl("column_flange", galv_dk, (0, DECK + 0.47, z), r + 0.12, 0.04, 10))
    q.append(cyl("column", galv, (0, (DECK + 0.47 + top) / 2, z), r, top - DECK - 0.47, 10))
    q.append(cyl("column_cap", galv_dk, (0, top + 0.02, z), r + 0.02, 0.04, 10))
    # the base: gusset plates welded round the flange, the column's own access hatch and its asset tag
    for a in (0.4, 2.0, 3.6, 5.2):
        q.append(box("gusset", galv_dk, (math.cos(a) * (r + 0.05), DECK + 0.62, z + math.sin(a) * (r + 0.05)), (0.02, 0.3, 0.12), ry=-a))
    q.append(box("access_hatch", galv_dk, (r + 0.005, DECK + 1.2, z), (0.012, 0.36, 0.16)))
    q.append(box("asset_tag", yellow, (-r - 0.005, DECK + 2.1, z), (0.01, 0.1, 0.18)))
    # a little weathering where the rain runs down the column onto the bearing
    q.append(box("column_stain", steel, (r * 0.6, DECK + 0.95, z + r * 0.8), (0.01, 0.85, 0.06), ry=-0.9))
    if extra_top:
        q.append(cyl("finial", galv_dk, (0, (top + extra_top) / 2, z), 0.045, extra_top - top, 6))
        q.append(sphere("finial_ball", galv, (0, extra_top, z), 0.06, 8, 5))
    return q


P += column(MAIN_Z, MAIN_R, MAIN_TOP, FINIAL)
P += column(FORE_Z, FORE_R, FORE_TOP)

# ================================================================== THE HOUSE: a harbour tug's, landed on her stern deck
# the grillage it stands on: I-beams round the edge, bolted down through plates, gussets at the corners
GY = DECK + 0.12
for s in (1, -1):
    P.append(box("grillage", black, (s * (HX1 - 0.04), DECK + 0.06, (HZ0 + HZ1) / 2), (0.14, 0.12, HZ1 - HZ0 + 0.1)))
    P += bolts("grillage_bolts", iron, [(s * (HX1 + 0.04), DECK + 0.08, z) for z in (-3.75, -3.35, -2.95, -2.55, -2.15)], 0.05, (s, 0, 0))
    for z in (HZ0 + 0.1, HZ1 - 0.1):
        P.append(panel("grillage_gusset", black, [(0, 0), (0.3, 0), (0, 0.3)], lambda u, v, s=s, z=z: (s * (HX1 + 0.05 + u), DECK + v, z), 0.02))
for z in (HZ0, HZ1):
    P.append(box("grillage", black, (0, DECK + 0.06, z), (HX1 * 2, 0.12, 0.14)))
# the deckhouse: cream, the orange band, portholes, a door, lifebuoys, grab rails
P.append(box("deckhouse", cream, (0, (GY + HY1) / 2, (HZ0 + HZ1) / 2), (HX1 * 2, HY1 - GY, HZ1 - HZ0)))
P.append(box("house_band", orange, (0, HY1 - 0.18, (HZ0 + HZ1) / 2), (HX1 * 2 + 0.03, 0.2, HZ1 - HZ0 + 0.03)))
P.append(box("house_roof", creamd, (0, HY1 + 0.03, (HZ0 + HZ1) / 2), (HX1 * 2 + 0.08, 0.06, HZ1 - HZ0 + 0.08)))
P.append(box("house_weld", iron, (0, GY + 0.02, (HZ0 + HZ1) / 2), (HX1 * 2 + 0.02, 0.03, HZ1 - HZ0 + 0.02)))
for s in (1, -1):
    for z in (-3.5, -2.95):
        P.append(ring("porthole", galv, (s * (HX1 + 0.01), 2.25, z), 0.14, 0.025, (1, 0, 0), 10, 3))
        P.append(cyl("porthole_glass", glass, (s * (HX1 + 0.005), 2.25, z), 0.13, 0.01, 10, "x"))
    # lifebuoys on the house sides, orange with four white bands, in their brackets
    for k in range(4):
        P.append(ring("lifebuoy", orange if k % 2 else bleach, (s * (HX1 + 0.08), 1.85, -2.3), 0.24, 0.065, (1, 0, 0), 4, 5, k * 90, k * 90 + 90))
    P.append(box("buoy_bracket", galv, (s * (HX1 + 0.04), 2.1, -2.3), (0.06, 0.04, 0.12)))
    # grab rail round the house top
    P.append(rod("grab_rail", galv, (s * (HX1 + 0.05), HY1 - 0.4, HZ0 + 0.15), (s * (HX1 + 0.05), HY1 - 0.4, HZ1 - 0.15), 0.02, 5))
# the aft wall: a watertight door (port), two portholes, the tug's name board long painted over
P.append(box("door", creamd, (-0.62, GY + 0.6, HZ0 - 0.015), (0.6, 1.1, 0.03)))
P.append(box("door_frame", iron, (-0.62, GY + 0.6, HZ0 - 0.008), (0.7, 1.18, 0.012)))
P += bolts("door_dogs", iron, [(-0.62 + dx, GY + y, HZ0 - 0.04) for dx, y in ((-0.25, 0.25), (-0.25, 0.95), (0.25, 0.25), (0.25, 0.95))], 0.05, (0, 0, -1))
for x in (0.4,):
    P.append(ring("porthole", galv, (x, 2.25, HZ0 - 0.01), 0.13, 0.025, (0, 0, 1), 10, 3))
    P.append(cyl("porthole_glass", glass, (x, 2.25, HZ0 - 0.005), 0.12, 0.01, 10, "z"))
# a ladder up the port quarter to the house top
for x in (HX1 - 0.12, HX1 - 0.48):
    P.append(rod("ladder_rail", galv, (x, DECK, HZ0 - 0.1), (x, HY1 + 0.5, HZ0 - 0.05), 0.02, 5))
for k in range(6):
    y = DECK + 0.3 + k * 0.27
    P.append(rod("ladder_rung", galv, (HX1 - 0.12, y, HZ0 - 0.09), (HX1 - 0.48, y, HZ0 - 0.09), 0.014, 4))
# rails round the house top
roof_rail = [(HX1, HZ0 + 0.05), (HX1, HZ1 - 0.05), (-HX1, HZ1 - 0.05), (-HX1, HZ0 + 0.05)]
P.append(tube("roof_rail", galv, [(x, HY1 + 0.5, z) for x, z in fillet(roof_rail, 0.12, 1)], 0.02, 4))
for x, z in roof_rail + [(0.0, HZ1 - 0.05), (HX1, -2.9), (-HX1, -2.9)]:
    P.append(rod("roof_stanchion", galv, (x, HY1 + 0.06, z), (x, HY1 + 0.5, z), 0.016, 4))

# the wheelhouse: raked front windows all round, an aft-facing pair, the roof with its brow, the searchlight
WY0 = HY1 + 0.06
P.append(box("wh_lower", cream, (0, WY0 + 0.4, (WZ0 + WZ1) / 2), (WX * 2, 0.8, WZ1 - WZ0)))
P.append(box("wh_post_band", orange, (0, WY0 + 0.78, (WZ0 + WZ1) / 2), (WX * 2 + 0.02, 0.06, WZ1 - WZ0 + 0.02)))
GLZ0, GLZ1 = WY0 + 0.82, WY1 - 0.1
P.append(slab("wh_front_glass", glass, [(WX, GLZ0, WZ1), (-WX, GLZ0, WZ1), (-WX + 0.04, GLZ1, WZ1 + 0.18), (WX - 0.04, GLZ1, WZ1 + 0.18)], 0.02))
for s in (1, -1):
    P.append(slab("wh_side_glass", glass, [(s * WX, GLZ0, WZ0 + 0.08), (s * WX, GLZ0, WZ1), (s * (WX - 0.04), GLZ1, WZ1 + 0.18), (s * (WX - 0.04), GLZ1, WZ0 + 0.08)], 0.02))
    for z in (WZ0 + 0.04, -2.8, WZ1):
        P.append(rod("wh_post", cream, (s * WX, GLZ0, z), (s * (WX - 0.04), GLZ1, z + (0.18 if z == WZ1 else 0.0)), 0.035, 5))
# the starboard side's aft pane, long broken, plated over with a riveted blue parking sign
P.append(slab("wh_sign_plate", pool, [(-WX - 0.012, GLZ0 + 0.03, WZ0 + 0.12), (-WX - 0.012, GLZ0 + 0.03, -2.85), (-WX + 0.028, GLZ1 - 0.03, -2.85), (-WX + 0.028, GLZ1 - 0.03, WZ0 + 0.12)], 0.012))
P.append(slab("wh_sign_p", bleach, [(-WX - 0.026, GLZ0 + 0.12, -3.17), (-WX - 0.026, GLZ0 + 0.12, -3.02), (-WX + 0.014, GLZ1 - 0.12, -3.02), (-WX + 0.014, GLZ1 - 0.12, -3.17)], 0.006))
P += bolts("wh_sign_rivets", iron, [(-WX - 0.03, y, z) for y in (GLZ0 + 0.06, GLZ1 - 0.06) for z in (WZ0 + 0.16, -2.9)], 0.03, (-1, 0, 0))
# rust tears under the house's portholes, and soot round the foot of the stack
for s in (1, -1):
    for z in (-3.5, -2.95):
        P.append(box("porthole_tear", scab, (s * (HX1 + 0.006), 1.93, z + 0.03), (0.006, 0.34, 0.035)))
P.append(cyl("stack_soot_foot", iron, (-1.1, HY1 + 0.065, -3.65), 0.33, 0.006, 10))
P.append(slab("wh_aft_glass", glass, [(-WX + 0.08, GLZ0, WZ0 - 0.005), (WX - 0.08, GLZ0, WZ0 - 0.005), (WX - 0.08, GLZ1, WZ0 - 0.005), (-WX + 0.08, GLZ1, WZ0 - 0.005)], 0.01))
P.append(rod("wh_aft_mullion", cream, (0, GLZ0, WZ0 - 0.01), (0, GLZ1, WZ0 - 0.01), 0.04, 5))
for x in (-0.55, 0.55):
    P.append(rod("wh_front_mullion", cream, (x, GLZ0, WZ1 + 0.005), (x * 0.97, GLZ1, WZ1 + 0.185), 0.03, 5))
P.append(box("wh_roof", cream, (0, WY1 + 0.04, (WZ0 + WZ1) / 2 + 0.08), (WX * 2 + 0.16, 0.08, WZ1 - WZ0 + 0.36)))
P.append(box("wh_brow", orange, (0, WY1 - 0.01, WZ1 + 0.24), (WX * 2 + 0.16, 0.06, 0.16)))
P.append(cyl("searchlight", galv_dk, (0.72, WY1 + 0.26, WZ1 - 0.05), 0.13, 0.28, 10, "z"))
P.append(cyl("searchlight_lens", lens, (0.72, WY1 + 0.26, WZ1 + 0.1), 0.11, 0.02, 10, "z"))
P.append(rod("searchlight_post", galv, (0.72, WY1 + 0.08, WZ1 - 0.05), (0.72, WY1 + 0.14, WZ1 - 0.05), 0.04, 6))
# the tug's mast, with its towing lights (two white, stacked), side lights on a yard, and the horn
P.append(rod("tug_mast", galv, (0, WY1 + 0.08, MAST_Z), (0, MAST_TOP, MAST_Z), 0.05, 8))
for s in (1, -1):
    P.append(rod("mast_leg", galv, (s * 0.5, WY1 + 0.08, MAST_Z - 0.35), (0, WY1 + 1.2, MAST_Z), 0.03, 5))
P.append(rod("mast_yard", galv, (-0.6, 5.45, MAST_Z), (0.6, 5.45, MAST_Z), 0.025, 5))
for y in (5.75, 6.05):
    P.append(cyl("towing_light", iron, (0, y, MAST_Z + 0.06), 0.06, 0.12, 6))
    P.append(box("towing_lens", glow, (0, y, MAST_Z + 0.12), (0.07, 0.07, 0.02)))
P.append(box("sidelight_red", buoy, (0.6, 5.5, MAST_Z), (0.06, 0.09, 0.1)))
P.append(box("sidelight_grn", leaf, (-0.6, 5.5, MAST_Z), (0.06, 0.09, 0.1)))
P.append(lathe("horn", galv, (0.25, 5.1, MAST_Z), (0, 0, 1), [(0, 0.03), (0.2, 0.05), (0.32, 0.11)], 8))
# the stack: black, the orange band and the tug company's ring, raked aft, sooted at the top
SX, SZ = -1.1, -3.65
P.append(lathe("stack", black, (SX, HY1 + 0.06, SZ), (0, 1, -0.12), [(0, 0.22), (1.9, 0.2), (2.35, 0.2)], 10))
P.append(lathe("stack_band", orange, (SX, HY1 + 1.2, SZ - 0.14), (0, 1, -0.12), [(0, 0.212), (0.32, 0.205)], 10))
P.append(ring("stack_mark", bleach, (SX, HY1 + 1.36, SZ - 0.16 - 0.205), 0.09, 0.018, (0, 0.12, -1), 10, 3))
P.append(lathe("stack_soot", rubber, (SX, HY1 + 2.05, SZ - 0.25), (0, 1, -0.12), [(0, 0.203), (0.36, 0.203), (0.38, 0.0)], 10))

# ================================================================== THE HELM: the tug's aft control station, on deck
CZ0, CZ1 = -4.25, -3.95           # the console: aft face, front face
P.append(box("helm_grating", iron, (0, DECK + 0.02, -4.95), (1.1, 0.04, 0.95)))
for k in range(5):
    P.append(box("grating_bar", steel, (-0.4 + k * 0.2, DECK + 0.045, -4.95), (0.03, 0.01, 0.9)))
P.append(box("console_plinth", iron, (0, DECK + 0.04, (CZ0 + CZ1) / 2), (1.1, 0.08, 0.5)))
P += bolts("console_bolts", iron, [(x, DECK + 0.09, z) for x in (-0.5, 0.5) for z in (CZ0 - 0.02, CZ1 + 0.02)], 0.05, (0, 1, 0))
P.append(box("console", cream, (0, DECK + 0.72, (CZ0 + CZ1) / 2), (0.96, 1.3, CZ1 - CZ0)))
P.append(box("console_band", orange, (0, DECK + 1.28, (CZ0 + CZ1) / 2), (0.98, 0.1, CZ1 - CZ0 + 0.02)))
P.append(slab("console_panel", iron, [(-0.48, DECK + 1.37, CZ0), (0.48, DECK + 1.37, CZ0), (0.48, DECK + 1.62, CZ1), (-0.48, DECK + 1.62, CZ1)], 0.03, (0, 1, -0.5)))
P.append(box("console_back", cream, (0, DECK + 1.5, CZ1 - 0.02), (0.96, 0.26, 0.04)))
# gauges (the tug's tachometers and rudder angle), warning lamps, twin throttles, the radio handset on its hook
for x in (-0.3, 0.0, 0.3):
    P.append(cyl("gauge", bleach, (x, DECK + 1.46, (CZ0 + CZ1) / 2 - 0.02), 0.075, 0.02, 10, "y"))
    P.append(ring("gauge_rim", galv, (x, DECK + 1.475, (CZ0 + CZ1) / 2 - 0.02), 0.08, 0.012, (0, 1, 0.5), 10, 3))
for x, mtl in ((-0.4, glow), (-0.34, buoy), (0.4, leaf)):
    P.append(box("warn_lamp", mtl, (x, DECK + 1.42, CZ0 + 0.06), (0.04, 0.03, 0.04)))
for x in (0.36, 0.44):
    P.append(rod("throttle", galv, (x, DECK + 1.5, CZ1 - 0.12), (x, DECK + 1.72, CZ1 - 0.2), 0.014, 5))
    P.append(sphere("throttle_knob", buoy, (x, DECK + 1.74, CZ1 - 0.21), 0.035, 6, 4))
P.append(box("radio", rubber, (-0.42, DECK + 1.1, CZ0 - 0.04), (0.08, 0.18, 0.06)))
P.append(tube("radio_cord", rubber, [(-0.42, DECK + 1.0, CZ0 - 0.04), (-0.38, DECK + 0.85, CZ0 - 0.08), (-0.3, DECK + 0.95, CZ0 - 0.02)], 0.01, 4))
# the wheel's shaft out of the console's aft face to the hub, in a bearing housing
P.append(rod("wheel_shaft_housing", cream, (0, HUB[1], CZ0 + 0.02), (0, HUB[1], CZ0 - 0.12), 0.07, 10))
P.append(rod("wheel_shaft", galv, (0, HUB[1], CZ0 - 0.12), (0, HUB[1], HUB[2] + 0.05), 0.03, 8))
# conduits from the console into the house, and the steering cable aft in a channel to the rudder quadrant
for x in (-0.3, 0.3):
    P.append(tube("conduit", galv_dk, [(x, DECK + 0.6, CZ1), (x, DECK + 0.6, HZ0 - 0.02)], 0.025, 5))
P.append(box("cable_channel", iron, (0, DECK + 0.03, -5.45), (0.16, 0.06, 1.3)))
P.append(cyl("quadrant_post", iron, (0, DECK + 0.08, -5.9), 0.1, 0.16, 8))
P.append(panel("quadrant", iron, [(0, 0)] + [(0.45 * math.sin(math.radians(a)), 0.45 * math.cos(math.radians(a))) for a in range(-40, 41, 20)], lambda u, v: (u, DECK + 0.17, -5.9 + v), 0.03))
P.append(cyl("rudder_head", iron, (0, 1.36, RUDDER_PIVOT[2]), 0.09, 0.22, 8))
P.append(rod("tiller_link", iron, (0, DECK + 0.18, -5.9), (0, 1.42, RUDDER_PIVOT[2]), 0.03, 5))

W = node("barge_wheel")            # the tug's wheel: black rim, six safety-yellow spokes, the hub, a spinner knob
W.append(ring("wheel_rim", rubber, HUB, WHEEL_R, 0.032, (0, 0, 1), 20, 5))
W.append(cyl("wheel_hub", yellow, HUB, 0.075, 0.09, 10, "z"))
W.append(cyl("wheel_cap", iron, (HUB[0], HUB[1], HUB[2] - 0.05), 0.05, 0.02, 8, "z"))
for k in range(6):
    a = math.radians(90 + k * 60)
    W.append(rod("wheel_spoke", yellow, (HUB[0] + 0.07 * math.cos(a), HUB[1] + 0.07 * math.sin(a), HUB[2]), (HUB[0] + (WHEEL_R - 0.02) * math.cos(a), HUB[1] + (WHEEL_R - 0.02) * math.sin(a), HUB[2]), 0.016, 5))
ka = math.radians(-30)             # the spinner knob, at four o'clock from the captain's side
W.append(rod("spinner_pin", galv, (HUB[0] + WHEEL_R * math.cos(ka), HUB[1] + WHEEL_R * math.sin(ka), HUB[2]), (HUB[0] + WHEEL_R * math.cos(ka), HUB[1] + WHEEL_R * math.sin(ka), HUB[2] - 0.08), 0.012, 5))
W.append(cyl("spinner_knob", buoy, (HUB[0] + WHEEL_R * math.cos(ka), HUB[1] + WHEEL_R * math.sin(ka), HUB[2] - 0.11), 0.03, 0.08, 8, "z"))
W.append(box("wheel_tape", bleach, (HUB[0], HUB[1] + WHEEL_R, HUB[2]), (0.06, 0.075, 0.075)))   # amidships, at twelve

# ================================================================== THE RUDDER: a piece of motorway sign on a pipe stock
R = node("barge_rudder")
RZ = RUDDER_PIVOT[2]
R.append(rod("rudder_stock", galv_dk, (0, -0.55, RZ), (0, 1.24, RZ), 0.05, 8))
R.append(panel("rudder_blade", markw, [(0.0, -0.6), (-0.95, -0.6), (-0.95, 0.55), (0.0, 0.65)], lambda u, v: (0.0, v, RZ + u), 0.03))
R.append(panel("rudder_face", signg, [(-0.05, -0.53), (-0.88, -0.53), (-0.88, 0.48), (-0.05, 0.57)], lambda u, v: (0.025, v, RZ + u), 0.01))
R.append(panel("rudder_face", signg, [(-0.05, -0.53), (-0.88, -0.53), (-0.88, 0.48), (-0.05, 0.57)], lambda u, v: (-0.025, v, RZ + u), 0.01))
for y in (-0.35, 0.3):
    R.append(box("rudder_strap", galv_dk, (0, y, RZ - 0.05), (0.08, 0.06, 0.12)))
for y in (0.1, 0.85):
    R.append(box("gudgeon", iron, (0, y, RZ + 0.1), (0.12, 0.08, 0.22)))

# ================================================================== FENDERS AND THE BOW
TYRES = (-5.0, -3.0, -1.0, 1.0, 3.0)
for s in (1, -1):
    for z in TYRES:
        P.append(ring("tyre", rubber, (s * (HB + 0.17), 0.72, z), 0.32, 0.13, (1, 0, 0), 8, 4))
        P.append(rod("tyre_chain", galv_dk, (s * (HB + 0.12), 1.0, z), (s * (HB - 0.12), DECK + 0.08, z), 0.016, 4))
        P.append(box("tyre_eye", iron, (s * (HB - 0.12), DECK + 0.05, z), (0.08, 0.06, 0.08)))
for x in (-1.1, 0.0, 1.1):
    P.append(ring("bow_tyre", rubber, (x, 0.95, L2 + 0.16), 0.34, 0.14, (0, 0, 1), 8, 4))
    P.append(rod("bow_tyre_chain", galv_dk, (x, 1.22, L2 + 0.12), (x, DECK + 0.08, L2 - 0.1), 0.016, 4))
# the prize plate: Rustfang hull plate, cut and welded in as the bow bulwark, still in its red, raider marks and all
BUL = 0.8
def jag(z0, z1, top, n, seed):
    rr = random.Random(seed)
    pts = [(z0, 0.0), (z1, 0.0)]
    for k in range(n, -1, -1):
        pts.append((z0 + (z1 - z0) * k / n, top - (rr.random() * 0.18 if 0 < k < n else 0.0)))
    return pts
for s in (1, -1):
    for k, (z0, z1) in enumerate(((4.65, 5.25), (5.2, 5.98))):
        P.append(panel("prize_plate", redp if (k + (s > 0)) % 2 else oxide, jag(z0, z1, BUL - k * 0.05, 4, 11 * k + (s > 0)), lambda z, v, s=s: (s * (HB - 0.03), DECK + v, z), 0.03))
    P.append(box("bulwark_weld", iron, (s * (HB - 0.03), DECK + 0.02, 5.3), (0.05, 0.04, 1.4)))
    for z in (4.8, 5.4):
        P.append(panel("bulwark_stay", black, [(0, 0), (0.28, 0), (0, 0.55)], lambda u, v, s=s, z=z: (s * (HB - 0.06 - u), DECK + v, z), 0.02))
P.append(panel("prize_plate_bow", redp, jag(-1.6, 1.6, BUL + 0.06, 8, 7), lambda u, v: (u, DECK + v, L2 - 0.03), 0.03))
# the marks on it: a white tally the raiders kept, and a black fang
for k in range(5):
    P.append(box("tally", markw, (-0.95 + k * 0.07, DECK + 0.45, L2 + 0.012), (0.02, 0.22, 0.01), rz=0.0 if k < 4 else 1.1))
P.append(panel("fang", rubber, [(0.4, 0.62), (0.85, 0.62), (0.62, 0.22)], lambda u, v: (u, DECK + v, L2 + 0.012), 0.008))
# the anchor windlass on the foredeck, its chain to the hawse, and the rust round the hawse pipe
P.append(box("windlass_base", iron, (0, DECK + 0.05, 4.85), (0.9, 0.1, 0.55)))
P.append(cyl("windlass_drum", black, (0, DECK + 0.35, 4.85), 0.17, 0.5, 12, "x"))
for x in (-0.33, 0.33):
    P.append(cyl("windlass_cheek", black, (x, DECK + 0.35, 4.85), 0.24, 0.05, 12, "x"))
P.append(cyl("windlass_gypsy", galv_dk, (0.48, DECK + 0.35, 4.85), 0.14, 0.12, 8, "x"))
P.append(tube("anchor_chain", iron, [(0.48, DECK + 0.42, 4.95), (0.95, DECK + 0.1, 5.05), (HB - 0.1, DECK + 0.03, 5.1)], 0.035, 5))
P.append(cyl("hawse", iron, (HB + 0.02, 1.08, 5.1), 0.11, 0.08, 8, "x"))     # the hawse, port bow: the anchor hangs here
P.append(box("hawse_rust", scab, (HB + 0.026, 0.72, 5.12), (0.008, 0.6, 0.08)))

# ================================================================== REFIT STAGES
SW = node("stage_worked")          # Rigged: more tyres doubled up, a rope pudding fender across the stern, a spare chain
for s in (1, -1):
    for z in (-2.0, 4.4):
        SW.append(ring("tyre_more", rubber, (s * (HB + 0.15), 0.66, z), 0.28, 0.11, (1, 0, 0), 8, 4))
        SW.append(rod("tyre_more_chain", galv_dk, (s * (HB + 0.1), 0.92, z), (s * (HB - 0.1), DECK + 0.08, z), 0.014, 4))
for s in (1, -1):    # rope pudding fenders round both stern quarters (clear of the rudder and the outboard)
    SW.append(tube("pudding", rope, fillet([(s * 1.4, 0.62, -L2 - 0.12), (s * (HB + 0.12), 0.62, -L2 - 0.1), (s * (HB + 0.14), 0.62, -5.45)], 0.25, 3), 0.11, 8))
    SW.append(rod("pudding_lash", rope, (s * 1.5, 0.7, -L2 - 0.12), (s * 1.45, DECK + 0.05, -L2 + 0.05), 0.015, 4))
SF = node("stage_fitted")          # Fitted Out: a crash barrier bolted across the bow as a ram, work lamps on the house
SF.append(box("ram_beam", galv, (0, 0.85, L2 + 0.5), (3.2, 0.32, 0.08)))
for x in (-1.0, 0.0, 1.0):
    SF.append(box("ram_strut", iron, (x, 0.85, L2 + 0.28), (0.08, 0.1, 0.45)))
for k in range(6):
    SF.append(panel("ram_chevron", buoy if k % 2 else bleach, [(-0.25, -0.12), (0.0, -0.12), (0.25, 0.12), (0.0, 0.12)], lambda u, v, k=k: (-1.25 + k * 0.5 + u, 0.85 + v, L2 + 0.545), 0.005))
for s in (1, -1):
    SF.append(box("work_lamp", iron, (s * (HX1 + 0.05), HY1 + 0.25, HZ1 - 0.2), (0.14, 0.12, 0.1)))
    SF.append(box("work_lamp_lens", glow, (s * (HX1 + 0.05), HY1 + 0.25, HZ1 - 0.14), (0.11, 0.09, 0.01)))

# ================================================================== UPGRADES, each modelled in place
E = node("up_engine_outboard")     # a big outboard on a bolted transom bracket, off to port of the rudder
EX = 1.05
E.append(box("ob_bracket", galv_dk, (EX, 0.8, -L2 - 0.05), (0.5, 0.5, 0.1)))
E.append(box("ob_clamp", iron, (EX, 0.95, -L2 - 0.15), (0.3, 0.2, 0.14)))
E.append(box("ob_cowl", rubber, (EX, 1.28, -L2 - 0.32), (0.36, 0.46, 0.5), bevel=0.05))
E.append(box("ob_cowl_band", bleach, (EX, 1.17, -L2 - 0.32), (0.37, 0.06, 0.51)))
E.append(box("ob_leg", iron, (EX, 0.35, -L2 - 0.3), (0.1, 1.0, 0.16)))
E.append(cyl("ob_prop", galv, (EX, -0.18, -L2 - 0.3), 0.15, 0.04, 8, "z"))
E2 = node("up_engine_twin")        # the tug's own twin diesels below: two exhaust uptakes up the house, intake mushrooms
for x in (-0.95, 1.0):
    E2.append(rod("uptake", iron, (x, GY, HZ0 - 0.12), (x, HY1 + 1.5, HZ0 - 0.12), 0.07, 8))
    E2.append(cyl("muffler", black, (x, HY1 + 0.35, HZ0 - 0.12), 0.11, 0.55, 8))
    E2.append(cyl("uptake_cap", iron, (x, HY1 + 1.52, HZ0 - 0.12), 0.1, 0.05, 8))
    E2.append(box("uptake_clamp", galv, (x, HY1 - 0.3, HZ0 - 0.06), (0.18, 0.05, 0.12)))
for s in (1, -1):
    E2.append(lathe("intake", galv, (s * 1.55, DECK, -3.3), (0, 1, 0), [(0, 0.06), (0.55, 0.06), (0.56, 0.16), (0.68, 0.16), (0.72, 0.0)], 8))
    E2.append(box("engine_louvre", iron, (s * (HX1 + 0.01), GY + 0.4, -3.1), (0.02, 0.3, 0.5)))
CU = node("up_hull_copper")        # copper over the boot top and the bow rake's foot
for s in (1, -1):
    CU.append(panel("copper", copper, [(-5.85, -0.25), (4.9, -0.25), (5.4, 0.12), (-L2 + 0.02, 0.12)], lambda z, y, s=s: (s * (HB + 0.03), y, z), 0.01))
    for z in (-4.0, -1.0, 2.0):
        CU.append(box("copper_verd", verd, (s * (HB + 0.036), -0.05, z), (0.006, 0.12, 0.9)))
CU.append(sheet("copper_bow", copper, lambda u, v: (HB * (2 * v - 1), KY + (BOW_Y - KY) * 0.656 * u - 0.014, BOW_K + (L2 - BOW_K) * 0.656 * u + 0.01), 1, 1, 0.01))
A = node("up_hull_armor")          # riveted plate: a slotted visor over the wheelhouse front, porthole shutters, a stern apron
A.append(slab("visor", galv_dk, [(WX + 0.04, GLZ0 - 0.02, WZ1 + 0.03), (-WX - 0.04, GLZ0 - 0.02, WZ1 + 0.03), (-WX + 0.02, GLZ1 + 0.02, WZ1 + 0.23), (WX - 0.02, GLZ1 + 0.02, WZ1 + 0.23)], 0.025, (0, 0, 1)))
for x in (-0.55, 0.0, 0.55):
    A.append(slab("visor_slot", glass, [(x + 0.25, GLZ0 + 0.18, WZ1 + 0.1), (x - 0.25, GLZ0 + 0.18, WZ1 + 0.1), (x - 0.25, GLZ0 + 0.24, WZ1 + 0.125), (x + 0.25, GLZ0 + 0.24, WZ1 + 0.125)], 0.03, (0, 0, 1)))
for s in (1, -1):
    for z in (-3.5, -2.95):
        A.append(cyl("shutter", galv_dk, (s * (HX1 + 0.035), 2.25, z), 0.18, 0.025, 10, "x"))
        A += bolts("shutter_rivet", iron, [(s * (HX1 + 0.05), 2.25 + 0.14 * math.cos(a), z + 0.14 * math.sin(a)) for a in (0.0, 2.1, 4.2)], 0.035, (s, 0, 0))
A.append(box("stern_apron", galv_dk, (0, DECK + 0.55, -5.8), (2.4, 0.7, 0.03)))
A += bolts("apron_rivet", iron, [(x, DECK + y, -5.82) for x in (-1.1, -0.4, 0.4, 1.1) for y in (0.3, 0.8)], 0.04, (0, 0, -1))
J = node("up_cargo_crate")         # a job box chained to the foredeck, starboard
J.append(box("jobbox", yellow, (-1.3, DECK + 0.3, 3.0), (0.5, 0.56, 0.9), bevel=0.02))
J.append(box("jobbox_lid", iron, (-1.3, DECK + 0.6, 3.0), (0.52, 0.04, 0.92)))
J.append(rod("jobbox_chain", galv_dk, (-1.3, DECK + 0.62, 3.0), (-1.68, DECK + 0.05, 3.0), 0.015, 4))
NB = node("up_cargo_net")          # net bags of salvage hung over the side from the deck edge, midships both sides
for s in (1, -1):
    for z in (1.7, 2.25, 3.75):
        NB.append(sphere("netbag", rope, (s * (HB + 0.2), 1.05, z), 0.26, 8, 5, (0.8, 1.15, 0.9)))
        NB.append(rod("netbag_line", rope, (s * (HB + 0.2), 1.32, z), (s * (HB - 0.05), DECK + 0.08, z), 0.012, 4))
FD = node("up_tank_drums")         # a drum cage on the foredeck, port, between the domes
FD.append(box("cage_floor", iron, (1.2, DECK + 0.03, 3.0), (0.75, 0.06, 0.95)))
for x in (0.86, 1.54):
    for z in (2.55, 3.45):
        FD.append(rod("cage_post", galv_dk, (x, DECK, z), (x, DECK + 0.95, z), 0.02, 4))
    FD.append(rod("cage_rail", galv_dk, (x, DECK + 0.95, 2.55), (x, DECK + 0.95, 3.45), 0.02, 4))
for k, (x, z) in enumerate(((1.03, 2.77), (1.37, 2.77), (1.03, 3.2), (1.37, 3.22))):
    FD.append(cyl("drum", (pool, buoy, pool, black)[k], (x, DECK + 0.47, z), 0.16, 0.86, 10))
C = node("up_compass")             # a compass in its own box on the console, where the helmsman can see it
C.append(box("compass_box", galv_dk, (0.0, DECK + 1.66, CZ1 - 0.1), (0.2, 0.08, 0.2)))
C.append(sphere("compass_dome", lens, (0.0, DECK + 1.71, CZ1 - 0.1), 0.08, 10, 5, (1, 0.55, 1)))
C.append(ring("compass_bezel", copper, (0.0, DECK + 1.71, CZ1 - 0.1), 0.085, 0.012, (0, 1, 0), 12, 3))

CB = node("up_cabin")              # the tug's house made fit to live in: not a box on top of her
# a canvas awning over the port side deck, from the band rail to two posts, with a camp bed and a lantern under it
AW = [(HX1 + 0.02, HY1 - 0.08), (HB - 0.05, HY1 - 0.4)]
CB.append(sheet("awning", canvas, lambda u, v: (AW[0][0] + (AW[1][0] - AW[0][0]) * u, AW[0][1] + (AW[1][1] - AW[0][1]) * u - 0.04 * math.sin(u * math.pi), -3.7 + 1.6 * v), 2, 2, 0.01))
for z in (-3.7, -2.1):
    CB.append(rod("awning_post", galv, (HB - 0.05, DECK, z), (HB - 0.05, HY1 - 0.4, z), 0.022, 5))
CB.append(box("campbed", galv_dk, (1.6, DECK + 0.25, -2.9), (0.36, 0.05, 1.2)))
CB.append(box("mattress", blanket, (1.6, DECK + 0.31, -2.9), (0.34, 0.07, 1.16)))
CB.append(box("pillow", bleach, (1.6, DECK + 0.37, -3.38), (0.3, 0.06, 0.18)))
CB.append(box("lantern", galv_dk, (HX1 + 0.08, HY1 - 0.55, -2.62), (0.1, 0.14, 0.1)))
CB.append(box("lantern_glow", glow, (HX1 + 0.08, HY1 - 0.55, -2.62), (0.07, 0.1, 0.11)))
# a stove pipe out through the house roof with its rain cap, and a water tank on the roof's fore edge
CB.append(rod("stove_pipe", iron, (0.9, HY1, -2.05), (0.9, HY1 + 1.0, -2.05), 0.05, 8))
CB.append(cyl("stove_cap", iron, (0.9, HY1 + 1.05, -2.05), 0.11, 0.04, 8))
CB.append(cyl("water_tank", pool, (-0.75, HY1 + 0.22, -2.03), 0.17, 0.7, 10, "x"))
# curtains in the wheelhouse's side windows, plants on the house top, a washing line from the mast to the stack
for s in (1, -1):
    CB.append(box("curtain", blanket if s > 0 else canvas, (s * (WX - 0.03), GLZ0 + 0.3, -3.1), (0.01, 0.5, 0.3)))
for x, z in ((0.55, -2.02), (-0.2, -2.02)):
    CB.append(cyl("bucket", cone, (x, HY1 + 0.15, z), 0.09, 0.18, 8))
    CB.append(sphere("plant", leaf, (x, HY1 + 0.3, z), 0.12, 6, 4))
line = [(0, 5.0, MAST_Z), (SX, 4.9, SZ - 0.1)]
CB.append(rod("wash_line", rope, line[0], line[1], 0.008, 4))
for k, mtl in enumerate((bleach, blanket, cone)):
    t = 0.3 + k * 0.2
    p = tuple(line[0][i] + (line[1][i] - line[0][i]) * t for i in range(3))
    CB.append(box("washing", mtl, (p[0], p[1] - 0.2, p[2]), (0.22, 0.34, 0.01), ry=math.atan2(line[1][0] - line[0][0], line[1][2] - line[0][2]) + math.pi / 2))
# the door kept propped open on its hook, a mat outside it
CB.append(box("door_mat", rope, (-0.76, DECK + 0.01, HZ0 - 0.4), (0.5, 0.01, 0.4)))

SO = node("up_solar")              # two panels on a tilted frame on the wheelhouse roof's aft half
for x in (-0.48, 0.48):
    SO.append(slab("solar_cells", cells, [(x - 0.42, WY1 + 0.2, -3.38), (x + 0.42, WY1 + 0.2, -3.38), (x + 0.42, WY1 + 0.38, -2.82), (x - 0.42, WY1 + 0.38, -2.82)], 0.03, (0, 1, 0)))
    SO.append(rod("solar_leg", galv, (x - 0.38, WY1 + 0.08, -3.3), (x - 0.38, WY1 + 0.2, -3.3), 0.015, 4))
    SO.append(rod("solar_leg", galv, (x + 0.38, WY1 + 0.08, -2.9), (x + 0.38, WY1 + 0.36, -2.9), 0.015, 4))
LT = node("up_lights")             # floodlights on both columns under the signs, deck lights on the house, a festoon aft
for z, top in ((MAIN_Z, 3.55), (FORE_Z, 3.0)):
    for s in (1, -1):
        LT.append(box("flood", iron, (s * 0.2, top, z - 0.05), (0.1, 0.12, 0.14)))
        LT.append(box("flood_lens", glow, (s * 0.2, top - 0.05, z - 0.05), (0.08, 0.02, 0.11)))
for s in (1, -1):
    LT.append(box("deck_light", iron, (s * (HX1 + 0.03), HY1 - 0.55, HZ0 + 0.25), (0.06, 0.1, 0.1)))
    LT.append(box("deck_light_glow", glow, (s * (HX1 + 0.06), HY1 - 0.55, HZ0 + 0.25), (0.02, 0.07, 0.07)))
fest, fpts = sag("festoon", galv_dk, (HX1, HY1 + 0.5, HZ0 + 0.05), (1.72, RAIL_Y, -5.3), 0.25, 0.006, 6, 3)
LT += fest
for p in fpts[1:-1]:
    LT.append(sphere("bulb", glow, (p[0], p[1] - 0.04, p[2]), 0.035, 5, 3))
fest2, fpts2 = sag("festoon", galv_dk, (-HX1, HY1 + 0.5, HZ0 + 0.05), (-1.72, RAIL_Y, -5.3), 0.25, 0.006, 6, 3)
LT += fest2
for p in fpts2[1:-1]:
    LT.append(sphere("bulb", glow, (p[0], p[1] - 0.04, p[2]), 0.035, 5, 3))
FR = node("up_fishing")            # rods in holders on the stern rail, port quarter
for x, z, lean in ((1.72, -4.9, 0.5), (0.62, -5.86, -0.3)):
    FR.append(cyl("rod_holder", galv, (x, RAIL_Y - 0.1, z), 0.03, 0.3, 6))
    FR.append(rod("fishing_rod", honey, (x, RAIL_Y - 0.2, z), (x + 1.4, RAIL_Y + 1.6, z + lean - 0.6), 0.014, 5))

# ================================================================== SEATS FOR THE MOVING MACHINES (gear kit)
MH = node("mount_harpoon")         # the bow gun on a pipe pedestal behind the bulwark; a gun flange on each broadside bitt
def gun_pedestal(x, z, h):
    q = [cyl("gun_pedestal", black, (x, DECK + h / 2, z), 0.13, h, 10), cyl("gun_flange", iron, (x, DECK + h + 0.02, z), 0.24, 0.04, 12)]
    q += bolts("gun_flange_bolts", iron, [(x + 0.19 * math.cos(a), DECK + h + 0.045, z + 0.19 * math.sin(a)) for a in [k * math.pi / 3 for k in range(6)]], 0.04, (0, 1, 0))
    q.append(box("gun_pedestal_foot", iron, (x, DECK + 0.02, z), (0.5, 0.04, 0.5)))
    return q
MH += gun_pedestal(BOW_GUN[0], BOW_GUN[1], 0.55)
for x, z in GUNS:
    MH += gun_pedestal(x, z, 0.55)
    for d in (-0.18, 0.18):
        MH.append(rod("gun_stay", iron, (x, DECK + 0.45, z), (x - (0.25 if x > 0 else -0.25), DECK + 0.02, z + d), 0.018, 4))
MC = node("mount_crane")           # the barge's own hose crane pedestal, starboard of the house
CRX, CRZ = -1.45, -1.4
MC.append(cyl("crane_pedestal", yellow, (CRX, DECK + 0.25, CRZ), 0.26, 0.5, 12))
MC.append(cyl("crane_slew", iron, (CRX, DECK + 0.52, CRZ), 0.3, 0.05, 12))
MC.append(box("crane_foot", iron, (CRX, DECK + 0.02, CRZ), (0.7, 0.04, 0.7)))
MT = node("mount_turbine")         # a pole at the starboard quarter, braced to the stern rail
TX, TZ = -1.55, -4.85
MT.append(rod("turbine_pole", galv, (TX, DECK, TZ), (TX, DECK + 1.35, TZ), 0.05, 8))
MT.append(cyl("turbine_collar", galv_dk, (TX, DECK + 1.38, TZ), 0.09, 0.08, 8))
MT.append(rod("turbine_brace", galv, (TX, DECK + 0.9, TZ), (-1.72, RAIL_Y, -5.4), 0.02, 5))
MT.append(box("turbine_foot", iron, (TX, DECK + 0.02, TZ), (0.24, 0.04, 0.24)))
MR = node("mount_radar")           # a plate and collar on the house top's aft port corner
MR.append(box("radar_plate", iron, (0.95, HY1 + 0.08, -3.65), (0.4, 0.04, 0.4)))
MR.append(cyl("radar_collar", galv_dk, (0.95, HY1 + 0.14, -3.65), 0.1, 0.1, 8))

# ================================================================== VEHICLE DAVITS
def davit(x_out, z, s):
    """A pipe davit: a post at the deck edge, its arm bent out over the side, a block and falls down to the slings."""
    q = []
    foot = (s * (HB - 0.15), DECK, z)
    head = (x_out, DECK + 2.25, z)
    q.append(tube("davit", galv, fillet([foot, (s * (HB - 0.15), DECK + 2.05, z), (s * (HB + 0.25), DECK + 2.35, z), head], 0.35, 3), 0.05, 8))
    q.append(box("davit_foot", iron, (s * (HB - 0.15), DECK + 0.03, z), (0.3, 0.06, 0.3)))
    q.append(box("davit_block", iron, (x_out, DECK + 2.1, z), (0.09, 0.18, 0.06)))
    q.append(rod("davit_fall", rope, (x_out, DECK + 2.02, z), (x_out, DECK + 1.2, z), 0.012, 4))
    return q
MRN = node("mount_runner")         # starboard: the runner hangs at stowSpots' (-3.107, 1.68, -0.4)
for z in (DAVIT_RN[1] - 0.55, DAVIT_RN[1] + 0.55):
    MRN += davit(DAVIT_RN[0], z, -1)
MBL = node("mount_balloon")        # port: the balloon's water tank hangs at (3.107, 1.53, -0.6)
for z in (DAVIT_BL[1] - 0.55, DAVIT_BL[1] + 0.55):
    MBL += davit(DAVIT_BL[0], z, 1)

# ================================================================== assemble
body(P, "tb_salt_barge_mesh")
for name, parts in N.items():
    body(parts, name)
finish(args["out"], "Salt Barge, reforged (a bunker barge under a tug's house and two motorway sign gantries)", tags=("vessel", "brig"), nodes=["tb_salt_barge_mesh", *N])
s = bpy.context.scene
brief = json.loads(s["gitcraft_brief"])
brief.update(tags=["scrap-tide", "vessel", "brig", "reforged"], frame="HULLS.brig (game metres, bow +Z, y 0 = waterline)")
s["gitcraft_brief"] = json.dumps(brief)
bpy.ops.wm.save_as_mainfile(filepath=args["out"], compress=True)
