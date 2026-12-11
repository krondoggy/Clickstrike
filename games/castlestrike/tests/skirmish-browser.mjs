// Build the offline page before this smoke test. No dev server is needed.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { SAVE_KEY } from '../skirmish/muster.js';

const modulePath = process.env.PLAYWRIGHT_MODULE;
const { chromium } = await import(modulePath ? pathToFileURL(modulePath).href : 'playwright');
const browser = await chromium.launch({
  headless: true,
  ...(process.env.BROWSER_EXECUTABLE ? { executablePath: process.env.BROWSER_EXECUTABLE } : { channel: 'chrome' }),
  args: ['--enable-webgl', '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const url = new URL('../../../dist/Castle-Strike-Duel.html', import.meta.url).href;
const errors = [];

function observe(page) {
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => { if (/^https?:/.test(r.url())) errors.push('External request ' + r.url()); });
  page.setDefaultTimeout(20000);
}
async function fits(page) {
  const clipped = await page.evaluate(() => {
    const controls = document.querySelectorAll('#plots button, #options button, #march, #watch, #gold');
    return [...controls].filter(b => {
      const r = b.getBoundingClientRect();
      return !r.width || !r.height || r.x < 0 || r.y < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1;
    }).map(b=>b.outerHTML.slice(0,65));
  });
  assert.deepEqual(clipped, []);
}

try {
  const context = await browser.newContext({ viewport: {width:1440,height:900}, offline:true });
  const page = await context.newPage();
  observe(page);
  const click = selector => page.locator(selector).click();
  await page.goto(url);
  await page.waitForFunction(() => !!window.castleStrike);
  await page.evaluate(() => localStorage.setItem('castlestrike-v2-save','classic'));
  await click('#menu .help');
  await click('#guide .gold');
  await click('#new');
  await page.waitForFunction(()=>castleStrike.battlefield?.renderer?.info.render.frame > 1);
  assert.ok(await page.locator('#march').isDisabled());
  await fits(page);
  await click('[data-build="hall"]');
  await click('[data-build="range"]');
  await click('[data-slot="0"]');
  await click('#move');
  await click('[data-slot="3"]');
  await click('[data-slot="3"]');
  await click('#move');
  await click('[data-slot="0"]');
  assert.equal(await page.locator('#gold').textContent(),'20');
  assert.ok(await page.evaluate(async () => {
    await castleStrike.audio.effectsReady;
    return castleStrike.audio.effectBuffers.size >= 20 && !castleStrike.audio.effectErrors.length;
  }), 'bundled sound effects decode');
  await click('#march');
  await page.evaluate(()=>castleStrike.game.update(21));
  await page.waitForSelector('#escort.lit');
  await page.keyboard.press('m');
  await page.waitForFunction(()=>castleStrike.state.muster.player.escorts===1);
  await page.keyboard.press('Space');
  await page.waitForSelector('#break');
  const tick = await page.evaluate(()=>castleStrike.state.muster.tick);
  await click('#home');
  await page.reload();
  await page.waitForSelector('#continue');
  assert.equal(await page.evaluate(()=>castleStrike.state.muster.tick),tick);
  await click('#continue');
  await click('#speed');
  assert.equal(await page.evaluate(()=>castleStrike.state.speed),2);
  await click('#pause');
  assert.ok(await page.evaluate(()=>castleStrike.state.paused));
  await click('[data-slot="4"]');
  await fits(page);
  await click('#resume');
  await page.evaluate(()=>castleStrike.game.update(45));
  await click('#pause');
  await click('[data-slot="1"]');
  await click('#sell');
  await click('#confirm button[value="no"]');
  assert.ok(await page.evaluate(()=>castleStrike.state.muster.player.plots[1]));
  await click('#resume');
  await page.evaluate(()=>{
    const {state,game}=castleStrike;
    state.structures.find(b=>b.team==='enemy'&&b.kind==='castle').hp=0;
    game.update(.1);
  });
  await page.waitForSelector('#result[open]');
  assert.equal(await page.locator('#outcome').textContent(),'Victory');
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),SAVE_KEY),null);
  await click('#rematch');
  assert.equal(await page.evaluate(()=>castleStrike.state.status),'preparation');
  assert.equal(await page.evaluate(()=>localStorage.getItem('castlestrike-v2-save')),'classic');
  await context.close();

  const phone = await browser.newContext({ viewport:{width:390,height:844},hasTouch:true,offline:true });
  const mobile = await phone.newPage();
  observe(mobile);
  const tap = selector => mobile.locator(selector).tap();
  await mobile.goto(url);
  await tap('[data-faction="horde"]');
  await tap('[data-level="hard"]');
  await tap('#new');
  await fits(mobile);
  await tap('[data-build="hall"]');
  await tap('[data-build="range"]');
  await tap('#march');
  await mobile.evaluate(()=>castleStrike.game.update(21));
  await mobile.waitForSelector('#escort.lit');
  await tap('#march');
  await tap('[data-slot="0"]');
  await fits(mobile);
  assert.deepEqual(await mobile.evaluate(()=>[
    castleStrike.state.faction,castleStrike.state.difficulty,castleStrike.state.muster.player.escorts
  ]),['horde','hard',1]);
  await tap('#home');
  await tap('#new');
  await tap('#accept');
  await mobile.waitForFunction(()=>castleStrike.state.status==='preparation');
  await phone.close();

  const fallback=await browser.newPage({viewport:{width:1280,height:720},offline:true});
  observe(fallback);
  await fallback.addInitScript(()=>{
    const getContext=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args) {
      return type.startsWith('webgl') ? null : getContext.call(this,type,...args);
    };
  });
  await fallback.goto(url);
  await fallback.click('#new');
  await fallback.click('[data-build="hall"]');
  await fallback.click('#march');
  await fallback.evaluate(()=>castleStrike.game.update(12));
  await fallback.waitForSelector('#march:enabled');
  await fallback.click('#march');
  assert.ok(await fallback.evaluate(()=>castleStrike.battlefield.fallback && castleStrike.state.muster.player.sent>0));
  await fits(fallback);
  assert.deepEqual(errors,[]);
  console.log('Offline skirmish passed on desktop, touch and Canvas fallback with no network requests.');
} finally {
  await browser.close();
}
