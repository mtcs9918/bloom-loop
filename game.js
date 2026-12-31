import {
  BloomEngine, GAME_CONFIG, createSeededRandom, localDateKey, rankForScore, wrapAngle
} from './src/engine.js';
import { SoundEngine } from './src/audio.js';
import { GameRenderer } from './src/renderer.js';
import { AD_CONTACT_EMAIL, AD_DURATION_MS, shouldShowAdOnGameOver } from './src/monetization.js';
import { cometForLevel } from './src/comets.js';

const SAVE_KEY = 'bloomloop.save.v1';
const SHARE_URL = 'https://mtcs9918.github.io/bloom-loop/';
const DEFAULT_SAVE = {
  best: 0,
  bestCombo: 0,
  runs: 0,
  gameOvers: 0,
  sound: true,
  haptics: true,
  daily: { date: '', best: 0, lastPlayed: '', streak: 0 }
};

const $ = (selector) => document.querySelector(selector);
const app = $('#app');
const canvas = $('#game');
const hud = $('#hud');
const scoreBox = $('.score-box');
const scoreEl = $('#score');
const cometNameEl = $('#comet-name');
const heartsEl = $('#hearts');
const heartEls = [...heartsEl.querySelectorAll('span')];
const comboPill = $('#combo-pill');
const comboText = $('#combo-text');
const multiText = $('#multi-text');
const modeBadge = $('#mode-badge');
const gameHint = $('#game-hint');
const powerWrap = $('#power-wrap');
const powerLabel = $('#power-label');
const powerValue = $('#power-value');
const powerFill = $('#power-fill');
const menu = $('#menu');
const menuBest = $('#menu-best');
const dailyBestEl = $('#daily-best');
const dailyCopy = $('#daily-copy');
const gameover = $('#gameover');
const pauseScreen = $('#pause');
const adScreen = $('#ad-screen');
const adSeconds = $('#ad-seconds');
const adProgressFill = $('#ad-progress-fill');
const soundToggle = $('#sound-toggle');
const hapticToggle = $('#haptic-toggle');
const toastEl = $('#toast');
const liveRegion = $('#live-region');

function loadSave() {
  try {
    const parsed = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (!parsed || typeof parsed !== 'object') return structuredClone(DEFAULT_SAVE);
    return {
      ...DEFAULT_SAVE,
      best: Math.max(0, Number(parsed.best) || 0),
      bestCombo: Math.max(0, Number(parsed.bestCombo) || 0),
      runs: Math.max(0, Number(parsed.runs) || 0),
      gameOvers: Math.max(0, Math.floor(Number(parsed.gameOvers) || 0)),
      sound: parsed.sound !== false,
      haptics: parsed.haptics !== false,
      daily: { ...DEFAULT_SAVE.daily, ...(parsed.daily || {}) }
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

let save = loadSave();
const engine = new BloomEngine();
const audio = new SoundEngine(save.sound);
const renderer = new GameRenderer(canvas);
let paused = false;
let currentMode = 'endless';
let currentDailyKey = localDateKey();
let time = 0;
let lastTimestamp = performance.now();
let toastTimer = 0;
let gameOverTimer = 0;
let adTimer = 0;
let adDeadline = 0;
let adFinished = null;
let shownCometLevel = -1;
const debugMode = new URLSearchParams(location.search).has('debug');

function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* Private mode still playable. */ }
}

function vibrate(pattern) {
  if (!save.haptics || !navigator.vibrate) return;
  try { navigator.vibrate(pattern); } catch { /* Haptics are optional. */ }
}

function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1900);
}

function resize() {
  const rect = app.getBoundingClientRect();
  renderer.resize(rect.width, rect.height);
}

function formatDailyDate(key) {
  const [year, month, day] = key.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en', { month: 'short', day: 'numeric' }).toUpperCase();
}

