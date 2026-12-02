import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { writeFile, unlink } from 'node:fs/promises';
import { createHash, randomBytes } from 'node:crypto';
import { MongoClient } from 'mongodb';

const uri=process.env.MIGRATION_MONGODB_URI||'';
const isolated=/^mongodb:\/\/(?:127\.0\.0\.1|localhost)(?::27017)?\/pjpw_migration_qa_[a-zA-Z0-9_]+$/.test(uri);
const run=promisify(execFile);
test('catalogue migration is dry-run by default and only withdraws its QA drafts', {skip:process.env.RUN_MIGRATION_INTEGRATION!=='true'||!isolated}, async()=>{
  const id='qa_'+randomBytes(8).toString('hex'), category='QA '+id, file=`scratch/${id}.json`;
  const client=new MongoClient(uri);await client.connect();
  const products=client.db().collection('products'), categories=client.db().collection('categories');
  const env={...process.env,MIGRATION_MONGODB_URI:uri};
  const manifest={migrationId:id,products:[{sourceKey:'fixture',name:'Fixture '+id,slug:'fixture-'+id.replaceAll('_','-'),description:'Isolated QA fixture only',category,images:['https://res.cloudinary.com/example/image/upload/qa.png'],variants:[{size:'A4',paperQuality:'Matte',finish:'Unframed',price:299,stock:2,sku:'variant-'+id}],sku:'product-'+id,ownerVerified:true}]};
  const contents=JSON.stringify(manifest), hash=createHash('sha256').update(contents).digest('hex');
  try{
    await categories.insertOne({name:category,active:true});await writeFile(file,contents,{flag:'wx'});
    const dry=await run(process.execPath,['scripts/catalogue-migration.mjs','--manifest',file],{env});
    assert.equal(JSON.parse(dry.stdout).mode,'dry-run');assert.equal(await products.countDocuments({'migration.id':id}),0);
    await assert.rejects(run(process.execPath,['scripts/catalogue-migration.mjs','--manifest',file,'--apply','--confirm-sha256','wrong'],{env}));
    assert.equal(await products.countDocuments({'migration.id':id}),0);
    const applied=await run(process.execPath,['scripts/catalogue-migration.mjs','--manifest',file,'--apply','--confirm-sha256',hash],{env});
    assert.equal(JSON.parse(applied.stdout).inserted,1);
    const draft=await products.findOne({'migration.id':id});assert.equal(draft?.active,false);assert.equal(draft?.inventoryVerified,false);
    const repeated=await run(process.execPath,['scripts/catalogue-migration.mjs','--manifest',file,'--apply','--confirm-sha256',hash],{env});
    assert.equal(JSON.parse(repeated.stdout).inserted,0);assert.equal(JSON.parse(repeated.stdout).alreadyStaged,1);
    await client.db().collection('catalogue_migration_locks').insertOne({_id:'catalogue' as any,owner:id});
    await assert.rejects(run(process.execPath,['scripts/catalogue-migration.mjs','--manifest',file,'--apply','--confirm-sha256',hash],{env}));
    await client.db().collection('catalogue_migration_locks').deleteOne({_id:'catalogue' as any,owner:id});
    await products.insertOne({name:'QA already active',active:true,inventoryVerified:true,migration:{id,status:'staged'}});
    const withdrawn=await run(process.execPath,['scripts/catalogue-migration.mjs','--withdraw',id,'--confirm-withdraw',id],{env});
    assert.equal(JSON.parse(withdrawn.stdout).withdrawn,1);assert.equal((await products.findOne({'migration.id':id}))?.migration.status,'withdrawn');
    assert.equal((await products.findOne({name:'QA already active','migration.id':id}))?.migration.status,'staged');
    await assert.rejects(run(process.execPath,['scripts/catalogue-migration.mjs','--apply'],{env:{...env,MIGRATION_MONGODB_URI:'mongodb://127.0.0.1:27017/panditji'}}));
  }finally{
    await products.deleteMany({'migration.id':id});await categories.deleteOne({name:category});await client.db().collection('catalogue_migration_locks').deleteOne({_id:'catalogue' as any,owner:id});await client.close();await unlink(file).catch(()=>{});
  }
});
