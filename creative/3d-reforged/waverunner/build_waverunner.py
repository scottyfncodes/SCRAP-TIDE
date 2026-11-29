"""Wave Runner, reforged (Phase 2, Batch 2): a jet ski someone has kept running for years (MeshCraft run_script).

It is still a jet ski (that is what it was), but survivor-kept: the factory seafoam-and-cream shell with one side panel
replaced by riveted aluminium, motocross bars with a crossbar pad and two mirrors (one cracked), a car battery under an
orange bungee on the cowl for the lamp and the starter, a blue milk crate on the tail for a seat box, and a motorbike
silencer for an exhaust. Its upgrades show:
  waverunner_tank   Long-Range Tank: a beer keg strapped across the tail, fuel line forward to the engine
  waverunner_boost  Nitro Boost: a red gas bottle in two hose clamps along the starboard side, hose to the cowl
  waverunner_sled   Tow Sled: two body boards on the chassis of a shopping trolley, a red handle, on a towline

Contracts (src/game/vehicles.ts, src/world/raiderRunner.ts):
  * frame: metres, origin mid-hull at the waterline, bow +z; hull 2.6 m long, 0.84 m beam (the raiders' welded ram and
    flank blades are placed against this hull)
  * rider ergonomics unchanged: seat top 0.7 m, grips at x +-0.3, y 0.94, z 0.08, footwells at y 0.42 (the helm poser
    puts hips at (0, 0.86, -0.5), feet at (+-0.33, 0.33, -0.12), hands at (+-0.27, 0.9, 0.16))
  * waverunner_bars pivots at (0, 0.72, 0.2) and steers about y; waverunner_sled pivots at the towline, (0, 0.1, -1.4)
  * the Rustfang runners recolour it by material: GC_Steel_4fb39a_m3 (shell), GC_Steel_f2ead8_m3 (trim),
    GC_Cloth_c9a46b (rope), GC_Plain_f4c542 (the nose plate), so those four roles keep their names
"""
import math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from _world import *

L, W = 2.6, 0.42


def hull_pt(u, v):
    """u 0 stern .. 1 bow; v -1..1 round the bottom (0 = keel). Game coords. (The jet ski's hull, as before.)"""
    s = 2 * u - 1
    w = W * max(0.0, 1 - max(0.0, s) ** 1.8) ** 0.6 * (0.92 if s < 0 else 1)
    top = 0.38 + 0.18 * max(0, s) ** 2
    bot = -0.12 + 0.3 * max(0, s) ** 2.4
    a = abs(v)
    x = w * math.copysign(a ** 0.7, v) if v else 0.0
    y = top - (top - bot) * (1 - a ** 2)
    return (x, y, s * L / 2)


def hull(name, material, u0=0.0, u1=1.0, v0=-1.0, v1=1.0, nu=16, nv=8, off=0.0):
    verts, faces = [], []
    for i in range(nu + 1):
        u = min(max(u0 + (u1 - u0) * i / nu, 0.001), 0.999)
        for j in range(nv + 1):
            p = hull_pt(u, v0 + (v1 - v0) * j / nv)
            verts.append(g2b(p[0] * (1 + off), p[1], p[2]))
    for i in range(nu):
        for j in range(nv):
            a = i * (nv + 1) + j
            faces.append((a, a + 1, a + nv + 2, a + nv + 1))
    return outward(mesh_obj(name, verts, faces, material), 0)


root, m = start("tb_waverunner")
c = palette()
shell = mat("#4FB39A", "steel", 0.55, 0.3)      # GC_Steel_4fb39a_m3: the factory shell (the raiders paint it rust)
trim = mat("#F2EAD8", "steel", 0.55, 0.3)       # GC_Steel_f2ead8_m3: the cream trim (the raiders: soot)
ropeR = mat("#C9A46B", "cloth", 0.9)            # GC_Cloth_c9a46b
nose = mat("#F4C542", "plain", 0.6)             # GC_Plain_f4c542: the nose plate (the raiders tint it)
crate = mat("#3D6FA8", "plain", 0.7)            # a milk crate's blue

