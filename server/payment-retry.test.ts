import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import jwt from 'jsonwebtoken';
import express from 'express';
import { api } from './routes.js';
import { Order, User } from './models.js';

test('payment verification retries require the same signed payment and order ownership', async t => {
  const oldJwt = process.env.JWT_SECRET;
  const oldPaymentSecret = process.env.RAZORPAY_KEY_SECRET;
  process.env.JWT_SECRET = 'unit-test-secret-that-is-at-least-32-characters';
  process.env.RAZORPAY_KEY_SECRET = 'unit-test-payment-secret';
  const userId = '111111111111111111111111';
  let stored: any = { paymentStatus:'paid', paymentReference:'pay_123', stockRestored:false };
  t.mock.method(User, 'findById', () => ({ select: async () => ({ _id:userId, role:'customer', email:'test@example.invalid', tokenVersion:0 }) }) as any);
  t.mock.method(Order, 'findOne', (query: any) => Promise.resolve(query.user === userId && query.paymentMethod === 'razorpay' ? stored : null) as any);
  const app = express(); app.use(express.json()); app.use('/api', api);
  const server = await new Promise<ReturnType<typeof app.listen>>(resolve => { const s=app.listen(0,'127.0.0.1',()=>resolve(s)); });
  try {
    const address=server.address(); assert.ok(address && typeof address !== 'string');
    const token=jwt.sign({id:userId,version:0},process.env.JWT_SECRET);
    const sign=(paymentId:string) => createHmac('sha256',process.env.RAZORPAY_KEY_SECRET!).update(`order_123|${paymentId}`).digest('hex');
    const send=(paymentId:string,signature:string) => fetch(`http://127.0.0.1:${address.port}/api/payments/verify`,{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({orderId:'222222222222222222222222',razorpay_order_id:'order_123',razorpay_payment_id:paymentId,razorpay_signature:signature})});
    assert.equal((await send('pay_123',sign('pay_123'))).status,200);
    assert.equal((await send('pay_123','0'.repeat(64))).status,400);
    assert.equal((await send('pay_other',sign('pay_other'))).status,409);
    stored={paymentStatus:'pending',paymentReference:'order_other',stockRestored:false};
    assert.equal((await send('pay_123',sign('pay_123'))).status,404);
    stored={paymentStatus:'refunded',paymentReference:'order_123',stockRestored:false};
    assert.equal((await send('pay_123',sign('pay_123'))).status,409);
  } finally {
    await new Promise<void>(resolve=>server.close(()=>resolve()));
    if(oldJwt===undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET=oldJwt;
    if(oldPaymentSecret===undefined) delete process.env.RAZORPAY_KEY_SECRET; else process.env.RAZORPAY_KEY_SECRET=oldPaymentSecret;
  }
});
