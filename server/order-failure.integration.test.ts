import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { connectDatabase } from './db.js';
import { Coupon, Order, Product, User } from './models.js';
import { createOrder } from './routes.js';

const isolated = /^mongodb:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\/pjpw_order_failure_qa_[a-zA-Z0-9_]+(?:\?.*)?$/.test(process.env.MONGODB_URI || '');

test('a coupon persistence failure cannot release stock for an already created order', {skip: process.env.RUN_ORDER_FAILURE_INTEGRATION !== 'true' || !isolated}, async () => {
  await connectDatabase();
  const suffix = `${Date.now()}${Math.floor(Math.random() * 100000)}`;
  const savedCouponSave = Coupon.prototype.save;
  let product: any, customer: any, coupon: any;
  const key = `qa-failure-${suffix}`;
  try {
    product = await Product.create({name:'QA Order Failure Poster',slug:`qa-failure-${suffix}`,description:'Isolated fixture',category:'QA',images:[],active:true,inventoryVerified:true,variants:[{size:'A4',paperQuality:'Matte',finish:'Unframed',price:200,stock:4}]});
    customer = await User.create({name:'QA Customer',email:`qa-failure-${suffix}@example.test`,passwordHash:'test-only-hash'});
    coupon = await Coupon.create({code:`FAIL${suffix}`,type:'fixed',value:10,active:true});
    Coupon.prototype.save = async function() { throw new Error('injected coupon save failure'); };
    await assert.rejects(createOrder([{productId:String(product._id),variant:{size:'A4',paperQuality:'Matte',finish:'Unframed'},quantity:2}],{name:'QA Customer',phone:'9876543210',line1:'Test Street',city:'Test City',state:'Test State',postalCode:'110001'},String(customer._id),'cod',coupon.code,undefined,0,key), /injected coupon save failure/);
    const order = await Order.findOne({idempotencyKey:key});
    assert.ok(order, 'The persisted order must remain recoverable by its idempotency key');
    const savedProduct = await Product.findById(product._id);
    assert.equal(savedProduct.variants[0].stock, 2, 'Stock must stay reserved for the persisted order');
  } finally {
    Coupon.prototype.save = savedCouponSave;
    await Order.deleteMany({idempotencyKey:key});
    if (product) await Product.deleteOne({_id:product._id});
    if (customer) await User.deleteOne({_id:customer._id});
    if (coupon) await Coupon.deleteOne({_id:coupon._id});
    await mongoose.disconnect();
  }
});
