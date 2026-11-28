#!/usr/bin/env python3
"""Draws the app icon (a cream shipping box on a sage-green tile) and writes every size the PWA needs
into public/. Needs Pillow:  pip install pillow   -   run from erp-frontend:  python scripts/make-icons.py
Change GREEN_* / the box colours below to re-colour the icon."""
import os
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), '..', 'public')
GREEN_TOP, GREEN_BOTTOM = (154, 157, 111), (88, 92, 60)      # background gradient
BOX_TOP, BOX_LEFT, BOX_RIGHT = (252, 248, 235), (232, 224, 196), (208, 198, 160)
BOX_EDGE = (98, 101, 68)
MASTER = 2048   # drawn big, then shrunk: smooth edges


def tile(rounded: bool, box_scale: float) -> Image.Image:
    """One icon at MASTER x MASTER. rounded=True -> rounded corners on a transparent background ('any' icon);
    rounded=False -> full-bleed square (maskable / Apple icons, which the system crops itself)."""
    s = MASTER
    # diagonal gradient background
    bg = Image.new('RGB', (s, s))
    px = bg.load()
    for y in range(s):
        for x in range(s):
            t = (x + y) / (2 * s - 2)
            px[x, y] = tuple(round(GREEN_TOP[i] + (GREEN_BOTTOM[i] - GREEN_TOP[i]) * t) for i in range(3))
    img = bg.convert('RGBA')

    # the box (an isometric cube), centred. Coordinates are on a 512 grid.
    k = s / 512
    def P(x, y):
        return ((256 + (x - 256) * box_scale) * k, (256 + (y - 256) * box_scale) * k)
    top, ur, lr, bot, ll, ul, c = P(256, 140), P(354, 198), P(354, 314), P(256, 372), P(158, 314), P(158, 198), P(256, 256)
    d = ImageDraw.Draw(img)
    # soft ground shadow
    shadow = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).ellipse([P(176, 372)[0], P(176, 372)[1] - 22 * k, P(336, 372)[0], P(176, 372)[1] + 30 * k], fill=(0, 0, 0, 55))
    img = Image.alpha_composite(img, shadow)
    d = ImageDraw.Draw(img)
    d.polygon([ul, top, ur, c], fill=BOX_TOP)          # lid
    d.polygon([ul, c, bot, ll], fill=BOX_LEFT)         # left side
    d.polygon([ur, c, bot, lr], fill=BOX_RIGHT)        # right side
    w = max(2, round(7 * k * box_scale))
    for a, b in [(ul, top), (top, ur), (ur, lr), (lr, bot), (bot, ll), (ll, ul), (ul, c), (ur, c), (c, bot)]:
        d.line([a, b], fill=BOX_EDGE, width=w, joint='curve')
    for p in (ul, top, ur, lr, bot, ll, c):             # round the joints
        d.ellipse([p[0] - w / 2, p[1] - w / 2, p[0] + w / 2, p[1] + w / 2], fill=BOX_EDGE)
    # packing tape on the lid
    tape = [P(213.9, 164.9), P(311.9, 222.9), P(298.1, 231.1), P(200.1, 173.1)]   # a band across the lid, edge to edge
    d.polygon(tape, fill=(163, 166, 118))

    if rounded:
        mask = Image.new('L', (s, s), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, s - 1, s - 1], radius=int(s * 0.225), fill=255)
        img.putalpha(mask)
    return img


def save(img: Image.Image, name: str, size: int):
    path = os.path.join(OUT, name)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.resize((size, size), Image.LANCZOS).save(path, optimize=True)
    print('wrote', os.path.relpath(path), f'{size}x{size}')


any_icon = tile(rounded=True, box_scale=1.32)          # bigger box: the rounded tile has no crop
maskable = tile(rounded=False, box_scale=1.2)          # box stays inside the 80% safe zone
for size in (192, 512):
    save(any_icon, f'icons/icon-{size}.png', size)
    save(maskable, f'icons/icon-maskable-{size}.png', size)
save(maskable, 'apple-touch-icon.png', 180)            # iOS rounds the corners itself
save(any_icon, 'favicon-32.png', 32)
save(any_icon, 'favicon-48.png', 48)
ico = any_icon.resize((64, 64), Image.LANCZOS)
ico.save(os.path.join(OUT, 'favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
print('wrote public/favicon.ico')
