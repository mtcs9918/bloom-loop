import { cometLevelForScore } from './comets.js';

export const TAU = Math.PI * 2;

export const GAME_CONFIG = Object.freeze({
  startingLives: 3,
  baseSpeed: 1.92,
  maxSpeed: 4.9,
  speedPerHit: 0.082,
  baseZoneHalf: 0.47,
  minZoneHalf: 0.27,
  zoneShrinkPerHit: 0.0044,
  basePerfectHalf: 0.17,
  minPerfectHalf: 0.1,
  perfectShrinkPerHit: 0.0014,
  hitCooldown: 0.095,
  missCooldown: 0.36,
  comboStep: 3,
  maxMultiplier: 8,
  perfectHeat: 26,
  goodHeat: 15,
  overdriveDuration: 5.5,
  overdriveScoreBonus: 2,
  luckyEvery: 5,
  luckyScoreBonus: 3,
  luckyZoneBonus: 1.24,
  lifeRestoreEvery: 12,
  goodPoints: 6,
  perfectPoints: 10
});

export function wrapAngle(angle) {
  let value = (angle + Math.PI) % TAU;
  if (value < 0) value += TAU;
  return value - Math.PI;
}

export function angularDistance(a, b) {
  return Math.abs(wrapAngle(a - b));
}

