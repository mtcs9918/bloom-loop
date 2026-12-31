import test from 'node:test';
import assert from 'node:assert/strict';
import { AD_CONTACT_EMAIL, AD_DURATION_MS, shouldShowAdOnGameOver } from '../src/monetization.js';

test('the local sponsorship slot runs for exactly ten seconds and uses the owner contact', () => {
  assert.equal(AD_DURATION_MS, 10_000);
  assert.equal(AD_CONTACT_EMAIL, 'justformv@gmail.com');
});

test('an interstitial is due after every second game over only', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].filter(shouldShowAdOnGameOver), [2, 4, 6]);
  assert.equal(shouldShowAdOnGameOver(-2), false);
  assert.equal(shouldShowAdOnGameOver(2.5), false);
});
