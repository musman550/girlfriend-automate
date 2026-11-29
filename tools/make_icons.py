#!/usr/bin/env python3
"""Generates all PNG icons and the social card from code (no binary assets in git history needed)."""
from PIL import Image, ImageDraw, ImageFont

INDIGO = (79, 70, 229)
AMBER = (251, 191, 36)
WHITE = (255, 255, 255)
S = 1024


def glyph(d, ox=0, oy=0, k=1.0):
    """Chat bubble with three dots and a sparkle, designed on a 1024 grid."""
    def P(x, y): return (ox + x * k, oy + y * k)
    d.rounded_rectangle([P(250, 300), P(774, 640)], radius=90 * k, fill=WHITE)
    d.polygon([P(330, 620), P(330, 780), P(470, 640)], fill=WHITE)
    for cx in (390, 512, 634):
        d.ellipse([P(cx - 34, 470 - 34), P(cx + 34, 470 + 34)], fill=INDIGO)
    cx, cy, r = 760, 270, 110
    d.polygon([P(cx, cy - r), P(cx + r * .28, cy - r * .28), P(cx + r, cy), P(cx + r * .28, cy + r * .28),
               P(cx, cy + r), P(cx - r * .28, cy + r * .28), P(cx - r, cy), P(cx - r * .28, cy - r * .28)], fill=AMBER)


def icon(rounded):
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if rounded:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=230, fill=INDIGO)
    else:
        d.rectangle([0, 0, S, S], fill=INDIGO)
    glyph(d, 0, 20, 1.0)
    return im


def save(im, name, size):
    im.resize((size, size), Image.LANCZOS).save(name)


rounded, full = icon(True), icon(False)
save(rounded, "docs/assets/icon-192.png", 192)
save(rounded, "docs/assets/icon-512.png", 512)
save(full, "docs/assets/icon-maskable-512.png", 512)
save(full, "docs/assets/apple-touch-icon.png", 180)
save(rounded, "docs/assets/favicon-32.png", 32)
save(rounded, "desktop/build/icon.png", 1024)

# social card 1200x630
W, H = 1200, 630
card = Image.new("RGB", (W, H), INDIGO)
d = ImageDraw.Draw(card)
for y in range(H):  # simple vertical gradient
    t = y / H
    d.line([(0, y), (W, y)], fill=(int(79 + 40 * t), int(70 - 20 * t), int(229 - 40 * t)))
logo = rounded.resize((300, 300), Image.LANCZOS)
d.rounded_rectangle([84, 159, 396, 471], radius=78, outline=(255, 255, 255), width=6)
card.paste(logo, (90, 165), logo)
bold = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
reg = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
d.text((440, 190), "Girlfriend Automate", font=ImageFont.truetype(bold, 58), fill=WHITE)
d.text((440, 280), "AI replies for the people you love.", font=ImageFont.truetype(reg, 36), fill=(224, 222, 255))
d.text((440, 335), "Always honest. Always labelled as AI.", font=ImageFont.truetype(reg, 36), fill=(224, 222, 255))
d.text((440, 440), "Android  |  iPhone  |  Windows", font=ImageFont.truetype(bold, 30), fill=AMBER)
d.text((440, 485), "macOS  |  Linux  |  Web app", font=ImageFont.truetype(bold, 30), fill=AMBER)
card.save("docs/assets/og-image.png")
print("icons ok")
