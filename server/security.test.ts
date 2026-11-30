import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {verifyPaymentSignature} from './payment.js';
import {requireAdmin} from './middleware.js';
test('payment verification checks the actual HMAC and rejects invalid input',()=>{const signature=createHmac('sha256','test-secret').update('order_test|pay_test').digest('hex');assert.equal(verifyPaymentSignature('test-secret','order_test','pay_test',signature),true);assert.equal(verifyPaymentSignature('test-secret','order_test','pay_other',signature),false);assert.equal(verifyPaymentSignature('','order_test','pay_test',signature),false);assert.equal(verifyPaymentSignature('test-secret','order_test','pay_test','z'.repeat(64)),false)});
test('admin middleware rejects customer role and permits admin',()=>{let status=0;let nextCount=0;const res:any={status:(value:number)=>{status=value;return res},json:()=>res};requireAdmin({user:{id:'1',email:'x',role:'customer'}} as any,res,()=>{nextCount++});assert.equal(status,403);assert.equal(nextCount,0);requireAdmin({user:{id:'2',email:'x',role:'admin'}} as any,res,()=>{nextCount++});assert.equal(nextCount,1)});
