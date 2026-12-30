import { useMemo } from 'react';
import { ArrowRight, CheckCircle2, Mail, MessageCircle } from 'lucide-react';
import { useRouter } from '../components/RouterContext.tsx';
import { buildWhatsappUrl, formatDateTime, formatInr } from '../lib/format.ts';
import { useSeo } from '../lib/seo.ts';
import type { OrderConfirmationSnapshot, StoreSettings } from '../types/index.ts';

interface OrderConfirmationPageProps {
  orderNumber: string;
  lastOrder: OrderConfirmationSnapshot | null;
  settings: StoreSettings;
}

export function OrderConfirmationPage({
  orderNumber,
  lastOrder,
  settings,
}: OrderConfirmationPageProps) {
  const { navigate } = useRouter();

  const snapshot = useMemo<OrderConfirmationSnapshot | null>(() => {
    if (lastOrder && lastOrder.orderNumber === orderNumber) return lastOrder;
    try {
      const raw = localStorage.getItem(`city_computer_order_${orderNumber}`);
      if (raw) return JSON.parse(raw) as OrderConfirmationSnapshot;
    } catch {
      // ignore
    }
    return null;
  }, [lastOrder, orderNumber]);

  useSeo({
    title: `Order Confirmed ${orderNumber} – ${settings.storeName}`,
    description: 'Order confirmation summary from City Computer Jaipur.',
    canonicalPath: `/order-confirmation/${orderNumber}`,
    robots: 'noindex, nofollow',
  });

  if (!snapshot) {
    return (
      <div className="max-w-xl mx-auto px-4 py-28 text-center">
        <h1 className="font-display text-2xl font-bold text-ink mb-2">
          Order Reference: <span className="font-mono">{orderNumber}</span>
        </h1>
        <p className="text-sm text-ink-muted mb-7">
          For customer privacy, order details are only displayed in the browser session that placed the order. Contact our Jaipur showroom with this reference for updates.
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

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="bg-surface border border-rule overflow-hidden">
        <div className="bg-obsidian px-6 sm:px-9 py-9 text-white">
          <div className="inline-flex items-center gap-2 text-[#e3735b] font-mono text-xs font-semibold mb-3">
            <CheckCircle2 className="w-4 h-4" />
            Order Received
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mb-1.5">
            Thank you, {snapshot.customerName}
          </h1>
          <p className="text-sm text-[#b8b4aa]">
            Order ID{' '}
            <strong className="font-mono text-white tracking-wide">{snapshot.orderNumber}</strong>
            {' · '}
            {formatDateTime(snapshot.createdAtIso)}
          </p>
        </div>

        <div className="p-6 sm:p-9 space-y-7">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 pb-6 border-b border-rule text-xs">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle">Order Status</p>
              <p className="font-bold text-ink mt-1">{snapshot.status}</p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle">Payment</p>
              <p className="font-bold text-amber-700 mt-1">{snapshot.paymentStatus}</p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle">Delivery</p>
              <p className="font-bold text-ink mt-1">
                {snapshot.city}, {snapshot.state} - {snapshot.pinCode}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle">Total</p>
              <p className="font-mono font-bold text-ink mt-1 tabular-nums">
                {formatInr(snapshot.total)}
              </p>
            </div>
          </div>

          <div>
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-subtle mb-3">
              Ordered Items
            </h2>
            <div className="divide-y divide-rule border border-rule">
              {snapshot.items.map((item, idx) => (
                <div
                  key={`${item.productId}-${idx}`}
                  className="px-4 py-3.5 flex items-center justify-between gap-4 text-sm bg-surface"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">{item.name}</p>
                    <p className="text-[11px] text-ink-subtle font-mono tabular-nums mt-0.5">
                      {item.sku} · Qty {item.quantity} × {formatInr(item.price)}
                    </p>
                  </div>
                  <span className="font-mono font-semibold text-ink tabular-nums shrink-0">
                    {formatInr(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-5 space-y-1.5 text-sm text-right">
              <p className="text-ink-muted">
                Subtotal{' '}
                <span className="font-mono font-medium text-ink tabular-nums ml-2">
                  {formatInr(snapshot.subtotal)}
                </span>
              </p>
              <p className="text-ink-muted">
                Shipping{' '}
                <span className="font-mono font-medium text-ink tabular-nums ml-2">
                  {snapshot.shippingFee === 0 ? 'Free' : formatInr(snapshot.shippingFee)}
                </span>
              </p>
              <p className="text-base font-bold text-ink pt-1.5">
                Total Payable{' '}
                <span className="font-mono tabular-nums ml-2">{formatInr(snapshot.total)}</span>
              </p>
            </div>
          </div>

          {snapshot.notifications && (
            <div className="p-4 bg-canvas border border-rule text-xs text-ink-muted space-y-1.5">
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-ink-subtle shrink-0" />
                <span>
                  Owner Email Alert:{' '}
                  <strong className="text-ink">
                    {snapshot.notifications.email.sent
                      ? `Sent via ${snapshot.notifications.email.provider}`
                      : snapshot.notifications.email.configured
                        ? 'Dispatch pending verification'
                        : 'Pending server email setup'}
                  </strong>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <MessageCircle className="w-3.5 h-3.5 text-ink-subtle shrink-0" />
                <span>
                  Owner WhatsApp Alert:{' '}
                  <strong className="text-ink">
                    {snapshot.notifications.whatsapp.sent
                      ? 'Sent via WhatsApp Cloud API'
                      : 'Pending Cloud API credentials'}
                  </strong>
                </span>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href={buildWhatsappUrl(
                settings.whatsappNumber,
                `Hello City Computer Jaipur, I just placed order ${snapshot.orderNumber} for ${formatInr(snapshot.total)}. Please confirm availability.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="h-11 px-6 bg-signal hover:bg-signal-hover text-white text-xs font-semibold tracking-wide inline-flex items-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              Confirm via WhatsApp
            </a>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="h-11 px-6 border border-rule hover:border-ink bg-surface text-ink text-xs font-semibold tracking-wide inline-flex items-center gap-1.5 transition-colors"
            >
              Continue Shopping
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
