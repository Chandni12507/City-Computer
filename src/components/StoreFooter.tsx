import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useRouter } from './RouterContext.tsx';
import { buildWhatsappUrl } from '../lib/format.ts';
import type { Category, StoreSettings } from '../types/index.ts';

interface FooterProps {
  settings: StoreSettings;
  categories: Category[];
}

export function StoreFooter({ settings, categories }: FooterProps) {
  const { navigate } = useRouter();
  const visibleCats = categories.filter((c) => c.enabled).slice(0, 6);

  return (
    <footer className="bg-obsidian text-[#d7d4cb] border-t border-obsidian-rule">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="font-display text-xl font-extrabold tracking-tight text-white inline-block mb-4 hover:text-signal transition-colors"
            >
              {settings.storeName}
            </a>
            <p className="text-sm text-[#9c998f] leading-relaxed max-w-sm mb-5">
              {settings.tagline}
            </p>
            {settings.gstNumber && (
              <p className="font-mono text-xs text-[#7b786f] tabular-nums">
                GSTIN {settings.gstNumber}
              </p>
            )}
          </div>

          <div className="lg:col-span-2">
            <h3 className="font-display text-xs font-bold text-white tracking-wider uppercase mb-4">
              Catalog
            </h3>
            <ul className="space-y-2.5 text-sm">
              {visibleCats.map((cat) => (
                <li key={cat.id}>
                  <a
                    href={`/category/${cat.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(`/category/${cat.slug}`);
                    }}
                    className="text-[#9c998f] hover:text-white transition-colors"
                  >
                    {cat.name}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href="/shop"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/shop');
                  }}
                  className="text-[#e3735b] hover:text-white font-medium transition-colors"
                >
                  All Hardware
                </a>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3 className="font-display text-xs font-bold text-white tracking-wider uppercase mb-4">
              Information
            </h3>
            <ul className="space-y-2.5 text-sm">
              {[
                { label: 'Custom PC Build Service', href: '/custom-pc' },
                { label: 'Shipping & Delivery', href: '/policies/shipping' },
                { label: 'Warranty Coverage', href: '/policies/warranty' },
                { label: 'Returns & Refunds', href: '/policies/returns' },
                { label: 'Privacy Policy', href: '/policies/privacy' },
                { label: 'Visit Showroom', href: '/contact' },
              ].map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(link.href);
                    }}
                    className="text-[#9c998f] hover:text-white transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3 className="font-display text-xs font-bold text-white tracking-wider uppercase mb-4">
              Jaipur Showroom
            </h3>
            <ul className="space-y-3 text-sm text-[#9c998f]">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#7b786f] mt-0.5 shrink-0" />
                <span>
                  {settings.address}, {settings.city}, {settings.state} - {settings.pinCode}
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#7b786f] shrink-0" />
                <a
                  href={`tel:${settings.storePhone.replace(/\s+/g, '')}`}
                  className="hover:text-white tabular-nums transition-colors"
                >
                  {settings.storePhone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#7b786f] shrink-0" />
                <a
                  href={`mailto:${settings.storeEmail}`}
                  className="hover:text-white transition-colors"
                >
                  {settings.storeEmail}
                </a>
              </li>
              <li className="pt-2">
                <a
                  href={buildWhatsappUrl(
                    settings.whatsappNumber,
                    'Hello City Computer Jaipur, I have a hardware inquiry.'
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 h-10 px-4 border border-obsidian-rule hover:border-signal hover:bg-signal text-white text-xs font-semibold tracking-wide transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp Desk
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 pt-6 border-t border-obsidian-rule flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#7b786f]">
          <p>
            © {new Date().getFullYear()} {settings.storeName}, Jaipur, Rajasthan.
          </p>
          <p>Mon – Sat · 10:30 AM – 8:30 PM IST</p>
        </div>
      </div>
    </footer>
  );
}
