import { useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useRouter } from '../components/RouterContext.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { useSeo } from '../lib/seo.ts';
import type { Brand, Category, Product, ProductCondition, StoreSettings } from '../types/index.ts';

interface ShopPageProps {
  categories: Category[];
  brands: Brand[];
  products: Product[];
  settings: StoreSettings;
  categorySlug?: string;
}

const PAGE_SIZE = 12;

export function ShopPage({
  categories,
  brands,
  products,
  settings,
  categorySlug,
}: ShopPageProps) {
  const { search, navigate } = useRouter();
  const params = useMemo(() => new URLSearchParams(search), [search]);

  const [queryText, setQueryText] = useState(params.get('q') || '');
  const [selectedBrand, setSelectedBrand] = useState(params.get('brand') || '');
  const [selectedCondition, setSelectedCondition] = useState<'' | ProductCondition>('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState(250000);
  const [specKeyword, setSpecKeyword] = useState('');
  const [sortBy, setSortBy] = useState(params.get('sort') || 'popular');
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setQueryText(params.get('q') || '');
    setSelectedBrand(params.get('brand') || '');
    setSortBy(params.get('sort') || 'popular');
    setPage(1);
  }, [params, categorySlug]);

  const activeCategory = categories.find((c) => c.slug === categorySlug);

  useSeo({
    title: activeCategory
      ? `${activeCategory.name} in Jaipur – ${settings.storeName}`
      : `Shop All Computers & Hardware – ${settings.storeName} Jaipur`,
    description: activeCategory
      ? `Buy genuine ${activeCategory.name.toLowerCase()} in Jaipur at ${settings.storeName}. ${activeCategory.description}`
      : 'Browse laptops, custom gaming PCs, graphics cards, processors, monitors, and IT hardware in Jaipur with GST billing.',
    canonicalPath: activeCategory ? `/category/${activeCategory.slug}` : '/shop',
  });

  const filteredProducts = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const specQ = specKeyword.trim().toLowerCase();

    const list = products.filter((p) => {
      if (!p.enabled) return false;
      if (categorySlug && p.categorySlug !== categorySlug) return false;
      if (selectedBrand && p.brandName.toLowerCase() !== selectedBrand.toLowerCase()) return false;
      if (selectedCondition && p.condition !== selectedCondition) return false;
      if (inStockOnly && p.stock <= 0) return false;
      if (p.price > maxPrice) return false;
      if (q) {
        const haystack = `${p.name} ${p.brandName} ${p.categoryName} ${p.shortSpecs} ${p.sku} ${p.description}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (specQ) {
        const specBlob = `${p.shortSpecs} ${Object.entries(p.specs)
          .map(([k, v]) => `${k} ${v}`)
          .join(' ')}`.toLowerCase();
        if (!specBlob.includes(specQ)) return false;
      }
      return true;
    });

    switch (sortBy) {
      case 'price_asc':
        return [...list].sort((a, b) => a.price - b.price);
      case 'price_desc':
        return [...list].sort((a, b) => b.price - a.price);
      case 'newest':
        return [...list].sort((a, b) => Number(b.newArrival) - Number(a.newArrival));
      default:
        return [...list].sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0));
    }
  }, [
    products,
    categorySlug,
    selectedBrand,
    selectedCondition,
    inStockOnly,
    maxPrice,
    queryText,
    specKeyword,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const paginated = filteredProducts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const clearFilters = () => {
    setQueryText('');
    setSelectedBrand('');
    setSelectedCondition('');
    setInStockOnly(false);
    setMaxPrice(250000);
    setSpecKeyword('');
    setPage(1);
    if (categorySlug) {
      navigate('/shop');
    }
  };

  const FiltersPanel = (
    <div className="space-y-6">
      <div>
        <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-subtle mb-3">
          Categories
        </h3>
        <div className="space-y-0.5 max-h-64 overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className={`w-full text-left px-2.5 py-2 text-xs transition-colors flex items-center justify-between ${
              !categorySlug
                ? 'bg-obsidian text-white font-semibold'
                : 'text-ink-muted hover:bg-stone hover:text-ink'
            }`}
          >
            <span>All Categories</span>
          </button>
          {categories
            .filter((c) => c.enabled)
            .map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setMobileFiltersOpen(false);
                  navigate(`/category/${cat.slug}`);
                }}
                className={`w-full text-left px-2.5 py-2 text-xs transition-colors flex items-center justify-between gap-2 ${
                  categorySlug === cat.slug
                    ? 'bg-obsidian text-white font-semibold'
                    : 'text-ink-muted hover:bg-stone hover:text-ink'
                }`}
              >
                <span className="truncate">{cat.name}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    categorySlug === cat.slug ? 'text-white/70' : 'text-ink-subtle'
                  }`}
                >
                  {products.filter((p) => p.enabled && p.categorySlug === cat.slug).length}
                </span>
              </button>
            ))}
        </div>
      </div>

      <div className="border-t border-rule pt-5">
        <label
          htmlFor="filter-brand"
          className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-subtle mb-2"
        >
          Brand
        </label>
        <select
          id="filter-brand"
          value={selectedBrand}
          onChange={(e) => {
            setSelectedBrand(e.target.value);
            setPage(1);
          }}
          className="w-full h-10 px-3 border border-rule bg-surface text-xs text-ink focus:outline-none focus:border-ink"
        >
          <option value="">All Brands</option>
          {brands
            .filter((b) => b.enabled)
            .map((brand) => (
              <option key={brand.id} value={brand.name}>
                {brand.name}
              </option>
            ))}
        </select>
      </div>

      <div className="border-t border-rule pt-5">
        <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-subtle mb-2.5">
          Condition
        </h3>
        <div className="grid grid-cols-3 gap-1 p-1 bg-canvas border border-rule">
          {([
            { label: 'All', val: '' },
            { label: 'New', val: 'New' },
            { label: 'Refurb', val: 'Refurbished' },
          ] as const).map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => {
                setSelectedCondition(opt.val);
                setPage(1);
              }}
              className={`py-1.5 text-[11px] font-semibold transition-colors ${
                selectedCondition === opt.val
                  ? 'bg-obsidian text-white'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="border-t border-rule pt-5">
        <div className="flex items-center justify-between mb-2">
          <label
            htmlFor="filter-price"
            className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-subtle"
          >
            Max Price
          </label>
          <span className="font-mono text-xs font-semibold text-signal tabular-nums">
            ₹{maxPrice.toLocaleString('en-IN')}
          </span>
        </div>
        <input
          id="filter-price"
          type="range"
          min={3000}
          max={250000}
          step={1000}
          value={maxPrice}
          onChange={(e) => {
            setMaxPrice(Number(e.target.value));
            setPage(1);
          }}
          className="w-full accent-[#c8371a]"
        />
        <div className="flex justify-between font-mono text-[11px] text-ink-subtle tabular-nums mt-1">
          <span>₹3k</span>
          <span>₹2.5L</span>
        </div>
      </div>

      <div className="border-t border-rule pt-5">
        <label
          htmlFor="filter-spec"
          className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-subtle mb-2"
        >
          Spec Keyword
        </label>
        <input
          id="filter-spec"
          type="text"
          value={specKeyword}
          onChange={(e) => {
            setSpecKeyword(e.target.value);
            setPage(1);
          }}
          placeholder="e.g. DDR5, RTX, IPS"
          className="w-full h-10 px-3 border border-rule bg-surface text-xs text-ink placeholder:text-ink-subtle focus:outline-none focus:border-ink"
        />
      </div>

      <div className="border-t border-rule pt-5">
        <label className="inline-flex items-center gap-2.5 text-xs font-medium text-ink cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => {
              setInStockOnly(e.target.checked);
              setPage(1);
            }}
            className="w-4 h-4 accent-[#c8371a]"
          />
          <span>In stock only</span>
        </label>
      </div>

      <button
        type="button"
        onClick={clearFilters}
        className="w-full h-9 border border-rule hover:border-ink text-xs font-semibold text-ink transition-colors"
      >
        Reset Filters
      </button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="font-mono text-[11px] text-ink-subtle mb-5 flex items-center gap-2">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
          className="hover:text-ink transition-colors"
        >
          Home
        </a>
        <span>/</span>
        <span className="text-ink">
          {activeCategory ? activeCategory.name : 'Catalog'}
        </span>
      </nav>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-7 border-b border-rule mb-9">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight">
            {activeCategory ? activeCategory.name : 'Hardware Catalog'}
          </h1>
          <p className="text-sm text-ink-muted mt-2 max-w-xl">
            {activeCategory
              ? activeCategory.description
              : 'Genuine laptops, custom gaming rigs, and computer components stocked in Jaipur.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={queryText}
              onChange={(e) => {
                setQueryText(e.target.value);
                setPage(1);
              }}
              placeholder="Search catalog..."
              className="h-10 w-52 pl-9 pr-3 border border-rule bg-surface text-xs text-ink placeholder:text-ink-subtle focus:outline-none focus:border-ink"
            />
          </div>

          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
            className="h-10 px-3 border border-rule bg-surface text-xs text-ink focus:outline-none focus:border-ink"
          >
            <option value="popular">Popular Products</option>
            <option value="newest">Newest Arrivals</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden h-10 px-4 border border-rule bg-surface text-xs font-semibold text-ink inline-flex items-center gap-2"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filters
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="hidden lg:block lg:col-span-3">
          <div className="bg-surface border border-rule p-5 sticky top-24">
            {FiltersPanel}
          </div>
        </aside>

        <div className="lg:col-span-9">
          <div className="flex items-center justify-between font-mono text-[11px] text-ink-subtle mb-5">
            <span className="tabular-nums">
              {paginated.length} of {filteredProducts.length} item(s)
            </span>
          </div>

          {paginated.length === 0 ? (
            <div className="bg-surface border border-rule p-14 text-center">
              <h2 className="font-display text-lg font-bold text-ink mb-2">
                No matching hardware found
              </h2>
              <p className="text-sm text-ink-muted mb-6">
                Adjust your brand, price range, or search keyword to see more items.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="h-10 px-6 bg-obsidian hover:bg-signal text-white text-xs font-semibold tracking-wide transition-colors"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {paginated.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="h-9 px-4 border border-rule bg-surface text-xs font-semibold text-ink hover:border-ink disabled:opacity-40 transition-colors"
              >
                Previous
              </button>
              <span className="px-2 font-mono text-xs text-ink-muted tabular-nums">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="h-9 px-4 border border-rule bg-surface text-xs font-semibold text-ink hover:border-ink disabled:opacity-40 transition-colors"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-obsidian/55"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative w-full max-w-xs bg-surface h-full overflow-y-auto p-6 border-r border-rule shadow-2xl">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-rule">
              <h2 className="font-display text-base font-bold text-ink">Filters</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-2 text-ink-muted hover:text-ink"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {FiltersPanel}
          </div>
        </div>
      )}
    </div>
  );
}
