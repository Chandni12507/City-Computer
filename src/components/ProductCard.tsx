import { Plus } from 'lucide-react';
import { useRouter } from './RouterContext.tsx';
import { useCart } from './CartContext.tsx';
import { ProductVisual } from './ProductVisual.tsx';
import { discountPercent, formatInr } from '../lib/format.ts';
import type { Product } from '../types/index.ts';

export function ProductCard({ product }: { product: Product }) {
  const { navigate } = useRouter();
  const { addToCart } = useCart();

  const discount = discountPercent(product.price, product.originalPrice);
  const inStock = product.stock > 0;
  const canOrder = inStock || product.allowBackorder;

  const openDetails = () => navigate(`/product/${product.slug}`);

  return (
    <article className="group bg-surface border border-rule flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:border-ink/40">
      <button
        type="button"
        onClick={openDetails}
        className="block w-full text-left focus:outline-none overflow-hidden"
        aria-label={`View details for ${product.name}`}
      >
        <ProductVisual
          src={product.images[0]}
          alt={product.name}
          brandName={product.brandName}
          sku={product.sku}
          visualKey={product.visualKey}
          className="aspect-[4/3] w-full"
          imgClassName="group-hover:scale-[1.03]"
        />
      </button>

      <div className="p-5 flex-1 flex flex-col">
        {/* Unboxed inline metadata (zero-pill discipline) */}
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted mb-2">
          <span className="text-ink font-semibold uppercase tracking-wide">
            {product.brandName}
          </span>
          <span aria-hidden="true">·</span>
          <span>{product.condition}</span>
          {discount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-signal font-semibold tabular-nums">
                {discount}% off
              </span>
            </>
          )}
        </div>

        <h3 className="font-display text-[16px] font-bold text-ink leading-snug mb-1.5 line-clamp-2 min-h-[2.6em]">
          <a
            href={`/product/${product.slug}`}
            onClick={(e) => {
              e.preventDefault();
              openDetails();
            }}
            className="hover:text-signal transition-colors"
          >
            {product.name}
          </a>
        </h3>

        <p className="text-xs text-ink-muted line-clamp-1 mb-5">
          {product.shortSpecs}
        </p>

        <div className="mt-auto pt-4 border-t border-rule/80">
          <div className="flex items-baseline justify-between gap-2 mb-3">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-[17px] font-semibold text-ink tabular-nums">
                {formatInr(product.price)}
              </span>
              {product.originalPrice > product.price && (
                <span className="font-mono text-xs text-ink-subtle line-through tabular-nums">
                  {formatInr(product.originalPrice)}
                </span>
              )}
            </div>
            <span
              className={`text-[11px] font-semibold whitespace-nowrap ${
                inStock
                  ? product.stock <= 4
                    ? 'text-amber-700'
                    : 'text-emerald-800'
                  : product.allowBackorder
                    ? 'text-ink-muted'
                    : 'text-signal'
              }`}
            >
              {inStock
                ? product.stock <= 4
                  ? `${product.stock} left`
                  : 'In stock'
                : product.allowBackorder
                  ? 'On order'
                  : 'Sold out'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!canOrder}
              onClick={() => addToCart(product, 1, false)}
              className={`flex-1 h-10 px-4 text-xs font-semibold tracking-wide inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                canOrder
                  ? 'bg-obsidian hover:bg-signal text-white'
                  : 'bg-stone text-ink-subtle cursor-not-allowed'
              }`}
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              {canOrder ? 'Add to Cart' : 'Unavailable'}
            </button>
            <button
              type="button"
              onClick={openDetails}
              className="h-10 px-3.5 border border-rule hover:border-ink text-ink text-xs font-semibold transition-colors whitespace-nowrap"
            >
              Specs
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
