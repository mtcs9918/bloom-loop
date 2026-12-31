import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BloomEngine, GAME_CONFIG, angularDistance, createSeededRandom,
  directionFlipChance, localDateKey, rankForScore, wrapAngle
} from '../src/engine.js';

const deterministic = () => {
  const values = [0.2, 0.4, 0.6, 0.8, 0.1, 0.3, 0.5, 0.7];
  let index = 0;
  return () => values[index++ % values.length];
};

function align(engine, offset = 0) {
  engine.theta = wrapAngle(engine.targetAngle + offset);
  engine.delta = wrapAngle(engine.theta - engine.targetAngle);
}

test('angles wrap and distance uses the shortest arc', () => {
  assert.ok(Math.abs(Math.abs(wrapAngle(Math.PI * 3)) - Math.PI) < 1e-9);
  assert.ok(Math.abs(angularDistance(0.05, Math.PI * 2 - 0.05) - 0.1) < 1e-9);
  assert.ok(angularDistance(0, Math.PI) <= Math.PI);
});

test('seeded random is stable and date key is local calendar text', () => {
  const a = createSeededRandom('2026-12-29');
  const b = createSeededRandom('2026-12-29');
  assert.equal(a(), b());
  assert.equal(a(), b());
  assert.equal(localDateKey(new Date(2026, 11, 29, 23, 59)), '2026-12-29');
});

test('a perfect hit scores, grows heat, and moves the target', () => {
  const engine = new BloomEngine({ random: deterministic() });
  engine.start();
  const oldTarget = engine.targetAngle;
  align(engine);
  const event = engine.tap();
  assert.equal(event.type, 'hit');
  assert.equal(event.quality, 'perfect');
  assert.equal(engine.score, 10);
  assert.equal(engine.combo, 1);
  assert.equal(engine.heat, GAME_CONFIG.perfectHeat);
  assert.notEqual(engine.targetAngle, oldTarget);
  assert.ok(engine.speed > GAME_CONFIG.baseSpeed);
});

test('combo thresholds raise the multiplier and overdrive doubles points', () => {
  const engine = new BloomEngine({ random: deterministic() });
  engine.start();
  for (let i = 0; i < 2; i += 1) {
    engine.cooldown = 0;
    align(engine);
    engine.tap();
  }
  assert.equal(engine.combo, 2);
  assert.equal(engine.multiplier, 1);
  engine.cooldown = 0;
  align(engine);
  const third = engine.tap();
  assert.equal(third.baseMultiplier, 2);
  assert.equal(third.points, 20);
  assert.equal(engine.heat, 78);
  engine.cooldown = 0;
  align(engine);
  const fourth = engine.tap();
  assert.equal(fourth.overdriveStart, true);
  assert.equal(fourth.points, 20);
  assert.equal(engine.overdriveActive, true);
  engine.cooldown = 0;
  align(engine);
  const lucky = engine.tap();
  assert.equal(lucky.luckyBonus, 3);
  assert.equal(lucky.scoringMultiplier, 4);
  assert.equal(lucky.points, 120);
});

test('every fifth bloom is a lucky target and twelve hits restore one bloom', () => {
  const engine = new BloomEngine({ random: deterministic() });
  engine.start();
  engine.theta = wrapAngle(engine.targetAngle + Math.PI / 2);
  engine.tap();
  assert.equal(engine.lives, 2);
  for (let i = 1; i <= 12; i += 1) {
    if (i === 5) assert.equal(engine.lucky, true);
    engine.cooldown = 0;
    align(engine);
    const hit = engine.tap();
    if (i === 5) {
      assert.equal(hit.luckyHit, true);
      assert.equal(hit.luckyBonus, 3);
    }
    if (i === 12) assert.equal(hit.lifeRestored, true);
  }
  assert.equal(engine.lives, 3);
  assert.equal(engine.hits, 12);
});

test('each successful bloom accelerates the orbit smoothly toward the cap', () => {
  const engine = new BloomEngine({ random: deterministic() });
  engine.start();
  let previousSpeed = engine.speed;
  for (let i = 0; i < 24; i += 1) {
    engine.cooldown = 0;
    align(engine);
    engine.tap();
    assert.ok(engine.speed > previousSpeed, `hit ${i + 1} should accelerate`);
    assert.ok(engine.speed <= GAME_CONFIG.maxSpeed);
    previousSpeed = engine.speed;
  }
  assert.ok(Math.abs(engine.speed - Math.min(GAME_CONFIG.maxSpeed, GAME_CONFIG.baseSpeed + 24 * GAME_CONFIG.speedPerHit)) < 1e-9);
});

test('three bad taps end the run without negative lives', () => {
  const engine = new BloomEngine({ random: deterministic() });
  engine.start();
  for (let i = 0; i < 3; i += 1) {
    engine.cooldown = 0;
    engine.theta = wrapAngle(engine.targetAngle + Math.PI / 2);
    const event = engine.tap();
    assert.equal(event.type, 'miss');
    assert.equal(event.reason, 'early');
  }
  assert.equal(engine.lives, 0);
  assert.equal(engine.state, 'over');
  assert.equal(engine.tap().type, 'ignored');
});

test('letting the comet pass is harmless, keeping the rule simple', () => {
  const engine = new BloomEngine({ random: deterministic() });
  engine.start();
  engine.theta = wrapAngle(engine.targetAngle - 0.02);
  engine.delta = wrapAngle(engine.theta - engine.targetAngle);
  for (let i = 0; i < 20; i += 1) assert.deepEqual(engine.update(0.02), []);
  assert.equal(engine.lives, 3);
  assert.equal(engine.state, 'playing');
  assert.ok(engine.delta > 0);
});

test('cooldown prevents double taps and update stays finite under long stress', () => {
  const engine = new BloomEngine({ random: createSeededRandom('stress') });
  engine.start();
  align(engine);
  engine.tap();
  assert.equal(engine.tap().type, 'ignored');
  for (let i = 0; i < 10000 && engine.state === 'playing'; i += 1) {
    engine.update(0.016);
    engine.cooldown = 0;
    if (i % 17 === 0) {
      align(engine, i % 34 === 0 ? 0 : 0.07);
      engine.tap();
    }
  }
  for (const key of ['theta', 'targetAngle', 'score', 'speed', 'zoneHalf', 'heat']) {
    assert.ok(Number.isFinite(engine[key]), `${key} is finite`);
  }
});

test('ranks have measurable thresholds', () => {
  assert.equal(rankForScore(0).name, 'Dewdrop');
  assert.equal(rankForScore(220).name, 'Sprout');
  assert.equal(rankForScore(900).name, 'Stargazer');
  assert.equal(rankForScore(2000).name, 'Galaxy Gardener');
  assert.equal(rankForScore(2000).next, null);
});

test('longer runs gain variety through a capped reverse-rhythm chance', () => {
  assert.equal(directionFlipChance(0), 0);
  assert.equal(directionFlipChance(9), 0);
  assert.equal(directionFlipChance(10), 0.14);
  assert.ok(Math.abs(directionFlipChance(20) - 0.19) < 1e-9);
  assert.equal(directionFlipChance(100), 0.28);
});
