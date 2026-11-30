import { useEffect, useMemo, useRef, useState } from 'react';
import { cartPayload, mergeCartItems, sameVariant } from './cartUtils';
import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { request } from './api';
import ProductImage from './ProductImage';

type Variant = { size: string; paperQuality: string; finish: string; frame?: string; price: number; stock: number; active?: boolean };
type Product = { _id: string; name: string; images: string[]; variants: Variant[]; discountPrice?: number };
type CartItem = { productId: string; variant: Variant; quantity: number };
type CartLine = CartItem & { product: Product; currentVariant: Variant };

const money = (value: number) => `₹${value.toLocaleString('en-IN')}`;


export default function CartPage({ items, products, setItems, catalogLoading }: { items: CartItem[]; products: Product[]; setItems: (items: CartItem[]) => void; catalogLoading: boolean }) {
  const itemsRef=useRef(items); itemsRef.current=items;
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedItems, setSavedItems] = useState<CartItem[]>(() => JSON.parse(localStorage.getItem('pjpw_saved_items') || '[]') as CartItem[]);
  const lines = useMemo<CartLine[]>(() => items.flatMap(item => {
    const product = products.find(candidate => candidate._id === item.productId);
    const currentVariant = product?.variants.find(variant => sameVariant(variant, item.variant) && variant.active !== false);
    return product && currentVariant ? [{ ...item, product, currentVariant, quantity: Math.min(item.quantity, currentVariant.stock) }] : [];
  }), [items, products]);
  const subtotal = lines.reduce((sum, line) => sum + (line.product.discountPrice && line.product.discountPrice < line.currentVariant.price ? line.product.discountPrice : line.currentVariant.price) * line.quantity, 0);

  useEffect(() => {
    if (!localStorage.getItem('pjpw_token')) return;
    let active=true; setSaving(true);
    request<{cart:{items:Array<{product:Product|null;size:string;paperQuality:string;finish:string;frame?:string;quantity:number}>}|null}>('/cart')
      .then(async result=>{
        if(!active)return;
        const serverItems=(result.cart?.items||[]).flatMap(entry=>{const product=entry.product;const variant=product?.variants.find(v=>v.size===entry.size&&v.paperQuality===entry.paperQuality&&v.finish===entry.finish&&(v.frame||'')===(entry.frame||''));return product&&variant?[{productId:product._id,variant,quantity:entry.quantity}]:[]});
        const merged=mergeCartItems(itemsRef.current,serverItems);setItems(merged);
        if(merged.length)await request('/cart',{method:'PUT',body:JSON.stringify(cartPayload(merged))});
      }).catch(()=>{if(active)setError('Cart sync failed. Your local items are still available; please try again.')}).finally(()=>{if(active)setSaving(false)});
    return()=>{active=false};
  }, []);

  const commit = (next:CartItem[])=>{setItems(next);if(!localStorage.getItem('pjpw_token'))return;setSaving(true);request('/cart',{method:'PUT',body:JSON.stringify(cartPayload(next))}).catch(()=>setError('Cart could not be saved to your account. Your local cart is unchanged.')).finally(()=>setSaving(false))};

  const update = (line: CartLine, quantity: number) => {
    const next = items.map(item => item.productId === line.product._id && sameVariant(item.variant, line.variant)
      ? { ...item, quantity: Math.max(0, Math.min(quantity, line.currentVariant.stock)) }
      : item).filter(item => item.quantity > 0);
    commit(next);
  };

  const saveForLater = (line: CartLine) => {
    const nextCart = items.filter(item => !(item.productId === line.product._id && sameVariant(item.variant, line.variant)));
    const nextSaved = savedItems.some(item => item.productId === line.product._id && sameVariant(item.variant, line.variant))
      ? savedItems
      : [...savedItems, { productId: line.product._id, variant: line.currentVariant, quantity: line.quantity }];
    commit(nextCart);
    setSavedItems(nextSaved);
    localStorage.setItem('pjpw_saved_items', JSON.stringify(nextSaved));
  };

  const moveToCart = (item: CartItem) => {
    const product = products.find(candidate => candidate._id === item.productId);
    const variant = product?.variants.find(candidate => sameVariant(candidate, item.variant) && candidate.active !== false && candidate.stock > 0);
    if (!product || !variant) {
      setError('This saved poster is no longer available.');
      return;
    }
    const nextItems = [...items];
    const existing = nextItems.find(candidate => candidate.productId === item.productId && sameVariant(candidate.variant, variant));
    if (existing) existing.quantity = Math.min(variant.stock, existing.quantity + item.quantity);
    else nextItems.push({ ...item, variant, quantity: Math.min(item.quantity, variant.stock) });
    const nextSaved = savedItems.filter(candidate => !(candidate.productId === item.productId && sameVariant(candidate.variant, item.variant)));
    commit(nextItems);
    setSavedItems(nextSaved);
    localStorage.setItem('pjpw_saved_items', JSON.stringify(nextSaved));
  };

  if (!items.length && !savedItems.length) return <main className="cartPage emptyCart"><ShoppingBag size={42}/><h1>Your cart is empty</h1><p>Apne ghar ke liye ek poster choose karein.</p><Link className="btn btn-dark" to="/">Continue shopping</Link></main>;
  const needsAttention = items.filter(item=>{const product=products.find(p=>p._id===item.productId);const variant=product?.variants.find(v=>sameVariant(v,item.variant)&&v.active!==false);return !variant || variant.stock<item.quantity;});
  return <main className="cartPage">
    <div className="sectionHead"><div><div className="eyebrow">YOUR BAG</div><h1>Shopping cart</h1><p>{lines.reduce((sum, line) => sum + line.quantity, 0)} items · Prices confirmed at checkout</p></div><Link className="btn btn-outline" to="/">Continue shopping</Link></div>
    {error && <div className="notice">{error}</div>}
    {catalogLoading && <div className="loading">Checking cart availability?</div>}{!catalogLoading&&needsAttention.map((item,index)=><div className="notice" role="alert" key={`${item.productId}-${index}`}>An item is unavailable or has less stock than requested ({item.variant.size}, {item.variant.finish}). <button type="button" className="textLink" disabled={saving} onClick={()=>commit(items.filter(candidate=>candidate!==item))}>Remove item</button></div>)}
    {saving && <div className="loading">Cart sync ho rahi hai…</div>}
    <div className="cartLayout"><section className="cartItems">{lines.map(line => {
      const price = line.product.discountPrice && line.product.discountPrice < line.currentVariant.price ? line.product.discountPrice : line.currentVariant.price;
      return <article className="cartItem" key={`${line.product._id}-${line.variant.size}-${line.variant.paperQuality}-${line.variant.finish}-${line.variant.frame || ''}`}>
        <ProductImage className="cartItemImage" src={line.product.images?.[0]} alt={line.product.name}/>
        <div className="cartItemDetails"><h2>{line.product.name}</h2><p>{line.variant.size} · {line.variant.paperQuality} · {line.variant.finish}{line.variant.frame ? ` · ${line.variant.frame} frame` : ''}</p><small>{line.currentVariant.stock > line.quantity ? `${line.currentVariant.stock} available` : 'Last available stock'}</small><div className="cartItemActions"><div className="quantity"><button aria-label="Decrease quantity" disabled={saving} onClick={() => update(line, line.quantity - 1)}><Minus size={14}/></button><b>{line.quantity}</b><button aria-label="Increase quantity" disabled={saving || line.quantity >= line.currentVariant.stock} onClick={() => update(line, line.quantity + 1)}><Plus size={14}/></button></div><button className="textLink" disabled={saving} onClick={() => saveForLater(line)}>Save for later</button><button className="textLink" disabled={saving} onClick={() => update(line, 0)}><Trash2 size={14}/> Remove</button></div></div><strong>{money(price * line.quantity)}</strong>
      </article>;
    })}</section><aside className="cartSummary"><h2>Order summary</h2><div className="subtotal"><span>Subtotal</span><b>{money(subtotal)}</b></div><div className="subtotal"><span>Total items</span><b>{lines.reduce((sum, line) => sum + line.quantity, 0)}</b></div><div className="subtotal"><span>Shipping</span><span>Calculated at checkout</span></div><div className="subtotal grand"><span>Estimated total</span><b>{money(subtotal)}</b></div>{catalogLoading||saving||needsAttention.length>0||!lines.length?<button className="btn btn-dark full" disabled>Proceed to checkout</button>:<Link className="btn btn-dark full" to="/checkout">Proceed to checkout</Link>}<p className="muted">Final shipping, coupon and payment charges are validated securely on the server.</p></aside></div>
    {savedItems.length > 0 && <section className="savedForLater"><div className="sectionHead"><div><div className="eyebrow">KEEP FOR LATER</div><h2>Saved posters</h2></div></div>{savedItems.map(item => { const product = products.find(candidate => candidate._id === item.productId); if (!product) return null; return <div className="savedForLaterItem" key={`${item.productId}-${item.variant.size}-${item.variant.finish}`}><ProductImage className="cartItemImage" src={product.images?.[0]} alt={product.name}/><div><b>{product.name}</b><p>{item.variant.size} · {item.variant.finish}</p></div><button className="btn btn-outline" disabled={saving} onClick={() => moveToCart(item)}>Move to cart</button></div>; })}</section>}
  </main>;
}
