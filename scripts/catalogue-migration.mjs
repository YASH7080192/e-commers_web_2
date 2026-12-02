// This tool cannot write outside a disposable localhost QA database. Dry run is
// the default. Production enablement requires a separate reviewed change.
import { readFile } from 'node:fs/promises';
import { createHash, randomUUID } from 'node:crypto';
import { MongoClient, ObjectId } from 'mongodb';
import { z } from 'zod';

const productSchema = z.object({
  sourceKey:z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/), name:z.string().trim().min(2).max(180),
  slug:z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), description:z.string().trim().min(5).max(5000),
  category:z.string().trim().min(2).max(100),
  images:z.array(z.string().url().refine(v=>{const u=new URL(v);return u.protocol==='https:'&&u.hostname==='res.cloudinary.com'&&!u.username&&!u.password&&!u.search&&!u.hash})).max(10),
  variants:z.array(z.object({size:z.string().trim().min(1),paperQuality:z.string().trim().min(1),finish:z.string().trim().min(1),frame:z.string().optional(),price:z.number().finite().positive(),stock:z.number().int().nonnegative(),sku:z.string().trim().min(1).max(80).optional(),active:z.boolean().default(true)})).min(1),
  sku:z.string().trim().min(1).max(80).optional(), seoTitle:z.string().max(180).optional(), seoDescription:z.string().max(320).optional(), tag:z.string().max(100).optional(),
  ownerVerified:z.boolean()
}).strict();
const manifestSchema=z.object({migrationId:z.string().regex(/^[a-zA-Z0-9_-]{8,64}$/),products:z.array(productSchema).min(1).max(100)}).strict();
const qaUri=/^mongodb:\/\/(?:localhost|127\.0\.0\.1)(?::27017)?\/pjpw_migration_qa_[a-zA-Z0-9_]+(?:\?.*)?$/;
const escapeRegex=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const exact=s=>new RegExp('^'+escapeRegex(s)+'$','i');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const args=process.argv.slice(2), value=flag=>{const index=args.indexOf(flag);return index>=0?args[index+1]:undefined};
const mode=args.includes('--apply')?'apply':args.includes('--withdraw')?'withdraw':'dry-run';
const uri=process.env.MIGRATION_MONGODB_URI||'';
if (!uri) throw new Error('Set MIGRATION_MONGODB_URI in the secure execution environment.');
if ((mode==='apply'||mode==='withdraw')&&!qaUri.test(uri)) throw new Error('Writes are restricted to a disposable localhost pjpw_migration_qa_* database.');
if (args.includes('--apply')&&args.includes('--withdraw')) throw new Error('Select only one mode.');
const client=new MongoClient(uri,{serverSelectionTimeoutMS:5000});
let heldLock=false;const lockOwner=randomUUID();
try {
  await client.connect();
  const db=client.db(), products=db.collection('products'), categories=db.collection('categories'), audit=db.collection('catalogue_migration_audit');
  if(mode!=='dry-run'){
    // A crash leaves the lock in place for manual QA inspection; no automatic expiry.
    await db.collection('catalogue_migration_locks').insertOne({_id:'catalogue',owner:lockOwner,createdAt:new Date()});heldLock=true;
    await audit.insertOne({mode,status:'started',at:new Date()});
  }
  if(mode==='withdraw'){
    const id=value('--withdraw');
    if(!id||!/^[a-zA-Z0-9_-]{8,64}$/.test(id)||value('--confirm-withdraw')!==id)throw new Error('Provide a valid migration ID and matching --confirm-withdraw.');
    // Only touch our still-unpublished QA drafts. Never delete records or images.
    const result=await products.updateMany({'migration.id':id,'migration.status':'staged',active:false,inventoryVerified:false},{$set:{'migration.status':'withdrawn'}});
    await audit.insertOne({mode,migrationId:id,status:'completed',count:result.modifiedCount,at:new Date()});
    console.log(JSON.stringify({mode,migrationId:id,withdrawn:result.modifiedCount,warning:'Records and images were not deleted. Active or inventory-verified records were skipped; withdrawn drafts remain in the database.'}));
  } else {
    const filename=value('--manifest');if(!filename)throw new Error('A --manifest file is required.');
    const bytes=await readFile(filename);if(bytes.length>1024*1024)throw new Error('Manifest is too large.');
    const manifest=manifestSchema.parse(JSON.parse(bytes.toString('utf8'))), hash=digest(bytes);
    const blockers=[], seen=new Set(), already=new Set();
    for(const p of manifest.products){
      if(!p.ownerVerified)blockers.push(`${p.sourceKey}: owner verification is still pending`);
      if(!p.images.length)blockers.push(`${p.sourceKey}: no approved persistent image URL`);
      for(const [kind,key] of [['source',p.sourceKey],['slug',p.slug],...[p.sku,...p.variants.map(v=>v.sku)].filter(Boolean).map(s=>['sku',s])]){
        const normalized=kind+':'+key.trim().toLowerCase();if(seen.has(normalized))blockers.push(`${p.sourceKey}: duplicate ${kind} in manifest`);seen.add(normalized);
      }
      if(!await categories.findOne({name:p.category,active:true},{projection:{_id:1}}))blockers.push(`${p.sourceKey}: active category not found`);
      const skuPatterns=[p.sku,...p.variants.map(v=>v.sku)].filter(Boolean).map(exact);
      const ownId=new ObjectId(digest(Buffer.from(manifest.migrationId+':'+p.sourceKey)).slice(0,24));
      const existing=await products.findOne({_id:ownId},{projection:{migration:1}});
      if(existing){if(existing.migration?.id===manifest.migrationId&&existing.migration?.sourceKey===p.sourceKey&&existing.migration?.manifestSha256===hash&&existing.migration?.status==='staged')already.add(p.sourceKey);else blockers.push(`${p.sourceKey}: migration identity is already in use`)}
      const duplicate=await products.findOne({_id:{$ne:ownId},$or:[{slug:exact(p.slug)},{name:exact(p.name)},{'migration.sourceKey':p.sourceKey},...(/^[a-f0-9]{24}$/i.test(p.sourceKey)?[{_id:new ObjectId(p.sourceKey)}]:[]),...(skuPatterns.length?[{sku:{$in:skuPatterns}},{'variants.sku':{$in:skuPatterns}}]:[])]},{projection:{_id:1}});
      if(duplicate)blockers.push(`${p.sourceKey}: existing source ID, name, slug or SKU collision`);
    }
    const result={mode,migrationId:manifest.migrationId,manifestSha256:hash,count:manifest.products.length,alreadyStaged:already.size,blockers,writeScope:'localhost QA only; drafts are inactive and unverified'};
    if(mode==='dry-run'){console.log(JSON.stringify(result,null,2));if(blockers.length)process.exitCode=2;}
    else {
      if(value('--confirm-sha256')!==hash)throw new Error('Manifest SHA-256 does not match --confirm-sha256.');
      if(blockers.length){console.log(JSON.stringify(result,null,2));throw new Error('Migration blocked by validation or duplicate conflicts.');}
      // This database constraint also covers writes outside this utility.
      await products.createIndex({slug:1},{unique:true,partialFilterExpression:{slug:{$type:'string'}}});
      let inserted=0;
      for(const p of manifest.products){
        if(already.has(p.sourceKey))continue;
        const {_id:unused,...rest}=p;void unused;
        const {ownerVerified,sourceKey,...fields}=rest;void ownerVerified;
        const id=new ObjectId(digest(Buffer.from(manifest.migrationId+':'+sourceKey)).slice(0,24));
        await products.insertOne({_id:id,...fields,active:false,inventoryVerified:false,featured:false,migration:{id:manifest.migrationId,sourceKey,status:'staged',manifestSha256:hash},createdAt:new Date(),updatedAt:new Date()});inserted++;
      }
      await audit.insertOne({mode,migrationId:manifest.migrationId,manifestSha256:hash,status:'completed',count:inserted,at:new Date()});
      console.log(JSON.stringify({...result,inserted}));
    }
  }
} catch(error) { console.error('Migration stopped:',error instanceof z.ZodError?'Manifest validation failed':error instanceof Error&&error.name.startsWith('Mongo')?'Database operation failed; inspect access and collision state securely.':error instanceof Error?error.message:'Unknown error');process.exitCode=1; }
finally { if(heldLock)await client.db().collection('catalogue_migration_locks').deleteOne({_id:'catalogue',owner:lockOwner}).catch(()=>{}); await client.close(); }
