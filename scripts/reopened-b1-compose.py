"""Review boards for Reforged, reopened: Batch 1, the Scrap Trimaran (docs/reforged/reopened/batch1/).

From matched captures (scripts/reforged-shots.mjs with AT=-40,120,1.2 VP=phone; scripts/isolated-shots.mjs) of the
build before (main) and after, plus the skiff for scale, and the Blender review renders:

    python3 scripts/reopened-b1-compose.py <before shots> <after shots> <skiff shots> <isolated before> <isolated after> <out folder>

Needs Pillow. Every phone frame is an iPhone 13 portrait capture (390 x 844 at 2x) from the running game.
"""
import os, sys
from PIL import Image, ImageDraw, ImageFont

BEFORE, AFTER, SKIFF, ISO_B, ISO_A, OUT = sys.argv[1:7]
os.makedirs(OUT, exist_ok=True)
F = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
R = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
BG, INK, SOFT, GOLD = (18, 43, 58), (236, 227, 204), (170, 190, 195), (229, 198, 94)
SCENE = (0, 300, 780, 1330)      # the sea and the boat: under the HUD plate, above the helm control
FAR = (0, 460, 780, 1060)
font = lambda s, bold=True: ImageFont.truetype(F if bold else R, s)


def shot(folder, ship, fit, cam, box=SCENE):
    p = os.path.join(folder, f"phone-{ship}-{fit}-{cam}.png")
    return Image.open(p).convert("RGB").crop(box) if os.path.exists(p) else None


