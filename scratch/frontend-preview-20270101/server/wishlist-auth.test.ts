import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { authenticate } from './middleware.js';
import { User } from './models.js';

test('authentication separates invalid sessions from database errors', async () => {
  const previousSecret = process.env.JWT_SECRET;
  const originalFind = User.findById;
  process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-this-test';
  const response = () => ({ code: 0, body: null as unknown, status(code: number) { this.code = code; return this; }, json(body: unknown) { this.body = body; return this; } });
  try {
    const invalid = response();
    await authenticate({ headers: { authorization: 'Bearer invalid' } } as any, invalid as any, (() => { throw new Error('unexpected next'); }) as any);
    assert.equal(invalid.code, 401);
    const failure = new Error('database unavailable');
    User.findById = () => ({ select: async () => { throw failure; } });
    const token = jwt.sign({ id: '507f1f77bcf86cd799439011' }, process.env.JWT_SECRET);
    const dbResponse = response();
    let forwarded: unknown;
    await authenticate({ headers: { authorization: `Bearer ${token}` } } as any, dbResponse as any, ((error: unknown) => { forwarded = error; }) as any);
    assert.equal(forwarded, failure);
    assert.equal(dbResponse.code, 0);
  } finally {
    User.findById = originalFind;
    if (previousSecret === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = previousSecret;
  }
});
