import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from './CartContext.tsx';
import { useRouter } from './RouterContext.tsx';
import { ProductVisual } from './ProductVisual.tsx';
import { formatInr } from '../lib/format.ts';
import type { StoreSettings } from '../types/index.ts';

export function CartDrawer({ settings }: { settings: StoreSettings }) {
  const {
    items,
    subtotal,
    totalSavings,
    drawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
  } = useCart();
  const { navigate } = useRouter();

  if (!drawerOpen) return null;

  const shippingFee =
    items.length === 0 || subtotal >= settings.freeShippingThreshold
      ? 0
      : settings.shippingCharge;
  const remainingForFree = Math.max(0, settings.freeShippingThreshold - subtotal);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
    >
      <div
        className="fixed inset-0 bg-obsidian/55 backdrop-blur-[2px]"
        onClick={closeDrawer}
      />

      <aside className="relative w-full max-w-md bg-surface h-full shadow-2xl flex flex-col border-l border-rule">
        <div className="px-6 py-4 border-b border-rule flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-4 h-4 text-ink" />
            <h2 className="font-display text-base font-bold text-ink">
              Shopping Cart
            </h2>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close cart"
            className="w-9 h-9 hover:bg-stone text-ink-muted hover:text-ink flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {items.length > 0 && (
          <div className="px-6 py-3 bg-canvas border-b border-rule text-xs text-ink-muted">
            {remainingForFree === 0 ? (
              <span className="font-semibold text-emerald-800">
                Complimentary standard shipping unlocked.
              </span>
            ) : (
              <span>
                Add{' '}
                <strong className="font-mono text-ink tabular-nums">
                  {formatInr(remainingForFree)}
                </strong>{' '}
                more for free shipping.
              </span>
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16">
              <div className="w-14 h-14 bg-canvas border border-rule text-ink-subtle flex items-center justify-center mb-4">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <p className="font-display text-base font-bold text-ink mb-1">
                Your cart is empty
              </p>
              <p className="text-sm text-ink-muted mb-6">
                Browse laptops, custom PCs, and hardware stocked in Jaipur.
              </p>
              <button
                type="button"
                onClick={() => {
                  closeDrawer();
                  navigate('/shop');
                }}
                className="h-10 px-6 bg-obsidian hover:bg-signal text-white text-xs font-semibold tracking-wide transition-colors"
              >
                Explore Catalog
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.productId}
                className="flex gap-4 pb-5 border-b border-rule/80 last:border-b-0"
              >
                <button
                  type="button"
                  onClick={() => {
                    closeDrawer();
                    navigate(`/product/${item.slug}`);
                  }}
                  className="shrink-0"
                >
                  <ProductVisual
                    src={item.image}
                    alt={item.name}
                    visualKey={item.visualKey}
                    className="w-20 h-16 border border-rule"
                  />
                </button>
                <div className="flex-1 min-w-0">
                  <a
                    href={`/product/${item.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      closeDrawer();
                      navigate(`/product/${item.slug}`);
                    }}
                    className="font-display text-sm font-bold text-ink line-clamp-2 hover:text-signal transition-colors"
                  >
                    {item.name}
                  </a>
                  <p className="font-mono text-xs text-ink-muted mt-1 tabular-nums">
                    {formatInr(item.price)} each
                  </p>
                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center border border-rule bg-surface">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="w-8 h-8 flex items-center justify-center text-ink-muted hover:bg-canvas hover:text-ink"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-8 text-center font-mono text-xs font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="w-8 h-8 flex items-center justify-center text-ink-muted hover:bg-canvas hover:text-ink"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.productId)}
                      aria-label={`Remove ${item.name}`}
                      className="text-ink-subtle hover:text-signal p-1.5 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="px-6 py-5 border-t border-rule bg-canvas space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-ink-muted">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums font-medium text-ink">
                  {formatInr(subtotal)}
                </span>
              </div>
              {totalSavings > 0 && (
                <div className="flex justify-between text-signal text-xs font-semibold">
                  <span>Catalog Savings</span>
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
                <span>Order Total</span>
                <span className="font-mono tabular-nums">
                  {formatInr(subtotal + shippingFee)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  closeDrawer();
                  navigate('/cart');
                }}
                className="h-11 border border-rule bg-surface hover:border-ink text-ink text-xs font-semibold tracking-wide transition-colors"
              >
                View Cart
              </button>
              <button
                type="button"
                onClick={() => {
                  closeDrawer();
                  navigate('/checkout');
                }}
                className="h-11 bg-signal hover:bg-signal-hover text-white text-xs font-semibold tracking-wide inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                Checkout
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-[11px] text-ink-subtle text-center">
              No online payment collected. Confirmed directly by our Jaipur desk.
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
