import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { WishlistProvider } from './WishlistState';
import './styles.css';

createRoot(document.getElementById('root')!).render(<React.StrictMode><BrowserRouter><WishlistProvider><><div role="status" style={{background:"#6a3b26",color:"white",padding:"12px 16px",textAlign:"center",fontWeight:700,fontSize:"14px"}}>Visual preview only: catalogue, accounts, checkout, uploads and payments are disabled.</div><App /></></WishlistProvider></BrowserRouter></React.StrictMode>);