function updateMenuStats() {
  menuBest.textContent = save.best.toLocaleString('en');
  const today = localDateKey();
  if (save.daily.date === today) {
    dailyBestEl.textContent = Number(save.daily.best).toLocaleString('en');
    dailyCopy.textContent = save.daily.streak > 1 ? `${save.daily.streak}-day bloom streak` : 'Today’s bonuses are ready';
  } else {
    dailyBestEl.textContent = '—';
    dailyCopy.textContent = save.daily.streak > 1 ? `Keep your ${save.daily.streak}-day streak alive` : 'Same sky · generous bonuses';
  }
}

function hideScreens() {
  menu.hidden = true;
  gameover.hidden = true;
  pauseScreen.hidden = true;
}

function showMenu() {
  clearTimeout(gameOverTimer);
  if (adTimer) clearInterval(adTimer);
  adTimer = 0;
  adFinished = null;
  adScreen.hidden = true;
  paused = false;
  currentMode = 'endless';
  engine.resetState();
  renderer.prepareMenu();
  hideScreens();
  menu.hidden = false;
  hud.hidden = true;
  modeBadge.hidden = true;
  gameHint.hidden = true;
  powerWrap.hidden = true;
  app.dataset.state = 'menu';
  updateMenuStats();
}

function startRun(mode = 'endless') {
  clearTimeout(gameOverTimer);
  audio.unlock();
  audio.click();
  currentMode = mode;
  currentDailyKey = localDateKey();
  paused = false;
  if (mode === 'daily') {
    engine.start({ random: createSeededRandom(`bloom-loop:${currentDailyKey}`), mode: 'daily' });
    modeBadge.textContent = `✦ DAILY BLOOM · ${formatDailyDate(currentDailyKey)}`;
    modeBadge.hidden = false;
  } else {
    engine.start({ random: Math.random, mode: 'endless' });
    modeBadge.hidden = true;
  }
  renderer.prepareRun();
  shownCometLevel = -1;
  hideScreens();
  hud.hidden = false;
  powerWrap.hidden = false;
  gameHint.hidden = false;
  app.dataset.state = 'playing';
  lastTimestamp = performance.now();
  updateHUD();
  liveRegion.textContent = mode === 'daily' ? 'Daily bloom started.' : 'Bloom Loop started.';
  canvas.focus({ preventScroll: true });
}

function pauseGame() {
  if (engine.state !== 'playing' || paused) return;
  paused = true;
  pauseScreen.hidden = false;
  app.dataset.state = 'paused';
  audio.click();
}

function resumeGame() {
  if (!paused || engine.state !== 'playing') return;
  paused = false;
  pauseScreen.hidden = true;
  app.dataset.state = 'playing';
  lastTimestamp = performance.now();
  audio.click();
  canvas.focus({ preventScroll: true });
}

function updateHUD() {
  if (hud.hidden) return;
  updateCometBadge();
  scoreEl.textContent = engine.score.toLocaleString('en');
  heartEls.forEach((heart, index) => heart.classList.toggle('lost', index >= engine.lives));
  heartsEl.setAttribute('aria-label', `${engine.lives} bloom${engine.lives === 1 ? '' : 's'} remaining`);
  const showCombo = engine.state === 'playing' && engine.combo >= 2;
  comboPill.classList.toggle('show', showCombo);
  comboPill.classList.toggle('hot', showCombo && (engine.combo >= 10 || engine.overdrive > 0));
  if (showCombo) {
    comboText.textContent = `${engine.combo} chain`;
    const scoring = engine.multiplier * (engine.overdrive > 0 ? GAME_CONFIG.overdriveScoreBonus : 1);
    multiText.textContent = `×${scoring}`;
  }
  const active = engine.overdrive > 0 && engine.state === 'playing';
  powerWrap.classList.toggle('active', active);
  powerLabel.textContent = active ? 'BONUS RUSH ×2' : 'BONUS POWER';
  powerValue.textContent = active ? `${Math.ceil(engine.overdrive)}s` : `${Math.round(engine.heat)}%`;
  powerFill.style.width = `${active ? 100 : engine.heat}%`;
  gameHint.hidden = !(engine.state === 'playing' && !paused && engine.hits === 0);
}

