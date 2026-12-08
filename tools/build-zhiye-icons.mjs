// Render the themed application artwork to transparent WebP for the web shell.
// Requires ImageMagick 7. The separate theme-manager illustration shares the same icon directory.
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { artwork, stickerSvg } from './zhiye-sticker-art.mjs';

const target = fileURLToPath(new URL('../site/assets/img/themes/zhiye/icons/', import.meta.url));
mkdirSync(target, { recursive: true });
for (const [id, drawing] of Object.entries(artwork)) {
  const out = path.join(target, id + '.webp');
  const result = spawnSync('magick', [
    '-background', 'none', 'svg:-', '-resize', '128x128', '-define', 'webp:lossless=true', '-strip', out
  ], { input: stickerSvg(drawing), encoding: 'utf8', windowsHide: true });
  if (result.error || result.status !== 0) throw new Error('Failed to write ' + id + ': ' + (result.error || result.stderr));
}
console.log('Rendered ' + Object.keys(artwork).length + ' Zhiye icons.');