P = [hull("wr_hull", shell)]
# deck cap (the hull's top surface between the gunwales)
deck = []
for i in range(17):
    u = min(max(i / 16, 0.001), 0.999)
    deck += [hull_pt(u, -1), hull_pt(u, 1)]
verts = [g2b(*p) for p in deck]
P.append(outward(mesh_obj("wr_deckcap", verts, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(16)], trim), 0))
# one side panel gone, a riveted aluminium sheet in its place (port, aft)
P.append(hull("wr_patch", c.alu, 0.18, 0.5, 0.45, 0.92, 5, 3, off=0.015))
for k in range(5):
    p = hull_pt(0.2 + k * 0.07, 0.5)
    P.append(box("wr_rivet", c.iron, (p[0] + 0.02, p[1], p[2]), (0.02, 0.02, 0.02)))
P.append(box("wr_strake_p", trim, (-0.39, 0.36, -0.25), (0.04, 0.06, 1.6)))
P.append(box("wr_strake_s", trim, (0.39, 0.36, -0.25), (0.04, 0.06, 1.6)))
# deck: footwells, a ribbed mat, the saddle (re-covered in a tarp, tied on), the cowl
P.append(box("wr_deck", c.dark, (0, 0.4, -0.55), (0.62, 0.04, 1.2)))
for x in (-0.3, 0.3):
    P.append(box("wr_well", c.rubber, (x, 0.42, -0.4), (0.13, 0.03, 0.9)))
P.append(box("wr_saddle", c.rubber, (0, 0.6, -0.35), (0.3, 0.2, 0.95), bevel=0.04))
P.append(box("wr_saddle_cover", c.pool, (0, 0.705, -0.5), (0.31, 0.02, 0.5)))
for z in (-0.3, -0.68):
    P.append(ring("wr_saddle_tie", ropeR, (0, 0.6, z), 0.17, 0.012, (0, 0, 1), 8, 3))
P.append(box("wr_cowl", shell, (0, 0.62, 0.42), (0.5, 0.26, 0.5), bevel=0.04))
P.append(box("wr_cowl_vent", c.opening, (0, 0.7, 0.68), (0.3, 0.06, 0.01)))
# a car battery under an orange bungee on the cowl: the starter and the lamp
P.append(box("wr_battery", c.dark, (0.0, 0.81, 0.52), (0.26, 0.13, 0.17), bevel=0.01))
P.append(box("wr_battery_top", c.rubber, (0.0, 0.88, 0.52), (0.27, 0.012, 0.18)))
P.append(cyl("wr_terminal_pos", c.buoy, (0.08, 0.9, 0.5), 0.018, 0.03, 6))
P.append(cyl("wr_terminal_neg", c.rubber, (-0.08, 0.9, 0.5), 0.018, 0.03, 6))
P.append(strap("wr_bungee", c.cone, [(-0.26, 0.66, 0.52), (-0.15, 0.89, 0.52), (0.15, 0.89, 0.52), (0.26, 0.66, 0.52)], 0.025, 0.012, across=(0, 0, 1)))
P.append(tube("wr_lead", c.buoy, [(0.08, 0.91, 0.5), (0.12, 0.86, 0.62), (0.03, 0.82, 0.66)], 0.008, 3))
P.append(box("wr_lamp_body", c.chrome, (0, 0.8, 0.68), (0.12, 0.09, 0.06)))
P.append(box("wr_lamp", c.glow, (0, 0.8, 0.714), (0.09, 0.06, 0.012)))
# nose plate and bumper
P.append(slab("wr_nose", nose, [(-0.24, 0.5, 0.95), (0.24, 0.5, 0.95), (0.18, 0.48, 1.25), (-0.18, 0.48, 1.25)], 0.02, up=(0, 1, 0)))
P.append(box("wr_bumper", ropeR, (0, 0.3, 1.28), (0.3, 0.1, 0.06)))
P.append(box("wr_reg", c.dark, (0.405, 0.32, 0.7), (0.01, 0.07, 0.36)))       # the registration it once had
# tail: grab rail, a blue milk crate for a seat box (a coil of line, a torch in it), the silencer exhaust
P.append(rod("wr_grab", c.chrome, (-0.16, 0.66, -0.88), (0.16, 0.66, -0.88), 0.02, 6))
P.append(box("wr_crate", crate, (0, 0.62, -1.02), (0.34, 0.24, 0.26)))
for x in (-0.11, 0.0, 0.11):
    P.append(box("wr_crate_slot", c.opening, (x, 0.64, -0.888), (0.06, 0.12, 0.005)))
