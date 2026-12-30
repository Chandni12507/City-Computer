import { useState, type FormEvent } from 'react';
import { AlertCircle, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { useCart } from '../components/CartContext.tsx';
import { useRouter } from '../components/RouterContext.tsx';
import { formatInr } from '../lib/format.ts';
import { placeStoreOrder } from '../lib/storeApi.ts';
import { useSeo } from '../lib/seo.ts';
import type { OrderConfirmationSnapshot, StoreSettings } from '../types/index.ts';

interface CheckoutPageProps {
  settings: StoreSettings;
  isCatalogSeeded: boolean;
  onOrderComplete: (snapshot: OrderConfirmationSnapshot) => void;
  onRefreshCatalog: () => Promise<void>;
}

export function CheckoutPage({
  settings,
  isCatalogSeeded,
  onOrderComplete,
  onRefreshCatalog,
}: CheckoutPageProps) {
  const { items, subtotal, totalSavings, clearCart } = useCart();
  const { navigate } = useRouter();

  useSeo({
    title: `Checkout – ${settings.storeName} Jaipur`,
    description: 'Place your order directly with City Computer Jaipur. No online payment required at checkout.',
    canonicalPath: '/checkout',
    robots: 'noindex, nofollow',
  });

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Jaipur');
  const [stateName, setStateName] = useState('Rajasthan');
  const [pinCode, setPinCode] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const shippingFee =
    items.length === 0 || subtotal >= settings.freeShippingThreshold
      ? 0
      : settings.shippingCharge;
  const total = subtotal + shippingFee;

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-28 text-center">
        <h1 className="font-display text-2xl font-bold text-ink mb-2">
          Nothing to checkout
        </h1>
        <p className="text-sm text-ink-muted mb-7">
          Your cart is currently empty. Add hardware to place an order.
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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (customerName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    const cleanPhone = customerPhone.replace(/[^\d+]/g, '');
    if (cleanPhone.length < 10 || cleanPhone.length > 15) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (address.trim().length < 5) {
      setErrorMsg('Please enter your complete delivery address.');
      return;
    }
    if (!/^[1-9][0-9]{5}$/.test(pinCode.trim())) {
      setErrorMsg('Please enter a valid 6-digit Indian PIN code.');
      return;
    }

    setSubmitting(true);
    try {
      const confirmation = await placeStoreOrder(
        {
          customerName,
          customerPhone,
          customerEmail,
          address,
          city,
          state: stateName,
          pinCode,
          notes,
        },
        items,
        settings,
        isCatalogSeeded
      );
      clearCart();
      onOrderComplete(confirmation);
      void onRefreshCatalog();
      navigate(`/order-confirmation/${encodeURIComponent(confirmation.orderNumber)}`);
    } catch (err) {
      let msg = 'Unable to place your order right now. Please try again.';
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message) as { error?: string };
          msg = parsed.error || err.message;
        } catch {
          msg = err.message;
        }
      }
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full h-11 px-3.5 border border-rule bg-surface text-sm text-ink placeholder:text-ink-subtle focus:border-ink focus:outline-none';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="pb-6 border-b border-rule mb-9">
        <p className="font-mono text-xs text-ink-subtle mb-2">Direct Store Order</p>
        <h1 className="font-display text-3xl font-bold text-ink mb-2">
          Place Your Order
        </h1>
        <p className="text-sm text-ink-muted">
          No online payment gateway is charged here. Orders are saved with status{' '}
          <strong className="text-ink">Pending</strong> and confirmed directly by our Jaipur team.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 bg-surface border border-rule p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-base font-bold text-ink">
            Customer &amp; Delivery Details
          </h2>

          {errorMsg && (
            <div className="flex items-start gap-2.5 p-3.5 bg-signal-soft border border-signal/30 text-xs text-signal font-medium">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="chk-name" className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-subtle mb-1.5">
                Full Name *
              </label>
              <input
                id="chk-name"
                type="text"
                required
                maxLength={100}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Rajesh Sharma"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="chk-phone" className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-subtle mb-1.5">
                Mobile Number *
              </label>
              <input
                id="chk-phone"
                type="tel"
                required
                maxLength={16}
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+91 98290 XXXXX"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="chk-email" className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-subtle mb-1.5">
                Email Address *
              </label>
              <input
                id="chk-email"
                type="email"
                required
                maxLength={160}
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="name@example.com"
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="chk-address" className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-subtle mb-1.5">
                Delivery Address *
              </label>
              <textarea
                id="chk-address"
                required
                rows={3}
                maxLength={300}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House/Flat No., Street, Landmark (e.g. Vaishali Nagar / Malviya Nagar)"
                className="w-full px-3.5 py-2.5 border border-rule bg-surface text-sm text-ink placeholder:text-ink-subtle focus:border-ink focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="chk-city" className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-subtle mb-1.5">
                City *
              </label>
              <input
                id="chk-city"
                type="text"
                required
                maxLength={80}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="chk-state" className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-subtle mb-1.5">
                State *
              </label>
              <input
                id="chk-state"
                type="text"
                required
                maxLength={80}
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="chk-pin" className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-subtle mb-1.5">
                PIN Code *
              </label>
              <input
                id="chk-pin"
                type="text"
                required
                inputMode="numeric"
                maxLength={6}
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value.replace(/[^\d]/g, ''))}
                placeholder="302001"
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="chk-notes" className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-subtle mb-1.5">
                Order Notes (Optional)
              </label>
              <textarea
                id="chk-notes"
                rows={2}
                maxLength={600}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="GST billing name/GSTIN, preferred delivery slot, or custom PC request..."
                className="w-full px-3.5 py-2.5 border border-rule bg-surface text-sm text-ink placeholder:text-ink-subtle focus:border-ink focus:outline-none"
              />
            </div>
          </div>

          <div className="p-4 bg-canvas border border-rule flex items-start gap-3">
            <ShieldCheck className="w-4 h-4 text-ink shrink-0 mt-0.5" />
            <div className="text-xs text-ink-muted leading-relaxed">
              <p className="font-bold text-ink mb-0.5">
                Direct Store Order — Payment Pending
              </p>
              We do not collect card, UPI PIN, or banking details online. Our owner confirms stock and shares payment or pickup options directly.
            </div>
          </div>
        </div>

        <aside className="lg:col-span-5 bg-surface border border-rule p-6 sm:p-7 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-base font-bold text-ink">Order Summary</h2>

          <div className="divide-y divide-rule/80 max-h-72 overflow-y-auto pr-1">
            {items.map((item) => (
              <div key={item.productId} className="py-3 flex justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="font-semibold text-ink line-clamp-1">{item.name}</p>
                  <p className="text-[11px] text-ink-subtle font-mono tabular-nums">
                    Qty {item.quantity} × {formatInr(item.price)}
                  </p>
                </div>
                <span className="font-mono font-semibold text-ink tabular-nums shrink-0">
                  {formatInr(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-rule pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-ink-muted">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums text-ink">{formatInr(subtotal)}</span>
            </div>
            {totalSavings > 0 && (
              <div className="flex justify-between text-signal text-xs font-semibold">
                <span>Catalog Discount</span>
                <span className="font-mono tabular-nums">-{formatInr(totalSavings)}</span>
              </div>
            )}
            <div className="flex justify-between text-ink-muted">
              <span>Shipping</span>
              <span className="font-mono tabular-nums text-ink">
                {shippingFee === 0 ? 'Free' : formatInr(shippingFee)}
              </span>
            </div>
            <div className="flex justify-between text-ink-muted">
              <span>Payment Status</span>
              <span className="font-semibold text-amber-700">Pending</span>
            </div>
            <div className="flex justify-between pt-3 border-t border-rule text-lg font-bold text-ink">
              <span>Order Total</span>
              <span className="font-mono tabular-nums">{formatInr(total)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 bg-signal hover:bg-signal-hover disabled:opacity-60 text-white text-xs font-semibold tracking-wide inline-flex items-center justify-center gap-2 transition-colors"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Validating &amp; Placing Order...
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                Place Order ({formatInr(total)})
              </>
            )}
          </button>
        </aside>
      </form>
    </div>
  );
}
