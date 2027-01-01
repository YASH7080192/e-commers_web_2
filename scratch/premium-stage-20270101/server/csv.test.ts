import test from 'node:test';
import assert from 'node:assert/strict';
import { csvCell } from './csv.js';

test('CSV export quotes values and neutralizes spreadsheet formula prefixes', () => {
  assert.equal(csvCell('Poster, "framed"'), '"Poster, ""framed"""');
  assert.equal(csvCell('=HYPERLINK("https://invalid")'), '"\'=HYPERLINK(""https://invalid"")"');
  assert.equal(csvCell('\t+123'), '"\'\t+123"');
  assert.equal(csvCell('\rnormal'), '"\'\rnormal"');
  assert.equal(csvCell('Normal customer'), '"Normal customer"');
  assert.equal(csvCell(null), '""');
});