export function createSeededRandom(seedText) {
  let state = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    state ^= seedText.charCodeAt(i);
    state = Math.imul(state, 16777619);
  }
  return () => {
    state += 0x6D2B79F5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function rankForScore(score) {
  if (score >= 2000) return { name: 'Galaxy Gardener', next: null };
  if (score >= 1400) return { name: 'Bloom Keeper', next: 2000 };
  if (score >= 900) return { name: 'Stargazer', next: 1400 };
  if (score >= 500) return { name: 'Firefly', next: 900 };
  if (score >= 220) return { name: 'Sprout', next: 500 };
  return { name: 'Dewdrop', next: 220 };
}

export function directionFlipChance(hits) {
  if (hits < 10) return 0;
  return Math.min(0.28, 0.14 + (hits - 10) * 0.005);
}

export class BloomEngine {
  constructor({ random = Math.random, mode = 'endless' } = {}) {
    this.random = random;
    this.mode = mode;
    this.state = 'idle';
    this.resetState();
  }

  resetState() {
    this.state = 'idle';
    this.theta = -Math.PI / 2;
    this.direction = 1;
    this.speed = GAME_CONFIG.baseSpeed;
    this.zoneHalf = GAME_CONFIG.baseZoneHalf;
    this.perfectHalf = GAME_CONFIG.basePerfectHalf;
    this.targetAngle = 0;
    this.delta = 0;
    this.score = 0;
    this.combo = 0;
    this.bestCombo = 0;
    this.hits = 0;
    this.perfects = 0;
    this.goodHits = 0;
    this.lives = GAME_CONFIG.startingLives;
    this.heat = 0;
    this.overdrive = 0;
    this.lucky = false;
    this.cometLevel = 0;
    this.cooldown = 0;
    this.elapsed = 0;
  }

  start({ random, mode = 'endless' } = {}) {
    if (random) this.random = random;
    this.mode = mode;
    this.resetState();
    this.state = 'playing';
    this.theta = -Math.PI / 2;
    this.direction = 1;
    this._placeTarget();
    return this.snapshot();
  }

  _placeTarget() {
    const spread = 0.08 + Math.min(0.28, this.hits * 0.008);
    const offset = spread + this.random() * 0.12;
    this.targetAngle = wrapAngle(this.theta + this.direction * (Math.PI - offset));
    this.delta = wrapAngle(this.theta - this.targetAngle);
    this.lucky = this.state === 'playing' && (this.hits + 1) % GAME_CONFIG.luckyEvery === 0;
  }

  get multiplier() {
    return Math.min(GAME_CONFIG.maxMultiplier, 1 + Math.floor(this.combo / GAME_CONFIG.comboStep));
  }

  get overdriveActive() {
    return this.overdrive > 0;
  }

  get activeZoneHalf() {
    return this.lucky ? Math.min(0.66, this.zoneHalf * GAME_CONFIG.luckyZoneBonus) : this.zoneHalf;
  }

  get activePerfectHalf() {
    return this.lucky ? this.perfectHalf * 1.16 : this.perfectHalf;
  }

  update(deltaSeconds) {
    if (this.state !== 'playing') return [];
    const dt = Math.max(0, Math.min(0.05, deltaSeconds));
    const events = [];
    this.elapsed += dt;
    this.cooldown = Math.max(0, this.cooldown - dt);

    if (this.overdrive > 0) {
      this.overdrive = Math.max(0, this.overdrive - dt);
      if (this.overdrive === 0) events.push({ type: 'overdriveEnd' });
    }

    this.theta = wrapAngle(this.theta + this.direction * this.speed * dt);
    this.delta = wrapAngle(this.theta - this.targetAngle);
    return events;
  }

  tap() {
    if (this.state !== 'playing' || this.cooldown > 0) return { type: 'ignored' };
    const distance = angularDistance(this.theta, this.targetAngle);
    if (distance <= this.activePerfectHalf) return this._hit('perfect');
    if (distance <= this.activeZoneHalf) return this._hit('good');
    return this._miss('early');
  }

  _hit(quality) {
    const perfect = quality === 'perfect';
    const hitAngle = wrapAngle(this.targetAngle);
    const luckyHit = this.lucky;
    this.combo += 1;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.hits += 1;
    if (perfect) this.perfects += 1;
    else this.goodHits += 1;

    const baseMultiplier = this.multiplier;
    const overdriveBonus = this.overdrive > 0 ? GAME_CONFIG.overdriveScoreBonus : 1;
    const luckyBonus = luckyHit ? GAME_CONFIG.luckyScoreBonus : 1;
    const points = (perfect ? GAME_CONFIG.perfectPoints : GAME_CONFIG.goodPoints) * baseMultiplier * overdriveBonus * luckyBonus;
    const previousCometLevel = this.cometLevel;
    this.score += points;
    this.cometLevel = cometLevelForScore(this.score);
    const cometChanged = this.cometLevel > previousCometLevel;

    let lifeRestored = false;
    if (this.hits % GAME_CONFIG.lifeRestoreEvery === 0 && this.lives < GAME_CONFIG.startingLives) {
      this.lives += 1;
      lifeRestored = true;
    }

    let overdriveStart = false;
    if (this.overdrive <= 0) {
      this.heat += perfect ? GAME_CONFIG.perfectHeat : GAME_CONFIG.goodHeat;
      if (this.heat >= 100) {
        this.heat = 0;
        this.overdrive = GAME_CONFIG.overdriveDuration;
        overdriveStart = true;
      }
    }

    this.speed = Math.min(GAME_CONFIG.maxSpeed, GAME_CONFIG.baseSpeed + this.hits * GAME_CONFIG.speedPerHit);
    this.zoneHalf = Math.max(GAME_CONFIG.minZoneHalf, GAME_CONFIG.baseZoneHalf - this.hits * GAME_CONFIG.zoneShrinkPerHit);
    this.perfectHalf = Math.max(GAME_CONFIG.minPerfectHalf, GAME_CONFIG.basePerfectHalf - this.hits * GAME_CONFIG.perfectShrinkPerHit);
    this.cooldown = GAME_CONFIG.hitCooldown;

    const previousDirection = this.direction;
    const flipChance = directionFlipChance(this.hits);
    if (flipChance > 0 && this.random() < flipChance) this.direction *= -1;
    const directionChanged = this.direction !== previousDirection;
    this._placeTarget();

    return {
      type: 'hit',
      quality,
      points,
      luckyBonus,
      luckyHit,
      cometChanged,
      cometLevel: this.cometLevel,
      lifeRestored,
      baseMultiplier,
      scoringMultiplier: baseMultiplier * overdriveBonus,
      combo: this.combo,
      score: this.score,
      heat: this.heat,
      overdriveStart,
      atAngle: hitAngle,
      nextDirection: this.direction,
      directionChanged,
      speed: this.speed,
      hits: this.hits
    };
  }

  _miss(reason) {
    this.combo = 0;
    this.lives -= 1;
    this.heat = Math.round(this.heat * 0.5);
    this.cooldown = GAME_CONFIG.missCooldown;
    let gameOver = false;
    if (this.lives <= 0) {
      this.lives = 0;
      this.state = 'over';
      gameOver = true;
    }
    return {
      type: 'miss',
      reason,
      lives: this.lives,
      score: this.score,
      gameOver,
      atAngle: this.theta
    };
  }

  snapshot() {
    return {
      state: this.state,
      mode: this.mode,
      theta: this.theta,
      direction: this.direction,
      speed: this.speed,
      zoneHalf: this.zoneHalf,
      perfectHalf: this.perfectHalf,
      activeZoneHalf: this.activeZoneHalf,
      activePerfectHalf: this.activePerfectHalf,
      lucky: this.lucky,
      cometLevel: this.cometLevel,
      targetAngle: this.targetAngle,
      score: this.score,
      combo: this.combo,
      bestCombo: this.bestCombo,
      hits: this.hits,
      perfects: this.perfects,
      goodHits: this.goodHits,
      lives: this.lives,
      heat: this.heat,
      overdrive: this.overdrive,
      multiplier: this.multiplier,
      elapsed: this.elapsed
    };
  }
}
