import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { ApiError, request } from './api';

type WishlistContextValue = { ids: string[]; loading: boolean; busy: boolean; error: string; retry: () => void; toggle: (id: string) => Promise<void> };
const WishlistContext = createContext<WishlistContextValue | null>(null);
const key = 'pjpw_wishlist';
function guestIds(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(saved) ? [...new Set(saved.filter((id): id is string => typeof id === 'string' && /^[a-f0-9]{24}$/i.test(id)))] : [];
  } catch { return []; }
}
export function WishlistProvider({ children }: { children: ReactNode }) {
  useLocation(); // Refresh the token when navigation follows sign-in or sign-out.
  const token = localStorage.getItem('pjpw_token');
  const [ids, setIds] = useState<string[]>(() => token ? [] : guestIds());
  const [loading, setLoading] = useState(Boolean(token));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);
  useEffect(() => {
    let current = true;
    setLoadFailed(false);
    if (!token) { setIds(guestIds()); setLoading(false); return () => { current = false; }; }
    setError('');
    setLoading(true);
    request<{ products: { _id: string }[] }>('/wishlist')
      .then(result => { if (current) setIds(result.products.map(product => product._id)); })
      .catch(error => { if (!current) return; if (error instanceof ApiError && error.status === 401 && localStorage.getItem('pjpw_token') === token) { localStorage.removeItem('pjpw_token'); setIds(guestIds()); setError('Your session expired. Sign in again to see your account wishlist.'); } else { setLoadFailed(true); setError('Your wishlist is temporarily unavailable. Please try again.'); } })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [token, attempt]);
  async function toggle(id: string) {
    if (loading || busy || loadFailed) return;
    setBusy(true); setError('');
    try {
      if (token) {
        const result = await request<{ products: { _id: string }[] }>(`/wishlist/${encodeURIComponent(id)}`, { method: ids.includes(id) ? 'DELETE' : 'POST' });
        setIds(result.products.map(product => product._id));
      } else {
        const next = ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id];
        localStorage.setItem(key, JSON.stringify(next)); setIds(next);
      }
    } catch { setError('Wishlist could not be updated. Please try again.'); }
    finally { setBusy(false); }
  }
  return <WishlistContext.Provider value={{ ids, loading, busy: busy || loadFailed, error, retry: () => { setError(''); setAttempt(value => value + 1); }, toggle }}>{children}</WishlistContext.Provider>;
}
export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) throw new Error('WishlistProvider is missing');
  return context;
}
