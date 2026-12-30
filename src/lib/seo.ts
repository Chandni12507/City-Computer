import { useEffect } from 'react';
import type { Product, StoreSettings } from '../types/index.ts';

interface SeoConfig {
  title: string;
  description: string;
  canonicalPath?: string;
  robots?: string;
  jsonLd?: Record<string, unknown>;
}

function setMeta(selector: string, attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(selector) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function useSeo(config: SeoConfig) {
  useEffect(() => {
    document.title = config.title;
    setMeta('meta[name="description"]', 'name', 'description', config.description);
    setMeta('meta[property="og:title"]', 'property', 'og:title', config.title);
    setMeta('meta[property="og:description"]', 'property', 'og:description', config.description);
    setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', config.title);
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', config.description);
    setMeta('meta[name="robots"]', 'name', 'robots', config.robots || 'index, follow');

    const canonicalUrl =
      window.location.origin + (config.canonicalPath ?? window.location.pathname);
    let canonical = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;
    setMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);

    if (config.jsonLd) {
      let script = document.getElementById('city-computer-jsonld') as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement('script');
        script.id = 'city-computer-jsonld';
        script.type = 'application/ld+json';
        document.head.appendChild(script);
      }
      script.textContent = JSON.stringify(config.jsonLd);
    }
  }, [config.title, config.description, config.canonicalPath, config.robots, config.jsonLd]);
}

export function buildStoreJsonLd(settings: StoreSettings): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'ComputerStore',
    name: settings.storeName,
    description: settings.tagline,
    url: window.location.origin,
    telephone: settings.storePhone,
    email: settings.storeEmail,
    priceRange: '₹₹',
    currenciesAccepted: 'INR',
    address: {
      '@type': 'PostalAddress',
      streetAddress: settings.address,
      addressLocality: settings.city,
      addressRegion: settings.state,
      postalCode: settings.pinCode,
      addressCountry: 'IN',
    },
    areaServed: [
      { '@type': 'City', name: 'Jaipur' },
      { '@type': 'State', name: 'Rajasthan' },
      { '@type': 'Country', name: 'India' },
    ],
  };
}

export function buildProductJsonLd(product: Product, settings: StoreSettings): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    sku: product.sku,
    brand: {
      '@type': 'Brand',
      name: product.brandName,
    },
    category: product.categoryName,
    description: product.description,
    image: product.images.length
      ? product.images.map((src) => (src.startsWith('http') ? src : window.location.origin + src))
      : undefined,
    itemCondition:
      product.condition === 'Refurbished'
        ? 'https://schema.org/RefurbishedCondition'
        : 'https://schema.org/NewCondition',
    offers: {
      '@type': 'Offer',
      priceCurrency: 'INR',
      price: String(product.price),
      availability:
        product.stock > 0
          ? 'https://schema.org/InStock'
          : product.allowBackorder
            ? 'https://schema.org/PreOrder'
            : 'https://schema.org/OutOfStock',
      url: `${window.location.origin}/product/${product.slug}`,
      seller: {
        '@type': 'Organization',
        name: settings.storeName,
      },
    },
  };
}
