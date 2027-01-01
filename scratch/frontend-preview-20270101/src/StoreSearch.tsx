import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { request } from './api';

type Suggestions = {products:{_id:string;name:string;slug:string;category:string}[];categories:{_id:string;name:string;slug:string}[]};
export default function StoreSearch({onClose}:{onClose?:()=>void}) {
  const [value,setValue]=useState(''), [results,setResults]=useState<Suggestions>({products:[],categories:[]}), [open,setOpen]=useState(false);
  const navigate=useNavigate();
  useEffect(()=>{let active=true; if(value.trim().length<2){setResults({products:[],categories:[]});return} const timer=setTimeout(()=>{request<Suggestions>(`/search/suggestions?q=${encodeURIComponent(value.trim())}`).then(data=>{if(active)setResults(data)}).catch(()=>{if(active)setResults({products:[],categories:[]})})},250);return()=>{active=false;clearTimeout(timer)}},[value]);
  function submit(e:React.FormEvent){e.preventDefault();if(!value.trim())return;navigate(`/search?q=${encodeURIComponent(value.trim())}`);setOpen(false);onClose?.()}
  return <div className="storeSearch"><form role="search" onSubmit={submit}><Search size={19} aria-hidden="true"/><input aria-label="Search posters" placeholder="Search posters, styles and more" value={value} onChange={e=>{setValue(e.target.value);setOpen(true)}} onFocus={()=>setOpen(true)} onKeyDown={e=>{if(e.key==='Escape')setOpen(false)}}/><button type="submit">Search</button>{onClose&&<button type="button" className="searchClose" aria-label="Close search" onClick={onClose}><X size={18}/></button>}</form>{open&&(results.products.length>0||results.categories.length>0)&&<div className="searchSuggestions">{results.categories.length>0&&<><strong>Categories</strong>{results.categories.map(c=><Link key={c._id} to={`/category/${encodeURIComponent(c.slug)}`} onClick={()=>{setOpen(false);onClose?.()}}>{c.name}</Link>)}</>}{results.products.length>0&&<><strong>Posters</strong>{results.products.map(p=><Link key={p._id} to={`/product/${encodeURIComponent(p.slug)}`} onClick={()=>{setOpen(false);onClose?.()}}>{p.name}<small>{p.category}</small></Link>)}</>}</div>}</div>;
}
