import { spawnSync } from 'node:child_process';
import { access, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const required = [
  'index.html', 'styles.css', 'game.js', 'manifest.webmanifest', 'sw.js', 'privacy.html',
  'src/engine.js', 'src/renderer.js', 'src/audio.js', 'assets/fonts/fredoka-latin.woff2',
  'assets/icons/icon-192.png', 'assets/icons/icon-512.png', 'assets/social-card.png', 'capacitor.config.json',
  'android/app/src/main/AndroidManifest.xml'
];
for (const relative of required) await access(path.join(root, relative));

const result = spawnSync(process.execPath, ['--test'], { cwd: root, encoding: 'utf8' });
if (result.status !== 0) {
  process.stderr.write(result.stdout || result.stderr || '');
  process.exit(result.status || 1);
}
const icon = await stat(path.join(root, 'assets/icons/icon-512.png'));
if (icon.size < 1000) throw new Error('Generated icon looks incomplete.');
console.log('Bloom Loop verification passed: web assets, native shell, and 10 engine tests.');
