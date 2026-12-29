import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ProductImage from './ProductImage';
import { Heart, ShoppingBag, X } from 'lucide-react';
import { request } from './api';
import { useWishlist } from './WishlistState';

type Product = { _id: string; name: string; slug: string; category: string; images: string[]; bg?: string; variants: Array<{ price: number; active?: boolean }>; discountPrice?: number };
const money = (n: number) => `₹${n.toLocaleString('en-IN')}`;
export default function Wishlist() {
  const wishlist = useWishlist();
  const [products, setProducts] = useState<Product[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const ids = wishlist.ids.join(',');
  useEffect(() => {
    let current = true;
    if (wishlist.loading) return () => { current = false; };
    if (!ids) { setProducts([]); setLoading(false); setError(''); return () => { current = false; }; }
    setLoading(true); setError('');
    request<{ products: Product[] }>(`/products/by-ids?ids=${encodeURIComponent(ids)}`)
      .then(result => { if (current) setProducts(result.products); })
      .catch(() => { if (current) setError('Saved posters could not be loaded. Please try again.'); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [ids, wishlist.loading, attempt]);
  return <main className="accountPage"><div className="sectionHead"><div><div className="eyebrow">MY ACCOUNT</div><h1>Wishlist</h1><p>Apne favourite posters yahan save karein.</p></div><Link className="btn btn-dark" to="/">Continue shopping</Link></div>{error && <div className="notice wishlistNotice" role="alert"><span>{error}</span><button type="button" onClick={() => setAttempt(value => value + 1)}>Try again</button></div>}{wishlist.loading || loading ? <p role="status">Loading your saved posters…</p> : !error && !wishlist.error && products.length === 0 ? <div className="accountCard empty"><Heart size={30}/><h2>Wishlist khaali hai</h2><p>Product par heart icon dabakar save karein.</p></div> : <div className="productGrid">{products.map(product => { const variant = product.variants.find(item => item.active !== false); const price = product.discountPrice && variant && product.discountPrice < variant.price ? product.discountPrice : variant?.price || 0; return <article className="productCard" key={product._id}><Link to={`/product/${product.slug}`} className="productArt" style={{background:product.bg || '#e8d8bf'}}><ProductImage src={product.images?.[0]} alt={product.name}/></Link><div className="productBody"><span className="categoryLabel">{product.category}</span><h3>{product.name}</h3><div className="cardBottom"><strong>{money(price)}</strong><button className="filter" onClick={() => void wishlist.toggle(product._id)} disabled={wishlist.busy} aria-label="Remove from wishlist"><X size={14}/></button><ShoppingBag size={16}/></div></div></article>; })}</div>}</main>;
}
