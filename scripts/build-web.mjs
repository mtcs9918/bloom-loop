import { cp, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const target = path.join(root, 'www');
await rm(target, { recursive: true, force: true });
await mkdir(path.join(target, 'src'), { recursive: true });

for (const file of ['index.html', 'styles.css', 'game.js', 'manifest.webmanifest', 'sw.js', 'privacy.html']) {
  await cp(path.join(root, file), path.join(target, file));
}
for (const file of ['engine.js', 'renderer.js', 'audio.js', 'monetization.js', 'comets.js']) {
  await cp(path.join(root, 'src', file), path.join(target, 'src', file));
}
await cp(path.join(root, 'assets'), path.join(target, 'assets'), { recursive: true });

console.log(`Web build ready in ${target}`);
