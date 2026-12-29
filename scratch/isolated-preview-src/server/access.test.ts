import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import {api} from './routes.js';
test('protected store endpoints reject anonymous HTTP requests',async()=>{const app=express();app.use(express.json());app.use('/api',api);const server=await new Promise<ReturnType<typeof app.listen>>(resolve=>{const instance=app.listen(0,'127.0.0.1',()=>resolve(instance))});try{const address=server.address();assert.ok(address&&typeof address!=='string');for(const [method,path] of [['GET','/admin/products'],['GET','/admin/catalog-diagnostics'],['GET','/cart'],['PATCH','/account/profile'],['POST','/orders'],['POST','/payments/verify']]){const response=await fetch(`http://127.0.0.1:${address.port}/api${path}`,{method,headers:{'Content-Type':'application/json'},...(method==='GET'?{}:{body:'{}'})});assert.equal(response.status,401,`${method} ${path}`)}}finally{await new Promise<void>(resolve=>server.close(()=>resolve()))}});