function popScore() {
  scoreBox.classList.remove('pop');
  void scoreBox.offsetWidth;
  scoreBox.classList.add('pop');
}

function updateCometBadge(force = false, animate = false) {
  if (!force && shownCometLevel === engine.cometLevel) return;
  shownCometLevel = engine.cometLevel;
  const comet = cometForLevel(engine.cometLevel);
  cometNameEl.textContent = `${comet.name.toUpperCase()} COMET`;
  cometNameEl.style.color = comet.glow;
  if (animate) {
    cometNameEl.classList.remove('pop');
    void cometNameEl.offsetWidth;
    cometNameEl.classList.add('pop');
  }
}

function popLostHeart(index) {
  const heart = heartEls[index];
  if (!heart) return;
  heart.classList.remove('pop');
  void heart.offsetWidth;
  heart.classList.add('pop');
}

function processEvent(event) {
  if (!event || event.type === 'ignored') return;
  if (event.type === 'hit') {
    audio.hit(event.combo - 1, event.quality, engine.overdrive > 0);
    renderer.emitHit(engine, event);
    popScore();
    vibrate(event.quality === 'perfect' ? [11, 18, 9] : 8);
    if (event.overdriveStart) {
      audio.overdrive();
      vibrate([18, 28, 22, 28, 35]);
    }
    if (event.luckyHit) {
      audio.jackpot();
      vibrate([16, 20, 16, 24, 30]);
      toast(event.lifeRestored ? 'Lucky bloom + extra life ♥' : 'Lucky bloom! ×3 points ✦');
    } else if (event.lifeRestored) {
      audio.jackpot();
      vibrate([14, 22, 18]);
      toast('Care bloom restored +1 life ♥');
    } else if (event.directionChanged) {
      vibrate([10, 22, 10]);
      toast('Orbit reversed — stay loose ✦');
    }
    if (event.cometChanged) {
      const comet = cometForLevel(event.cometLevel);
      renderer.emitCometExplosion(engine, event);
      audio.cometBurst();
      vibrate([24, 28, 24, 36, 48]);
      updateCometBadge(true, true);
      toast(`${(event.cometLevel * 10_000).toLocaleString('en')} points — ${comet.name} comet awakened ✦`);
      liveRegion.textContent = `${(event.cometLevel * 10_000).toLocaleString('en')} points. Comet burst! ${comet.name} comet awakened.`;
    }
    gameHint.hidden = true;
    if (!event.cometChanged) liveRegion.textContent = `${event.quality === 'perfect' ? 'Perfect' : 'Nice'}, plus ${event.points}. Score ${engine.score}.`;
  } else if (event.type === 'miss') {
    audio.miss();
    renderer.emitMiss(engine, event);
    popLostHeart(event.lives);
    vibrate([44, 32, 55]);
    liveRegion.textContent = event.gameOver ? 'Run over.' : `Missed. ${event.lives} bloom${event.lives === 1 ? '' : 's'} left.`;
    if (event.gameOver) {
      audio.gameover();
      clearTimeout(gameOverTimer);
      gameOverTimer = setTimeout(showGameOver, 520);
    }
  } else if (event.type === 'overdriveEnd') {
    toast('Bonus rush complete ✦');
  }
  updateHUD();
}

function handleTap() {
  if (engine.state !== 'playing' || paused) return;
  processEvent(engine.tap());
}

function updateDailyRecord(today) {
  const daily = { ...DEFAULT_SAVE.daily, ...(save.daily || {}) };
  if (daily.lastPlayed !== today) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    daily.streak = daily.lastPlayed === localDateKey(yesterday) ? (Number(daily.streak) || 0) + 1 : 1;
    daily.lastPlayed = today;
  }
  if (daily.date !== today) {
    daily.date = today;
    daily.best = 0;
  }
  daily.best = Math.max(Number(daily.best) || 0, engine.score);
  save.daily = daily;
}

