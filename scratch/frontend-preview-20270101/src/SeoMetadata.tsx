import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

type ProductMeta = {
  name: string;
  description: string;
  slug: string;
  images: string[];
  variants: Array<{ price: number; stock: number }>;
  seoTitle?: string;
  seoDescription?: string;
};

const homeTitle = 'Pandit Ji Poster Wale | Photo Frames & Frames Design';
const homeDescription = 'Buy premium Photo Frames and custom Frames Design online at Pandit Ji Poster Wale. Browse designs and login to place your order.';
const customerKeywords = 'Pandit ji poster wale, Frames design, Photo frames';

function setMeta(key: string, value: string, attribute = 'name') {
  let node = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!node) {
    node = document.createElement('meta');
    node.setAttribute(attribute, key);
    document.head.appendChild(node);
  }
  node.content = value;
}

export default function SeoMetadata({ products }: { products: ProductMeta[] }) {
  const location = useLocation();

  useEffect(() => {
    const isAdmin = location.pathname === '/admin' || location.pathname.startsWith('/admin/');
    const isHome = location.pathname === '/';
    const isCustomerLogin = location.pathname === '/login';
    const isIndexable = isHome || isCustomerLogin;
    const slug = location.pathname.startsWith('/product/')
      ? decodeURIComponent(location.pathname.slice('/product/'.length))
      : '';
    const product = products.find(item => item.slug === slug);
    const title = product?.seoTitle || (product
      ? `${product.name} | Pandit Ji Poster Wale`
      : isHome
        ? homeTitle
        : isCustomerLogin
          ? 'Customer Login | Pandit Ji Poster Wale | Photo Frames'
          : 'Pandit Ji Poster Wale | Photo Frames & Frames Design');
    const description = product?.seoDescription || product?.description ||
      (isHome || isCustomerLogin
        ? homeDescription
        : 'Shop premium Photo Frames and custom Frames Design online at Pandit Ji Poster Wale.');
    const canonical = `https://pandit-ji-poster-store.vercel.app${location.pathname}`;

    document.title = title;
    document.documentElement.lang = 'en';
    setMeta('description', description);
    setMeta('keywords', customerKeywords);
    setMeta('robots', isAdmin ? 'noindex,nofollow' : isIndexable ? 'index,follow' : 'noindex,follow');
    setMeta('og:title', title, 'property');
    setMeta('og:description', description, 'property');
    setMeta('og:type', product ? 'product' : 'website', 'property');
    setMeta('og:url', canonical, 'property');

    const image = product?.images?.[0];
    if (image) setMeta('og:image', new URL(image, window.location.origin).toString(), 'property');
    else document.head.querySelector('meta[property="og:image"]')?.remove();

    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'canonical';
      document.head.appendChild(link);
    }
    link.href = canonical;

    let schema = document.getElementById('pjpw-jsonld') as HTMLScriptElement | null;
    if (!schema) {
      schema = document.createElement('script');
      schema.id = 'pjpw-jsonld';
      schema.type = 'application/ld+json';
      document.head.appendChild(schema);
    }

    if (product) {
      const prices = product.variants.map(variant => variant.price).filter(Number.isFinite);
      schema.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.name,
        description: product.description,
        image: product.images.map(src => new URL(src, window.location.origin).toString()),
        brand: { '@type': 'Brand', name: 'Pandit Ji Poster Wale' },
        offers: {
          '@type': 'AggregateOffer',
          priceCurrency: 'INR',
          lowPrice: prices.length ? Math.min(...prices) : undefined,
          highPrice: prices.length ? Math.max(...prices) : undefined,
          offerCount: product.variants.length,
          availability: product.variants.some(variant => variant.stock > 0)
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
          url: canonical,
        },
      });
    } else {
      schema.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Store',
        name: 'Pandit Ji Poster Wale',
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'New Delhi',
          addressRegion: 'Delhi',
          addressCountry: 'IN',
        },
        url: 'https://pandit-ji-poster-store.vercel.app/',
      });
    }
  }, [location.pathname, products]);

  return null;
}
