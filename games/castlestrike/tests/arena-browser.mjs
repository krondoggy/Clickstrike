// Two independent cookie jars and the actual built game served by Node.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { FRONTIER_KEY } from '../skirmish/frontier.js';
import { teams } from '../skirmish/lineup.js';

const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(process.env.PLAYWRIGHT_MODULE).href:'playwright');
const dir=await mkdtemp(path.join(tmpdir(),'castle-arena-browser-'));
process.env.ARENA_FILE=path.join(dir,'profiles.json');
process.env.PORT='0';
process.env.HOST='127.0.0.1';
process.argv.push('--site');
const {server}=await import('../../../scripts/serve.mjs');
if(!server.listening)await once(server,'listening');
const url='http://127.0.0.1:'+server.address().port+'/games/castlestrike/skirmish/';
const errors=[];
let browser;
try{
  browser=await chromium.launch({
    headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{channel:'chrome'}),
    args:['--enable-webgl','--ignore-gpu-blocklist','--use-angle=swiftshader','--enable-unsafe-swiftshader'],
  });
  async function join(name,faction,mobile){
    const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:800},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'});
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
    p.on('requestfailed',r=>console.error(name,r.url(),r.failure()));
    await p.goto(url);
    await p.click('#menu [data-faction="'+faction+'"]');
    // New players land on the vs AI tab. Commanders are created on the
    // Online tab before the lobby opens.
    assert.equal(await p.getAttribute('#mode-ai','aria-selected'),'true');
    assert.ok(await p.isVisible('#ranked-ai'));
    assert.ok(await p.isHidden('#new'));
    await p.click('#mode-online');
    await p.waitForSelector('#commander:not([hidden])');
    assert.ok(await p.isHidden('#online'));
    await p.fill('#commander-name',name);
    await p.click('#commander .gold');
    await p.waitForSelector('#lobby[open] #identity');
    assert.match(await p.innerText('#identity'),new RegExp(name));
    assert.match(await p.innerText('#commander-card'),new RegExp(name));
    assert.ok(await p.isVisible('#online'));
    assert.ok(await p.locator('#lobby').evaluate(el=>el.scrollWidth<=el.clientWidth));
    return p;
  }
  const [a,b]=await Promise.all([join('Amber','alliance',false),join('Briar','grove',true)]);
  // Friend invites reuse the commander instead of asking for a name again.
  await a.click('#lobby .close');
  await a.click('#invite');
  await a.waitForSelector('#friendly[open] #friend-as:not([hidden])');
  assert.match(await a.innerText('#friend-as'),/Amber/);
  assert.ok(await a.isHidden('#friend-name'));
  assert.ok(await a.isHidden('#friend-avatars'));
  await a.click('#friendly .close');
  await a.click('#online');
  await a.waitForSelector('#lobby[open] #identity');
  const saved=teams({frontier:true,teamSize:1,seed:369}).serialize();
  await b.evaluate(([key,save])=>localStorage.setItem(key,save),[FRONTIER_KEY,saved]);
  await b.reload();
  await b.click('#online');
  await b.waitForSelector('#identity');
  await a.click('[data-format="2"]');
  await a.click('[data-challenge="Briar"]');
  await b.waitForSelector('[data-accept]');
  assert.match(await b.innerText('#invites'),/2v2.*Amber/);
  await b.click('[data-accept]');
  await a.click('#briefing #begin');
  await a.waitForFunction(()=>document.querySelector('#brief-status').textContent.includes('Waiting'));
  assert.equal(await a.evaluate(()=>!!castleStrike.state),false);
  await b.click('#briefing #begin');
  const playing=p=>p.waitForFunction(()=>window.castleStrike?.game?.online&&castleStrike.state.muster.tick>0);
  await Promise.all([playing(a),playing(b)]);
  console.log('Both commanders joined the same ranked battle.');
  // The server draws both factions, and they always differ.
  const drawn=await Promise.all([a,b].map(p=>p.evaluate(()=>castleStrike.state.faction)));
  assert.notEqual(drawn[0],drawn[1]);
  for(const [player,job] of [[a,'gold'],[b,'lumber']]){
    assert.equal(await player.evaluate(()=>castleStrike.state.muster.teamSize),2);
    assert.ok(await player.isHidden('#speed'));
    assert.ok(await player.isHidden('#pause'));
    await player.click('#keep');
    await player.click('[data-hire="'+job+'"]');
    await player.waitForFunction(j=>castleStrike.state.muster.leaders[0].peasants[0]?.job===j,job);
    await player.click('#keep-panel .close');
  }
  await a.waitForFunction(()=>castleStrike.state.muster.leaders[3].peasants[0]?.job==='lumber');
  await b.waitForFunction(()=>castleStrike.state.muster.leaders[3].peasants[0]?.job==='gold');
  const recruit=await a.evaluate(()=>document.querySelector('#roster [data-unit]').dataset.unit);
  await a.click('#roster [data-unit="'+recruit+'"]');
  await a.waitForFunction(()=>!castleStrike.battlefield.cameraTarget);
  const yard=await a.locator('#board').boundingBox();
  await a.mouse.click(yard.x+yard.width*.74,yard.y+yard.height*.44);
  await b.waitForFunction(id=>castleStrike.state.muster.leaders[3].slots.some(unit=>unit?.id===id),recruit);
  await b.reload();
  await playing(b);
  assert.equal(await b.evaluate(()=>castleStrike.state.muster.leaders[0].peasants[0].job),'lumber');
  assert.equal(await a.evaluate(key=>localStorage.getItem(key),FRONTIER_KEY),null);
  console.log('Orders reached the opposite camp and survived a reload.');
  await b.click('#home');
  await b.click('#accept');
  await Promise.all([a.waitForSelector('#result[open]'),b.waitForSelector('#result[open]')]);
  assert.equal(await a.innerText('#outcome').then(t=>t.toLowerCase()),'victory');
  assert.match(await a.textContent('#reason'),/1016 Elo/);
  assert.match(await b.textContent('#reason'),/984 Elo/);
  await b.click('#back');
  await b.click('#mode-ai');
  await b.click('#continue');
  assert.deepEqual(await b.evaluate(()=>[castleStrike.state.muster.seed,castleStrike.state.muster.teamSize]),[369,1]);
  await b.close();
  await a.click('#back');
  await a.click('#online');
  await a.click('[data-panel="ladder"]');
  await a.click('#formats [data-format="2"]');
  assert.deepEqual(await a.locator('#standings b').allTextContents(),['Amber','Briar']);
  await a.click('#formats [data-format="1"]');
  // Every commander is listed from the start, even before a 1v1 battle.
  assert.deepEqual(await a.locator('#standings b').allTextContents(),['Amber','Briar']);
  await a.click('#formats [data-format="ai"]');
  assert.match(await a.innerText('#standings'),/No wins yet/);
  // The landing page's leaderboard reads the public summary.
  await a.click('#lobby .close');
  await a.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
  await a.click('#hall [data-board-size="2"]');
  await a.waitForFunction(()=>document.querySelectorAll('#hall-list b').length===2);
  assert.deepEqual(await a.locator('#hall-list b').allTextContents(),['Amber','Briar']);
  assert.match(await a.innerText('#hall-live'),/online/);
  assert.deepEqual(errors,[]);
  console.log('Resignation, ratings and separate leaderboards passed.');
}finally{
  await browser?.close();
  server.close();
  await rm(dir,{recursive:true,force:true});
}
