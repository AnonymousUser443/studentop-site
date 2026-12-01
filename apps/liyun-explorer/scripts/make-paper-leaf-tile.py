"""Turn the ImageGen 'ginkgo leaf pile' output into a seamless square tile for
the xuan-paper overlay. Mirror tiling removes the seams.

Usage: python scripts/make-paper-leaf-tile.py <source.png> [--out <path>]
"""
import sys
from PIL import Image

SRC = sys.argv[1]
OUT = 'public/assets/regions/xuan-leaves.webp'
if '--out' in sys.argv:
    OUT = sys.argv[sys.argv.index('--out') + 1]

im = Image.open(SRC).convert('RGB')
w, h = im.size
# 2x2 mirrored block: edges match by construction.
block = Image.new('RGB', (w * 2, h * 2))
block.paste(im, (0, 0))
block.paste(im.transpose(Image.FLIP_LEFT_RIGHT), (w, 0))
block.paste(im.transpose(Image.FLIP_TOP_BOTTOM), (0, h))
block.paste(im.transpose(Image.ROTATE_180), (w, h))
side = min(w * 2, h * 2)
left = (block.width - side) // 2
top = (block.height - side) // 2
tile = block.crop((left, top, left + side, top + side)).resize((2000, 2000), Image.LANCZOS)
tile.save(OUT, 'WEBP', quality=90, method=6)
print('saved', OUT, tile.size)
