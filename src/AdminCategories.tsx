import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { request } from './api';

type Category = { _id: string; name: string; description?: string; image?: string; sortOrder: number; active?: boolean };
export default function AdminCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const load = useCallback(async () => { const result = await request<{categories: Category[]}>('/admin/categories?all=true'); setCategories(result.categories); }, []);
  useEffect(() => { void load().catch(e => setError(e.message)); }, [load]);
  async function add(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError('');
    try { await request('/admin/categories', {method:'POST', body:JSON.stringify({name})}); setName(''); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not add category'); } finally { setBusy(false); }
  }
  async function save(e: React.FormEvent) {
    e.preventDefault(); if (!editing) return; setBusy(true); setError('');
    try { await request(`/admin/categories/${editing._id}`, {method:'PUT', body:JSON.stringify({description:editing.description || '', image:editing.image || '', sortOrder:editing.sortOrder, active:editing.active !== false})}); setEditing(null); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not update category'); } finally { setBusy(false); }
  }
  return <main className="adminPage"><div className="sectionHead"><div><div className="eyebrow">CATALOGUE ORGANIZATION</div><h1>Poster categories</h1><p>Manage the collections shown in the shop.</p></div><div className="adminActions"><Link className="btn btn-outline" to="/admin/products">Products</Link><Link className="btn btn-dark" to="/admin">Dashboard</Link></div></div>
    {error && <div className="notice" role="alert">{error}</div>}
    <form className="categoryForm" onSubmit={add}><label>New category name<input value={name} onChange={e=>setName(e.target.value)} required minLength={2} maxLength={100}/></label><button className="btn btn-dark" disabled={busy}>Add category</button></form>
    {editing && <form className="adminTable" onSubmit={save}><h2>Edit {editing.name}</h2><p>Category names are used by existing products and cannot be changed here.</p><div className="categoryForm"><label>Description<input value={editing.description || ''} maxLength={1000} onChange={e=>setEditing({...editing,description:e.target.value})}/></label><label>Cover image URL or uploaded product image path<input value={editing.image || ''} onChange={e=>setEditing({...editing,image:e.target.value})} placeholder="https://… or /uploads/products/…"/></label><label>Display order<input type="number" min="0" max="10000" value={editing.sortOrder} onChange={e=>setEditing({...editing,sortOrder:Number(e.target.value)})}/></label><label><input type="checkbox" checked={editing.active !== false} onChange={e=>setEditing({...editing,active:e.target.checked})}/> Visible in shop</label><button className="btn btn-dark" disabled={busy}>Save changes</button><button className="btn btn-outline" type="button" onClick={()=>setEditing(null)}>Cancel</button></div></form>}
    <div className="adminTable"><h2>Available categories</h2>{categories.length===0?<p>No categories yet.</p>:categories.map(c=><div className="adminProduct" key={c._id}><div><b>{c.name} {c.active===false&&<small>Inactive</small>}</b><small>Order: {c.sortOrder ?? 0} {c.image ? '· Cover image set' : '· No cover image'}</small>{c.description&&<small>{c.description}</small>}</div><button className="filter" type="button" onClick={()=>setEditing({...c,sortOrder:c.sortOrder ?? 0})}>Edit</button></div>)}</div>
  </main>;
}
