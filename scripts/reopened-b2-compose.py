"""Review boards for Reforged, reopened: Batch 2, the Salt Barge (docs/reforged/reopened/batch2/).

From matched captures (scripts/reforged-shots.mjs with AT=-40,120,1.2 VP=phone; scripts/isolated-shots.mjs) of the
build before (main: the code-built Salt Brig) and after, the skiff and the refined Trimaran (Batch 1) for the fleet
line-up, and the Blender review renders:

    python3 scripts/reopened-b2-compose.py <before> <after> <skiff shots> <trimaran shots> <isolated before> <isolated after> <out folder>

Needs Pillow. Every phone frame is an iPhone 13 portrait capture (390 x 844 at 2x) from the running game.
"""
import os, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

BEFORE, AFTER, SKIFF, TRI, ISO_B, ISO_A, OUT = sys.argv[1:8]
os.makedirs(OUT, exist_ok=True)
F = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
R = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
BG, INK, SOFT, GOLD = (18, 43, 58), (236, 227, 204), (170, 190, 195), (229, 198, 94)
SCENE = (0, 300, 780, 1330)      # the sea and the boat: under the HUD plate, above the helm control
HELM = (0, 300, 780, 1688)
FAR = (0, 460, 780, 1060)
font = lambda s, bold=True: ImageFont.truetype(F if bold else R, s)


def shot(folder, ship, fit, cam, box=SCENE):
    p = os.path.join(folder, f"phone-{ship}-{fit}-{cam}.png")
    return Image.open(p).convert("RGB").crop(box) if os.path.exists(p) else None


