// Package the skirmish as a portable static page. Offline play uses no server,
// CDN, playlist or file:// module requests.
import { createRequire } from 'node:module';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const { build } = createRequire(import.meta.url)('esbuild');
const root = fileURLToPath(new URL('../', import.meta.url));
const castle = path.join(root, 'games/castlestrike');
const app = path.join(castle, 'skirmish');
const audio = path.join(root, 'assets/audio/sfx');

const clips = {};
for (const file of (await readdir(audio, { recursive: true })).sort()) {
  const format = file.match(/\.(wav|ogg)$/)?.[1];
  if (!format) continue;
  const bytes = await readFile(path.join(audio,file));
  clips[file.replaceAll('\\','/')] = 'data:audio/' + format + ';base64,' + bytes.toString('base64');
}
const common = { absWorkingDir: app, bundle: true, minify: true, write: false, legalComments:'inline', target:'es2022' };
async function bundle(html,js,css,file,other,link){
const output = path.join(root,'dist',file);
const code = await build({ ...common, entryPoints:[js], format:'esm', plugins:[{
  name:'portable-audio',
  setup(bundler) {
    bundler.onLoad({filter:/[\\/]sound-sources\.js$/}, () => ({
      contents: 'const effects = '+JSON.stringify(clips)+'; export const effectUrl=p=>effects[p]; export const MUSIC_TRACKS=[];'
    }));
  },
}] });
const style = await build({ ...common, entryPoints:[css], loader:{'.ttf':'dataurl','.png':'dataurl','.webp':'dataurl','.svg':'dataurl'} });
const notices = await Promise.all(['LICENSE','games/castlestrike/vendor/THREE-LICENSE.txt','games/castlestrike/assets/CINZEL-LICENSE.txt','games/castlestrike/assets/INTER-LICENSE.txt'].map(file=>readFile(path.join(root,file),'utf8')));
const credits = (await readFile(path.join(audio,'credits.html'),'utf8')).split('<main>')[1].split('<p><small>')[0];
const page = (await readFile(path.join(app,html),'utf8'))
  .replace('href="'+other+'"','href="'+link+'"')
  .replace('<link rel="stylesheet" href="'+css+'">', () => '<style>'+style.outputFiles[0].text+'</style>')
  .replace('<script type="module" src="'+js+'"></script>', () => '<script type="module">'+code.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')+'</script>')
  .replace('<!-- licenses -->', () => credits+'<pre>'+notices.join('\n\n').replaceAll('&','&amp;').replaceAll('<','&lt;')+'</pre>');
await mkdir(path.dirname(output), {recursive:true});
await writeFile(output, page);
if(js==='war.js'){
  // Open straight into the experiment while retaining the mode switch offline.
  await writeFile(path.join(root,'dist','Castle-Strike-Frontier.html'),page.replace('<body>','<body data-mode="frontier">'));
}
console.log('Built '+output+' ('+(Buffer.byteLength(page)/1048576).toFixed(1)+' MiB)');
}
await bundle('index.html','war.js','teams.css','Castle-Strike.html','duel.html','Castle-Strike-Duel.html');
await bundle('duel.html','app.js','app.css','Castle-Strike-Duel.html','index.html','Castle-Strike.html');
