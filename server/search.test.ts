import test from 'node:test';
import assert from 'node:assert/strict';
import { literalSearch } from './search.js';

test('search treats punctuation and regex syntax as bounded literal text', () => {
  assert.equal(literalSearch(' [poster](a)+ ')?.test('Order: [Poster](a)+'), true);
  assert.equal(literalSearch('.*')?.test('anything'), false);
  assert.equal(literalSearch('.*')?.test('literal .* text'), true);
  assert.equal(literalSearch('   '), null);
  assert.equal(literalSearch(['x']), null);
  assert.equal(literalSearch('a'.repeat(200))?.source.length, 100);
});
