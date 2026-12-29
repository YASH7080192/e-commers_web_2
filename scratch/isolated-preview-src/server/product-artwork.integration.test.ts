import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { api } from './routes.js';
import { Product, ProductArtwork, User } from './models.js';
import { readPrivateImage } from './private-images.js';

const uri=process.env.MONGODB_URI||'';
const isolated=/^mongodb:\/\/(?:127\.0\.0\.1|localhost)(?::27017)?\/pjpw_artwork_qa_[a-z0-9_]+$/i.test(uri);
test('private product artwork is authenticated, isolated, validated and versioned',{skip:process.env.RUN_ARTWORK_INTEGRATION!=='true'||!isolated},async()=>{
  await mongoose.connect(uri);process.env.CUSTOM_REQUEST_STORAGE='gridfs';process.env.JWT_SECRET='artwork-isolated-qa-secret-at-least-32-characters';
  const app=express();app.use('/api',api);app.use((_e:any,_q:any,r:any,_n:any)=>r.status(500).end());
  const server=await new Promise<ReturnType<typeof app.listen>>(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s))});
  const ids:string[]=[],refs:string[]=[];let productId='';
  try{
    const suffix=String(Date.now());
    const admin=await User.create({name:'QA Admin',email:`art-admin-${suffix}@example.test`,passwordHash:'unused',role:'admin'});ids.push(String(admin._id));
    const customer=await User.create({name:'QA Customer',email:`art-customer-${suffix}@example.test`,passwordHash:'unused',role:'customer'});ids.push(String(customer._id));
    const product=await Product.create({name:'Artwork QA',slug:`artwork-qa-${suffix}`,description:'Temporary artwork QA',category:'QA',images:[],variants:[{size:'A4',price:299,stock:1}]});productId=String(product._id);
    const token=(u:any)=>jwt.sign({id:String(u._id),role:u.role,email:u.email},process.env.JWT_SECRET!);
    const adminHeaders={Authorization:`Bearer ${token(admin)}`},customerHeaders={Authorization:`Bearer ${token(customer)}`};
    const address=server.address();assert.ok(address&&typeof address!=='string');const base=`http://127.0.0.1:${address.port}/api/`, endpoint=base+`admin/products/${productId}/artwork`;
    assert.equal((await fetch(endpoint)).status,401);assert.equal((await fetch(endpoint,{headers:customerHeaders})).status,403);
    const bytes=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADUlEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC','base64');
    const form=()=>{const data=new FormData();data.append('artwork',new File([bytes],'qa.png',{type:'image/png'}));return data};
    assert.equal((await fetch(endpoint,{method:'POST',headers:customerHeaders,body:form()})).status,403);
    for(let version=1;version<=2;version++){
      const response=await fetch(endpoint,{method:'POST',headers:adminHeaders,body:form()});assert.equal(response.status,201);const current=await ProductArtwork.findById(productId).lean();refs.push(current.versions.at(-1).reference);const result:any=await response.json();assert.equal(result.artwork.width,1);assert.equal(result.artwork.height,1);assert.equal(result.artwork.versionCount,version);assert.equal('reference' in result.artwork,false);
    }
    assert.equal(refs.length,2);assert.notEqual(refs[0],refs[1]);
    const preview=await fetch(endpoint+'/preview',{headers:adminHeaders});assert.equal(preview.status,200);assert.match(preview.headers.get('cache-control')||'',/no-store/);assert.deepEqual(Buffer.from(await preview.arrayBuffer()),bytes);
    assert.equal((await fetch(endpoint+'/preview')).status,401);assert.equal((await fetch(endpoint+'/preview',{headers:customerHeaders})).status,403);
    assert.equal((await fetch(base+'media/'+refs[0].slice('gridfs:'.length))).status,404);
    await mongoose.disconnect();await mongoose.connect(uri);assert.deepEqual(await readPrivateImage(refs[0],'product'),bytes);assert.deepEqual(await readPrivateImage(refs[1],'product'),bytes);
    const bad=new FormData();bad.append('artwork',new File([Buffer.from([137,80,78,71,13,10,26,10])],'invalid.png',{type:'image/png'}));assert.equal((await fetch(endpoint,{method:'POST',headers:adminHeaders,body:bad})).status,400);
  }finally{
    await new Promise<void>(resolve=>server.close(()=>resolve()));
    if(mongoose.connection.db)for(const reference of refs)await new mongoose.mongo.GridFSBucket(mongoose.connection.db,{bucketName:'private_product_artwork'}).delete(new mongoose.Types.ObjectId(reference.slice(7,31))).catch(()=>{});
    if(productId){await ProductArtwork.deleteOne({_id:productId});await Product.deleteOne({_id:productId})}for(const id of ids)await User.deleteOne({_id:id});await mongoose.disconnect();
  }
});
