import test from 'node:test';
import assert from 'node:assert/strict';
import { assessA4Pixels } from '../src/print-quality.js';

test('A4 image assessment checks both orientations without certifying artwork', () => {
  assert.equal(assessA4Pixels(178, 223)?.meets300Ppi, false);
  assert.equal(assessA4Pixels(3508, 2481)?.meets300Ppi, true);
  assert.equal(assessA4Pixels(0, 2481), null);
  assert.equal(assessA4Pixels(Infinity, 2481), null);
});
