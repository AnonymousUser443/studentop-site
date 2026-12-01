"""Generate the xuan-paper ornament tile: ginkgo leaves, mountain ridges and river
lines drawn on a transparent 1400x1400 tile. Motifs are drawn with wrap-around
offsets so the tile repeats seamlessly. Ink tones stay faint (8-16% alpha) so the
paper still reads as paper."""
import math
import random
from PIL import Image, ImageDraw, ImageFilter

TILE = 1400
SS = 2  # supersample for smooth edges
SIZE = TILE * SS
random.seed(20261201)

img = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
draw = ImageDraw.Draw(img)


def wrap_draw(x, y, fn):
    """Draw a motif at the primary position and wrapped across tile edges."""
    for dx in (-SIZE, 0, SIZE):
        for dy in (-SIZE, 0, SIZE):
            fn(x + dx, y + dy)


def ridge(x0, base, amp, phase, step=14, alpha=26, width=3):
    pts = []
    x = x0
    while x <= SIZE + step:
        t = x / SIZE * math.tau
        y = base + amp * math.sin(t * 2.0 + phase) * .6 \
            + amp * .55 * math.sin(t * 5.0 + phase * 1.7) \
            + amp * .22 * math.sin(t * 11.0 + phase * .6)
        pts.append((x, y))
        x += step
    draw.line(pts, fill=(91, 102, 74, alpha), width=width, joint='curve')


def river(x0, y0, amp, phase, alpha=18, width=4):
    pts = []
    for i in range(121):
        t = i / 120
        x = x0 + t * SIZE * 1.4
        y = y0 + amp * math.sin(t * math.tau * 1.6 + phase) + amp * .35 * math.sin(t * math.tau * 3.7 + phase)
        pts.append((x, y))
    draw.line(pts, fill=(96, 112, 84, alpha), width=width, joint='curve')


def ginkgo(cx, cy, size, angle, alpha=30, stem=True):
    """Fan-shaped ginkgo leaf: two lobes with a notch, plus a short stem."""
    def leaf(ox, oy):
        rot = math.radians(angle)
        def p(r, a):
            return (ox + r * math.cos(a + rot), oy + r * math.sin(a + rot))
        lobe1 = [p(size, math.radians(-74) + math.radians(k) * 0) for k in [0]]
        # outer arc from -74deg to -9deg, notch at 0, arc 9deg..74deg
        arc1 = [p(size, math.radians(-74 + k * 13)) for k in range(6)]
        arc2 = [p(size, math.radians(9 + k * 13)) for k in range(6)]
        fan = [(ox, oy)] + arc1 + [(ox, oy)] + arc2
        draw.polygon(fan, fill=(88, 100, 64, alpha))
        # ribs
        for a in (-58, -30, 30, 58):
            draw.line([ (ox, oy), p(size * .88, math.radians(a)) ], fill=(80, 92, 60, alpha + 12), width=max(2, size // 40))
        if stem:
            draw.line([ (ox, oy), p(size * .30, math.radians(180)) ], fill=(80, 92, 60, alpha + 10), width=max(2, size // 32))
    wrap_draw(cx, cy, leaf)


# Fine mountain ridges, a long river, then ginkgo leaves
ridge(0, SIZE * 0.30, SIZE * 0.05, 1.2, alpha=44, width=3)
ridge(0, SIZE * 0.36, SIZE * 0.035, 3.8, alpha=34, width=2)
river(0, SIZE * 0.62, SIZE * 0.035, .4, alpha=32, width=5)
river(0, SIZE * 0.66, SIZE * 0.028, 2.1, alpha=24, width=3)

leaves = [
    (250, 180, 120, -18), (1080, 260, 100, 24), (640, 520, 90, 8),
    (180, 900, 110, -6), (1180, 1020, 130, 12), (760, 1180, 95, -30),
    (420, 1240, 80, 40), (1240, 700, 85, -40),
]
for cx, cy, s, a in leaves:
    ginkgo(cx * SS, cy * SS, s * SS, a, alpha=58)

# Soften slightly so the motifs sit under the fibres like printed washes
img = img.filter(ImageFilter.GaussianBlur(SS * 1.2))
img = img.resize((TILE, TILE), Image.LANCZOS)
img.save('public/assets/regions/xuan-ornament.webp', 'WEBP', lossless=True, quality=100, method=6)
print('saved', img.size)