P.append(ring("wr_crate_line", ropeR, (0.04, 0.75, -1.02), 0.08, 0.025, (0, 1, 0), 8, 3))
P.append(cyl("wr_crate_torch", c.buoy, (-0.09, 0.76, -1.0), 0.025, 0.14, 6, "z"))
P.append(tube("wr_exhaust", c.chrome, [(0.24, 0.46, -0.9), (0.27, 0.62, -1.06), (0.3, 0.8, -1.2)], 0.035, 6))
P.append(lathe("wr_silencer", c.chrome, (0.3, 0.78, -1.18), (0.05, 0.55, -0.83), [(0, 0.05), (0.04, 0.065), (0.32, 0.065), (0.34, 0.03)], 8))
P.append(lathe("wr_silencer_tip", c.rust, (0.32, 1.0, -1.34), (0.05, 0.55, -0.83), [(0, 0.03), (0.04, 0.03)], 6))
P.append(cyl("wr_nozzle", c.iron, (0, 0.02, -1.34), 0.09, 0.18, 10, "z"))
body(P, "tb_waverunner_mesh")

# ================================================================== the bars: motocross bars on the same grips
B = [rod("wr_column", c.iron, (0, 0.72, 0.2), (0, 0.92, 0.1), 0.025, 6)]
B.append(tube("wr_bar", c.iron, fillet([(-0.3, 0.94, 0.08), (-0.18, 0.95, 0.1), (0.0, 0.92, 0.12), (0.18, 0.95, 0.1), (0.3, 0.94, 0.08)], 0.06, 2), 0.018, 6))
B.append(rod("wr_crossbar", c.iron, (-0.15, 1.0, 0.1), (0.15, 1.0, 0.1), 0.014, 5))
B.append(box("wr_crossbar_pad", c.buoy, (0, 1.0, 0.1), (0.2, 0.05, 0.05), bevel=0.01))
for s in (-1, 1):
    B.append(cyl("wr_grip", c.rubber, (s * 0.3, 0.94, 0.08), 0.03, 0.12, 8, "x"))
    B.append(cyl("wr_bar_end", c.chrome, (s * 0.37, 0.94, 0.08), 0.025, 0.03, 6, "x"))
    B.append(rod("wr_lever", c.chrome, (s * 0.2, 0.95, 0.11), (s * 0.31, 0.93, 0.16), 0.008, 4))
    B.append(rod("wr_mirror_stalk", c.iron, (s * 0.22, 0.96, 0.09), (s * 0.3, 1.14, 0.05), 0.01, 4))
    B.append(box("wr_mirror", c.dark, (s * 0.31, 1.18, 0.05), (0.11, 0.07, 0.02), bevel=0.01))
    B.append(box("wr_mirror_glass", c.lens if s > 0 else c.galv, (s * 0.31, 1.18, 0.038), (0.09, 0.05, 0.006)))
B.append(box("wr_mirror_crack", c.bleach, (-0.31, 1.18, 0.034), (0.07, 0.008, 0.004), rz=0.6))   # the cracked one
node("waverunner_bars", B, at=(0, 0.72, 0.2))

