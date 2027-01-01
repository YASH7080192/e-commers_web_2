export type CartVariant = {size:string;paperQuality:string;finish:string;frame?:string;price:number;stock:number;active?:boolean};
export type CartItem = {productId:string;variant:CartVariant;quantity:number};
export const sameVariant = (a:CartVariant,b:CartVariant) => a.size===b.size && a.paperQuality===b.paperQuality && a.finish===b.finish && (a.frame||'')===(b.frame||'');
// Local and server carts may be copies of the same cart. Use the greater quantity so
// repeated sync is idempotent while preserving distinct products and variants.
export function mergeCartItems(local:CartItem[],remote:CartItem[]):CartItem[]{
 const result:CartItem[]=[];
 for(const item of [...local,...remote]){const i=result.findIndex(existing=>existing.productId===item.productId&&sameVariant(existing.variant,item.variant));if(i<0)result.push({...item,variant:{...item.variant}});else result[i]={...result[i],quantity:Math.max(result[i].quantity,item.quantity)};}
 return result;
}
export const cartPayload = (items:CartItem[])=>({items:items.map(item=>({productId:item.productId,size:item.variant.size,paperQuality:item.variant.paperQuality,finish:item.variant.finish,frame:item.variant.frame||'',quantity:item.quantity}))});
