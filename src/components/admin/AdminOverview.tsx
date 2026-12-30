import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { AlertTriangle } from 'lucide-react';
import { formatInr, formatShortDate, toJsDate } from '../../lib/format.ts';
import type { Order, Product, StoreSettings } from '../../types/index.ts';

interface AdminOverviewProps {
  orders: Order[];
  products: Product[];
  settings: StoreSettings;
  onOpenOrder: (order: Order) => void;
  onJumpInventory: () => void;
}

type DateRange = '7d' | '30d' | '90d' | 'all';

export function AdminOverview({
  orders,
  products,
  settings,
  onOpenOrder,
  onJumpInventory,
}: AdminOverviewProps) {
  const [range, setRange] = useState<DateRange>('30d');

  const filteredOrders = useMemo(() => {
    if (range === 'all') return orders;
    const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
    const cutoff = Date.now() - days * 86_400_000;
    return orders.filter((o) => {
      const d = toJsDate(o.createdAt);
      return d ? d.getTime() >= cutoff : true;
    });
  }, [orders, range]);

  const metrics = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const monthStr = now.toISOString().slice(0, 7);

    let todayCount = 0;
    let monthCount = 0;
    let pending = 0;
    let confirmed = 0;
    let cancelled = 0;
    let completed = 0;
    let totalOrderValue = 0;
    let collectedRevenue = 0;

    for (const o of filteredOrders) {
      const d = toJsDate(o.createdAt);
      if (d) {
        const iso = d.toISOString();
        if (iso.startsWith(todayStr)) todayCount += 1;
        if (iso.startsWith(monthStr)) monthCount += 1;
      }
      if (o.status === 'New') pending += 1;
      if (o.status === 'Confirmed' || o.status === 'Processing' || o.status === 'Ready for Dispatch' || o.status === 'Shipped') confirmed += 1;
      if (o.status === 'Cancelled') cancelled += 1;
      if (o.status === 'Delivered') completed += 1;

      if (o.status !== 'Cancelled') {
        totalOrderValue += o.total;
      }
      if (o.paymentStatus === 'Paid' && o.status !== 'Cancelled') {
        collectedRevenue += o.total;
      }
    }

    const totalStockUnits = products.reduce((sum, p) => sum + (p.stock || 0), 0);
    const lowStock = products.filter(
      (p) => p.enabled && p.stock <= settings.lowStockThreshold
    );

    return {
      totalOrders: filteredOrders.length,
      todayCount,
      monthCount,
      pending,
      confirmed,
      cancelled,
      completed,
      totalOrderValue,
      collectedRevenue,
      totalStockUnits,
      lowStock,
    };
  }, [filteredOrders, products, settings.lowStockThreshold]);

  // Orders & Order Value over time
  const timelineData = useMemo(() => {
    const map = new Map<string, { date: string; orders: number; value: number }>();
    for (const o of filteredOrders) {
      const d = toJsDate(o.createdAt);
      if (!d) continue;
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      const prev = map.get(key) || { date: label, orders: 0, value: 0 };
      prev.orders += 1;
      if (o.status !== 'Cancelled') prev.value += o.total;
      map.set(key, prev);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, val]) => val);
  }, [filteredOrders]);

  // Popular categories by product soldCount
  const categoryData = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      map.set(p.categoryName, (map.get(p.categoryName) || 0) + (p.soldCount || 0));
    }
    return Array.from(map.entries())
      .map(([name, units]) => ({ name: name.length > 14 ? `${name.slice(0, 12)}…` : name, units }))
      .sort((a, b) => b.units - a.units)
      .slice(0, 6);
  }, [products]);

  const bestSellers = useMemo(
    () => [...products].sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0)).slice(0, 5),
    [products]
  );

  return (
    <div className="space-y-6">
      {/* Header & Date Filter */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-rule pb-5">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-subtle mb-1">
            Operations
          </p>
          <h1 className="font-display text-2xl font-bold text-ink tracking-tight">
            Dashboard Overview
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Track order value separately from collected (paid) revenue while offline confirmation is active.
          </p>
        </div>

        <div className="inline-flex items-center p-0.5 bg-stone border border-rule self-start">
          {([
            { id: '7d', label: '7 Days' },
            { id: '30d', label: '30 Days' },
            { id: '90d', label: '90 Days' },
            { id: 'all', label: 'All Time' },
          ] as const).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRange(opt.id)}
              className={`px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider font-semibold transition-colors whitespace-nowrap ${
                range === opt.id
                  ? 'bg-obsidian text-white'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-rule bg-surface divide-y lg:divide-y-0 lg:divide-x divide-rule">
        <div className="p-5 border-r border-rule lg:border-r-0">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-subtle">
            Total Order Value
          </p>
          <p className="font-mono text-2xl font-bold text-ink mt-2 tabular-nums">
            {formatInr(metrics.totalOrderValue)}
          </p>
          <p className="text-xs text-ink-muted mt-1 tabular-nums">
            {metrics.totalOrders} orders (excl. cancelled)
          </p>
        </div>

        <div className="p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-subtle">
            Collected Revenue (Paid)
          </p>
          <p className="font-mono text-2xl font-bold text-emerald-700 mt-2 tabular-nums">
            {formatInr(metrics.collectedRevenue)}
          </p>
          <p className="text-xs text-ink-muted mt-1">
            Only orders marked Paid
          </p>
        </div>

        <div className="p-5 border-r border-rule lg:border-r-0">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-subtle">
            Orders Today / Month
          </p>
          <p className="font-mono text-2xl font-bold text-ink mt-2 tabular-nums">
            {metrics.todayCount} / {metrics.monthCount}
          </p>
          <p className="text-xs text-ink-muted mt-1 tabular-nums">
            {metrics.pending} new · {metrics.confirmed} active
          </p>
        </div>

        <div className="p-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-subtle">
            Inventory Units
          </p>
          <p className="font-mono text-2xl font-bold text-ink mt-2 tabular-nums">
            {metrics.totalStockUnits}
          </p>
          <p className="text-xs text-signal mt-1 tabular-nums">
            {metrics.lowStock.length} low-stock SKU(s)
          </p>
        </div>
      </div>

      {/* Status Row */}
      <div className="bg-stone border border-rule grid grid-cols-2 sm:grid-cols-4 text-center">
        <div className="p-4 border-b sm:border-b-0 border-r border-rule">
          <p className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle">New / Pending</p>
          <p className="font-mono text-xl font-bold text-amber-700 tabular-nums mt-1">{metrics.pending}</p>
        </div>
        <div className="p-4 border-b sm:border-b-0 sm:border-r border-rule">
          <p className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle">Confirmed / In Transit</p>
          <p className="font-mono text-xl font-bold text-signal tabular-nums mt-1">{metrics.confirmed}</p>
        </div>
        <div className="p-4 border-r border-rule">
          <p className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle">Delivered</p>
          <p className="font-mono text-xl font-bold text-emerald-700 tabular-nums mt-1">{metrics.completed}</p>
        </div>
        <div className="p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle">Cancelled</p>
          <p className="font-mono text-xl font-bold text-ink-muted tabular-nums mt-1">{metrics.cancelled}</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-surface border border-rule p-5">
          <h2 className="font-display text-sm font-bold text-ink mb-4">
            Order Value Over Time
          </h2>
          {timelineData.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-sm text-ink-subtle border border-dashed border-rule bg-canvas">
              No orders recorded in this period yet.
            </div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={timelineData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#dfddd4" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#5a5852' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#5a5852' }} width={58} />
                  <Tooltip
                    formatter={(val) => [formatInr(Number(val)), 'Order Value']}
                    contentStyle={{ fontSize: '12px', borderRadius: '0px', borderColor: '#dfddd4', backgroundColor: '#ffffff' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="#c8371a"
                    fill="#fbeee9"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-surface border border-rule p-5">
          <h2 className="font-display text-sm font-bold text-ink mb-4">
            Popular Categories (Units Sold)
          </h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#dfddd4" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5a5852' }} />
                <YAxis tick={{ fontSize: 11, fill: '#5a5852' }} width={36} />
                <Tooltip
                  formatter={(val) => [`${val} units`, 'Sold']}
                  contentStyle={{ fontSize: '12px', borderRadius: '0px', borderColor: '#dfddd4', backgroundColor: '#ffffff' }}
                />
                <Bar dataKey="units" fill="#10100f" radius={[0, 0, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom split: Recent Orders + Best Sellers / Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-surface border border-rule">
          <div className="px-5 py-4 border-b border-rule">
            <h2 className="font-display text-sm font-bold text-ink">Recent Orders</h2>
          </div>
          {orders.length === 0 ? (
            <div className="p-8 text-center text-sm text-ink-muted">
              Orders placed by storefront customers will appear here immediately.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-stone font-mono text-[10px] uppercase tracking-wider text-ink-muted border-b border-rule">
                  <tr>
                    <th className="px-4 py-2.5 text-left font-semibold">Order ID</th>
                    <th className="px-4 py-2.5 text-left font-semibold">Customer</th>
                    <th className="px-4 py-2.5 text-left font-semibold">Status</th>
                    <th className="px-4 py-2.5 text-right font-semibold">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rule">
                  {orders.slice(0, 6).map((ord) => (
                    <tr
                      key={ord.id}
                      onClick={() => onOpenOrder(ord)}
                      className="hover:bg-stone/50 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-signal">
                        {ord.orderNumber}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-ink text-xs">{ord.customerName}</p>
                        <p className="text-[11px] text-ink-subtle">{formatShortDate(ord.createdAt)}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-ink">
                        {ord.status} · <span className="text-ink-muted">{ord.paymentStatus}</span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-ink tabular-nums">
                        {formatInr(ord.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-surface border border-rule">
            <div className="px-5 py-3.5 border-b border-rule flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-ink inline-flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-signal" />
                Low-Stock Alerts
              </h2>
              <button
                type="button"
                onClick={onJumpInventory}
                className="font-mono text-[11px] uppercase tracking-wider font-semibold text-signal hover:underline"
              >
                Manage
              </button>
            </div>
            <div className="divide-y divide-rule">
              {metrics.lowStock.length === 0 ? (
                <p className="p-4 text-xs text-ink-muted">All active SKUs are above threshold.</p>
              ) : (
                metrics.lowStock.slice(0, 5).map((p) => (
                  <div key={p.id} className="px-5 py-3 flex items-center justify-between text-xs">
                    <div className="min-w-0 pr-3">
                      <p className="font-medium text-ink truncate">{p.name}</p>
                      <p className="font-mono text-[11px] text-ink-subtle">{p.sku}</p>
                    </div>
                    <span
                      className={`font-mono font-bold tabular-nums shrink-0 ${
                        p.stock === 0 ? 'text-signal' : 'text-amber-700'
                      }`}
                    >
                      {p.stock} left
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-surface border border-rule">
            <div className="px-5 py-3.5 border-b border-rule">
              <h2 className="font-display text-sm font-bold text-ink">Best-Selling Products</h2>
            </div>
            <div className="divide-y divide-rule">
              {bestSellers.map((p) => (
                <div key={p.id} className="px-5 py-3 flex items-center justify-between text-xs">
                  <span className="font-medium text-ink truncate pr-3">{p.name}</span>
                  <span className="font-mono text-ink-muted tabular-nums shrink-0">
                    {p.soldCount} sold
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
