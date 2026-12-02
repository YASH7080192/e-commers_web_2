import test from 'node:test';
import assert from 'node:assert/strict';
import { app } from './app.js';
test('image previews and HTTPS images are permitted without widening script policy',async()=>{
  const server=await new Promise<ReturnType<typeof app.listen>>(resolve=>{const value=app.listen(0,'127.0.0.1',()=>resolve(value))});
  try{const address=server.address();assert.ok(address&&typeof address!=='string');const response=await fetch(`http://127.0.0.1:${address.port}/api/health`);const csp=response.headers.get('content-security-policy')||'';const imageDirective=csp.split(';').find(x=>x.trim().startsWith('img-src '))||'';const scriptDirective=csp.split(';').find(x=>x.trim().startsWith('script-src '))||'';assert.match(imageDirective,/blob:/);assert.match(imageDirective,/https:/);assert.doesNotMatch(scriptDirective,/blob:|https:|'unsafe-inline'/)}finally{await new Promise<void>(resolve=>server.close(()=>resolve()))}
});
