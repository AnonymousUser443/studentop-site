import { createHash } from 'node:crypto';
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
const digest = (value) => createHash('sha256').update(value).digest('base64');

// The gallery is independent of the presentation. Include the public files used
// in the deck's CSS and both in-deck recordings along with all Vite output.
/** @returns {import('vite').Plugin} */
export function deckAssets() {
  return {
    name: 'defense-deck-assets',
    apply: 'build',
    async writeBundle({ dir }, bundle) {
      const output = resolve(dir ?? 'dist');
      const files = new Set(Object.keys(bundle).filter((name) => name.startsWith('assets/')));
      for (const name of files) {
        if (!name.endsWith('.css')) continue;
        const css = await readFile(join(output, name), 'utf8');
        for (const [, path] of css.matchAll(/url\(['"]?\.\.\/((?:fonts|emblems)\/[\w.-]+)['"]?\)/g)) files.add(path);
      }
      const videos = await readdir(join(output, 'media'));
      videos.filter((name) => name.endsWith('.mp4')).forEach((name) => files.add(`media/${name}`));
      const assets = await Promise.all([...files].sort().map(async (path) => {
        const bytes = await readFile(join(output, path));
        return { path, bytes: bytes.length, integrity: `sha256-${digest(bytes)}` };
      }));
      const html = join(output, 'index.html');
      const original = await readFile(html, 'utf8');
      const worker = await readFile(join(output, 'deck-cache.js'));
      const version = createHash('sha256').update(original).update(worker).update(JSON.stringify(assets)).digest('hex').slice(0, 24);
      const manifest = `assets/deck-${version}.json`;
      const document = original.replace('</head>', `  <meta name="deck-manifest" content="${manifest}" />\n  </head>`);
      assets.unshift({ path: './', bytes: Buffer.byteLength(document), integrity: `sha256-${digest(document)}` });
      await writeFile(join(output, manifest), JSON.stringify({ version, assets }));
      await writeFile(html, document);
    },
  };
}
