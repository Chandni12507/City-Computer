import { useState, type FormEvent } from 'react';
import { Menu, Search, ShoppingBag, X } from 'lucide-react';
import { useRouter } from './RouterContext.tsx';
import { useCart } from './CartContext.tsx';
import type { StoreSettings } from '../types/index.ts';

interface HeaderProps {
  settings: StoreSettings;
}

const NAV_LINKS = [
  { label: 'Catalog', href: '/shop' },
  { label: 'Laptops', href: '/category/laptops' },
  { label: 'Custom PCs', href: '/custom-pc' },
  { label: 'Components', href: '/category/graphics-cards' },
  { label: 'Showroom', href: '/contact' },
];

export function StoreHeader({ settings }: HeaderProps) {
  const { pathname, navigate } = useRouter();
  const { totalCount, openDrawer } = useCart();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    if (trimmed) {
      navigate(`/shop?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/shop');
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-canvas/95 backdrop-blur-md border-b border-rule">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line typographic wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            navigate('/');
          }}
          className="font-display text-lg font-extrabold tracking-tight text-ink whitespace-nowrap shrink-0 hover:text-signal transition-colors"
        >
          {settings.storeName}
        </a>

        {/* Zone 2: Clean single-line text navigation */}
        <nav
          className="hidden md:flex items-center gap-7 text-[13px] font-semibold text-ink-muted"
          aria-label="Primary"
        >
          {NAV_LINKS.map((link) => {
            const active =
              pathname === link.href ||
              (link.href !== '/' && pathname.startsWith(link.href));
            return (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(link.href);
                }}
                className={`whitespace-nowrap shrink-0 py-1.5 border-b transition-colors ${
                  active
                    ? 'text-ink border-signal'
                    : 'border-transparent hover:text-ink hover:border-ink/40'
                }`}
              >
                {link.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Minimal search toggle + single primary cart CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label="Search hardware"
            className="w-10 h-10 text-ink-muted hover:text-ink flex items-center justify-center transition-colors shrink-0"
          >
            {searchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={openDrawer}
            className="inline-flex items-center gap-2 h-10 px-4 bg-obsidian hover:bg-signal text-white text-xs font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
            <span>Cart</span>
            <span className="font-mono text-[11px] tabular-nums opacity-90">
              {totalCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="md:hidden w-10 h-10 text-ink flex items-center justify-center shrink-0"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-rule bg-surface">
          <form
            onSubmit={handleSearchSubmit}
            className="max-w-3xl mx-auto px-4 sm:px-6 py-3.5 flex items-center gap-3"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search laptops, RTX cards, Ryzen CPUs, monitors..."
                className="w-full h-10 pl-10 pr-4 bg-canvas border border-rule text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:border-ink"
              />
            </div>
            <button
              type="submit"
              className="h-10 px-5 bg-signal hover:bg-signal-hover text-white text-xs font-semibold tracking-wide whitespace-nowrap shrink-0 transition-colors"
            >
              Search
            </button>
          </form>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <nav
          className="md:hidden border-t border-rule bg-surface px-4 py-4 divide-y divide-rule/70"
          aria-label="Mobile"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => {
                e.preventDefault();
                setMobileMenuOpen(false);
                navigate(link.href);
              }}
              className="block py-3 text-sm font-semibold text-ink hover:text-signal transition-colors"
            >
              {link.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
