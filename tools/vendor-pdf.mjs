// Regenerate locally from npm pack pdfjs-dist@6.5.438 and pdf-lib@1.17.1, no package installation.
// Usage: node tools/vendor-pdf.mjs <directory containing both .tgz archives>
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const out = fileURLToPath(new URL('../site/assets/js/pdf-engine/',import.meta.url));
const archives = process.argv[2];
if (!archives) throw Error('Supply an archive directory');
fs.mkdirSync(out,{recursive:true});
function read(archive, hash) {
  const file = path.resolve(archives, archive+'.tgz');
  if (createHash('sha256').update(fs.readFileSync(file)).digest('hex') !== hash) throw Error('Archive checksum mismatch');
  const tar = (...args) => execFileSync('tar', [...args], {maxBuffer: 8*1024*1024});
  const files = tar('-tf',file).toString().trim().split(/\r?\n/);
  const get = name => tar('-xOf', file, 'package/'+name);
  get.assets = (folder, pattern) => Object.fromEntries(files.filter(f => f.startsWith('package/'+folder+'/') && pattern.test(f)).sort().map(f => [path.basename(f), get(f.slice(8)).toString('base64')]));
  return get;
}
const pdf = read('pdfjs-dist-6.5.438','7461aefcd27c4ef0dd76f9ca5760f09466eb6b3f934432670c12132e7b3d6faa');
const lib = read('pdf-lib-1.17.1','a7cc1eaf12e41e612a7be581162a63b18118aefc01e90f6a1f35347b1f324a1c');
function write(file, license, code) {
  const header = '/*! '+license.join('\n').replaceAll('*/','* /')+'\n*/\n';
  fs.writeFileSync(path.join(out,file), header + code.toString().replace(/\/\/# sourceMappingURL=.*$/m,'').trimEnd()+'\n');
}
for (const name of ['pdf','pdf.worker']) write(name+'.js',[pdf('LICENSE')],pdf(`build/${name}.min.mjs`));
write('writer.js',[lib('LICENSE.md')],lib('dist/pdf-lib.min.js'));
for (const name of ['jbig2','openjpeg']) {
  const file = name+'_nowasm_fallback.js', kind = name.toUpperCase();
  write(file,[pdf('LICENSE'),pdf('wasm/LICENSE_'+kind),pdf('wasm/LICENSE_PDFJS_'+kind)],pdf('wasm/'+file));
}
// The public site serves JS modules, not arbitrary binary font/CMap resources.
write('cmaps.js',[pdf('cmaps/LICENSE')], 'export default '+JSON.stringify(pdf.assets('cmaps',/\.bcmap$/))+';');
write('fonts.js',[pdf('standard_fonts/LICENSE_FOXIT'),pdf('standard_fonts/LICENSE_LIBERATION')], 'export default '+JSON.stringify(pdf.assets('standard_fonts',/\.(pfb|ttf)$/))+';');
