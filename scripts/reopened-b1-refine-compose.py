"""Review boards for the Batch 1 refinement pass (docs/reforged/reopened/batch1/): the Scrap Trimaran's first pass beside
the refined build, at the same gameplay cameras, and the refined boat on its own at full width.

From matched captures (scripts/reforged-shots.mjs with AT=-40,120,1.2 VP=phone) of the old Trimaran (main), the first
pass and the refined build:

    python3 scripts/reopened-b1-refine-compose.py <old shots> <first-pass shots> <refined shots> <out folder>

Needs Pillow. Every frame is an iPhone 13 portrait capture (390 x 844 at 2x) from the running game.
"""
import os, sys
from PIL import Image, ImageDraw, ImageFont

OLD, FIRST, REFINED, OUT = sys.argv[1:5]
os.makedirs(OUT, exist_ok=True)
F = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
R = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
BG, INK, SOFT, GOLD = (18, 43, 58), (236, 227, 204), (170, 190, 195), (229, 198, 94)
SCENE = (0, 300, 780, 1330)      # the sea and the boat: under the HUD plate, above the helm control
HELM = (0, 300, 780, 1688)
font = lambda s, bold=True: ImageFont.truetype(F if bold else R, s)


def shot(folder, fit, cam, box):
    p = os.path.join(folder, f"phone-trimaran-{fit}-{cam}.png")
    return Image.open(p).convert("RGB").crop(box) if os.path.exists(p) else None


def board(name, title, note, cols):
    """cols: [(label, image or None, highlighted)], one row"""
    cols = [c for c in cols if c[1] is not None]
    if not cols:
        print(name, "skipped: no captures")
        return
    w = max(im.width for _, im, _ in cols)
    h = max(im.height * w // im.width for _, im, _ in cols)
    out = Image.new("RGB", (len(cols) * (w + 12) + 12, 150 + h + 16), BG)
    d = ImageDraw.Draw(out)
    d.text((18, 16), title, font=font(34), fill=INK)
    d.text((18, 64), note, font=font(21, False), fill=SOFT)
    for i, (label, im, hi) in enumerate(cols):
        x = 12 + i * (w + 12)
        d.text((x + 4, 108), label, font=font(24), fill=GOLD if hi else INK)
        out.paste(im.resize((w, im.height * w // im.width)), (x, 150))
    out.thumbnail((2400, 2400))
    out.save(os.path.join(OUT, name), quality=86)
    print(name, out.size)


for fit, word in (("bare", "as found"), ("full", "fully fitted")):
    for cam, box, what in (("chase", SCENE, "the normal chase camera"), ("quarter", SCENE, "the quarter camera")):
        board(f"b1r_{fit}_{cam}.jpg", f"The Scrap Trimaran {word}, {what} (iPhone 13, noon)",
              "Same position, heading, camera and time in every build. The refinement keeps the first pass's model and adds to it.",
              [("Old Trimaran (main)", shot(OLD, fit, cam, box), False),
               ("Batch 1, first pass", shot(FIRST, fit, cam, box), False),
               ("Batch 1, refined", shot(REFINED, fit, cam, box), True)])

board("b1r_helm.jpg", "At the helm, refined: the bus's driver's station, transplanted aft (iPhone 13, close camera)",
      "Column shroud and signal stalk, a dash pod (gauges, warning lights, rockers, the door lever), pedals, a mirror. The wheel still turns with the HUD wheel.",
      [("First pass, as found", shot(FIRST, "bare", "helm", HELM), False), ("Refined, as found", shot(REFINED, "bare", "helm", HELM), True),
       ("Refined, fully fitted", shot(REFINED, "full", "helm", HELM), True)])
