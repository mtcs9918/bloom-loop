import test from 'node:test';
import assert from 'node:assert/strict';
import { COMETS, SCORE_STEP_PER_COMET, cometForLevel, cometLevelForScore } from '../src/comets.js';
import { BloomEngine, wrapAngle } from '../src/engine.js';

const random = () => 0.25;

function perfectHit(engine) {
  engine.cooldown = 0;
  engine.theta = wrapAngle(engine.targetAngle);
  engine.delta = 0;
  return engine.tap();
}

test('six distinct comet designs cycle every ten thousand score levels', () => {
  assert.equal(SCORE_STEP_PER_COMET, 10_000);
  assert.ok(COMETS.length >= 6);
  assert.equal(new Set(COMETS.map((comet) => comet.id)).size, COMETS.length);
  assert.equal(cometForLevel(0).id, 'sunfire');
  assert.equal(cometForLevel(1).id, 'aqua');
  assert.notEqual(cometForLevel(1).glow, cometForLevel(0).glow);
  assert.equal(cometForLevel(COMETS.length).id, 'sunfire');
  assert.equal(cometLevelForScore(9_999), 0);
  assert.equal(cometLevelForScore(10_000), 1);
  assert.equal(cometLevelForScore(29_999), 2);
});

test('crossing each ten-thousand boundary emits one comet-change event', () => {
  const engine = new BloomEngine({ random });
  engine.start();
  engine.score = 9_990;
  const first = perfectHit(engine);
  assert.equal(first.score, 10_000);
  assert.equal(first.cometChanged, true);
  assert.equal(first.cometLevel, 1);
  const ordinary = perfectHit(engine);
  assert.equal(ordinary.score, 10_010);
  assert.equal(ordinary.cometChanged, false);
  engine.score = 19_990;
  engine.combo = 0;
  const second = perfectHit(engine);
  assert.equal(second.score, 20_000);
  assert.equal(second.cometChanged, true);
  assert.equal(second.cometLevel, 2);
});
