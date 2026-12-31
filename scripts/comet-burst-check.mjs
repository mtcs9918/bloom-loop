// Build-machine visual and behavior check for 10,000-point comet milestones.
import { chromium } from 'file:///C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
await page.goto('http://127.0.0.1:4174/?debug=1&comet-test=1', { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.getByRole('button', { name: /Start blooming/ }).click();
await page.waitForTimeout(180);

async function crossMilestone(score) {
  await page.evaluate((nextScore) => {
    const { engine } = window.__bloomLoop;
    engine.score = nextScore;
    engine.combo = 0;
    engine.cooldown = 0;
    engine.theta = engine.targetAngle;
    engine.delta = 0;
  }, score - 10);
  await page.keyboard.press('Space');
  await page.waitForTimeout(110);
  return page.evaluate(() => ({
    score: window.__bloomLoop.engine.score,
    level: window.__bloomLoop.engine.cometLevel,
    badge: document.querySelector('#comet-name').textContent,
    badgeColor: getComputedStyle(document.querySelector('#comet-name')).color,
    toast: document.querySelector('#toast').textContent,
    particles: window.__bloomLoop.renderer.particles.length,
    ripples: window.__bloomLoop.renderer.ripples.length,
    celebrating: window.__bloomLoop.renderer.cometCelebrate
  }));
}

const first = await crossMilestone(10_000);
assert.equal(first.score, 10_000);
assert.equal(first.level, 1);
assert.equal(first.badge, 'AQUA COMET');
assert.match(first.toast, /10,000 points — Aqua comet awakened/);
assert.ok(first.particles >= 80, `expected explosion particles, saw ${first.particles}`);
assert.ok(first.ripples >= 3);
assert.ok(first.celebrating > 0.7);
await page.screenshot({ path: 'docs/store/07-comet-burst.png' });

const second = await crossMilestone(20_000);
assert.equal(second.score, 20_000);
assert.equal(second.level, 2);
assert.equal(second.badge, 'ROSE COMET');
assert.match(second.toast, /20,000 points — Rose comet awakened/);
assert.ok(second.particles >= 80);
assert.deepEqual(errors, []);
console.log(JSON.stringify({ firstMilestone: first, secondMilestone: second, errors }));
await browser.close();
