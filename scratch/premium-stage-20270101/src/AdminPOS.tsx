import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { request } from './api';
import { printOfflineBill } from './print';

type Variant = { size: string; paperQuality: string; finish: string; frame?: string; price: number; stock: number; active?: boolean };
type Product = { _id: string; name: string; active: boolean; inventoryVerified?: boolean; discountPrice?: number; variants: Variant[] };
type Order = { orderNumber: string; total: number; items?: Array<{ name: string; size: string; quantity: number; unitPrice: number }>; customer?: { name: string; phone: string } };

const money = (value: number) => `₹${Number(value || 0).toLocaleString('en-IN')}`;

export default function AdminPOS() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [productId, setProductId] = useState('');
  const [variantIndex, setVariantIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);
  const [stockReady,setStockReady]=useState(true);
  const [search,setSearch]=useState('');
  const [error, setError] = useState('');
  const [savedOrder, setSavedOrder] = useState<Order | null>(null);

  useEffect(() => {
    request<{ products: Product[] }>('/admin/products?pageSize=100&active=true')
      .then(result => {
        const available = result.products.filter(product => product.active && product.inventoryVerified && product.variants?.some(variant => variant.active !== false && variant.stock > 0));
        setProducts(available);
        setProductId(available[0]?._id || '');
      })
      .catch(reason => setError(reason instanceof Error ? reason.message : 'Products could not be loaded.'))
      .finally(() => setLoading(false));
  }, []);

  const product = products.find(item => item._id === productId);
  const variants = product?.variants.filter(item => item.active !== false && item.stock > 0) || [];
  const variant = variants[variantIndex] || variants[0];
  const total = useMemo(() => (product?.discountPrice && variant && product.discountPrice < variant.price ? product.discountPrice : variant?.price || 0) * quantity, [quantity, variant, product]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!product || !variant) return;
    setBusy(true);
    setError('');
    setSavedOrder(null);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const result = await request<{ order: Order }>('/admin/offline-sales', {
        method: 'POST',
        body: JSON.stringify({
          customer: { name: form.get('name'), phone: form.get('phone') },
          items: [{ productId: product._id, variant: { size: variant.size, paperQuality: variant.paperQuality, finish: variant.finish, frame: variant.frame || '' }, quantity }],
          paymentMethod: form.get('paymentMethod'),
          discount: Number(form.get('discount') || 0),
          notes: form.get('notes'),
        }),
      });
      setSavedOrder(result.order);
      formElement.reset();
      setQuantity(1);
      try{const updated=await request<{products:Product[]}>('/admin/products?pageSize=100&active=true');setProducts(updated.products.filter(p=>p.active&&p.inventoryVerified&&p.variants?.some(v=>v.active!==false&&v.stock>0)))}catch{setStockReady(false);setError('Sale was saved, but stock could not be refreshed. Reload before recording another sale.')}
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Sale could not be recorded.');
    } finally {
      setBusy(false);
    }
  };

  return <div className="adminContent">
    <div className="adminPageHead"><div><div className="adminEyebrow">IN STORE</div><h1 className="adminPageTitle">Record offline sale</h1><p className="adminPageSub">Record a shop counter sale and print its bill.</p></div><Link to="/admin" className="adminBtn adminBtnOutline">Dashboard</Link></div>
    {error && <div className="adminNotice adminNoticeError" role="alert">{error}</div>}
    {savedOrder && <div className="adminNotice adminNoticeSuccess" role="status">Sale {savedOrder.orderNumber} saved for {money(savedOrder.total)}. <button type="button" className="filter" onClick={() => printOfflineBill(savedOrder)}>Print bill</button></div>}
    {loading ? <div className="adminLoading" role="status">Loading products…</div> : !products.length ? <div className="adminLoading">{error ? 'Products are unavailable. Reload this page to try again.' : <>There are no verified, in-stock posters available for a sale. <Link to="/admin/products">Manage products</Link></>}</div> : <form className="adminPosForm" onSubmit={submit}>
      <label>Customer name<input name="name" required minLength={2}/></label>
      <label>Phone number<input name="phone" type="tel" required minLength={10}/></label>
      <label>Search posters<input value={search} onChange={event=>setSearch(event.target.value)} placeholder="Search by name"/></label><label>Poster<select value={productId} onChange={event => { setProductId(event.target.value); setVariantIndex(0); }} required>{products.filter(item=>item._id===productId||item.name.toLowerCase().includes(search.toLowerCase())).map(item => <option key={item._id} value={item._id}>{item.name}</option>)}</select></label>
      <label>Size and finish<select value={variantIndex} onChange={event => setVariantIndex(Number(event.target.value))}>{variants.map((item, index) => <option value={index} key={`${item.size}-${item.paperQuality}-${item.finish}-${item.frame||''}`}>{item.size} · {item.paperQuality} · {item.finish} · {money(item.price)} · {item.stock} in stock</option>)}</select></label>
      <label>Quantity<input type="number" min="1" max={variant?.stock || 1} value={quantity} onChange={event => setQuantity(Math.max(1, Math.min(Number(event.target.value) || 1, variant?.stock || 1)))}/></label>
      <label>Discount ₹<input name="discount" type="number" min="0" max={total} defaultValue="0"/></label>
      <label>Payment method<select name="paymentMethod"><option value="cash">Cash</option><option value="upi">UPI</option><option value="other">Other</option></select></label>
      <label>Notes<input name="notes" maxLength={500}/></label>
      <div className="adminPosTotal"><span>Sale total before discount</span><strong>{money(total)}</strong></div>
      <button className="adminBtn adminBtnDark" disabled={busy || !stockReady || !variant}>{busy ? 'Saving sale…' : `Record sale · ${money(total)}`}</button>
    </form>}
  </div>;
}
