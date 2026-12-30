import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { adminAdjustStock } from '../../lib/storeApi.ts';
import { formatDateTime } from '../../lib/format.ts';
import type { InventoryLog, Product, StoreSettings } from '../../types/index.ts';

interface AdminInventoryProps {
  products: Product[];
  logs: InventoryLog[];
  settings: StoreSettings;
  onRefresh: () => Promise<void>;
}

export function AdminInventory({ products, logs, settings, onRefresh }: AdminInventoryProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'low' | 'out'>('all');
  const [draftStock, setDraftStock] = useState<Record<string, string>>({});
  const [draftReason, setDraftReason] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const visible = products.filter((p) => {
    if (filterMode === 'low') return p.stock > 0 && p.stock <= settings.lowStockThreshold;
    if (filterMode === 'out') return p.stock === 0;
    return true;
  });

  const handleUpdate = async (p: Product) => {
    const raw = draftStock[p.id];
    const nextQty = raw === undefined ? p.stock : Number(raw);
    if (Number.isNaN(nextQty) || nextQty < 0) return;
    setSavingId(p.id);
    try {
      await adminAdjustStock(p, nextQty, draftReason[p.id] || 'Manual stock adjustment');
      setDraftStock((prev) => {
        const copy = { ...prev };
        delete copy[p.id];
        return copy;
      });
      setDraftReason((prev) => {
        const copy = { ...prev };
        delete copy[p.id];
        return copy;
      });
      await onRefresh();
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-rule pb-5">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-subtle mb-1">
            Stock Control
          </p>
          <h1 className="font-display text-2xl font-bold text-ink tracking-tight">Inventory Management</h1>
          <p className="text-sm text-ink-muted mt-0.5">
            Low-stock alert threshold is set to <span className="font-mono font-semibold text-ink">{settings.lowStockThreshold}</span> units.
          </p>
        </div>

        <div className="inline-flex p-0.5 bg-stone border border-rule self-start">
          {([
            { id: 'all', label: 'All SKUs' },
            { id: 'low', label: 'Low Stock' },
            { id: 'out', label: 'Out of Stock' },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={`px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider font-semibold transition-colors ${
                filterMode === tab.id ? 'bg-obsidian text-white' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-surface border border-rule">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-stone font-mono text-[10px] uppercase tracking-wider text-ink-muted border-b border-rule">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">Product / SKU</th>
                <th className="px-4 py-3 text-right font-semibold">Current Stock</th>
                <th className="px-4 py-3 text-left font-semibold">New Quantity</th>
                <th className="px-4 py-3 text-left font-semibold">Adjustment Reason</th>
                <th className="px-4 py-3 text-right font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {visible.map((p) => (
                <tr key={p.id} className="hover:bg-stone/40 transition-colors">
                  <td className="px-4 py-3">
                    <p className="text-xs font-semibold text-ink">{p.name}</p>
                    <p className="font-mono text-[11px] text-ink-subtle">
                      {p.sku} · {p.allowBackorder ? 'Backorder enabled' : 'Strict stock cap'}
                    </p>
                  </td>
                  <td
                    className={`px-4 py-3 text-right font-mono text-xs font-bold tabular-nums ${
                      p.stock === 0
                        ? 'text-signal'
                        : p.stock <= settings.lowStockThreshold
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                    }`}
                  >
                    {p.stock}
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      min={0}
                      value={draftStock[p.id] ?? String(p.stock)}
                      onChange={(e) =>
                        setDraftStock((prev) => ({ ...prev, [p.id]: e.target.value }))
                      }
                      className="w-24 h-8 px-2 border border-rule bg-canvas text-ink font-mono text-xs tabular-nums focus:outline-none focus:border-ink"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="text"
                      value={draftReason[p.id] ?? ''}
                      onChange={(e) =>
                        setDraftReason((prev) => ({ ...prev, [p.id]: e.target.value }))
                      }
                      placeholder="Restock / Audit / Return"
                      className="w-48 h-8 px-2.5 border border-rule bg-canvas text-ink text-xs focus:outline-none focus:border-ink"
                    />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      disabled={savingId === p.id}
                      onClick={() => void handleUpdate(p)}
                      className="h-8 px-3 bg-obsidian hover:bg-signal text-white font-mono text-[11px] uppercase tracking-wider font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 transition-colors"
                    >
                      {savingId === p.id && <Loader2 className="w-3 h-3 animate-spin" />}
                      Save
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Stock Adjustment History */}
      <div className="bg-surface border border-rule">
        <div className="px-5 py-3.5 border-b border-rule">
          <h2 className="font-display text-sm font-bold text-ink">Stock Adjustment History</h2>
        </div>
        {logs.length === 0 ? (
          <p className="p-6 text-xs text-ink-muted">No manual stock adjustments recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-stone font-mono text-[10px] uppercase tracking-wider text-ink-muted border-b border-rule">
                <tr>
                  <th className="px-4 py-2.5 text-left font-semibold">Date</th>
                  <th className="px-4 py-2.5 text-left font-semibold">SKU / Product</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Change</th>
                  <th className="px-4 py-2.5 text-left font-semibold">Reason</th>
                  <th className="px-4 py-2.5 text-left font-semibold">By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-2.5 text-ink-subtle whitespace-nowrap">{formatDateTime(log.createdAt)}</td>
                    <td className="px-4 py-2.5">
                      <span className="font-semibold text-ink">{log.productName}</span>{' '}
                      <span className="font-mono text-ink-subtle">({log.sku})</span>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                      {log.previousStock} → <strong>{log.newStock}</strong>{' '}
                      <span className={log.delta >= 0 ? 'text-emerald-700' : 'text-signal'}>
                        ({log.delta >= 0 ? `+${log.delta}` : log.delta})
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-ink-muted">{log.reason}</td>
                    <td className="px-4 py-2.5 text-ink-subtle font-mono">{log.updatedBy}</td>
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
