import { useMemo } from 'react';
import { Download } from 'lucide-react';
import { deriveCustomersFromOrders } from '../../lib/storeApi.ts';
import { csvCell, formatInr, formatShortDate } from '../../lib/format.ts';
import type { Order } from '../../types/index.ts';

export function AdminCustomers({ orders }: { orders: Order[] }) {
  const customers = useMemo(() => deriveCustomersFromOrders(orders), [orders]);

  const exportCsv = () => {
    const header = ['Name', 'Phone', 'Email', 'City', 'State', 'Orders', 'Order Value'].join(',');
    const rows = customers.map((c) =>
      [
        csvCell(c.name),
        csvCell(c.phone),
        csvCell(c.email),
        csvCell(c.city),
        csvCell(c.state),
        csvCell(c.ordersCount),
        csvCell(c.totalValue),
      ].join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `city-computer-customers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-4 border-b border-rule pb-5">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-subtle mb-1">
            Directory
          </p>
          <h1 className="font-display text-2xl font-bold text-ink tracking-tight">Customers</h1>
          <p className="text-sm text-ink-muted mt-0.5 tabular-nums">
            {customers.length} unique customer(s) from placed orders
          </p>
        </div>
        {customers.length > 0 && (
          <button
            type="button"
            onClick={exportCsv}
            className="h-10 px-4 border border-rule bg-surface hover:bg-stone font-mono text-[11px] uppercase tracking-wider font-semibold text-ink inline-flex items-center gap-2 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        )}
      </div>

      <div className="bg-surface border border-rule">
        {customers.length === 0 ? (
          <div className="p-12 text-center text-sm text-ink-muted">
            Customer profiles appear automatically when orders are placed.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-stone font-mono text-[10px] uppercase tracking-wider text-ink-muted border-b border-rule">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Name</th>
                  <th className="px-4 py-3 text-left font-semibold">Phone</th>
                  <th className="px-4 py-3 text-left font-semibold">Email</th>
                  <th className="px-4 py-3 text-left font-semibold">Location</th>
                  <th className="px-4 py-3 text-right font-semibold">Orders</th>
                  <th className="px-4 py-3 text-right font-semibold">Order Value</th>
                  <th className="px-4 py-3 text-right font-semibold">Last Order</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-stone/50 transition-colors">
                    <td className="px-4 py-3 text-xs font-semibold text-ink">{c.name}</td>
                    <td className="px-4 py-3 font-mono text-xs text-ink-muted tabular-nums">{c.phone}</td>
                    <td className="px-4 py-3 text-xs text-ink-muted">{c.email}</td>
                    <td className="px-4 py-3 text-xs text-ink-muted">{c.city}, {c.state}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-ink tabular-nums">{c.ordersCount}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-ink tabular-nums">
                      {formatInr(c.totalValue)}
                    </td>
                    <td className="px-4 py-3 text-right text-xs text-ink-subtle">
                      {formatShortDate(c.lastOrderAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
