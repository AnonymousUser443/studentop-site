"""Cut individual ginkgo leaves out of the painted bough and scatter them into a
seamless transparent tile used as the xuan-paper print."""
import math
import random
from PIL import Image, ImageFilter

SRC = 'public/assets/activity/ginkgo-bough.webp'
TILE = 1600
OUT = 'public/assets/regions/xuan-leaves.webp'

src = Image.open(SRC).convert('RGBA')
a = src.split()
alpha = a[3]

# Golden leaf bodies: warm, saturated, opaque.
rgb = src.convert('RGB')
px = rgb.load()
w, h = src.size
gold = Image.new('L', (w, h), 0)
gp = gold.load()
for y in range(h):
    for x in range(w):
        r, g, b = px[x, y]
        if a[3].getpixel((x, y)) > 150 and r > 150 and 100 < g < 210 and b < 140 and r > b + 40:
            gp[x, y] = 255

# Keep the leaf plus its painted outline: dilate the golden mask a little.
keep = gold.filter(ImageFilter.MaxFilter(9))

# Candidate leaves from the earlier golden-component scan (tight bboxes + margin).
boxes = [
    (269, 182, 648, 538), (890, 298, 1150, 460), (924, 451, 1139, 631),
    (751, 201, 1104, 304), (1291, 574, 1489, 724), (621, 567, 787, 714),
    (425, 60, 613, 176), (579, 304, 754, 422), (1532, 472, 1655, 593),
    (786, 686, 943, 805), (612, 416, 771, 541),
]

sprites = []
for (x0, y0, x1, y1) in boxes:
    m = 6
    x0, y0, x1, y1 = max(0, x0 - m), max(0, y0 - m), min(w, x1 + m), min(h, y1 + m)
    crop = src.crop((x0, y0, x1, y1))
    mask = keep.crop((x0, y0, x1, y1))
    crop.putalpha(Image.composite(crop.split()[3], Image.new('L', crop.size, 0), mask))
    bbox = crop.split()[3].getbbox()
    if bbox:
        crop = crop.crop(bbox)
    sprites.append(crop)

print('sprites:', [s.size for s in sprites])

random.seed(20261201)
tile = Image.new('RGBA', (TILE, TILE), (0, 0, 0, 0))


def paste_wrapped(img, cx, cy):
    for dx in (-TILE, 0, TILE):
        for dy in (-TILE, 0, TILE):
            tile.alpha_composite(img, (int(cx + dx - img.width / 2), int(cy + dy - img.height / 2)))


# Two passes so leaves feel scattered, not patterned.
for scale in (1.0, 0.72):
    count = 9 if scale == 1.0 else 11
    for _ in range(count):
        sprite = sprites[random.randrange(len(sprites))]
        s = scale * (0.75 + random.random() * 0.5)
        leaf = sprite.resize((max(24, int(sprite.width * s)), max(24, int(sprite.height * s))), Image.LANCZOS)
        leaf = leaf.rotate(random.uniform(0, 360), expand=True, resample=Image.BICUBIC)
        cx = random.uniform(0, TILE)
        cy = random.uniform(0, TILE)
        paste_wrapped(leaf, cx, cy)

tile.save(OUT, 'WEBP', lossless=True, quality=100, method=6)
print('saved', OUT, tile.size)
