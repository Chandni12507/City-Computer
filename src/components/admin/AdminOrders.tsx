import { useEffect, useMemo, useState } from 'react';
import { Download, Search, X, Loader2 } from 'lucide-react';
import { csvCell, formatDateTime, formatInr, formatShortDate } from '../../lib/format.ts';
import { adminFetchOrderHistory, adminUpdateOrder } from '../../lib/storeApi.ts';
import {
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  type Order,
  type OrderStatus,
  type OrderStatusHistory,
  type PaymentStatus,
} from '../../types/index.ts';

interface AdminOrdersProps {
  orders: Order[];
  initialSelectedOrder?: Order | null;
  onRefresh: () => Promise<void>;
}

export function AdminOrders({ orders, initialSelectedOrder, onRefresh }: AdminOrdersProps) {
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(initialSelectedOrder || null);

  const [editStatus, setEditStatus] = useState<OrderStatus>('New');
  const [editPayment, setEditPayment] = useState<PaymentStatus>('Pending');
  const [editNotes, setEditNotes] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [history, setHistory] = useState<OrderStatusHistory[]>([]);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (initialSelectedOrder) {
      setSelectedOrder(initialSelectedOrder);
    }
  }, [initialSelectedOrder]);

  useEffect(() => {
    if (!selectedOrder) return;
    setEditStatus(selectedOrder.status);
    setEditPayment(selectedOrder.paymentStatus);
    setEditNotes(selectedOrder.internalNotes || '');
    setStatusNote('');
    setFeedback(null);
    adminFetchOrderHistory(selectedOrder.id)
      .then(setHistory)
      .catch(() => setHistory([]));
  }, [selectedOrder]);

  const filtered = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter && o.status !== statusFilter) return false;
      if (paymentFilter && o.paymentStatus !== paymentFilter) return false;
      if (q) {
        const hay = `${o.orderNumber} ${o.customerName} ${o.customerPhone} ${o.customerEmail}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, searchText, statusFilter, paymentFilter]);

  const handleSave = async () => {
    if (!selectedOrder) return;
    setSaving(true);
    setFeedback(null);
    try {
      await adminUpdateOrder(
        selectedOrder.id,
        {
          status: editStatus,
          paymentStatus: editPayment,
          internalNotes: editNotes,
        },
        statusNote
      );
      await onRefresh();
      const updatedHist = await adminFetchOrderHistory(selectedOrder.id);
      setHistory(updatedHist);
      setSelectedOrder({
        ...selectedOrder,
        status: editStatus,
        paymentStatus: editPayment,
        internalNotes: editNotes,
      });
      setStatusNote('');
      setFeedback('Order updated and logged to history.');
    } catch {
      setFeedback('Failed to update order.');
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    const header = [
      'Order ID',
      'Date',
      'Customer Name',
      'Phone',
      'Email',
      'Address',
      'City',
      'State',
      'PIN',
      'Subtotal',
      'Shipping',
      'Total',
      'Order Status',
      'Payment Status',
      'Items',
    ].join(',');
    const rows = filtered.map((o) =>
      [
        csvCell(o.orderNumber),
        csvCell(formatShortDate(o.createdAt)),
        csvCell(o.customerName),
        csvCell(o.customerPhone),
        csvCell(o.customerEmail),
        csvCell(o.address),
        csvCell(o.city),
        csvCell(o.state),
        csvCell(o.pinCode),
        csvCell(o.subtotal),
        csvCell(o.shippingFee),
        csvCell(o.total),
        csvCell(o.status),
        csvCell(o.paymentStatus),
        csvCell(o.items.map((i) => `${i.name} (${i.sku}) x${i.quantity}`).join(' | ')),
      ].join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `city-computer-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-rule pb-5">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-subtle mb-1">
            Fulfillment
          </p>
          <h1 className="font-display text-2xl font-bold text-ink tracking-tight">Order Management</h1>
          <p className="text-sm text-ink-muted mt-0.5 tabular-nums">
            {filtered.length} matching order(s)
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="h-10 px-4 border border-rule bg-surface hover:bg-stone font-mono text-[11px] uppercase tracking-wider font-semibold text-ink inline-flex items-center gap-2 self-start transition-colors"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="bg-surface border border-rule p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search order ID, customer name, or phone..."
            className="w-full h-10 pl-9 pr-3 border border-rule bg-canvas text-ink text-sm focus:outline-none focus:border-ink"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 px-3 border border-rule bg-canvas text-ink text-sm focus:outline-none focus:border-ink"
        >
          <option value="">All Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value)}
          className="h-10 px-3 border border-rule bg-canvas text-ink text-sm focus:outline-none focus:border-ink"
        >
          <option value="">All Payments</option>
          {PAYMENT_STATUSES.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      </div>

      {/* Orders Table */}
      <div className="bg-surface border border-rule">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-ink-muted">
            No orders match the current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-stone font-mono text-[10px] uppercase tracking-wider text-ink-muted border-b border-rule">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Order ID</th>
                  <th className="px-4 py-3 text-left font-semibold">Date</th>
                  <th className="px-4 py-3 text-left font-semibold">Customer</th>
                  <th className="px-4 py-3 text-left font-semibold">Phone</th>
                  <th className="px-4 py-3 text-left font-semibold">Status</th>
                  <th className="px-4 py-3 text-left font-semibold">Payment</th>
                  <th className="px-4 py-3 text-right font-semibold">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {filtered.map((ord) => (
                  <tr
                    key={ord.id}
                    onClick={() => setSelectedOrder(ord)}
                    className="hover:bg-stone/50 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-signal whitespace-nowrap">
                      {ord.orderNumber}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-subtle whitespace-nowrap">
                      {formatShortDate(ord.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-ink">
                      {ord.customerName}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-ink-muted tabular-nums whitespace-nowrap">
                      {ord.customerPhone}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-ink whitespace-nowrap">
                      {ord.status}
                    </td>
                    <td
                      className={`px-4 py-3 text-xs font-semibold whitespace-nowrap ${
                        ord.paymentStatus === 'Paid'
                          ? 'text-emerald-700'
                          : ord.paymentStatus === 'Refunded'
                            ? 'text-signal'
                            : 'text-amber-700'
                      }`}
                    >
                      {ord.paymentStatus}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-bold text-ink tabular-nums whitespace-nowrap">
                      {formatInr(ord.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Details Slide-over */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-obsidian/55" onClick={() => setSelectedOrder(null)} />
          <div className="relative w-full max-w-xl bg-surface h-full overflow-y-auto border-l border-rule p-6 space-y-6">
            <div className="flex items-start justify-between border-b border-rule pb-4">
              <div>
                <p className="font-mono text-xs text-signal font-semibold">
                  {selectedOrder.orderNumber}
                </p>
                <h2 className="font-display text-xl font-bold text-ink mt-0.5">
                  {selectedOrder.customerName}
                </h2>
                <p className="text-xs text-ink-subtle mt-0.5">
                  Placed {formatDateTime(selectedOrder.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-2 text-ink-muted hover:text-ink hover:bg-stone transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-stone p-4 border border-rule">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle font-semibold mb-1">Contact</p>
                <p className="text-ink font-mono">{selectedOrder.customerPhone}</p>
                <p className="text-ink-muted mt-0.5">{selectedOrder.customerEmail}</p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle font-semibold mb-1">Delivery Address</p>
                <p className="text-ink">
                  {selectedOrder.address}, {selectedOrder.city}, {selectedOrder.state} - {selectedOrder.pinCode}
                </p>
              </div>
              {selectedOrder.notes && (
                <div className="sm:col-span-2 pt-2 border-t border-rule">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle font-semibold mb-1">Customer Order Notes</p>
                  <p className="text-ink">{selectedOrder.notes}</p>
                </div>
              )}
            </div>

            {/* Ordered Items */}
            <div>
              <h3 className="font-display text-sm font-bold text-ink mb-2.5">
                Ordered Items
              </h3>
              <div className="border border-rule divide-y divide-rule">
                {selectedOrder.items.map((item, idx) => (
                  <div key={`${item.productId}-${idx}`} className="px-4 py-3 flex justify-between text-xs">
                    <div>
                      <p className="font-semibold text-ink">{item.name}</p>
                      <p className="font-mono text-ink-subtle mt-0.5">
                        {item.sku} · Qty {item.quantity} × {formatInr(item.price)}
                      </p>
                    </div>
                    <span className="font-mono font-bold text-ink tabular-nums">
                      {formatInr(item.lineTotal)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-3 text-xs text-right space-y-1">
                <p className="text-ink-muted">Subtotal: <span className="font-mono tabular-nums">{formatInr(selectedOrder.subtotal)}</span></p>
                <p className="text-ink-muted">Shipping: <span className="font-mono tabular-nums">{selectedOrder.shippingFee === 0 ? 'Free' : formatInr(selectedOrder.shippingFee)}</span></p>
                <p className="text-sm font-bold text-ink">Total: <span className="font-mono tabular-nums">{formatInr(selectedOrder.total)}</span></p>
              </div>
            </div>

            {/* Update Controls */}
            <div className="border-t border-rule pt-5 space-y-4">
              <h3 className="font-display text-sm font-bold text-ink">Update Order</h3>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1.5">
                    Order Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as OrderStatus)}
                    className="w-full h-10 px-3 border border-rule bg-canvas text-ink text-sm focus:outline-none focus:border-ink"
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1.5">
                    Payment Status
                  </label>
                  <select
                    value={editPayment}
                    onChange={(e) => setEditPayment(e.target.value as PaymentStatus)}
                    className="w-full h-10 px-3 border border-rule bg-canvas text-ink text-sm focus:outline-none focus:border-ink"
                  >
                    {PAYMENT_STATUSES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1.5">
                  Internal Notes (Owner Only)
                </label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder="Courier tracking ID, callback notes, GST invoice no..."
                  className="w-full px-3 py-2 border border-rule bg-canvas text-ink text-sm focus:outline-none focus:border-ink"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1.5">
                  Status Change Log Note (Optional)
                </label>
                <input
                  type="text"
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="e.g. Dispatched via Delhivery / Paid via UPI at counter"
                  className="w-full h-10 px-3 border border-rule bg-canvas text-ink text-sm focus:outline-none focus:border-ink"
                />
              </div>

              {feedback && (
                <p className="text-xs font-medium text-signal">{feedback}</p>
              )}

              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="w-full h-11 bg-signal hover:bg-signal-hover text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 disabled:opacity-60 transition-colors"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Save Order Changes
              </button>
            </div>

            {/* History */}
            {history.length > 0 && (
              <div className="border-t border-rule pt-5">
                <h3 className="font-display text-sm font-bold text-ink mb-3">
                  Status History
                </h3>
                <div className="space-y-2.5">
                  {history.map((h) => (
                    <div key={h.id} className="text-xs border-b border-rule pb-2">
                      <p className="font-semibold text-ink">
                        {h.status} · {h.paymentStatus}
                      </p>
                      <p className="text-ink-muted mt-0.5">{h.note}</p>
                      <p className="font-mono text-[11px] text-ink-subtle mt-0.5">
                        {formatDateTime(h.createdAt)} · {h.updatedBy}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
