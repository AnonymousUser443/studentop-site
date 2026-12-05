// Local packaging only. Never connects to a server or runs a deployment hook.
import { mkdir,copyFile,readFile,writeFile,lstat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const output=process.argv[2];
if(!output||!path.isAbsolute(output))throw new Error('Usage: node scripts/package-photo-api.mjs <new-absolute-output-directory>');
const destination=path.resolve(output);
if(destination===path.parse(destination).root || destination===root || destination.startsWith(path.resolve(root,'public')+path.sep)||destination.startsWith(path.resolve(root,'dist')+path.sep))throw new Error('Private API must not be packaged in a public web root');
const files=['package.json','package-lock.json','server/server.mjs','server/store.mjs','server/progress.mjs','server/photos.mjs','server/published-content.mjs','server/production-gm.mjs','shared/game-settings.mjs','shared/published.mjs','src/content/checkin-overrides.json','src/location/data/map.json','src/location/data/selected_model.json','src/location/vendor/coordinates.mjs','src/location/vendor/model-transform.mjs'];
await mkdir(destination,{recursive:false,mode:0o700});
const manifest=[];
for(const name of files){
  const source=path.join(root,name);if(!(await lstat(source)).isFile())throw new Error('Not a regular file: '+name);
  const target=path.join(destination,name);await mkdir(path.dirname(target),{recursive:true});await copyFile(source,target);
  const bytes=await readFile(target);manifest.push({path:name,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
}
await writeFile(path.join(destination,'api-manifest.json'),JSON.stringify({entry:'server/server.mjs',node:'24+',install:'npm ci --omit=dev',files:manifest},null,2)+'\n');
console.log(JSON.stringify({packaged:true,destination,files:manifest.length,deployed:false,containsUserData:false}));