def board(name, title, note, rows, cell_w=None):
    """rows: [(row label, [(cell label, image or None), ...], highlighted), ...]; rows with no image are left out"""
    rows = [(l, r, hi) for l, r, hi in rows if any(c is not None for _, c in r)]
    cells = [c for _, r, _ in rows for _, c in r if c is not None]
    if not cells:
        print(name, "skipped: no captures")
        return
    w = cell_w or max(c.width for c in cells)
    h_of = lambda r: max((c.height * w // c.width) for _, c in r if c is not None)
    ncol = max(len(r) for _, r, _ in rows)
    H = 130 + sum(h_of(r) + 56 for _, r, _ in rows)
    out = Image.new("RGB", (ncol * (w + 12) + 12, H), BG)
    d = ImageDraw.Draw(out)
    d.text((18, 16), title, font=font(34), fill=INK)
    d.text((18, 64), note, font=font(21, False), fill=SOFT)
    y = 110
    for label, r, hi in rows:
        rh = h_of(r)
        for i, (cl, c) in enumerate(r):
            x = 12 + i * (w + 12)
            if c is not None:
                out.paste(c.resize((w, c.height * w // c.width)), (x, y + 44))
            d.text((x + 4, y + 12), f"{label} · {cl}" if label else cl, font=font(22), fill=GOLD if hi else INK)
        y += rh + 56
    out.thumbnail((2400, 2400))
    out.save(os.path.join(OUT, name), quality=86)
    print(name, out.size)


cams = [("chase", SCENE), ("quarter", SCENE), ("side", SCENE), ("far", FAR)]
for fit, word in (("bare", "as found"), ("full", "fully fitted")):
    board(f"b2_barge_{fit}_before-after.jpg", f"The Salt Brig becomes the Salt Barge, {word} (iPhone 13, noon, gameplay cameras)",
          "Same position, heading, camera and time in both builds. Before: the code-built Brig. After: a bunker barge under a tug's house and two motorway sign gantries.",
          [(f"BEFORE · {word}", [(c, shot(BEFORE, "brig", fit, c, b)) for c, b in cams], False),
           (f"AFTER · {word}", [(c, shot(AFTER, "brig", fit, c, b)) for c, b in cams], True)])

board("b2_barge_fits.jpg", "The Salt Barge as she earns her upgrades (iPhone 13, noon)",
      "As found (one sign, a small skin lashed under it); six early upgrades (the Canvas Mainsail: both gantries' skins); every boat upgrade (the Cutter Rig: bigger skins and a jib).",
      [(f"AFTER · {word}", [(c, shot(AFTER, "brig", fit, c, b)) for c, b in cams[:3]], True) for fit, word in (("bare", "as found"), ("mid", "six upgrades"), ("full", "fully fitted"))])

board("b2_barge_conditions.jpg", "The Salt Barge at noon, dusk, night and in a storm (iPhone 13)",
      "Fully fitted: the signs' own lamps light again with Deck Lights, with the tug's towing lights, the festoon and the floodlights on the columns.",
      [("AFTER · as found", [(c, shot(AFTER, "brig", "bare", c)) for c in ("quarter", "dusk", "night", "storm")], True),
       ("AFTER · fully fitted", [(c, shot(AFTER, "brig", "full", c)) for c in ("quarter", "dusk", "night", "storm")], True)])

board("b2_barge_helm.jpg", "At the helm: a ship's wheel before, the tug's aft control station after (iPhone 13, close camera)",
      "After: the captain stands at the tug's console, both hands on its wheel (now on the rim: 0.000 m, it was 0.076 m), which turns with her. The HUD control is the same wheel.",
      [("BEFORE", [(f, shot(BEFORE, "brig", f, "helm", HELM)) for f in ("bare", "full")], False),
       ("AFTER", [(f, shot(AFTER, "brig", f, "helm", HELM)) for f in ("bare", "full")], True)])

board("b2_fleet.jpg", "One fleet: the Patchwork Skiff, the Scrap Trimaran and the Salt Barge (iPhone 13, noon, same cameras)",
      "A pickup on a tank under a billboard; a school bus on a pontoon under a pylon sign; a bunker barge under a tug's house and motorway signs.",
      [(f"{n} · {w}", [(c, shot(folder, ship, f, c, b)) for c, b in cams[:2]], ship == "brig")
       for f, w in (("bare", "as found"), ("full", "fully fitted"))
       for n, folder, ship in (("SKIFF", SKIFF, "skiff"), ("TRIMARAN", TRI, "trimaran"), ("BARGE", AFTER, "brig"))])


def iso(folder, ship, fit, view):
    """An isolated render cropped to the boat (the backdrop is a flat sky colour), at a 9:7 frame with a margin."""
    p = os.path.join(folder, f"iso-{ship}-{fit}-{view}.png")
    if not os.path.exists(p):
        return None
    im = Image.open(p).convert("RGB")
    bg = im.getpixel((4, 4))
    # the game's film grain speckles the backdrop: smooth it out before looking for the boat's edges
    diff = ImageChops.difference(im.filter(ImageFilter.MedianFilter(5)), Image.new("RGB", im.size, bg)).convert("L").point(lambda v: 255 if v > 40 else 0)
    box = diff.getbbox()
    if not box:
        return im
    x0, y0, x1, y1 = box
    cx, cy, w, h = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) * 1.12, (y1 - y0) * 1.12
    w, h = max(w, h * 9 / 7), max(h, w * 7 / 9)
    x0, y0 = max(0, int(cx - w / 2)), max(0, int(cy - h / 2))
    return im.crop((x0, y0, min(im.width, x0 + int(w)), min(im.height, y0 + int(h))))


board("b2_isolated.jpg", "Isolated, in the game's own renderer: the Salt Brig before, the Salt Barge after",
      "The game's ship builder, sails, paint and noon light; the sea, sky and HUD hidden. Same cameras.",
      [("BEFORE · " + w, [(v, iso(ISO_B, "brig", f, v)) for v in ("quarter", "side", "stern")], False) for f, w in (("bare", "as found"), ("full", "fitted"))]
      + [("AFTER · " + w, [(v, iso(ISO_A, "brig", f, v)) for v in ("quarter", "side", "stern")], True) for f, w in (("bare", "as found"), ("full", "fitted"))], cell_w=600)

# the Blender review renders (creative/3d-reforged/barge/previews/review, render.sh): the file itself, as found and fitted
REV = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "creative", "3d-reforged", "barge", "previews", "review")
rev = lambda v, n: Image.open(os.path.join(REV, f"{v}_{n}.jpg")).convert("RGB") if os.path.exists(os.path.join(REV, f"{v}_{n}.jpg")) else None
board("b2_blender.jpg", "Her file in Blender: as found, and with every upgrade node shown (review renders, not the game's material)",
      "Cycles, vertex colours, over a waterline. The signs, skins and jib are built by the game, so they are not in her file: only the columns.",
      [(w, [(n, rev(v, n)) for n in ("quarter", "side", "stern", "front")], v == "fitted") for v, w in (("as-found", "As found"), ("fitted", "Fitted"))], cell_w=700)
