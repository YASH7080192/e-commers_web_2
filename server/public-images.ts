import crypto from 'node:crypto';
import mongoose from 'mongoose';
const publicId=/^([a-f0-9]{24})\.(jpg|png|webp)$/i;
function bucket(){if(!mongoose.connection.db)throw new Error('Database is not connected');return new mongoose.mongo.GridFSBucket(mongoose.connection.db,{bucketName:'public_product_images'})}
export function validPublicImageId(value:string){return publicId.test(value)}
export async function savePublicImage(data:Buffer,extension:'.jpg'|'.png'|'.webp'):Promise<string>{const stream=bucket().openUploadStream(crypto.randomUUID()+extension,{metadata:{public:true}});await new Promise<void>((resolve,reject)=>{stream.once('error',reject);stream.once('finish',()=>resolve());stream.end(data)});return `${String(stream.id)}${extension}`}
export async function readPublicImage(reference:string):Promise<{data:Buffer;mime:string}>{const match=publicId.exec(reference);if(!match)throw Object.assign(new Error('Image not found'),{status:404});const stream=bucket().openDownloadStream(new mongoose.Types.ObjectId(match[1]));const chunks:Buffer[]=[];let size=0;for await(const chunk of stream){size+=chunk.length;if(size>4*1024*1024){stream.destroy();throw new Error('Image exceeds the permitted size')}chunks.push(chunk)}return {data:Buffer.concat(chunks),mime:match[2].toLowerCase()==='png'?'image/png':match[2].toLowerCase()==='webp'?'image/webp':'image/jpeg'}}
