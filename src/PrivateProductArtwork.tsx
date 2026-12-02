import { useEffect, useState } from 'react';
import { authHeaders, request } from './api';
import ProductImageQuality from './ProductImageQuality';

type Artwork = { width:number; height:number; bytes:number; createdAt:string; versionCount:number };
export default function PrivateProductArtwork({productId}:{productId:string}) {
  const [artwork,setArtwork]=useState<Artwork|null>(null),[preview,setPreview]=useState(''),[file,setFile]=useState<File|null>(null),[localPreview,setLocalPreview]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[revision,setRevision]=useState(0);
  useEffect(()=>{
    let active=true,url='';setArtwork(null);setPreview('');setError('');
    request<{artwork:Artwork|null}>(`/admin/products/${productId}/artwork`).then(async result=>{
      if(!active)return;setArtwork(result.artwork);
      if(!result.artwork)return;
      const response=await fetch(`/api/admin/products/${productId}/artwork/preview`,{headers:authHeaders(),cache:'no-store'});
      if(!response.ok)throw new Error('Private artwork preview could not be loaded.');
      const blob=await response.blob();if(!active)return;url=URL.createObjectURL(blob);setPreview(url);
    }).catch(e=>{if(active)setError(e instanceof Error?e.message:'Artwork could not be loaded.')});
    return()=>{active=false;if(url)URL.revokeObjectURL(url)};
  },[productId,revision]);
  useEffect(()=>{if(!file){setLocalPreview('');return}const url=URL.createObjectURL(file);setLocalPreview(url);return()=>URL.revokeObjectURL(url)},[file]);
  const upload=async()=>{
    if(!file)return;
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>4*1024*1024){setError('Choose a JPEG, PNG or WebP image up to 4 MB.');return}
    setBusy(true);setError('');try{const body=new FormData();body.append('artwork',file);const response=await fetch(`/api/admin/products/${productId}/artwork`,{method:'POST',headers:authHeaders(),body});const data=await response.json();if(!response.ok)throw new Error(data.error||'Artwork upload failed.');setFile(null);setRevision(value=>value+1)}catch(e){setError(e instanceof Error?e.message:'Artwork upload failed.')}finally{setBusy(false)}
  };
  return <section className="privateArtwork"><h3>Private print original</h3><p>Only administrators can access this artwork. Product mockups above are customer-facing. Replacements retain earlier versions. Maximum 4 MB per file.</p>{error&&<p role="alert" className="notice">{error}</p>}{artwork?<div>{preview&&<img className="customOrderPreview" src={preview} alt="Current private print original"/>}<p>{artwork.width} × {artwork.height} px · {artwork.versionCount} stored version{artwork.versionCount===1?'':'s'}</p>{preview&&<ProductImageQuality src={preview}/>}</div>:<p>No private print original has been uploaded.</p>}<label>Choose {artwork?'replacement':'original'} artwork<input type="file" accept="image/jpeg,image/png,image/webp" onChange={event=>setFile(event.currentTarget.files?.[0]||null)}/></label>{localPreview&&<div><img className="customOrderPreview" src={localPreview} alt="Selected private artwork preview"/><ProductImageQuality src={localPreview}/></div>}<button type="button" className="btn btn-outline" disabled={!file||busy} onClick={()=>void upload()}>{busy?'Uploading…':artwork?'Save private replacement':'Upload private original'}</button></section>;
}
