"""Compose the fleet line-up boards (docs/reforged/reopened/screens/concept_fleet_*.jpg) from the per-vessel
orthographic renders in previews/lineup_<vessel>/ (same ortho scale, so the four are at one scale).
    python3 creative/3d-reforged/concepts/compose_lineup.py
"""
import os
from PIL import Image, ImageDraw, ImageFont
D = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(D, "..", "..", "..", "docs", "reforged", "reopened", "screens")
names = [("skiff", "Patchwork Skiff · built (benchmark)"), ("trimaran", "Scrap Trimaran · concept"), ("brig", "Salt Brig · concept"), ("ironwake", "Ironwake · concept")]
F, R = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
f, f2, f3 = ImageFont.truetype(F, 26), ImageFont.truetype(F, 34), ImageFont.truetype(R, 24)
note = {"quarter": "Same scale for all four. The skiff's billboard sail is drawn by the game, so it is not in her model file.",
        "side": "Side-on, the Brig's sign sails are edge-on, as square sails are. The skiff's sail is drawn by the game, not in her model."}
os.makedirs(OUT, exist_ok=True)
for view in ("quarter", "side"):
    ims = [Image.open(os.path.join(D, "previews", f"lineup_{n}", f"v_{view}.jpg")).convert("RGB") for n, _ in names]
    w, h = ims[0].size
    out = Image.new("RGB", (w * 4 + 50, h + 170), (18, 43, 58))
    d = ImageDraw.Draw(out)
    d.text((20, 16), f"The fleet at one scale ({view} view): the skiff as built, the other three as concept blockouts", font=f2, fill=(236, 227, 204))
    d.text((20, 62), note[view], font=f3, fill=(170, 190, 195))
    for i, (im, (n, t)) in enumerate(zip(ims, names)):
        x = 10 + i * (w + 10)
        out.paste(im, (x, 150))
        d.rectangle([x, 150, x + w, 190], fill=(18, 43, 58))
        d.text((x + 10, 154), t, font=f, fill=(229, 198, 94) if i == 0 else (236, 227, 204))
    out.thumbnail((2400, 2400))
    out.save(os.path.join(OUT, f"concept_fleet_{view}.jpg"), quality=84)
    print(view, out.size)
