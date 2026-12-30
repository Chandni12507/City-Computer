import { useState, type FormEvent } from 'react';
import { Pencil, Trash2, Plus } from 'lucide-react';
import {
  adminDeleteBrand,
  adminDeleteCategory,
  adminSaveBrand,
  adminSaveCategory,
} from '../../lib/storeApi.ts';
import { slugify } from '../../lib/format.ts';
import type { Brand, Category } from '../../types/index.ts';

interface AdminTaxonomyProps {
  categories: Category[];
  brands: Brand[];
  onRefresh: () => Promise<void>;
}

const ICON_OPTIONS = [
  'laptop', 'desktop', 'pc', 'wrench', 'cpu', 'gpu', 'board', 'ram',
  'storage', 'monitor', 'keyboard', 'cable', 'wifi', 'printer', 'recycle', 'package',
];

export function AdminTaxonomy({ categories, brands, onRefresh }: AdminTaxonomyProps) {
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catOrder, setCatOrder] = useState('1');
  const [catIcon, setCatIcon] = useState('laptop');
  const [catEnabled, setCatEnabled] = useState(true);

  const [editingBrand, setEditingBrand] = useState<Brand | null>(null);
  const [brandName, setBrandName] = useState('');
  const [brandDesc, setBrandDesc] = useState('');
  const [brandOrder, setBrandOrder] = useState('1');
  const [brandEnabled, setBrandEnabled] = useState(true);

  const resetCat = () => {
    setEditingCat(null);
    setCatName('');
    setCatDesc('');
    setCatOrder(String(categories.length + 1));
    setCatIcon('laptop');
    setCatEnabled(true);
  };

  const resetBrand = () => {
    setEditingBrand(null);
    setBrandName('');
    setBrandDesc('');
    setBrandOrder(String(brands.length + 1));
    setBrandEnabled(true);
  };

  const submitCat = async (e: FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    await adminSaveCategory(
      {
        name: catName.trim(),
        slug: editingCat ? editingCat.slug : slugify(catName),
        description: catDesc.trim(),
        iconKey: catIcon,
        sortOrder: Number(catOrder) || 0,
        enabled: catEnabled,
      },
      editingCat?.id
    );
    resetCat();
    await onRefresh();
  };

  const submitBrand = async (e: FormEvent) => {
    e.preventDefault();
    if (!brandName.trim()) return;
    await adminSaveBrand(
      {
        name: brandName.trim(),
        slug: editingBrand ? editingBrand.slug : slugify(brandName),
        description: brandDesc.trim(),
        sortOrder: Number(brandOrder) || 0,
        enabled: brandEnabled,
      },
      editingBrand?.id
    );
    resetBrand();
    await onRefresh();
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-rule pb-5">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-subtle mb-1">
          Taxonomy
        </p>
        <h1 className="font-display text-2xl font-bold text-ink tracking-tight">Categories &amp; Brands</h1>
        <p className="text-sm text-ink-muted mt-0.5">
          Add, edit, reorder, or hide product categories and hardware brands without code changes.
        </p>
      </div>

      {/* Categories Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={submitCat}
          className="lg:col-span-4 bg-surface border border-rule p-5 space-y-3.5"
        >
          <h2 className="font-display text-sm font-bold text-ink">
            {editingCat ? 'Edit Category' : 'Add Category'}
          </h2>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Name *</label>
            <input
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className="w-full h-9 px-3 border border-rule bg-canvas text-ink text-sm focus:outline-none focus:border-ink"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Description</label>
            <textarea
              rows={2}
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              className="w-full px-3 py-2 border border-rule bg-canvas text-ink text-xs focus:outline-none focus:border-ink"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Order</label>
              <input
                type="number"
                value={catOrder}
                onChange={(e) => setCatOrder(e.target.value)}
                className="w-full h-9 px-3 border border-rule bg-canvas text-ink font-mono text-xs focus:outline-none focus:border-ink"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Icon</label>
              <select
                value={catIcon}
                onChange={(e) => setCatIcon(e.target.value)}
                className="w-full h-9 px-2 border border-rule bg-canvas text-ink text-xs focus:outline-none focus:border-ink"
              >
                {ICON_OPTIONS.map((i) => <option key={i} value={i}>{i}</option>)}
              </select>
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-ink">
            <input type="checkbox" checked={catEnabled} onChange={(e) => setCatEnabled(e.target.checked)} className="accent-signal" />
            Enabled on Storefront
          </label>
          <div className="flex gap-2 pt-1">
            <button type="submit" className="flex-1 h-9 bg-signal hover:bg-signal-hover text-white font-mono text-[11px] uppercase tracking-wider font-semibold inline-flex items-center justify-center gap-1 transition-colors">
              <Plus className="w-3.5 h-3.5" />
              {editingCat ? 'Update' : 'Save Category'}
            </button>
            {editingCat && (
              <button type="button" onClick={resetCat} className="h-9 px-3 border border-rule text-ink text-xs font-semibold hover:bg-stone transition-colors">
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-8 bg-surface border border-rule">
          <div className="px-5 py-3 border-b border-rule bg-stone font-mono text-[10px] uppercase tracking-wider font-semibold text-ink-muted">
            Categories ({categories.length})
          </div>
          <div className="divide-y divide-rule max-h-96 overflow-y-auto">
            {categories.map((cat) => (
              <div key={cat.id} className="px-5 py-3 flex items-center justify-between gap-4 text-xs hover:bg-stone/40 transition-colors">
                <div className="min-w-0">
                  <p className="font-semibold text-ink">
                    <span className="font-mono text-ink-subtle mr-2">#{cat.sortOrder}</span>
                    {cat.name}
                    {!cat.enabled && <span className="text-ink-subtle ml-2">(Hidden)</span>}
                  </p>
                  <p className="text-ink-muted truncate mt-0.5">{cat.description}</p>
                </div>
                <div className="shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCat(cat);
                      setCatName(cat.name);
                      setCatDesc(cat.description);
                      setCatOrder(String(cat.sortOrder));
                      setCatIcon(cat.iconKey || 'package');
                      setCatEnabled(cat.enabled);
                    }}
                    className="p-1.5 text-ink-muted hover:text-signal hover:bg-signal-soft transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminDeleteCategory(cat.id);
                      await onRefresh();
                    }}
                    className="p-1.5 text-ink-subtle hover:text-signal hover:bg-signal-soft ml-1 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Brands Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={submitBrand}
          className="lg:col-span-4 bg-surface border border-rule p-5 space-y-3.5"
        >
          <h2 className="font-display text-sm font-bold text-ink">
            {editingBrand ? 'Edit Brand' : 'Add Brand'}
          </h2>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Brand Name *</label>
            <input
              required
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              className="w-full h-9 px-3 border border-rule bg-canvas text-ink text-sm focus:outline-none focus:border-ink"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Description</label>
            <input
              value={brandDesc}
              onChange={(e) => setBrandDesc(e.target.value)}
              className="w-full h-9 px-3 border border-rule bg-canvas text-ink text-xs focus:outline-none focus:border-ink"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Sort Order</label>
            <input
              type="number"
              value={brandOrder}
              onChange={(e) => setBrandOrder(e.target.value)}
              className="w-full h-9 px-3 border border-rule bg-canvas text-ink font-mono text-xs focus:outline-none focus:border-ink"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-ink">
            <input type="checkbox" checked={brandEnabled} onChange={(e) => setBrandEnabled(e.target.checked)} className="accent-signal" />
            Enabled on Storefront
          </label>
          <div className="flex gap-2 pt-1">
            <button type="submit" className="flex-1 h-9 bg-obsidian hover:bg-signal text-white font-mono text-[11px] uppercase tracking-wider font-semibold inline-flex items-center justify-center gap-1 transition-colors">
              <Plus className="w-3.5 h-3.5" />
              {editingBrand ? 'Update' : 'Save Brand'}
            </button>
            {editingBrand && (
              <button type="button" onClick={resetBrand} className="h-9 px-3 border border-rule text-ink text-xs font-semibold hover:bg-stone transition-colors">
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-8 bg-surface border border-rule">
          <div className="px-5 py-3 border-b border-rule bg-stone font-mono text-[10px] uppercase tracking-wider font-semibold text-ink-muted">
            Brands ({brands.length})
          </div>
          <div className="divide-y divide-rule max-h-80 overflow-y-auto">
            {brands.map((br) => (
              <div key={br.id} className="px-5 py-3 flex items-center justify-between gap-4 text-xs hover:bg-stone/40 transition-colors">
                <div>
                  <p className="font-semibold text-ink">
                    {br.name}
                    {!br.enabled && <span className="text-ink-subtle ml-2">(Hidden)</span>}
                  </p>
                  {br.description && <p className="text-ink-muted mt-0.5">{br.description}</p>}
                </div>
                <div className="shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBrand(br);
                      setBrandName(br.name);
                      setBrandDesc(br.description || '');
                      setBrandOrder(String(br.sortOrder));
                      setBrandEnabled(br.enabled);
                    }}
                    className="p-1.5 text-ink-muted hover:text-signal hover:bg-signal-soft transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminDeleteBrand(br.id);
                      await onRefresh();
                    }}
                    className="p-1.5 text-ink-subtle hover:text-signal hover:bg-signal-soft ml-1 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
