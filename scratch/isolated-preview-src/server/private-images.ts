import crypto from 'node:crypto';
import { mkdir, readFile, realpath, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import mongoose from 'mongoose';

type ImageExtension = '.jpg'|'.png'|'.webp';
type PrivateScope = 'custom'|'product';
const gridReference = /^gridfs:([a-f0-9]{24})(\.(?:jpg|png|webp))$/i;
const localReference = /^[a-f0-9-]+\.(?:jpe?g|png|webp)$/i;
const checkPrivateDirectory = (target:string, publicDirectories:string[]) => {
  for(const publicDirectory of publicDirectories){
    const relative=path.relative(publicDirectory,target);
    if(relative===''||(!relative.startsWith('..'+path.sep)&&relative!=='..'&&!path.isAbsolute(relative)))throw new Error('Private image storage must not be inside a public directory');
  }
};
const localDirectory = async (scope:PrivateScope,create=false) => {
  const target=scope==='product' ? path.resolve(process.env.PRODUCT_ARTWORK_UPLOAD_DIR || path.resolve(process.cwd(),'..','.panditji-private-product-artwork')) : path.resolve(process.env.CUSTOM_REQUEST_UPLOAD_DIR || path.resolve(process.cwd(),'..','.panditji-private-custom-requests'));
  const publicDirectories=[path.resolve(process.cwd(),'public'),path.resolve(process.cwd(),'uploads')];
  checkPrivateDirectory(target,publicDirectories);
  if(create)await mkdir(target,{recursive:true});
  const resolved=await realpath(target);
  const resolvedPublic=await Promise.all(publicDirectories.map(directory=>realpath(directory).catch(()=>directory)));
  checkPrivateDirectory(resolved,resolvedPublic);
  return resolved;
};
const bucket = (scope:PrivateScope) => {
  if (!mongoose.connection.db) throw new Error('Database is not connected');
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {bucketName:scope==='product'?'private_product_artwork':'private_custom_images'});
};
export function parsePrivateImageReference(reference:string):{storage:'gridfs';id:string;extension:string}|{storage:'local';name:string}|null {
  const match=gridReference.exec(reference);
  if(match)return {storage:'gridfs',id:match[1],extension:match[2].toLowerCase()};
  if(localReference.test(reference))return {storage:'local',name:reference};
  return null;
}
export function privateImageMime(reference:string):string {
  const parsed=parsePrivateImageReference(reference);
  if(!parsed)throw Object.assign(new Error('Invalid private image reference'),{status:404});
  const ext=parsed.storage==='gridfs'?parsed.extension:path.extname(parsed.name).toLowerCase();
  return ext==='.png'?'image/png':ext==='.webp'?'image/webp':'image/jpeg';
}
export async function savePrivateImage(buffer:Buffer,extension:ImageExtension,scope:PrivateScope='custom'):Promise<string> {
  if(process.env.VERCEL||process.env.CUSTOM_REQUEST_STORAGE==='gridfs') {
    const upload=bucket(scope).openUploadStream(crypto.randomUUID()+extension,{metadata:{private:true}});
    await new Promise<void>((resolve,reject)=>{upload.once('error',reject);upload.once('finish',()=>resolve());upload.end(buffer)});
    return `gridfs:${String(upload.id)}${extension}`;
  }
  const name=crypto.randomUUID()+extension;const directory=await localDirectory(scope,true);
  await writeFile(path.join(directory,name),buffer,{flag:'wx',mode:0o600});return name;
}
export async function readPrivateImage(reference:string,scope:PrivateScope='custom'):Promise<Buffer> {
  const parsed=parsePrivateImageReference(reference);
  if(!parsed)throw Object.assign(new Error('Private image not found'),{status:404});
  if(parsed.storage==='local')return readFile(path.join(await localDirectory(scope),parsed.name));
  const stream=bucket(scope).openDownloadStream(new mongoose.Types.ObjectId(parsed.id));
  const chunks:Buffer[]=[];let size=0;
  for await(const chunk of stream){size+=chunk.length;if(size>8*1024*1024){stream.destroy();throw new Error('Private image exceeds the permitted size')}chunks.push(chunk)}
  return Buffer.concat(chunks);
}
export async function deletePrivateImage(reference:string,scope:PrivateScope='custom'):Promise<void> {
  const parsed=parsePrivateImageReference(reference);if(!parsed)throw new Error('Invalid private image reference');
  if(parsed.storage==='local')return unlink(path.join(await localDirectory(scope),parsed.name));
  await bucket(scope).delete(new mongoose.Types.ObjectId(parsed.id));
}
