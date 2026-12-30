import type { ReactNode } from 'react';
import { useRouter } from './RouterContext.tsx';
import type { Brand } from '../types/index.ts';

interface AuthorizedBrandsMarqueeProps {
  brands: Brand[];
}

function BrandLogoMark({ slug, name }: { slug: string; name: string }) {
  const key = slug.toLowerCase();

  let mark: ReactNode;
  switch (key) {
    case 'asus':
      mark = (
        <svg viewBox="0 0 110 24" className="h-5 w-auto fill-current" aria-hidden="true">
          <path d="M2 20L10.5 4h5.6l-3.6 7H22v3.5H10.6L7.6 20H2zm24-16h16.5v3.4H31.5v2.9h9.8c2.6 0 4.2 1.6 4.2 4.1v1.4c0 2.6-1.7 4.2-4.4 4.2H26v-3.4h13.5c.6 0 1-.4 1-1v-.7c0-.6-.4-1-1-1H30c-2.5 0-4-1.5-4-4V4zm25 0h5.2v11.1c0 1 .5 1.5 1.5 1.5h7.6c1 0 1.5-.5 1.5-1.5V4h5.2v11.5c0 3-1.8 4.5-5.2 4.5H56.2c-3.4 0-5.2-1.5-5.2-4.5V4zm27 0h16.5v3.4H83.5v2.9h9.8c2.6 0 4.2 1.6 4.2 4.1v1.4c0 2.6-1.7 4.2-4.4 4.2H78v-3.4h13.5c.6 0 1-.4 1-1v-.7c0-.6-.4-1-1-1H82c-2.5 0-4-1.5-4-4V4z" />
        </svg>
      );
      break;
    case 'lenovo':
      mark = (
        <svg viewBox="0 0 28 24" className="h-5 w-5" aria-hidden="true">
          <rect x="1" y="2" width="26" height="20" className="fill-current opacity-12 stroke-current" strokeWidth="1.75" />
          <path d="M9 7v10h10" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="square" />
        </svg>
      );
      break;
    case 'dell':
      mark = (
        <svg viewBox="0 0 28 28" className="h-5 w-5" aria-hidden="true">
          <circle cx="14" cy="14" r="11.5" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M10 9h3.6c3 0 5 2 5 5s-2 5-5 5H10V9zm2.2 2v6h1.3c1.8 0 2.8-1.2 2.8-3s-1-3-2.8-3h-1.3z" className="fill-current" />
        </svg>
      );
      break;
    case 'hp':
      mark = (
        <svg viewBox="0 0 28 28" className="h-5 w-5" aria-hidden="true">
          <circle cx="14" cy="14" r="12" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M10.5 7l-2.6 14h2.4l1.1-6h2.2l-1.1 6h2.4l1.3-6.8c.2-1.1-.5-2-1.7-2h-2.5l.8-5.2h-2.3zm8.6 5.2l-1.6 8.8h2.4l.6-3.3h1.3c2.1 0 3.6-1.4 3.6-3.4 0-1.4-1-2.1-2.6-2.1h-3.7zm2.1 1.9h1.1c.6 0 1 .3 1 .9 0 .8-.6 1.3-1.5 1.3h-.9l.3-2.2z" className="fill-current" />
        </svg>
      );
      break;
    case 'msi':
      mark = (
        <svg viewBox="0 0 28 24" className="h-5 w-5 fill-current" aria-hidden="true">
          <path d="M2 19L7.5 5h4.2l1.8 6.4L15.3 5h4.2L25 19h-4.1l-3.1-8.5L15.1 19h-3.2l-2.7-8.5L6.1 19H2z" />
        </svg>
      );
      break;
    case 'amd':
      mark = (
        <svg viewBox="0 0 28 28" className="h-5 w-5 fill-current" aria-hidden="true">
          <path d="M5 4h19v19l-6.5-6.5v-6H11.5L5 4zm0 19l6-6v-5.5H5V23zm7.5 0h5.5l-5.5-5.5V23z" />
        </svg>
      );
      break;
    case 'intel':
      mark = (
        <svg viewBox="0 0 28 28" className="h-5 w-5" aria-hidden="true">
          <rect x="4" y="4" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.9" />
          <rect x="9" y="9" width="10" height="10" className="fill-current opacity-20" />
          <rect x="12" y="12" width="4" height="4" className="fill-current" />
        </svg>
      );
      break;
    case 'nvidia':
      mark = (
        <svg viewBox="0 0 28 24" className="h-5 w-6" aria-hidden="true">
          <path d="M2 12c3.2-5 7.4-7.5 12-7.5s8.8 2.5 12 7.5c-3.2 5-7.4 7.5-12 7.5S5.2 17 2 12z" fill="none" stroke="currentColor" strokeWidth="1.9" />
          <circle cx="14" cy="12" r="3.4" className="fill-current" />
        </svg>
      );
      break;
    case 'samsung':
      mark = (
        <svg viewBox="0 0 32 22" className="h-4.5 w-6" aria-hidden="true">
          <ellipse cx="16" cy="11" rx="14" ry="8" transform="rotate(-10 16 11)" fill="none" stroke="currentColor" strokeWidth="1.9" />
          <rect x="11" y="9.5" width="10" height="3" className="fill-current" />
        </svg>
      );
      break;
    case 'corsair':
      mark = (
        <svg viewBox="0 0 26 26" className="h-5 w-5 fill-current" aria-hidden="true">
          <path d="M12.5 3C16.5 5 19.5 9.2 19.5 14c0 2.7-.8 5.2-2.2 7.2 3.2-.6 5.7-2.6 6.7-5.2-1.8 4.2-6 7-11 7-3.4 0-6.5-1.3-8.8-3.4 3.4.3 6.2-1.5 6.8-4.6C6.4 13.8 5 10.6 5.5 7c1.8 1.5 3.8 2 5.7 1.3C10.5 6 11.2 4.1 12.5 3z" />
        </svg>
      );
      break;
    case 'lg':
      mark = (
        <svg viewBox="0 0 28 28" className="h-5 w-5" aria-hidden="true">
          <circle cx="14" cy="14" r="11" fill="none" stroke="currentColor" strokeWidth="1.9" />
          <path d="M14 7v8h5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="square" />
          <circle cx="10.5" cy="11" r="1.4" className="fill-current" />
        </svg>
      );
      break;
    case 'logitech':
      mark = (
        <svg viewBox="0 0 26 26" className="h-5 w-5" aria-hidden="true">
          <circle cx="13" cy="13" r="8" fill="none" stroke="currentColor" strokeWidth="2.4" />
          <path d="M13 13h8" stroke="currentColor" strokeWidth="2.4" />
          <circle cx="20.5" cy="5.5" r="2.2" className="fill-current" />
        </svg>
      );
      break;
    case 'tp-link':
      mark = (
        <svg viewBox="0 0 26 26" className="h-5 w-5" aria-hidden="true">
          <path d="M5 12a8 8 0 0116 0" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M8.5 12a4.5 4.5 0 019 0" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M13 12v9M9 21h8" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
        </svg>
      );
      break;
    default:
      mark = (
        <span className="w-5 h-5 border border-current flex items-center justify-center font-mono text-[10px] font-bold">
          {name.slice(0, 1).toUpperCase()}
        </span>
      );
      break;
  }

  // ASUS wordmark SVG already includes its full letterform mark cleanly
  if (key === 'asus') {
    return (
      <span className="inline-flex items-center gap-2.5 text-ink group-hover:text-signal transition-colors">
        {mark}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-2.5 text-ink group-hover:text-signal transition-colors">
      <span className="shrink-0 flex items-center justify-center opacity-85 group-hover:opacity-100">
        {mark}
      </span>
      <span className="font-display text-sm font-extrabold tracking-wide uppercase whitespace-nowrap">
        {name}
      </span>
    </span>
  );
}

export function AuthorizedBrandsMarquee({ brands }: AuthorizedBrandsMarqueeProps) {
  const { navigate } = useRouter();
  if (brands.length === 0) return null;

  // Duplicate list once so translateX(-50%) loops seamlessly
  const loopItems = [...brands, ...brands];

  return (
    <div className="mt-14 pt-8 border-t border-rule">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
        <div>
          <p className="font-mono text-[11px] text-ink-subtle uppercase tracking-[0.14em] mb-1">
            Official Retail Partners
          </p>
          <h3 className="font-display text-lg font-bold text-ink tracking-tight">
            Authorized Brands
          </h3>
        </div>
        <p className="font-mono text-[11px] text-ink-subtle">
          Hover to pause · Click any brand to filter
        </p>
      </div>

      <div className="brand-marquee-shell relative overflow-hidden border-y border-rule bg-surface">
        {/* Soft left/right edge fade matching surface */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-12 sm:w-20 bg-gradient-to-r from-surface to-transparent z-10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-12 sm:w-20 bg-gradient-to-l from-surface to-transparent z-10"
        />

        <div className="brand-marquee-track py-5">
          {loopItems.map((brand, idx) => (
            <button
              key={`${brand.id}-${idx}`}
              type="button"
              onClick={() => navigate(`/shop?brand=${encodeURIComponent(brand.name)}`)}
              aria-label={`Browse ${brand.name} products`}
              className="group px-8 sm:px-10 py-1.5 border-r border-rule/70 inline-flex items-center justify-center shrink-0 transition-colors hover:bg-canvas/70"
            >
              <BrandLogoMark slug={brand.slug} name={brand.name} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
