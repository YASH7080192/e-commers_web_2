import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeCartItems,cartPayload,type CartItem} from '../src/cartUtils.js';
const item=(id:string,frame='',quantity=1):CartItem=>({productId:id,variant:{size:'A4',paperQuality:'Matte',finish:'Print',frame,price:100,stock:10},quantity});
test('cart merge preserves different products and frame variants',()=>{const merged=mergeCartItems([item('a','black',2)],[item('a','wood',3),item('b')]);assert.equal(merged.length,3);assert.deepEqual(merged.map(x=>x.quantity),[2,3,1])});
test('cart merge is idempotent and retains the larger quantity',()=>{const local=[item('a','',2)];const merged=mergeCartItems(local,[item('a','',4)]);assert.equal(merged[0].quantity,4);assert.deepEqual(mergeCartItems(merged,[item('a','',4)]),merged);assert.equal(local[0].quantity,2)});
test('cart request contains variant identity but no client price',()=>{const payload=cartPayload([item('a','black',2)]);assert.deepEqual(payload,{items:[{productId:'a',size:'A4',paperQuality:'Matte',finish:'Print',frame:'black',quantity:2}]})});
