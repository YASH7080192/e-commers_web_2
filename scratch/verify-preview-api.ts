import assert from 'node:assert/strict';
import handler from './isolated-preview-src/api/index';

let status = 0;
let body: unknown;
let cacheControl = '';
const response = {
  setHeader(name: string, value: string) {
    if (name === 'Cache-Control') cacheControl = value;
  },
  status(value: number) {
    status = value;
    return this;
  },
  json(value: unknown) { body = value; },
};
handler({}, response);
assert.equal(status, 503);
assert.equal(cacheControl, 'no-store');
assert.deepEqual(body, { error: 'Visual preview only: the store backend is disabled.' });
console.log('Visual preview API refuses requests and disables caching.');
