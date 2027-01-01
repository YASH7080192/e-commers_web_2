import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { request } from './api';

type Variant = { size: string; paperQuality: string; finish: string; frame?: string; price: number };
type Line = { productId: string; variant: Variant; quantity: number; product: { _id: string; name: string } };
type Config = { codCharge: number; onlineDiscount: number; shippingCharge: number; freeShippingMinimum: number };
declare global { interface Window { Razorpay?: new (options: any) => { open: () => void; onDismiss?: () => void } } }
const money = (value: number) => `₹${value.toLocaleString('en-IN')}`;
async function loadRazorpay() {
  if (window.Razorpay) return window.Razorpay;
  await new Promise<void>((resolve, reject) => { const script = document.createElement('script'); script.src = 'https://checkout.razorpay.com/v1/checkout.js'; script.onload = () => resolve(); script.onerror = () => reject(new Error('Razorpay checkout unavailable')); document.body.appendChild(script); });
  if (!window.Razorpay) throw new Error('Razorpay checkout unavailable');
  return window.Razorpay;
}

export default function CheckoutPage({ lines, subtotal, setCart, config, catalogLoading, cartIncomplete }: { lines: Line[]; subtotal: number; setCart: (items: any[]) => void; config: Config; catalogLoading: boolean; cartIncomplete: boolean }) {
  const navigate = useNavigate();
  const [addresses, setAddresses] = useState<any[]>([]);
  const [selectedAddress, setSelectedAddress] = useState(-1);
  const [method, setMethod] = useState<'cod' | 'razorpay'>('cod');
  const [couponCode, setCouponCode] = useState('');
  const [coupon, setCoupon] = useState<any>(null);
  const [couponError, setCouponError] = useState('');
  const couponRequest = useRef(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  useEffect(() => { request<{ addresses: any[] }>('/account/addresses').then(result => setAddresses(result.addresses)).catch(() => {}); }, []);
  useEffect(() => { if (!localStorage.getItem('pjpw_token')) navigate('/login?redirect=/checkout'); else if (!catalogLoading && !lines.length) navigate('/cart'); }, [navigate, lines.length, catalogLoading]);
  const discount = coupon ? Math.min(subtotal, coupon.type === 'percent' ? subtotal * coupon.value / 100 : coupon.value, coupon.maxDiscount || subtotal) : 0;
  const onlineDiscount = method === 'razorpay' ? Math.min(config.onlineDiscount, subtotal - discount) : 0;
  const delivery = method === 'cod' ? config.codCharge : (subtotal - discount - onlineDiscount >= config.freeShippingMinimum ? 0 : config.shippingCharge);
  const total = Math.max(0, subtotal + delivery - discount - onlineDiscount);
  const applyCoupon = async () => { const requestId=++couponRequest.current;setCouponError(''); try { const result = await request<{ coupon: any }>('/coupons/validate', { method: 'POST', body: JSON.stringify({ code: couponCode, subtotal }) }); if(requestId===couponRequest.current)setCoupon(result.coupon); } catch (e) { if(requestId!==couponRequest.current)return;setCoupon(null); setCouponError(e instanceof Error ? e.message : 'Coupon invalid hai'); } };
  const finishOrder = async (orderNumber:string) => {
    try { await request('/cart',{method:'PUT',body:JSON.stringify({items:[]})}); sessionStorage.removeItem('pjpw_cart_clear_error'); }
    catch { sessionStorage.setItem('pjpw_cart_clear_error','Your order was placed, but your saved account cart could not be cleared. Please review it before ordering again.'); }
    setCart([]); navigate(`/order-confirmation/${encodeURIComponent(orderNumber)}`);
  };
  const placeOrder = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (busy || catalogLoading || cartIncomplete || !lines.length) return; setBusy(true); setError('');
    const form = Object.fromEntries(new FormData(event.currentTarget).entries());
    const address = selectedAddress >= 0 ? addresses[selectedAddress] : form;
    let modalOpen = false;
    try {
      const result = await request<any>('/orders', { method: 'POST', headers: { 'Idempotency-Key': idempotencyKey }, body: JSON.stringify({ items: lines.map(line => ({ productId: line.productId, variant: line.variant, quantity: line.quantity })), shippingAddress: address, paymentMethod: method, couponCode: coupon?.code }) });
      if (result.payment) {
        const Razorpay = await loadRazorpay();
        const checkout = new Razorpay({ key: result.payment.key, amount: result.payment.amount, currency: result.payment.currency, name: 'Pandit Ji Poster Wali', description: result.order.orderNumber, order_id: result.payment.id, modal: { ondismiss: () => { setError('Payment window closed. Your order remains pending; retry using the same checkout or contact the shop if you were charged.'); setBusy(false); } }, handler: async (response: any) => { try { await request('/payments/verify', { method: 'POST', body: JSON.stringify({ ...response, orderId: result.order._id }) }); await finishOrder(result.order.orderNumber); } catch (e) { setError(e instanceof Error ? e.message : 'Payment verification failed'); setBusy(false); } } });
        checkout.open(); modalOpen = true; return;
      }
      if (result.order.paymentMethod === 'razorpay' && result.order.paymentStatus !== 'paid') throw new Error('Payment is still pending. Please retry or contact the shop if you were charged.');
      await finishOrder(result.order.orderNumber);
    } catch (e) { setError(e instanceof Error ? e.message : 'Order place nahi hua'); } finally { if (!modalOpen) setBusy(false); }
  };
  return <main className="checkoutPage"><div><div className="eyebrow">SECURE CHECKOUT</div><h1>Delivery details</h1><p className="checkoutIntro">Tell us where your prints should go.</p>
    {cartIncomplete&&!catalogLoading&&<div className="notice" role="alert">Some items need attention. <a href="/cart">Review your cart</a> before placing the order.</div>}
    <form onSubmit={placeOrder}>
      <label>Delivery address<select value={selectedAddress} onChange={event => setSelectedAddress(Number(event.target.value))}><option value={-1}>Add a new address</option>{addresses.map((address, index) => <option value={index} key={`${address.label}-${index}`}>{address.label} · {address.city} · {address.postalCode}</option>)}</select></label>
      {selectedAddress < 0 ? <div className="checkoutFields">
        <label>Full name<input name="name" autoComplete="name" required minLength={2}/></label>
        <label>Mobile number<input name="phone" type="tel" autoComplete="tel" required minLength={10}/></label>
        <label>Email address<input name="email" type="email" autoComplete="email" required/></label>
        <label>House / building and street<input name="line1" autoComplete="street-address" required minLength={5}/></label>
        <label>Landmark (optional)<input name="line2"/></label>
        <label>City<input name="city" autoComplete="address-level2" required minLength={2}/></label>
        <label>State<input name="state" autoComplete="address-level1" required minLength={2}/></label>
        <label>Six-digit pincode<input name="postalCode" autoComplete="postal-code" inputMode="numeric" pattern="[0-9]{6}" required/></label>
      </div> : <div className="checkoutSavedAddress"><strong>{addresses[selectedAddress]?.name}</strong><span>{[addresses[selectedAddress]?.line1,addresses[selectedAddress]?.line2,addresses[selectedAddress]?.city,addresses[selectedAddress]?.state,addresses[selectedAddress]?.postalCode].filter(Boolean).join(', ')}</span><span>{addresses[selectedAddress]?.phone}</span></div>}
      <h2>Coupon</h2><div className="couponRow"><input aria-label="Coupon code" value={couponCode} onChange={event => {couponRequest.current++;setCouponCode(event.target.value.toUpperCase());setCoupon(null);setCouponError('')}} placeholder="Enter coupon code"/><button type="button" className="btn btn-outline" onClick={() => void applyCoupon()} disabled={!couponCode || busy}>Apply</button></div>
      {couponError && <div className="notice" role="alert">{couponError}</div>}{coupon && <div className="notice" role="status">Coupon {coupon.code} applied: -{money(discount)}</div>}
      <h2>Payment method</h2><label className="paymentChoice"><input type="radio" name="paymentMethod" checked={method === 'cod'} onChange={() => setMethod('cod')}/> Cash on Delivery · {money(config.codCharge)} charge</label><label className="paymentChoice"><input type="radio" name="paymentMethod" checked={method === 'razorpay'} onChange={() => setMethod('razorpay')}/> Razorpay online payment</label>
      {error && <div className="notice" role="alert">{error}</div>}<button className="btn btn-dark full" disabled={busy || catalogLoading || cartIncomplete || !lines.length}>{busy ? 'Order submit ho raha hai…' : `Place order · ${money(total)}`}</button>
    </form></div><aside className="checkoutSummary"><h2>Your order</h2>{lines.map(line => <div className="subtotal" key={`${line.productId}-${line.variant.size}-${line.variant.paperQuality}-${line.variant.finish}-${line.variant.frame||''}`}><span>{line.product.name} · {line.variant.size} × {line.quantity}</span><b>{money(line.variant.price * line.quantity)}</b></div>)}<div className="subtotal"><span>Subtotal</span><b>{money(subtotal)}</b></div><div className="subtotal"><span>Discount</span><b>-{money(discount + onlineDiscount)}</b></div><div className="subtotal"><span>Delivery</span><b>{delivery ? money(delivery) : 'FREE'}</b></div><div className="subtotal grand"><span>Final payable</span><b>{money(total)}</b></div></aside></main>;
}
