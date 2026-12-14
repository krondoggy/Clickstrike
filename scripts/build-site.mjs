// Build just Frontier. Old entry points are bookmarks only.
import { createRequire } from 'node:module';
import { copyFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const { build } = createRequire(import.meta.url)('esbuild');

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'dist/site');
const game = 'games/castlestrike/skirmish';
const source = name => readFile(path.join(root, name), 'utf8');
async function copy(name) {
  const target = path.join(output, name);
  await mkdir(path.dirname(target), {recursive:true});
  await copyFile(path.join(root, name), target);
}

await rm(output, {recursive:true, force:true});
const result = await build({
  absWorkingDir:root, entryPoints:[game+'/war.js', game+'/teams.css'],
  outdir:path.join(output, game), bundle:true, minify:true, target:'es2022',
  format:'esm', metafile:true, legalComments:'inline',
  entryNames:'[name]-[hash]', assetNames:'art/[name]-[hash]',
  loader:{'.ttf':'file','.png':'file','.webp':'file','.svg':'file'},
  // Frontier only plays effects. Leave the legacy soundtrack out of the site.
  plugins:[{name:'effects-only', setup(builder){
    builder.onLoad({filter:/[\\/]music[\\/]playlist\.js$/}, () => ({contents:'export default [];'}));
  }}],
});
const outputs = Object.entries(result.metafile.outputs);
let html = await source(game+'/index.html');
// Load signaling only after a player creates or joins a friendly battle.
// Keep existing offline development checkouts usable without PeerJS.
let peer;
try { peer = createRequire(import.meta.url).resolve('peerjs/dist/peerjs.min.js'); }
catch(error) { if(process.env.CI || error.code!=='MODULE_NOT_FOUND')throw error; }
if(peer){
  const script='peerjs-1.5.5.min.js';
  await copyFile(peer,path.join(output,game,script));
  html=html.replace('<html lang="en"', '<html lang="en" data-peer="'+script+'"');
}
// Pages can link to a hosted arena. Serve the lobby and game together
// there so browser sessions never depend on third-party cookies.
if(process.env.ARENA_URL){
  const arena=new URL(process.env.ARENA_URL);
  if(arena.protocol!=='https:'||arena.pathname!=='/'||arena.username||arena.password||arena.search||arena.hash){
    throw Error('ARENA_URL must be the HTTPS origin of a Castle Strike server.');
  }
  html=html.replace('id="online"', 'id="online" data-host="'+arena.origin+'"');
}
for (const file of ['war.js','teams.css']) {
  const match = outputs.find(([,meta]) => meta.entryPoint === game+'/'+file);
  if (!match || !html.includes('"'+file+'"')) throw new Error('Missing entry '+file);
  html = html.replace('"'+file+'"', '"'+path.basename(match[0])+'"');
}
const licenses = ['LICENSE','games/castlestrike/vendor/THREE-LICENSE.txt',
  'games/castlestrike/assets/CINZEL-LICENSE.txt','games/castlestrike/assets/INTER-LICENSE.txt'];
if(peer)licenses.push('node_modules/peerjs/LICENSE');
const text = (await Promise.all(licenses.map(source))).join('\n\n');
html = html.replace('<!-- licenses -->', () =>
  '<a href="../../../assets/audio/sfx/credits.html" target="_blank" rel="noopener">Sound credits</a><pre>'+
  text.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</pre>');
await writeFile(path.join(output, game, 'index.html'),html);

for (const file of ['index.html','404.html','favicon.svg','.nojekyll','LICENSE']) await copy(file);
const audio = 'assets/audio/sfx';
for (const file of await readdir(path.join(root,audio),{recursive:true})) {
  if (/\.(wav|ogg)$/.test(file) || file==='credits.html') await copy(path.join(audio,file));
}
const redirect = await source('index.html');
for (const file of ['games/clickstrike/index.html','games/castlestrike/index.html',game+'/duel.html']) {
  const relative = path.posix.relative(path.posix.dirname(file),game) || '.';
  await mkdir(path.join(output,path.dirname(file)),{recursive:true});
  await writeFile(path.join(output,file),redirect.replace('href="'+game+'/"','href="'+relative+'/"'));
}
console.log('Built Castle Strike Frontier in dist/site');