def board(name, title, note, rows, cell_w=None):
    """rows: [(row label, [(cell label, image or None), ...]), ...]; rows with no image are left out"""
    rows = [(l, r) for l, r in rows if any(c is not None for _, c in r)]
    cells = [c for _, r in rows for _, c in r if c is not None]
    if not cells:
        print(name, "skipped: no captures")
        return
    w = cell_w or max(c.width for c in cells)
    h_of = lambda r: max((c.height * w // c.width) for _, c in r if c is not None)
    ncol = max(len(r) for _, r in rows)
    H = 120 + sum(h_of(r) + 50 for _, r in rows)
    out = Image.new("RGB", (ncol * (w + 10) + 10, H), BG)
    d = ImageDraw.Draw(out)
    d.text((16, 14), title, font=font(30), fill=INK)
    d.text((16, 58), note, font=font(19, False), fill=SOFT)
    y = 100
    for label, r in rows:
        rh = h_of(r)
        for i, (cl, c) in enumerate(r):
            x = 10 + i * (w + 10)
            if c is not None:
                out.paste(c.resize((w, c.height * w // c.width)), (x, y + 40))
            d.text((x + 4, y + 10), f"{label} · {cl}" if label else cl, font=font(19), fill=GOLD if label.startswith("AFTER") or label.startswith("NEW") else INK)
        y += rh + 50
    out.thumbnail((2400, 2400))
    out.save(os.path.join(OUT, name), quality=84)
    print(name, out.size)


cams = [("chase", SCENE), ("quarter", SCENE), ("side", SCENE), ("far", FAR)]
for fit, word in (("bare", "as found"), ("full", "fully fitted")):
    board(f"b1_trimaran_{fit}_before-after.jpg", f"The Scrap Trimaran {word}: before and after (iPhone 13, noon, gameplay cameras)",
          "Same position, heading, camera and time in both builds. Before: the timber sloop with outriggers. After: the school bus on a pontoon keel.",
          [(f"BEFORE · {word}", [(c, shot(BEFORE, "trimaran", fit, c, b)) for c, b in cams]),
           (f"AFTER · {word}", [(c, shot(AFTER, "trimaran", fit, c, b)) for c, b in cams])])

board("b1_trimaran_fits.jpg", "The new Trimaran as she earns her upgrades (iPhone 13, noon)",
      "As found; six early upgrades (mainsail, outboard, job box, dash compass, lights, crane); every boat upgrade.",
      [(f"AFTER · {word}", [(c, shot(AFTER, "trimaran", fit, c, b)) for c, b in cams[:3]]) for fit, word in (("bare", "as found"), ("mid", "six upgrades"), ("full", "fully fitted"))])

board("b1_trimaran_conditions.jpg", "The new Trimaran at noon, dusk, night and in a storm (iPhone 13)",
      "Fully fitted: her festoon, the lamp column's head, the bus's marker lamps and headlamps light at night.",
      [("AFTER · as found", [(c, shot(AFTER, "trimaran", "bare", c)) for c in ("quarter", "dusk", "night", "storm")]),
       ("AFTER · fully fitted", [(c, shot(AFTER, "trimaran", "full", c)) for c in ("quarter", "dusk", "night", "storm")])])

HELM = (0, 300, 780, 1688)
board("b1_trimaran_helm.jpg", "At the helm: a ship's wheel before, the bus's own wheel after (iPhone 13, close camera)",
      "After: the captain sits in the bus's driver's seat, both hands on its wheel, which turns with her. The HUD control is the same wheel.",
      [("BEFORE", [(f, shot(BEFORE, "trimaran", f, "helm", HELM)) for f in ("bare", "full")]),
       ("AFTER", [(f, shot(AFTER, "trimaran", f, "helm", HELM)) for f in ("bare", "full")])])

board("b1_with_the_skiff.jpg", "One fleet: the Patchwork Skiff beside the new Trimaran (iPhone 13, noon, same cameras)",
      "The skiff is a pickup on a tank and drums under a billboard; the Trimaran is a school bus on a pontoon and drop tanks under a pylon sign.",
      [("SKIFF · " + w, [(c, shot(SKIFF, "skiff", f, c, b)) for c, b in cams]) for f, w in (("bare", "as found"), ("full", "fully fitted"))]
      + [("NEW TRIMARAN · " + w, [(c, shot(AFTER, "trimaran", f, c, b)) for c, b in cams]) for f, w in (("bare", "as found"), ("full", "fully fitted"))])


def iso(folder, ship, fit, view):
    """An isolated render cropped to the boat (the backdrop is a flat sky colour), at a 9:7 frame with a margin."""
    p = os.path.join(folder, f"iso-{ship}-{fit}-{view}.png")
    if not os.path.exists(p):
        return None
    im = Image.open(p).convert("RGB")
    bg = im.getpixel((4, 4))
    from PIL import ImageChops, ImageFilter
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


board("b1_isolated.jpg", "Isolated, in the game's own renderer: the old Trimaran, the new one, and the skiff",
      "The game's ship builder, sails, paint and noon light; the sea, sky and HUD hidden. Same cameras.",
      [("BEFORE · Trimaran " + w, [(v, iso(ISO_B, "trimaran", f, v)) for v in ("quarter", "side", "stern")]) for f, w in (("bare", "as found"), ("full", "fitted"))]
      + [("AFTER · Trimaran " + w, [(v, iso(ISO_A, "trimaran", f, v)) for v in ("quarter", "side", "stern")]) for f, w in (("bare", "as found"), ("full", "fitted"))]
      + [("Skiff " + w, [(v, iso(ISO_A, "skiff", f, v)) for v in ("quarter", "side", "stern")]) for f, w in (("bare", "as found"), ("full", "fitted"))], cell_w=600)

# the Blender review renders (creative/3d-reforged/trimaran/previews/review, render.sh): the file itself, as found and fitted
REV = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "creative", "3d-reforged", "trimaran", "previews", "review")
rev = lambda v, n: Image.open(os.path.join(REV, f"{v}_{n}.jpg")).convert("RGB") if os.path.exists(os.path.join(REV, f"{v}_{n}.jpg")) else None
board("b1_blender.jpg", "Her file in Blender: as found, and with every upgrade node shown (review renders, not the game's material)",
      "Cycles, vertex colours, over a waterline. The sail is built by the game, so it is not in her file.",
      [(w, [(n, rev(v, n)) for n in ("quarter", "side", "stern", "front")]) for v, w in (("as-found", "As found"), ("fitted", "Fitted"))], cell_w=700)
