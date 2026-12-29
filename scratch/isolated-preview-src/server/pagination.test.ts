import test from 'node:test';
import assert from 'node:assert/strict';
import { pagination } from './pagination.js';
import express from 'express';
import { api } from './routes.js';
import { Product } from './models.js';

test('pagination safely bounds malformed and excessive query parameters', () => {
  assert.deepEqual(pagination({}, 24), { page: 1, pageSize: 24 });
  assert.deepEqual(pagination({page: '2.9', pageSize: '12.8'}, 24), {page: 2, pageSize: 12});
  assert.deepEqual(pagination({page: 'Infinity', pageSize: '-3'}, 24), {page: 1, pageSize: 24});
  assert.deepEqual(pagination({page: '999999999', pageSize: '999'}, 24), {page: 100000, pageSize: 100});
  assert.deepEqual(pagination({page: ['2', '3'], limit: '10'}, 20), {page: 1, pageSize: 10});
});

test('public catalogue normalizes malformed pagination before querying', async t => {
  let skip: number | undefined;
  t.mock.method(Product, 'aggregate', (pipeline: any[]) => {
    const skipStage = pipeline.find(stage => '$skip' in stage);
    if (skipStage) skip = skipStage.$skip;
    return Promise.resolve([]) as any;
  });
  const app=express(); app.use('/api',api);
  const server=await new Promise<ReturnType<typeof app.listen>>(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});
  try {
    const address=server.address(); assert.ok(address && typeof address !== 'string');
    const response=await fetch(`http://127.0.0.1:${address.port}/api/products?page=Infinity&pageSize=5.9`);
    assert.equal(response.status,200);
    const body:any=await response.json();
    assert.equal(body.pagination.page,1);
    assert.equal(body.pagination.pageSize,5);
    assert.equal(skip,0);
  } finally { await new Promise<void>(resolve=>server.close(()=>resolve())); }
});
