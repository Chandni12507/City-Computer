import { useState } from 'react';
import { ArrowRight, ArrowUpRight, MapPin, MessageCircle } from 'lucide-react';
import { useRouter } from '../components/RouterContext.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { CategoryIcon } from '../components/CategoryIcon.tsx';
import { AuthorizedBrandsMarquee } from '../components/AuthorizedBrandsMarquee.tsx';
import { HERO_IMAGE, IMG_GAMING_PC } from '../lib/seedData.ts';
import { buildWhatsappUrl, formatInr } from '../lib/format.ts';
import { buildStoreJsonLd, useSeo } from '../lib/seo.ts';
import type { Brand, Category, Product, StoreSettings } from '../types/index.ts';

interface HomePageProps {
  categories: Category[];
  brands: Brand[];
  products: Product[];
  settings: StoreSettings;
}

type CollectionTab = 'featured' | 'best_sellers' | 'new_arrivals' | 'all';

const COLLECTION_TABS: { id: CollectionTab; label: string }[] = [
  { id: 'featured', label: 'Featured' },
  { id: 'best_sellers', label: 'Best Sellers' },
  { id: 'new_arrivals', label: 'New Arrivals' },
  { id: 'all', label: 'All Hardware' },
];

export function HomePage({ categories, brands, products, settings }: HomePageProps) {
  const { navigate } = useRouter();
  const [activeCollection, setActiveCollection] = useState<CollectionTab>('featured');

  useSeo({
    title: `${settings.storeName} – Laptops, Gaming PCs & Hardware in Jaipur`,
    description:
      'Shop genuine laptops, custom gaming PCs, GPUs, monitors & accessories in Jaipur at City Computer. GST billing, warranty & fast local delivery.',
    canonicalPath: '/',
    jsonLd: buildStoreJsonLd(settings),
  });

  const activeProducts = products.filter((p) => p.enabled);

  const displayedProducts = (() => {
    switch (activeCollection) {
      case 'best_sellers':
        return activeProducts.filter((p) => p.bestSeller).slice(0, 6);
      case 'new_arrivals':
        return activeProducts.filter((p) => p.newArrival).slice(0, 6);
      case 'all':
        return activeProducts.slice(0, 6);
      default: {
        const list = activeProducts.filter((p) => p.featured);
        return (list.length > 0 ? list : activeProducts).slice(0, 6);
      }
    }
  })();

  const customRigs = activeProducts
    .filter((p) => p.categorySlug === 'gaming-pcs' || p.categorySlug === 'custom-pc-builds')
    .slice(0, 3);

  const visibleCategories = categories.filter((c) => c.enabled).slice(0, 12);
  const visibleBrands = brands.filter((b) => b.enabled);

  return (
    <div className="bg-canvas text-ink">
      {/* 1. Split Architectural Flagship Hero */}
      <section className="bg-obsidian text-white border-b border-obsidian-rule">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 px-6 sm:px-10 lg:px-12 py-14 sm:py-16 lg:py-20 flex flex-col justify-between gap-12">
            <div>
              <p className="font-mono text-xs text-[#e3735b] tracking-wide mb-5">
                {settings.heroPromoLabel || 'Jaipur Store · Est. 2012'}
              </p>
              <h1 className="font-display text-4xl sm:text-5xl xl:text-[3.6rem] font-extrabold text-white leading-[1.04] tracking-tight text-balance mb-6">
                {settings.heroTitle}
              </h1>
              <p className="text-[15px] sm:text-base text-[#b8b4aa] leading-relaxed max-w-lg mb-9">
                {settings.heroSubtitle}
              </p>
              <div className="flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => navigate('/shop')}
                  className="h-12 px-7 bg-signal hover:bg-signal-hover text-white text-xs font-semibold tracking-wide inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Hardware
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href={buildWhatsappUrl(
                    settings.whatsappNumber,
                    'Hi City Computer Jaipur, I want a custom PC build / laptop quote.'
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-12 px-6 border border-[#3d3a35] hover:border-white text-white text-xs font-semibold tracking-wide inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <MessageCircle className="w-4 h-4 text-[#e3735b]" />
                  WhatsApp Quote
                </a>
              </div>
            </div>

            <div className="pt-6 border-t border-obsidian-rule flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#9c998f]">
              {[
                { label: 'Laptops', slug: 'laptops' },
                { label: 'Gaming PCs', slug: 'gaming-pcs' },
                { label: 'Graphics Cards', slug: 'graphics-cards' },
                { label: 'Monitors', slug: 'monitors' },
                { label: 'Refurbished', slug: 'refurbished-products' },
              ].map((item) => (
                <button
                  key={item.slug}
                  type="button"
                  onClick={() => navigate(`/category/${item.slug}`)}
                  className="hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[320px] sm:min-h-[420px] lg:min-h-0 overflow-hidden bg-[#161513]">
            <img
              src={HERO_IMAGE}
              alt="City Computer Jaipur matte black custom workstation PC and aluminum laptop"
              loading="eager"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center lg:h-full"
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-obsidian/80 to-transparent"
            />
            <div className="absolute bottom-5 left-6 right-6 flex items-end justify-between gap-4 text-xs">
              <div>
                <p className="font-mono text-[11px] text-[#d7d4cb] uppercase tracking-wider">
                  Custom Builds from
                </p>
                <p className="font-mono text-lg font-semibold text-white tabular-nums mt-0.5">
                  {formatInr(54990)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/custom-pc')}
                className="inline-flex items-center gap-1.5 text-white hover:text-[#e3735b] font-semibold transition-colors whitespace-nowrap"
              >
                Build a Custom PC
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Hairline-Ruled 4-Column Store Commitments */}
      <section className="bg-surface border-b border-rule">
        <div className="max-w-7xl mx-auto grid grid-cols-2 lg:grid-cols-4">
          {[
            {
              index: '01',
              title: '100% GST Billing',
              desc: 'Tax invoices ready for business input credit.',
            },
            {
              index: '02',
              title: 'Authorized Warranty',
              desc: 'Factory-sealed gear backed by India service centers.',
            },
            {
              index: '03',
              title: 'Same-Day Jaipur',
              desc: `Free shipping over ${formatInr(settings.freeShippingThreshold)}.`,
            },
            {
              index: '04',
              title: '4-Hour Stress Test',
              desc: 'Every custom tower benchmarked before handover.',
            },
          ].map((item, idx) => (
            <div
              key={item.index}
              className={`px-5 sm:px-7 py-6 ${idx % 2 === 1 ? 'border-l border-rule' : ''} ${idx >= 2 ? 'border-t border-rule lg:border-t-0 lg:border-l' : ''}`}
            >
              <p className="font-mono text-[11px] text-signal tabular-nums mb-1.5">
                {item.index}.
              </p>
              <p className="font-display text-sm font-bold text-ink">{item.title}</p>
              <p className="text-xs text-ink-muted mt-1 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Interactive Hardware Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-7 border-b border-rule mb-9">
          <div>
            <p className="font-mono text-xs text-ink-subtle mb-2">
              In Stock · Jaipur Inventory
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight text-balance">
              Curated Hardware
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-stone border border-rule">
            {COLLECTION_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveCollection(tab.id)}
                className={`h-9 px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeCollection === tab.id
                    ? 'bg-obsidian text-white'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {displayedProducts.map((prod) => (
            <ProductCard key={prod.id} product={prod} />
          ))}
        </div>

        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="h-11 px-7 border border-ink hover:bg-obsidian hover:text-white text-ink text-xs font-semibold tracking-wide inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            Browse Complete Catalog ({activeProducts.length} items)
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 3. Custom PC Atelier + Ruled Category Index */}
      <section className="bg-obsidian text-white border-y border-obsidian-rule">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 relative min-h-[320px] lg:min-h-[520px] bg-[#161513] overflow-hidden">
            <img
              src={IMG_GAMING_PC}
              alt="Custom-built workstation tower assembled at City Computer Jaipur"
              loading="lazy"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover lg:h-full"
            />
          </div>

          <div className="lg:col-span-6 px-6 sm:px-10 lg:px-14 py-14 lg:py-16 flex flex-col justify-center">
            <p className="font-mono text-xs text-[#e3735b] mb-3">
              Raisar Plaza Custom Lab
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white leading-[1.08] text-balance mb-5">
              Built for Gaming, 4K Editing &amp; Heavy Workloads
            </h2>
            <p className="text-sm text-[#b8b4aa] leading-relaxed mb-8 max-w-lg">
              Bring a part list or share your software and budget. Our builders handle clean cable routing, BIOS tuning, and sustained thermal load testing before pickup.
            </p>

            <div className="divide-y divide-obsidian-rule border-y border-obsidian-rule mb-9">
              {customRigs.map((rig) => (
                <button
                  key={rig.id}
                  type="button"
                  onClick={() => navigate(`/product/${rig.slug}`)}
                  className="w-full py-4 flex items-center justify-between gap-4 text-left group"
                >
                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold text-white group-hover:text-[#e3735b] transition-colors truncate">
                      {rig.name}
                    </p>
                    <p className="text-xs text-[#9c998f] truncate mt-0.5">
                      {rig.shortSpecs}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-sm font-semibold text-white tabular-nums">
                      {formatInr(rig.price)}
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-[#7b786f] group-hover:text-[#e3735b] transition-colors" />
                  </div>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/custom-pc')}
                className="h-11 px-6 bg-signal hover:bg-signal-hover text-white text-xs font-semibold tracking-wide transition-colors whitespace-nowrap"
              >
                Open Custom PC Builder
              </button>
              <button
                type="button"
                onClick={() => {
                  navigate('/custom-pc');
                  window.setTimeout(() => {
                    document.getElementById('consultation')?.scrollIntoView({ behavior: 'smooth' });
                  }, 60);
                }}
                className="h-11 px-6 border border-[#3d3a35] hover:border-white text-white text-xs font-semibold tracking-wide transition-colors whitespace-nowrap"
              >
                Book In-Store Build
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Architectural Category Index & Brand Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex items-end justify-between gap-4 pb-6 border-b border-rule mb-2">
          <div>
            <p className="font-mono text-xs text-ink-subtle mb-2">Directory</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              Shop by Category
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="text-xs font-semibold text-ink hover:text-signal inline-flex items-center gap-1 whitespace-nowrap transition-colors"
          >
            View All
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-b border-rule">
          {visibleCategories.map((cat) => {
            const count = activeProducts.filter((p) => p.categorySlug === cat.slug).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => navigate(`/category/${cat.slug}`)}
                className="group py-4 px-2 sm:px-4 border-b border-rule/80 last:border-b-0 flex items-center justify-between gap-4 text-left hover:bg-surface transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <CategoryIcon
                    iconKey={cat.iconKey}
                    className="w-4 h-4 text-ink-muted group-hover:text-signal transition-colors shrink-0"
                  />
                  <span className="font-display text-sm font-bold text-ink group-hover:text-signal transition-colors truncate">
                    {cat.name}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-xs text-ink-subtle tabular-nums">
                    {count}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-ink-subtle group-hover:text-signal transition-colors" />
                </div>
              </button>
            );
          })}
        </div>

        {/* Scrolling Authorized Brands Marquee with Logos */}
        <AuthorizedBrandsMarquee brands={visibleBrands} />
      </section>

      {/* 4. Local Jaipur Showroom & Consultation */}
      <section className="bg-stone border-t border-rule py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 font-mono text-xs text-signal mb-3">
              <MapPin className="w-3.5 h-3.5" />
              {settings.city}, {settings.state}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink text-balance mb-3">
              Need help specifying a laptop or workstation?
            </h2>
            <p className="text-sm text-ink-muted leading-relaxed">
              Visit us at {settings.address}, {settings.city} - {settings.pinCode} or reach our hardware desk on WhatsApp for live stock checks, institutional GST quotes, and custom builds.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <a
              href={buildWhatsappUrl(
                settings.whatsappNumber,
                'Hello City Computer Jaipur, I need assistance choosing a laptop or PC build.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="h-12 px-7 bg-obsidian hover:bg-signal text-white text-xs font-semibold tracking-wide inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              Chat on WhatsApp
            </a>
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className="h-12 px-6 border border-ink bg-transparent hover:bg-surface text-ink text-xs font-semibold tracking-wide transition-colors whitespace-nowrap"
            >
              Showroom Details
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
