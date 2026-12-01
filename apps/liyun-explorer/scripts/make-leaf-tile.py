"""Cut clean ginkgo-leaf sprites from the painted bough (leaves only — twigs and
stems are dark strokes and are naturally excluded), then scatter them densely
into a seamless tile so the paper reads as a pile of fallen leaves."""
import random
from PIL import Image, ImageFilter
import numpy as np
from collections import deque

SRC = 'public/assets/activity/ginkgo-bough.webp'
TILE = 2000
OUT = 'public/assets/regions/xuan-leaves.webp'

src = Image.open(SRC).convert('RGBA')
w, h = src.size
rgb = src.convert('RGB')
px = rgb.load()
alpha = src.split()[3]
ap = alpha.load()

# Golden leaf faces only: warm saturated paint with real alpha. Dark twigs,
# stems and outlines fail this test, so they never enter a sprite.
gold = Image.new('L', (w, h), 0)
gp = gold.load()
for y in range(h):
    for x in range(w):
        r, g, b = px[x, y]
        if ap[x, y] > 150 and r > 150 and 100 < g < 210 and b < 140 and r > b + 40:
            gp[x, y] = 255

arr = np.array(gold) > 127
visited = np.zeros_like(arr, dtype=bool)
H, W = arr.shape
ys, xs = np.nonzero(arr)
comps = []
for y0, x0 in zip(ys, xs):
    if visited[y0, x0]:
        continue
    q = deque([(y0, x0)]); visited[y0, x0] = True
    minx = maxx = x0; miny = maxy = y0; count = 0
    while q:
        cy, cx = q.popleft(); count += 1
        if cx < minx: minx = cx
        if cx > maxx: maxx = cx
        if cy < miny: miny = cy
        if cy > maxy: maxy = cy
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = cx + dx, cy + dy
            if 0 <= nx < W and 0 <= ny < H and arr[ny, nx] and not visited[ny, nx]:
                visited[ny, nx] = True; q.append((ny, nx))
    comps.append((count, minx, miny, maxx, maxy))

# Leaf-shaped faces: big enough, not a thin sliver.
leaves = []
for (count, minx, miny, maxx, maxy) in comps:
    bw, bh = maxx - minx + 1, maxy - miny + 1
    if count < 2500:
        continue
    aspect = bw / bh
    if not 0.35 < aspect < 2.8:
        continue
    leaves.append((count, minx, miny, maxx, maxy))
leaves.sort(reverse=True)
print('leaf faces:', len(leaves), [(c[0], c[3] - c[1] + 1, c[4] - c[2] + 1) for c in leaves[:14]])

# Keep each face plus the painted outline that hugs it (3px halo), nothing else.
halo = gold.filter(ImageFilter.MaxFilter(7))
sprites = []
for (count, minx, miny, maxx, maxy) in leaves:
    m = 3
    x0, y0 = max(0, minx - m), max(0, miny - m)
    x1, y1 = min(w, maxx + 1 + m), min(h, maxy + 1 + m)
    crop = src.crop((x0, y0, x1, y1))
    keep = halo.crop((x0, y0, x1, y1))
    crop.putalpha(Image.composite(crop.split()[3], Image.new('L', crop.size, 0), keep))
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


# Three size passes, overlapping, so the paper reads as a heap of fallen leaves.
for scale, count in ((0.8, 30), (0.58, 38), (0.4, 46)):
    for _ in range(count):
        sprite = sprites[random.randrange(len(sprites))]
        s = scale * (0.75 + random.random() * 0.5)
        leaf = sprite.resize((max(26, int(sprite.width * s)), max(26, int(sprite.height * s))), Image.LANCZOS)
        leaf = leaf.rotate(random.uniform(0, 360), expand=True, resample=Image.BICUBIC)
        paste_wrapped(leaf, random.uniform(0, TILE), random.uniform(0, TILE))

tile.save(OUT, 'WEBP', lossless=True, quality=100, method=6)
print('saved', OUT, tile.size)