# ================================================================== Long-Range Tank: a beer keg across the tail
K = [lathe("wr_keg", c.chrome, (-0.24, 0.62, -1.2), (1, 0, 0), [(0, 0.0), (0.0, 0.15), (0.02, 0.17), (0.08, 0.175), (0.11, 0.185), (0.14, 0.175), (0.34, 0.175), (0.37, 0.185), (0.4, 0.175), (0.46, 0.17), (0.48, 0.15), (0.48, 0.0)], 10)]
K.append(box("wr_keg_fitting", c.iron, (0.0, 0.81, -1.2), (0.06, 0.04, 0.06)))
K.append(tube("wr_keg_line", c.rubber, [(0.0, 0.83, -1.2), (0.05, 0.86, -0.9), (0.2, 0.7, -0.6), (0.22, 0.6, 0.2)], 0.012, 4))
for x in (-0.14, 0.14):
    K.append(strap("wr_keg_strap", c.web, [(x, 0.45, -1.38), (x, 0.8, -1.32), (x, 0.8, -1.08), (x, 0.47, -1.02)], 0.035, 0.008))
node("waverunner_tank", K, at=(0, 0.62, -1.2))

# ================================================================== Nitro Boost: a red gas bottle along the starboard side
G = [lathe("wr_bottle", c.buoy, (-0.43, 0.48, -0.75), (0, 0.05, 1), [(0, 0.0), (0.0, 0.07), (0.03, 0.085), (0.5, 0.085), (0.56, 0.06), (0.6, 0.03), (0.62, 0.0)], 8)]
G.append(cyl("wr_bottle_valve", c.chrome, (-0.43, 0.51, -0.11), 0.025, 0.06, 6, "z"))
G.append(box("wr_bottle_label", c.bleach, (-0.43, 0.56, -0.5), (0.1, 0.01, 0.18)))
for z in (-0.62, -0.28):
    G.append(ring("wr_bottle_clamp", c.galv, (-0.43, 0.49, z), 0.09, 0.012, (0, 0, 1), 8, 3))
G.append(tube("wr_bottle_hose", c.rubber, [(-0.43, 0.53, -0.08), (-0.36, 0.62, 0.05), (-0.22, 0.66, 0.25)], 0.012, 4))
node("waverunner_boost", G, at=(-0.43, 0.48, -0.45))

# ================================================================== Tow Sled: body boards on a shopping trolley's chassis
S = []
for x, col in ((-0.17, c.pool), (0.17, c.bleach)):
    S.append(box("sl_board", col, (x, 0.09, -2.25), (0.32, 0.05, 0.95), bevel=0.02))
    S.append(box("sl_board_nose", col, (x, 0.12, -1.76), (0.28, 0.04, 0.1), rx=-0.5))
S.append(box("sl_board_stripe", c.buoy, (0.17, 0.12, -2.25), (0.05, 0.01, 0.9)))
# the trolley's wire basket base and its red handle, wired to the boards
for k in range(5):
    S.append(rod("sl_wire", c.chrome, (-0.3, 0.16, -2.65 + k * 0.18), (0.3, 0.16, -2.65 + k * 0.18), 0.01, 4))
for x in (-0.3, 0.0, 0.3):
    S.append(rod("sl_wire", c.chrome, (x, 0.16, -2.68), (x, 0.16, -1.9), 0.01, 4))
for x in (-0.3, 0.3):
    S.append(rod("sl_post", c.chrome, (x, 0.16, -2.68), (x, 0.55, -2.8), 0.012, 4))
S.append(rod("sl_handle", c.buoy, (-0.32, 0.56, -2.8), (0.32, 0.56, -2.8), 0.03, 6))
S.append(box("sl_load", c.olive, (0.0, 0.32, -2.3), (0.38, 0.3, 0.42), bevel=0.02))
S.append(strap("sl_strap", c.cone, [(-0.3, 0.16, -2.3), (-0.2, 0.48, -2.3), (0.2, 0.48, -2.3), (0.3, 0.16, -2.3)], 0.04, 0.008, across=(0, 0, 1)))
S.append(rod("sl_line", ropeR, (0, 0.1, -1.4), (0, 0.15, -1.8), 0.015, 5))
node("waverunner_sled", S, at=(0, 0.1, -1.4))

finish(args["out"], "Vehicle: Wave Runner, reforged", tags=("vehicle",), nodes=["tb_waverunner_mesh"])
