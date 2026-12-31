// Build-machine end-to-end check for the every-second-game-over 10 second local ad.
import { chromium } from 'file:///C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const page = await context.newPage();
await page.goto('http://127.0.0.1:4174/?debug=1&adtest=1', { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);

async function forceMisses() {
  for (let misses = 0; misses < 3; misses += 1) {
    for (let i = 0; i < 900; i += 1) {
      const ready = await page.evaluate(() => window.__bloomLoop.engine.cooldown <= 0 && Math.abs(window.__bloomLoop.engine.delta) > 1.2);
      if (ready) break;
      await page.waitForTimeout(5);
    }
    await page.keyboard.press('Space');
    await page.waitForTimeout(160);
  }
}

await page.getByRole('button', { name: /Start blooming/ }).click();
await page.waitForTimeout(120);
await forceMisses();
await page.waitForSelector('#gameover:not([hidden])', { timeout: 5000 });
let state = await page.evaluate(() => ({
  overs: document.documentElement.dataset.bloomGameOvers,
  adVisible: document.documentElement.dataset.bloomAdVisible,
  resultVisible: !document.querySelector('#gameover').hidden
}));
assert.equal(state.overs, '1');
assert.equal(state.adVisible, 'false');
assert.equal(state.resultVisible, true);

await page.getByRole('button', { name: /Grow again/ }).click();
await page.waitForTimeout(120);
await forceMisses();
await page.waitForSelector('#ad-screen:not([hidden])', { timeout: 5000 });
const adStarted = Date.now();
const adStartState = await page.evaluate(() => ({
  overs: document.documentElement.dataset.bloomGameOvers,
  seconds: document.querySelector('#ad-seconds').textContent,
  href: document.querySelector('.ad-contact').getAttribute('href'),
  resultHidden: document.querySelector('#gameover').hidden
}));
assert.equal(adStartState.overs, '2');
assert.equal(adStartState.seconds, '10');
assert.match(adStartState.href, /mailto:justformv@gmail\.com/);
assert.equal(adStartState.resultHidden, true);
await page.screenshot({ path: 'docs/store/06-sponsor-slot.png' });

await page.waitForFunction(() => document.querySelector('#ad-screen').hidden, null, { timeout: 12000 });
const adElapsed = Date.now() - adStarted;
assert.ok(adElapsed >= 9500 && adElapsed <= 11500, `unexpected measured ad window ${adElapsed}`);
await page.waitForSelector('#gameover:not([hidden])', { timeout: 1500 });
console.log(JSON.stringify({ firstGameOver: state, secondGameOverAd: adStartState, measuredAdMs: adElapsed, resultRevealedAfterAd: true }));
await browser.close();
