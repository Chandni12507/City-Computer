import { useState, type FormEvent } from 'react';
import { Plus, Pencil, Trash2, X, Loader2, Upload } from 'lucide-react';
import { ProductVisual } from '../ProductVisual.tsx';
import { formatInr, slugify } from '../../lib/format.ts';
import { adminDeleteProduct, adminSaveProduct } from '../../lib/storeApi.ts';
import type { Brand, Category, Product, ProductCondition } from '../../types/index.ts';

interface AdminProductsProps {
  products: Product[];
  categories: Category[];
  brands: Brand[];
  onRefresh: () => Promise<void>;
}

interface SpecRow {
  key: string;
  value: string;
}

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined;
const CLOUD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined;

export function AdminProducts({ products, categories, brands, onRefresh }: AdminProductsProps) {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [brandId, setBrandId] = useState('');
  const [price, setPrice] = useState('0');
  const [originalPrice, setOriginalPrice] = useState('0');
  const [stock, setStock] = useState('1');
  const [condition, setCondition] = useState<ProductCondition>('New');
  const [warranty, setWarranty] = useState('1 Year Brand India Warranty');
  const [shortSpecs, setShortSpecs] = useState('');
  const [description, setDescription] = useState('');
  const [imagesText, setImagesText] = useState('');
  const [visualKey, setVisualKey] = useState('laptop');
  const [specRows, setSpecRows] = useState<SpecRow[]>([{ key: '', value: '' }]);
  const [featured, setFeatured] = useState(false);
  const [bestSeller, setBestSeller] = useState(false);
  const [newArrival, setNewArrival] = useState(true);
  const [enabled, setEnabled] = useState(true);
  const [allowBackorder, setAllowBackorder] = useState(false);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setSku('');
    setCategoryId(categories[0]?.id || '');
    setBrandId(brands[0]?.id || '');
    setPrice('');
    setOriginalPrice('');
    setStock('5');
    setCondition('New');
    setWarranty('1 Year Brand India Warranty');
    setShortSpecs('');
    setDescription('');
    setImagesText('');
    setVisualKey(categories[0]?.iconKey || 'hardware');
    setSpecRows([{ key: 'Processor', value: '' }, { key: 'Memory', value: '' }]);
    setFeatured(false);
    setBestSeller(false);
    setNewArrival(true);
    setEnabled(true);
    setAllowBackorder(false);
    setMessage(null);
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setName(p.name);
    setSku(p.sku);
    setCategoryId(p.categoryId);
    setBrandId(p.brandId);
    setPrice(String(p.price));
    setOriginalPrice(String(p.originalPrice));
    setStock(String(p.stock));
    setCondition(p.condition);
    setWarranty(p.warranty);
    setShortSpecs(p.shortSpecs);
    setDescription(p.description);
    setImagesText(p.images.join('\n'));
    setVisualKey(p.visualKey || 'hardware');
    const entries = Object.entries(p.specs || {}).map(([key, value]) => ({ key, value }));
    setSpecRows(entries.length > 0 ? entries : [{ key: '', value: '' }]);
    setFeatured(p.featured);
    setBestSeller(p.bestSeller);
    setNewArrival(p.newArrival);
    setEnabled(p.enabled);
    setAllowBackorder(p.allowBackorder);
    setMessage(null);
    setModalOpen(true);
  };

  const handleCloudinaryUpload = async (file: File) => {
    if (!CLOUD_NAME || !CLOUD_PRESET) {
      setMessage('Cloudinary is not configured. Paste an HTTPS image URL below or configure VITE_CLOUDINARY_* variables.');
      return;
    }
    setUploading(true);
    setMessage(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', CLOUD_PRESET);
      const resp = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(CLOUD_NAME)}/image/upload`,
        { method: 'POST', body: formData }
      );
      if (!resp.ok) throw new Error('Upload failed');
      const data = (await resp.json()) as { secure_url?: string };
      if (data.secure_url) {
        setImagesText((prev) => [prev.trim(), data.secure_url].filter(Boolean).join('\n'));
      }
    } catch {
      setMessage('Image upload failed. Verify Cloudinary unsigned preset.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const cat = categories.find((c) => c.id === categoryId) || categories[0];
    const br = brands.find((b) => b.id === brandId) || brands[0];
    if (!cat || !br) {
      setMessage('Please create at least one category and brand first.');
      return;
    }

    const numPrice = Number(price);
    const numMrp = Number(originalPrice) || numPrice;
    if (name.trim().length < 3 || sku.trim().length < 2 || Number.isNaN(numPrice) || numPrice < 0) {
      setMessage('Enter a valid product name, SKU, and non-negative price.');
      return;
    }

    const specs: Record<string, string> = {};
    for (const row of specRows) {
      if (row.key.trim() && row.value.trim()) {
        specs[row.key.trim().slice(0, 50)] = row.value.trim().slice(0, 180);
      }
    }

    const images = imagesText
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => /^https?:\/\//.test(line) || line.startsWith('/src/assets/images/'))
      .slice(0, 8);

    setSaving(true);
    setMessage(null);
    try {
      await adminSaveProduct(
        {
          name: name.trim(),
          slug: editing ? editing.slug : `${slugify(name)}-${slugify(sku)}`,
          sku: sku.trim().toUpperCase(),
          categoryId: cat.id,
          categoryName: cat.name,
          categorySlug: cat.slug,
          brandId: br.id,
          brandName: br.name,
          price: numPrice,
          originalPrice: numMrp,
          stock: Math.max(0, Math.trunc(Number(stock) || 0)),
          soldCount: editing?.soldCount || 0,
          condition,
          warranty: warranty.trim(),
          shortSpecs: shortSpecs.trim(),
          description: description.trim(),
          images,
          specs,
          visualKey,
          featured,
          bestSeller,
          newArrival,
          enabled,
          allowBackorder,
        },
        editing?.id
      );
      await onRefresh();
      setModalOpen(false);
    } catch {
      setMessage('Failed to save product. Verify all fields and permissions.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: Product) => {
    await adminDeleteProduct(p.id);
    await onRefresh();
  };

  const filtered = products.filter((p) =>
    `${p.name} ${p.sku} ${p.brandName} ${p.categoryName}`
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );

  const previewUrls = imagesText
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-rule pb-5">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-subtle mb-1">
            Catalog
          </p>
          <h1 className="font-display text-2xl font-bold text-ink tracking-tight">Product Management</h1>
          <p className="text-sm text-ink-muted mt-0.5 tabular-nums">{products.length} product(s) in catalog</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="h-10 px-4 bg-signal hover:bg-signal-hover text-white font-mono text-[11px] uppercase tracking-wider font-semibold inline-flex items-center gap-2 self-start transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Product
        </button>
      </div>

      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search products by name, SKU, brand, or category..."
        className="w-full max-w-md h-10 px-3.5 border border-rule bg-surface text-ink text-sm focus:outline-none focus:border-ink"
      />

      <div className="bg-surface border border-rule">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-stone font-mono text-[10px] uppercase tracking-wider text-ink-muted border-b border-rule">
              <tr>
                <th className="px-4 py-3 text-left font-semibold">Product</th>
                <th className="px-4 py-3 text-left font-semibold">Category</th>
                <th className="px-4 py-3 text-right font-semibold">Price</th>
                <th className="px-4 py-3 text-right font-semibold">Stock</th>
                <th className="px-4 py-3 text-left font-semibold">Visibility</th>
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-stone/40 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <ProductVisual
                        src={p.images[0]}
                        alt={p.name}
                        visualKey={p.visualKey}
                        className="w-12 h-9 border border-rule shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-ink text-xs truncate max-w-[260px]">
                          {p.name}
                        </p>
                        <p className="font-mono text-[11px] text-ink-subtle">
                          {p.sku} · {p.brandName}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-muted">{p.categoryName}</td>
                  <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-ink tabular-nums">
                    {formatInr(p.price)}
                  </td>
                  <td className={`px-4 py-3 text-right font-mono text-xs font-bold tabular-nums ${p.stock === 0 ? 'text-signal' : p.stock <= 4 ? 'text-amber-700' : 'text-ink'}`}>
                    {p.stock}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <span className={p.enabled ? 'text-emerald-700 font-medium' : 'text-ink-subtle'}>
                      {p.enabled ? 'Visible' : 'Hidden'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      aria-label={`Edit ${p.name}`}
                      className="p-1.5 text-ink-muted hover:text-signal hover:bg-signal-soft transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(p)}
                      aria-label={`Delete ${p.name}`}
                      className="p-1.5 text-ink-subtle hover:text-signal hover:bg-signal-soft ml-1 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-obsidian/60" onClick={() => setModalOpen(false)} />
          <form
            onSubmit={handleSave}
            className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-surface border border-rule p-6 sm:p-7 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-rule pb-4">
              <h2 className="font-display text-xl font-bold text-ink">
                {editing ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 text-ink-muted hover:text-ink hover:bg-stone transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {message && (
              <div className="p-3 bg-signal-soft border border-signal/30 text-xs text-signal">
                {message}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="sm:col-span-2">
                <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Product Name *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-10 px-3 border border-rule bg-canvas text-ink focus:outline-none focus:border-ink"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">SKU *</label>
                <input
                  required
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="CC-LAP-001"
                  className="w-full h-10 px-3 border border-rule bg-canvas text-ink font-mono focus:outline-none focus:border-ink"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Condition</label>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value as ProductCondition)}
                  className="w-full h-10 px-3 border border-rule bg-canvas text-ink focus:outline-none focus:border-ink"
                >
                  <option value="New">New</option>
                  <option value="Refurbished">Refurbished</option>
                </select>
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Category *</label>
                <select
                  value={categoryId}
                  onChange={(e) => {
                    setCategoryId(e.target.value);
                    const c = categories.find((cat) => cat.id === e.target.value);
                    if (c?.iconKey) setVisualKey(c.iconKey);
                  }}
                  className="w-full h-10 px-3 border border-rule bg-canvas text-ink focus:outline-none focus:border-ink"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Brand *</label>
                <select
                  value={brandId}
                  onChange={(e) => setBrandId(e.target.value)}
                  className="w-full h-10 px-3 border border-rule bg-canvas text-ink focus:outline-none focus:border-ink"
                >
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Selling Price (₹) *</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full h-10 px-3 border border-rule bg-canvas text-ink font-mono focus:outline-none focus:border-ink"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Original MRP (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(e.target.value)}
                  className="w-full h-10 px-3 border border-rule bg-canvas text-ink font-mono focus:outline-none focus:border-ink"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Stock Quantity *</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="w-full h-10 px-3 border border-rule bg-canvas text-ink font-mono focus:outline-none focus:border-ink"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Warranty</label>
                <input
                  value={warranty}
                  onChange={(e) => setWarranty(e.target.value)}
                  className="w-full h-10 px-3 border border-rule bg-canvas text-ink focus:outline-none focus:border-ink"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Short Specification Line</label>
                <input
                  value={shortSpecs}
                  onChange={(e) => setShortSpecs(e.target.value)}
                  placeholder="Core i7 · 16GB DDR5 · 512GB NVMe · 14&quot; IPS"
                  className="w-full h-10 px-3 border border-rule bg-canvas text-ink focus:outline-none focus:border-ink"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Detailed Description</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-rule bg-canvas text-ink focus:outline-none focus:border-ink"
                />
              </div>

              {/* Images */}
              <div className="sm:col-span-2 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                    Product Image URLs (one per line)
                  </label>
                  <label className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider font-semibold text-signal cursor-pointer hover:underline">
                    <Upload className="w-3.5 h-3.5" />
                    {uploading ? 'Uploading...' : 'Upload Image'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleCloudinaryUpload(f);
                      }}
                    />
                  </label>
                </div>
                <textarea
                  rows={2}
                  value={imagesText}
                  onChange={(e) => setImagesText(e.target.value)}
                  placeholder="https://res.cloudinary.com/..."
                  className="w-full px-3 py-2 border border-rule bg-canvas text-ink font-mono text-xs focus:outline-none focus:border-ink"
                />
                {previewUrls.length > 0 && (
                  <div className="flex gap-2 flex-wrap">
                    {previewUrls.slice(0, 4).map((url, idx) => (
                      <ProductVisual
                        key={`${url}-${idx}`}
                        src={url}
                        alt={`Preview ${idx + 1}`}
                        className="w-16 h-12 border border-rule"
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Dynamic Technical Specifications */}
              <div className="sm:col-span-2 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                    Technical Specifications
                  </label>
                  <button
                    type="button"
                    onClick={() => setSpecRows((prev) => [...prev, { key: '', value: '' }])}
                    className="font-mono text-[11px] uppercase tracking-wider font-semibold text-signal hover:underline"
                  >
                    + Add Row
                  </button>
                </div>
                <div className="space-y-2">
                  {specRows.map((row, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2">
                      <input
                        placeholder="Attribute (e.g. VRAM)"
                        value={row.key}
                        onChange={(e) => {
                          const next = [...specRows];
                          next[idx] = { ...row, key: e.target.value };
                          setSpecRows(next);
                        }}
                        className="col-span-5 h-9 px-2.5 border border-rule bg-canvas text-ink text-xs focus:outline-none focus:border-ink"
                      />
                      <input
                        placeholder="Value (e.g. 12GB GDDR6X)"
                        value={row.value}
                        onChange={(e) => {
                          const next = [...specRows];
                          next[idx] = { ...row, value: e.target.value };
                          setSpecRows(next);
                        }}
                        className="col-span-6 h-9 px-2.5 border border-rule bg-canvas text-ink text-xs focus:outline-none focus:border-ink"
                      />
                      <button
                        type="button"
                        onClick={() => setSpecRows((prev) => prev.filter((_, i) => i !== idx))}
                        className="col-span-1 text-ink-subtle hover:text-signal flex items-center justify-center transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Merchandising toggles */}
              <div className="sm:col-span-2 flex flex-wrap gap-5 pt-2 text-xs text-ink">
                <label className="inline-flex items-center gap-2"><input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="accent-signal" /> Visible on Store</label>
                <label className="inline-flex items-center gap-2"><input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="accent-signal" /> Featured</label>
                <label className="inline-flex items-center gap-2"><input type="checkbox" checked={bestSeller} onChange={(e) => setBestSeller(e.target.checked)} className="accent-signal" /> Best Seller</label>
                <label className="inline-flex items-center gap-2"><input type="checkbox" checked={newArrival} onChange={(e) => setNewArrival(e.target.checked)} className="accent-signal" /> New Arrival</label>
                <label className="inline-flex items-center gap-2"><input type="checkbox" checked={allowBackorder} onChange={(e) => setAllowBackorder(e.target.checked)} className="accent-signal" /> Allow Backorder</label>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-rule">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-10 px-4 border border-rule font-mono text-[11px] uppercase tracking-wider font-semibold text-ink hover:bg-stone transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-10 px-6 bg-signal hover:bg-signal-hover text-white font-mono text-[11px] uppercase tracking-wider font-semibold inline-flex items-center gap-2 disabled:opacity-60 transition-colors"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                {editing ? 'Update Product' : 'Create Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
