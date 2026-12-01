import test from 'node:test';
import assert from 'node:assert/strict';
import { getCatalogStatus } from './catalog-status.js';

test('catalog status explains draft and publication blockers', () => {
  assert.equal(getCatalogStatus({ active: false, inventoryVerified: false }).status, 'Draft');
  assert.equal(getCatalogStatus({ active: true, inventoryVerified: false }).status, 'Unverified');
  assert.equal(getCatalogStatus({ active: false, inventoryVerified: true }).status, 'Inactive');
  assert.equal(getCatalogStatus({ active: true, inventoryVerified: true, variants: [{ active: false, stock: 3 }] }).status, 'Missing active variant');
  const blocked = getCatalogStatus({ active: false, inventoryVerified: false, variants: [{ active: false, stock: 0 }] });
  assert.equal(blocked.status, 'Draft');
  assert.equal(blocked.reasons.length, 3);
});

test('published products remain visible when sold out but not when missing active variants', () => {
  const soldOut = getCatalogStatus({ active: true, inventoryVerified: true, images: ['/poster.jpg'], variants: [{ active: true, stock: 0 }] });
  assert.equal(soldOut.status, 'Out of stock');
  assert.equal(soldOut.visible, true);

  const available = getCatalogStatus({ active: true, inventoryVerified: true, images: ['/poster.jpg'], variants: [{ active: true, stock: 2 }] });
  assert.equal(available.status, 'Published');
  assert.equal(available.visible, true);
});

test('missing product images are reported separately from storefront eligibility', () => {
  const status = getCatalogStatus({ active: true, inventoryVerified: true, variants: [{ active: true, stock: 1 }] });
  assert.equal(status.visible, true);
  assert.equal(status.missingImages, true);
  assert.match(status.reasons[0], /images are missing/);
});
