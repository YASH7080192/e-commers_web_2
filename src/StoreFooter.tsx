import { Link } from 'react-router-dom';

export default function StoreFooter() {
  return <footer className="homeFooter"><div className="homeFooterGrid">
    <div><Link to="/" className="homeFooterBrand">PANDIT JI <span>POSTER WALI</span></Link><p>Art for the spaces you love.<br/>Connaught Place, New Delhi.</p></div>
    <div><b>Explore</b><Link to="/search">Shop all posters</Link><Link to="/custom-poster">Custom prints</Link><Link to="/about">Our story</Link></div>
    <div><b>Customer care</b><Link to="/contact">Contact us</Link><Link to="/track">Track an order</Link><Link to="/shipping">Shipping</Link><Link to="/policies">Returns</Link><Link to="/faq">FAQs</Link></div>
    <div><b>Information</b><Link to="/privacy">Privacy</Link><Link to="/terms">Terms</Link><a href="tel:+918383898233">83838 98233</a><a href="https://www.google.com/maps/search/?api=1&query=Haldiram%2C+Connaught+Place%2C+New+Delhi" target="_blank" rel="noreferrer">Find us in Connaught Place</a></div>
  </div><div className="homeFooterBottom">© {new Date().getFullYear()} Pandit Ji Poster Wali <Link to="/admin/login">Store admin</Link></div></footer>;
}
