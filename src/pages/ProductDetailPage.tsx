import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Truck,
} from 'lucide-react';
import { useRouter } from '../components/RouterContext.tsx';
import { useCart } from '../components/CartContext.tsx';
import { ProductVisual } from '../components/ProductVisual.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { buildWhatsappUrl, discountPercent, formatInr } from '../lib/format.ts';
import { buildProductJsonLd, useSeo } from '../lib/seo.ts';
import type { Product, StoreSettings } from '../types/index.ts';

interface ProductDetailPageProps {
  slug: string;
  products: Product[];
  settings: StoreSettings;
}

export function ProductDetailPage({ slug, products, settings }: ProductDetailPageProps) {
  const { navigate } = useRouter();
  const { addToCart } = useCart();

  const product = products.find((p) => p.slug === slug && p.enabled);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [qty, setQty] = useState(1);

  useSeo({
    title: product
      ? `${product.name} – Price in Jaipur | ${settings.storeName}`
      : `Product Not Found | ${settings.storeName}`,
    description: product
      ? `${product.shortSpecs}. Buy genuine ${product.name} in Jaipur with GST invoice and ${product.warranty}.`
      : 'Explore laptops, custom gaming PCs, and hardware at City Computer Jaipur.',
    canonicalPath: product ? `/product/${product.slug}` : '/shop',
    jsonLd: product ? buildProductJsonLd(product, settings) : undefined,
  });

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return products
      .filter(
        (p) =>
          p.enabled &&
          p.id !== product.id &&
          (p.categoryId === product.categoryId || p.brandId === product.brandId)
      )
      .slice(0, 3);
  }, [product, products]);

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-28 text-center">
        <h1 className="font-display text-2xl font-bold text-ink mb-2">
          Product not found
        </h1>
        <p className="text-sm text-ink-muted mb-7">
          This item may have been archived or moved. Browse our current Jaipur catalog.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="h-11 px-7 bg-obsidian hover:bg-signal text-white text-xs font-semibold tracking-wide transition-colors"
        >
          Back to Catalog
        </button>
      </div>
    );
  }

  const discount = discountPercent(product.price, product.originalPrice);
  const maxAllowed = product.allowBackorder ? 10 : Math.min(Math.max(1, product.stock), 20);
  const canOrder = product.stock > 0 || product.allowBackorder;
  const activeImg = product.images[selectedImageIdx] || product.images[0] || '';
  const specEntries = Object.entries(product.specs || {});

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="font-mono text-[11px] text-ink-subtle mb-7 flex flex-wrap items-center gap-2">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
          className="hover:text-ink transition-colors"
        >
          Home
        </a>
        <span>/</span>
        <a
          href={`/category/${product.categorySlug}`}
          onClick={(e) => {
            e.preventDefault();
            navigate(`/category/${product.categorySlug}`);
          }}
          className="hover:text-ink transition-colors"
        >
          {product.categoryName}
        </a>
        <span>/</span>
        <span className="text-ink truncate max-w-xs">{product.name}</span>
      </nav>

      {/* Main 2-column Gallery + Contiguous Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Sticky Gallery */}
        <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-4">
          <ProductVisual
            src={activeImg}
            alt={product.name}
            brandName={product.brandName}
            sku={product.sku}
            visualKey={product.visualKey}
            priority
            className="aspect-[4/3] w-full border border-rule"
          />
          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`overflow-hidden border transition-colors ${
                    idx === selectedImageIdx
                      ? 'border-signal'
                      : 'border-rule hover:border-ink'
                  }`}
                >
                  <ProductVisual
                    src={imgUrl}
                    alt={`${product.name} view ${idx + 1}`}
                    visualKey={product.visualKey}
                    className="aspect-[4/3] w-full"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Contiguous Purchase Module */}
        <div className="lg:col-span-6 bg-surface border border-rule p-7 sm:p-9 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-ink-muted mb-2.5">
              <span className="font-bold text-ink uppercase tracking-wider">
                {product.brandName}
              </span>
              <span aria-hidden="true">·</span>
              <span>{product.categoryName}</span>
              <span aria-hidden="true">·</span>
              <span>{product.condition}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{product.sku}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink leading-tight text-balance">
              {product.name}
            </h1>
            <p className="text-sm text-ink-muted mt-2.5">{product.shortSpecs}</p>
          </div>

          <div className="pt-5 border-t border-rule">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-3xl font-semibold text-ink tabular-nums">
                {formatInr(product.price)}
              </span>
              {product.originalPrice > product.price && (
                <span className="font-mono text-base text-ink-subtle line-through tabular-nums">
                  {formatInr(product.originalPrice)}
                </span>
              )}
              {discount > 0 && (
                <span className="font-mono text-xs font-semibold text-signal tabular-nums">
                  Save {discount}%
                </span>
              )}
            </div>
            <p className="text-xs text-ink-subtle mt-1.5">
              GST invoice included · Direct store order, no payment gateway fees
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold">
            <CheckCircle2
              className={`w-4 h-4 ${
                product.stock > 0
                  ? 'text-emerald-800'
                  : product.allowBackorder
                    ? 'text-ink-muted'
                    : 'text-signal'
              }`}
            />
            <span
              className={
                product.stock > 0
                  ? 'text-emerald-800'
                  : product.allowBackorder
                    ? 'text-ink-muted'
                    : 'text-signal'
              }
            >
              {product.stock > 0
                ? product.stock <= settings.lowStockThreshold
                  ? `Low stock — ${product.stock} unit(s) remaining`
                  : `In stock (${product.stock} available in Jaipur)`
                : product.allowBackorder
                  ? 'Available on order (dispatched in 2–4 days)'
                  : 'Currently out of stock'}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <div className="inline-flex items-center border border-rule bg-canvas h-12 shrink-0">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="w-11 h-full flex items-center justify-center text-ink hover:bg-stone"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-12 text-center font-mono text-sm font-semibold tabular-nums">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(maxAllowed, q + 1))}
                aria-label="Increase quantity"
                className="w-11 h-full flex items-center justify-center text-ink hover:bg-stone"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!canOrder}
              onClick={() => addToCart(product, qty, true)}
              className={`flex-1 h-12 px-6 text-xs font-semibold tracking-wide inline-flex items-center justify-center gap-2 transition-colors ${
                canOrder
                  ? 'bg-signal hover:bg-signal-hover text-white'
                  : 'bg-stone text-ink-subtle cursor-not-allowed'
              }`}
            >
              <ShoppingCart className="w-4 h-4" />
              {canOrder ? 'Add to Cart' : 'Out of Stock'}
            </button>
          </div>

          <a
            href={buildWhatsappUrl(
              settings.whatsappNumber,
              `Hi City Computer Jaipur, I'm interested in ${product.name} (SKU: ${product.sku}, ${formatInr(product.price)}). Please share availability.`
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-11 border border-rule hover:border-ink bg-surface text-ink text-xs font-semibold tracking-wide inline-flex items-center justify-center gap-2 transition-colors"
          >
            <MessageCircle className="w-4 h-4 text-signal" />
            Inquire on WhatsApp
          </a>

          <div className="pt-5 border-t border-rule grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-ink-muted">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-ink shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-ink">Warranty</p>
                <p className="mt-0.5">{product.warranty}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Truck className="w-4 h-4 text-ink shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-ink">Delivery</p>
                <p className="mt-0.5">
                  Same-day in Jaipur · Free over {formatInr(settings.freeShippingThreshold)}
                </p>
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-rule">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-subtle mb-2.5">
              Overview
            </h2>
            <p className="text-sm text-ink-muted leading-relaxed whitespace-pre-line">
              {product.description}
            </p>
          </div>
        </div>
      </div>

      {/* Ruled Technical Specifications Table */}
      {specEntries.length > 0 && (
        <section className="mt-16 bg-surface border border-rule">
          <div className="px-6 py-4 border-b border-rule bg-canvas">
            <h2 className="font-display text-base font-bold text-ink">
              Technical Specifications
            </h2>
          </div>
          <div className="divide-y divide-rule">
            {specEntries.map(([key, val]) => (
              <div
                key={key}
                className="grid grid-cols-1 sm:grid-cols-12 px-6 py-3.5 text-sm"
              >
                <div className="sm:col-span-4 font-mono text-xs text-ink-subtle">{key}</div>
                <div className="sm:col-span-8 text-ink font-medium mt-0.5 sm:mt-0">
                  {val}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-16">
          <div className="pb-5 border-b border-rule mb-7">
            <h2 className="font-display text-2xl font-bold text-ink">
              Related Hardware
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
