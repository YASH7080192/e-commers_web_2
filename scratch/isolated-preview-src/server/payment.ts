import { createHmac, timingSafeEqual } from 'node:crypto';
export function verifyPaymentSignature(secret:string,orderId:string,paymentId:string,signature:string):boolean {
 if (!secret || !orderId || !paymentId || !/^[a-f0-9]{64}$/i.test(signature)) return false;
 const expected=createHmac('sha256',secret).update(`${orderId}|${paymentId}`).digest();
 return timingSafeEqual(expected,Buffer.from(signature,'hex'));
}
