// Build-machine utility: captures real high-resolution gameplay for the Play listing.
import { chromium } from 'file:///C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import { mkdir } from 'node:fs/promises';

const output = 'docs/store';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const page = await context.newPage();
await page.goto('http://127.0.0.1:4174/?debug=1&store=1', { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(550);
await page.screenshot({ path: `${output}/01-menu.png` });
await page.getByRole('button', { name: /Start blooming/ }).click();
await page.waitForTimeout(120);

async function hitOnce() {
  for (let i = 0; i < 650; i += 1) {
    const delta = Number(await page.evaluate(() => document.documentElement.dataset.bloomDelta));
    if (Math.abs(delta) < 0.07) break;
    await page.waitForTimeout(4);
  }
  await page.keyboard.press('Space');
  await page.waitForTimeout(130);
}

for (let i = 0; i < 3; i += 1) await hitOnce();
await page.screenshot({ path: `${output}/02-active-bloom.png` });
for (let i = 0; i < 2; i += 1) await hitOnce();
await page.screenshot({ path: `${output}/03-lucky-bloom.png` });
for (let i = 0; i < 7; i += 1) await hitOnce();
await page.waitForTimeout(260);
await page.screenshot({ path: `${output}/04-bonus-rush.png` });
for (let misses = 0; misses < 3; misses += 1) {
  for (let i = 0; i < 800; i += 1) {
    const delta = Number(await page.evaluate(() => document.documentElement.dataset.bloomDelta));
    if (Math.abs(delta) > 1.2) break;
    await page.waitForTimeout(5);
  }
  await page.waitForTimeout(120);
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
}
await page.waitForSelector('#gameover:not([hidden])', { timeout: 12000 });
await page.waitForTimeout(750);
await page.screenshot({ path: `${output}/05-result.png` });
console.log(`Captured ${output}: menu, active bloom, lucky bloom, bonus rush, result.`);
await browser.close();
