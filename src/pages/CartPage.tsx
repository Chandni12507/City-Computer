import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from '../components/CartContext.tsx';
import { useRouter } from '../components/RouterContext.tsx';
import { ProductVisual } from '../components/ProductVisual.tsx';
import { formatInr } from '../lib/format.ts';
import { useSeo } from '../lib/seo.ts';
import type { StoreSettings } from '../types/index.ts';

export function CartPage({ settings }: { settings: StoreSettings }) {
  const { items, subtotal, totalSavings, updateQuantity, removeItem } = useCart();
  const { navigate } = useRouter();

  useSeo({
    title: `Shopping Cart – ${settings.storeName} Jaipur`,
    description: 'Review your selected laptops, PC components, and accessories before placing your order.',
    canonicalPath: '/cart',
    robots: 'noindex, nofollow',
  });

  const shippingFee =
    items.length === 0 || subtotal >= settings.freeShippingThreshold
      ? 0
      : settings.shippingCharge;
  const total = subtotal + shippingFee;

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-28 text-center">
        <div className="w-16 h-16 bg-stone border border-rule text-ink-subtle flex items-center justify-center mx-auto mb-5">
          <ShoppingBag className="w-7 h-7" />
        </div>
        <h1 className="font-display text-2xl font-bold text-ink mb-2">
          Your shopping cart is empty
        </h1>
        <p className="text-sm text-ink-muted mb-7">
          Add laptops, custom PCs, graphics cards, or accessories from our Jaipur catalog to get started.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="h-11 px-7 bg-obsidian hover:bg-signal text-white text-xs font-semibold tracking-wide transition-colors"
        >
          Browse Catalog
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="pb-6 border-b border-rule mb-9">
        <p className="font-mono text-xs text-ink-subtle mb-2">Review Order</p>
        <h1 className="font-display text-3xl font-bold text-ink">Shopping Cart</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 bg-surface border border-rule divide-y divide-rule">
          {items.map((item) => (
            <div key={item.productId} className="p-5 sm:p-6 flex flex-col sm:flex-row gap-5">
              <button
                type="button"
                onClick={() => navigate(`/product/${item.slug}`)}
                className="shrink-0"
              >
                <ProductVisual
                  src={item.image}
                  alt={item.name}
                  visualKey={item.visualKey}
                  className="w-full sm:w-28 h-24 border border-rule"
                />
              </button>

              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div>
                  <p className="text-[11px] text-ink-muted">
                    <span className="font-semibold text-ink uppercase tracking-wide">
                      {item.brandName}
                    </span>{' '}
                    · <span className="font-mono">{item.sku}</span>
                  </p>
                  <a
                    href={`/product/${item.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(`/product/${item.slug}`);
                    }}
                    className="font-display text-base font-bold text-ink hover:text-signal mt-1 block transition-colors"
                  >
                    {item.name}
                  </a>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="inline-flex items-center border border-rule bg-canvas">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                      aria-label="Decrease quantity"
                      className="w-9 h-9 flex items-center justify-center text-ink hover:bg-stone"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-10 text-center font-mono text-xs font-semibold tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                      aria-label="Increase quantity"
                      className="w-9 h-9 flex items-center justify-center text-ink hover:bg-stone"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-mono text-base font-semibold text-ink tabular-nums">
                        {formatInr(item.price * item.quantity)}
                      </p>
                      <p className="font-mono text-[11px] text-ink-subtle tabular-nums">
                        {formatInr(item.price)} each
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.productId)}
                      aria-label={`Remove ${item.name}`}
                      className="p-2 text-ink-subtle hover:text-signal transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <aside className="lg:col-span-4 bg-surface border border-rule p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-base font-bold text-ink">Order Summary</h2>
          <div className="space-y-2.5 text-sm border-t border-rule pt-4">
            <div className="flex justify-between text-ink-muted">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums font-medium text-ink">
                {formatInr(subtotal)}
              </span>
            </div>
            {totalSavings > 0 && (
              <div className="flex justify-between text-signal text-xs font-semibold">
                <span>Catalog Discounts</span>
                <span className="font-mono tabular-nums">-{formatInr(totalSavings)}</span>
              </div>
            )}
            <div className="flex justify-between text-ink-muted">
              <span>Shipping</span>
              <span className="font-mono tabular-nums">
                {shippingFee === 0 ? 'Free' : formatInr(shippingFee)}
              </span>
            </div>
            <div className="flex justify-between pt-3 border-t border-rule text-base font-bold text-ink">
              <span>Total Payable</span>
              <span className="font-mono tabular-nums">{formatInr(total)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/checkout')}
            className="w-full h-12 bg-signal hover:bg-signal-hover text-white text-xs font-semibold tracking-wide inline-flex items-center justify-center gap-2 transition-colors"
          >
            Proceed to Checkout
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-xs text-ink-subtle leading-relaxed">
            No online payment gateway is charged. Place your order directly and confirm delivery or store pickup with our Jaipur desk.
          </p>
        </aside>
      </div>
    </div>
  );
}
