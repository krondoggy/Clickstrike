// Run after npm run build:castle, using the same browser as teams-browser.mjs.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { FRONTIER_KEY } from '../skirmish/frontier.js';
import { KEY } from '../skirmish/lineup.js';

const modulePath=process.env.PLAYWRIGHT_MODULE;
const {chromium}=await import(modulePath?pathToFileURL(modulePath).href:'playwright');
const browser=await chromium.launch({
  headless:true,
  ...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{channel:'chrome'}),
  args:['--enable-webgl','--ignore-gpu-blocklist','--use-angle=swiftshader','--enable-unsafe-swiftshader'],
});
const errors=[];
const url=new URL('../../../dist/Castle-Strike-Frontier.html',import.meta.url).href;
async function check(width,height,touch){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,offline:true,reducedMotion:touch?'reduce':'no-preference'});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Network request '+r.url());});
  const click=selector=>touch?page.tap(selector):page.click(selector);
  const ready=()=>page.waitForFunction(()=>window.castleStrike?.battlefield?.renderedState&&!castleStrike.battlefield.cameraTarget);
  const crew=()=>page.evaluate(()=>castleStrike.state.muster.leaders[0].peasants.map(p=>p.job));
  const shot=async name=>{
    if(process.env.CASTLE_SCREENSHOTS)await page.screenshot({path:'test-results/frontier-'+width+'-'+name+'.png'});
  };
  await page.goto(url);
  await page.waitForFunction(()=>window.castleStrike);
  assert.equal(await page.getAttribute('#modes [aria-current]','data-mode'),'frontier');
  await page.evaluate(key=>localStorage.setItem(key,'untouched'),KEY);
  await click('#new');
  await ready();
  await shot('base');
  assert.equal(await page.evaluate(()=>castleStrike.battlefield.bases.length),6);
  assert.ok(await page.evaluate(()=>castleStrike.battlefield.baseOnly));
  assert.equal(await page.locator('#sites button:visible').count(),5);
  await click('[data-work=hall]');
  await click('[data-hire=lumber]');
  assert.equal(await page.textContent('#keep-gold'),'225');
  assert.equal(await page.textContent('#staff'),'5 / 10');
  await click('#refund-worker');
  await click('[data-hire=gold]');
  await click('#keep-panel .close');
  await click('#sites [data-assign=lumber]');
  assert.equal((await crew()).filter(j=>j==='lumber').length,2);
  await click('#harvest [data-assign=gold]');
  assert.equal((await crew()).filter(j=>j==='gold').length,4);
  await click('[data-unit=footman]');
  await ready();
  const board=await page.locator('#board').boundingBox();
  const x=board.x+board.width*.75,y=board.y+board.height*.47;
  if(touch)await page.touchscreen.tap(x,y);
  else await page.mouse.click(x,y);
  assert.equal(await page.textContent('#lumber'),'80');
  assert.equal(await page.textContent('#gold'),'130');
  await click('#undo');
  assert.equal(await page.textContent('#lumber'),'100');
  await click('#redo');
  await click('#march');
  await page.waitForFunction(()=>castleStrike.state.wave===1);
  await click('#homeland');
  await ready();
  await page.locator('#wave-flash').waitFor({state:'hidden'});
  await page.locator('#message').waitFor({state:'hidden'});
  await page.evaluate(()=>castleStrike.game.update(15-castleStrike.state.time));
  await page.waitForFunction(()=>{
    const label=document.getElementById('preview-label');
    return label.textContent.includes('Returning')&&getComputedStyle(label).visibility==='visible';
  });
  assert.equal(await page.textContent('#lumber'),'80');
  assert.equal(await page.textContent('#gold'),'130');
  await shot('working');
  await page.evaluate(()=>castleStrike.game.update(21.6-castleStrike.state.time));
  await page.waitForFunction(()=>document.getElementById('lumber').textContent==='104');
  await shot('deposit');
  await click('#home');
  const before=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).muster,FRONTIER_KEY);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),KEY),'untouched');
  await page.reload();
  await click('#continue');
  await ready();
  assert.equal((await crew()).length,5);
  assert.ok(await page.evaluate(()=>castleStrike.state.muster.leaders[0].lumber)>=before.leaders[0].lumber);
  await click('#home');
  await page.evaluate(key=>localStorage.removeItem(key),KEY);
  await click('#modes [data-mode=skirmish]');
  await page.waitForFunction(()=>window.castleStrike&&document.querySelector('#modes [aria-current]').dataset.mode==='skirmish');
  assert.equal(await page.isVisible('#continue'),false);
  await click('#modes [data-mode=frontier]');
  await page.waitForSelector('#continue');
  await page.close();
  console.log('Frontier '+width+'x'+height+' passed');
}
try{
  await check(1366,768,false);
  await check(390,844,true);
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
