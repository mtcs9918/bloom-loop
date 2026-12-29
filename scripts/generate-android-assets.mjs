// Build-machine utility: regenerates launcher icons and splash art from the vector brand.
import sharp from 'file:///C:/Users/USER/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp/dist/index.mjs';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const res = path.resolve('android/app/src/main/res');
const icon = await readFile('assets/icon.svg');
const foreground = await readFile('assets/icon-foreground.svg');
const densities = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

for (const [density, scale] of Object.entries(densities)) {
  const legacySize = Math.round(48 * scale);
  const foregroundSize = Math.round(108 * scale);
  const dir = path.join(res, `mipmap-${density}`);
  await sharp(icon).resize(legacySize, legacySize).png().toFile(path.join(dir, 'ic_launcher.png'));
  const rounded = await sharp(icon).resize(legacySize, legacySize).png().toBuffer();
  const mask = Buffer.from(`<svg width="${legacySize}" height="${legacySize}"><circle cx="${legacySize / 2}" cy="${legacySize / 2}" r="${legacySize / 2}" fill="white"/></svg>`);
  await sharp(rounded).composite([{ input: mask, blend: 'dest-in' }]).png().toFile(path.join(dir, 'ic_launcher_round.png'));
  await sharp(foreground).resize(foregroundSize, foregroundSize).png().toFile(path.join(dir, 'ic_launcher_foreground.png'));
}

async function splash(width, height, destination) {
  const background = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><defs><radialGradient id="g" cx="25%" cy="18%" r="95%"><stop offset="0" stop-color="#30217b"/><stop offset=".46" stop-color="#101337"/><stop offset="1" stop-color="#060716"/></radialGradient></defs><rect width="${width}" height="${height}" fill="url(#g)"/></svg>`);
  const size = Math.round(Math.min(width, height) * 0.34);
  const logo = await sharp(icon).resize(size, size).png().toBuffer();
  await sharp(background).composite([{ input: logo, left: Math.round((width - size) / 2), top: Math.round((height - size) / 2) }]).png().toFile(destination);
}

const splashSizes = {
  drawable: [480, 320], 'drawable-port-mdpi': [320, 480], 'drawable-port-hdpi': [480, 800],
  'drawable-port-xhdpi': [720, 1280], 'drawable-port-xxhdpi': [960, 1600], 'drawable-port-xxxhdpi': [1280, 1920],
  'drawable-land-mdpi': [480, 320], 'drawable-land-hdpi': [800, 480], 'drawable-land-xhdpi': [1280, 720],
  'drawable-land-xxhdpi': [1600, 960], 'drawable-land-xxxhdpi': [1920, 1280]
};
for (const [directory, [width, height]] of Object.entries(splashSizes)) {
  await splash(width, height, path.join(res, directory, 'splash.png'));
}
await writeFile(path.join(res, 'values/ic_launcher_background.xml'), `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0C0E30</color>\n</resources>\n`);
console.log('Bloom Loop Android icons and splash assets generated.');
