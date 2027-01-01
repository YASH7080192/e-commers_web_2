import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import mongoose from 'mongoose';
import { api } from './routes.js';
import { Product } from './models.js';

const uri = process.env.MONGODB_URI || '';
const isolated = /^mongodb:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\/pjpw_product_qa_[a-z0-9_]+$/i.test(uri);
test('catalogue filters and sorts by the actual eligible variant selling price', { skip: process.env.RUN_PRODUCT_INTEGRATION !== 'true' || !isolated }, async () => {
  await mongoose.connect(uri);
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const category = `QA price ${suffix}`;
  const app = express(); app.use('/api', api);
  app.use((error: any, _req: any, res: any, _next: any) => res.status(500).json({error: error.message}));
  const server = await new Promise<ReturnType<typeof app.listen>>(resolve => { const value = app.listen(0, '127.0.0.1', () => resolve(value)); });
  try {
    const baseVariant = { paperQuality:'Matte', finish:'Unframed', frame:'', active:true };
    const discounted = await Product.create({name:`QA discount ${suffix}`,slug:`qa-discount-${suffix}`,description:'QA only',category,active:true,inventoryVerified:true,discountPrice:120,variants:[{...baseVariant,size:'A4',price:300,stock:3},{...baseVariant,size:'A3',price:350,stock:0}]});
    const regular = await Product.create({name:`QA regular ${suffix}`,slug:`qa-regular-${suffix}`,description:'QA only',category,active:true,inventoryVerified:true,variants:[{...baseVariant,size:'A4',price:150,stock:2},{...baseVariant,size:'A3',price:400,stock:2},{...baseVariant,size:'A2',price:20,stock:2,active:false}]});
    const address=server.address(); assert.ok(address && typeof address !== 'string');
    const get=async(query:string)=>{const response=await fetch(`http://127.0.0.1:${address.port}/api/products?category=${encodeURIComponent(category)}&${query}`);assert.equal(response.status,200,await response.clone().text());return response.json() as Promise<any>};
    const under=await get('maxPrice=130');assert.deepEqual(under.products.map((item:any)=>item._id),[String(discounted._id)]);assert.equal(under.pagination.total,1);assert.equal('_catalogPrices' in under.products[0],false);
    const low=await get('sort=price-low');assert.deepEqual(low.products.map((item:any)=>item._id),[String(discounted._id),String(regular._id)]);
    const high=await get('sort=price-high');assert.deepEqual(high.products.map((item:any)=>item._id),[String(regular._id),String(discounted._id)]);
    const sameVariant=await get('size=A3&inStock=true&maxPrice=130');assert.equal(sameVariant.pagination.total,0);
    const bounded=await get('size=A4&minPrice=130&maxPrice=160');assert.deepEqual(bounded.products.map((item:any)=>item._id),[String(regular._id)]);
    const inactive=await get('size=A2&maxPrice=30');assert.equal(inactive.pagination.total,0);
  } finally {
    await new Promise<void>(resolve=>server.close(()=>resolve()));
    await Product.deleteMany({category});
    await mongoose.disconnect();
  }
});