function animateNumber(element, target) {
  const duration = 620;
  const start = performance.now();
  const tick = (now) => {
    const t = Math.max(0, Math.min(1, (now - start) / duration));
    const eased = 1 - Math.pow(1 - t, 3);
    element.textContent = Math.round(target * eased).toLocaleString('en');
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function renderGameOver(isNewBest) {
  const rank = rankForScore(engine.score);
  $('#new-best').hidden = !isNewBest;
  $('#result-kicker').textContent = currentMode === 'daily' ? `DAILY BLOOM · ${formatDailyDate(currentDailyKey)}` : 'RUN COMPLETE';
  $('#result-title').textContent = isNewBest ? 'A brighter galaxy.' : engine.score >= 900 ? 'You lit the whole sky.' : engine.score >= 220 ? 'A lovely bloom.' : 'A lovely start.';
  $('#final-rank').textContent = rank.name;
  $('#final-perfects').textContent = String(engine.perfects);
  $('#final-chain').textContent = String(engine.bestCombo);
  $('#final-time').textContent = engine.elapsed.toFixed(1);
  const emblem = $('#result-emblem');
  emblem.classList.toggle('legendary', engine.score >= 900);
  emblem.querySelector('span').textContent = engine.score >= 900 ? '✦' : '✿';
  animateNumber($('#final-score'), engine.score);
  gameover.hidden = false;
  app.dataset.state = 'over';
  updateMenuStats();
  liveRegion.textContent = `Run complete. ${engine.score} points. Garden rank ${rank.name}.`;
}

function finishAd() {
  if (adTimer) clearInterval(adTimer);
  adTimer = 0;
  adScreen.hidden = true;
  const reveal = adFinished;
  adFinished = null;
  if (reveal) reveal();
}

function updateAdCountdown() {
  const remaining = Math.max(0, adDeadline - performance.now());
  adSeconds.textContent = String(Math.ceil(remaining / 1000));
  adProgressFill.style.width = `${Math.min(100, remaining / AD_DURATION_MS * 100)}%`;
  if (remaining <= 0) finishAd();
}

function showAdThenFinish(reveal) {
  adFinished = reveal;
  adDeadline = performance.now() + AD_DURATION_MS;
  adProgressFill.style.width = '100%';
  adSeconds.textContent = String(Math.ceil(AD_DURATION_MS / 1000));
  adScreen.hidden = false;
  app.dataset.state = 'ad';
  liveRegion.textContent = 'Sponsored message. It closes automatically in ten seconds.';
  if (adTimer) clearInterval(adTimer);
  adTimer = setInterval(updateAdCountdown, 100);
}

function showGameOver() {
  if (engine.state !== 'over') return;
  const previousBest = save.best;
  const isNewBest = engine.score > previousBest && engine.score > 0;
  save.best = Math.max(save.best, engine.score);
  save.bestCombo = Math.max(save.bestCombo, engine.bestCombo);
  save.runs += 1;
  save.gameOvers = Math.max(0, Math.floor(Number(save.gameOvers) || 0)) + 1;
  if (currentMode === 'daily') updateDailyRecord(currentDailyKey || localDateKey());
  persist();
  const reveal = () => renderGameOver(isNewBest);
  if (shouldShowAdOnGameOver(save.gameOvers)) showAdThenFinish(reveal);
  else reveal();
}

async function shareRun() {
  const rank = rankForScore(engine.score).name;
  const text = `I scored ${engine.score} in Bloom Loop and reached ${rank}. Can you make the galaxy bloom? ✦`;
  try {
    if (navigator.share) {
      await navigator.share({ title: 'Bloom Loop', text, url: SHARE_URL });
      return;
    }
    await navigator.clipboard.writeText(`${text} ${SHARE_URL}`);
    toast('Run invite copied ✦');
  } catch (error) {
    if (error?.name === 'AbortError') return;
    try {
      const area = document.createElement('textarea');
      area.value = `${text} ${SHARE_URL}`;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      document.execCommand('copy');
      area.remove();
      toast('Run invite copied ✦');
    } catch {
      toast('Sharing is unavailable here.');
    }
  }
}

function syncSettingButtons() {
  soundToggle.setAttribute('aria-pressed', String(save.sound));
  hapticToggle.setAttribute('aria-pressed', String(save.haptics));
}

function frame(timestamp) {
  const dt = Math.max(0, Math.min(0.05, (timestamp - lastTimestamp) / 1000));
  lastTimestamp = timestamp;
  if (!paused) {
    time += dt;
    if (engine.state === 'playing') {
      const events = engine.update(dt);
      for (const event of events) processEvent(event);
    }
    renderer.update(dt, engine, true);
  }
  renderer.render(engine, time);
  if (engine.state === 'playing') updateHUD();
  if (debugMode) {
    document.documentElement.dataset.bloomTheta = engine.theta.toFixed(4);
    document.documentElement.dataset.bloomTarget = engine.targetAngle.toFixed(4);
    document.documentElement.dataset.bloomDelta = wrapAngle(engine.theta - engine.targetAngle).toFixed(4);
    document.documentElement.dataset.bloomScore = String(engine.score);
    document.documentElement.dataset.bloomLives = String(engine.lives);
    document.documentElement.dataset.bloomGameOvers = String(save.gameOvers);
    document.documentElement.dataset.bloomAdVisible = String(!adScreen.hidden);
  }
  requestAnimationFrame(frame);
}

canvas.addEventListener('pointerdown', (event) => {
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  event.preventDefault();
  audio.unlock();
  handleTap();
});

document.addEventListener('keydown', (event) => {
  if (!['Space', 'Enter'].includes(event.code)) return;
  if (event.target instanceof HTMLButtonElement) return;
  if (engine.state === 'playing' && !paused) {
    event.preventDefault();
    audio.unlock();
    if (!event.repeat) handleTap();
  }
});

document.addEventListener('pointerdown', () => audio.unlock(), { passive: true });
document.addEventListener('contextmenu', (event) => event.preventDefault());
document.addEventListener('visibilitychange', () => {
  if (document.hidden && engine.state === 'playing' && !paused) pauseGame();
});
window.addEventListener('pagehide', persist);

$('#play-button').addEventListener('click', () => startRun('endless'));
$('#daily-button').addEventListener('click', () => startRun('daily'));
$('#again-button').addEventListener('click', () => startRun(currentMode));
$('#home-button').addEventListener('click', showMenu);
$('#share-button').addEventListener('click', shareRun);
$('#pause-button').addEventListener('click', pauseGame);
$('#resume-button').addEventListener('click', resumeGame);
$('#pause-home-button').addEventListener('click', showMenu);

soundToggle.addEventListener('click', () => {
  save.sound = !save.sound;
  audio.setEnabled(save.sound);
  syncSettingButtons();
  persist();
  if (save.sound) { audio.unlock(); audio.click(); }
});

hapticToggle.addEventListener('click', () => {
  save.haptics = !save.haptics;
  syncSettingButtons();
  persist();
  vibrate(12);
  audio.click();
});

if ('ResizeObserver' in window) new ResizeObserver(resize).observe(app);
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 80));

document.querySelector('.ad-contact').href = `mailto:${AD_CONTACT_EMAIL}?subject=Bloom%20Loop%20advertising`;
syncSettingButtons();
resize();
showMenu();
lastTimestamp = performance.now();
requestAnimationFrame(frame);

if (debugMode) {
  window.__bloomLoop = { engine, renderer, startRun, showMenu, pauseGame, resumeGame, processEvent, showGameOver, finishAd };
}

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {}));
}
