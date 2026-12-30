import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { buildWhatsappUrl } from '../lib/format.ts';
import { useSeo } from '../lib/seo.ts';
import type { StoreSettings } from '../types/index.ts';

export function ContactPage({ settings }: { settings: StoreSettings }) {
  useSeo({
    title: `Contact ${settings.storeName} Jaipur – Store Address & WhatsApp`,
    description: `Visit ${settings.storeName} at ${settings.address}, Jaipur or reach our hardware team by phone and WhatsApp for custom PCs, laptops, and GST billing.`,
    canonicalPath: '/contact',
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="pb-7 border-b border-rule mb-10">
        <p className="font-mono text-xs text-signal mb-2">
          Jaipur Showroom
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink mb-3">
          Visit {settings.storeName}
        </h1>
        <p className="text-sm sm:text-base text-ink-muted max-w-2xl">
          Walk in for live laptop comparisons, custom PC consultations, SSD/RAM upgrades, or institutional GST bulk orders across Rajasthan.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-stretch">
        <div className="md:col-span-7 bg-surface border border-rule p-7 sm:p-9 space-y-6">
          <div className="flex items-start gap-3.5">
            <MapPin className="w-4 h-4 text-signal mt-1 shrink-0" />
            <div>
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">Address</h2>
              <p className="text-sm text-ink mt-1 leading-relaxed">
                {settings.address}
                <br />
                {settings.city}, {settings.state} - {settings.pinCode}
                <br />
                India
              </p>
            </div>
          </div>

          <div className="pt-5 border-t border-rule/80 flex items-start gap-3.5">
            <Phone className="w-4 h-4 text-signal mt-1 shrink-0" />
            <div>
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">Phone</h2>
              <a
                href={`tel:${settings.storePhone.replace(/\s+/g, '')}`}
                className="text-sm font-mono font-semibold text-ink hover:text-signal mt-1 inline-block tabular-nums transition-colors"
              >
                {settings.storePhone}
              </a>
            </div>
          </div>

          <div className="pt-5 border-t border-rule/80 flex items-start gap-3.5">
            <Mail className="w-4 h-4 text-signal mt-1 shrink-0" />
            <div>
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">Email</h2>
              <a
                href={`mailto:${settings.storeEmail}`}
                className="text-sm font-medium text-ink hover:text-signal mt-1 inline-block transition-colors"
              >
                {settings.storeEmail}
              </a>
            </div>
          </div>

          <div className="pt-5 border-t border-rule/80 flex items-start gap-3.5">
            <Clock className="w-4 h-4 text-signal mt-1 shrink-0" />
            <div>
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">Hours</h2>
              <p className="text-sm text-ink mt-1 leading-relaxed">
                Monday – Saturday: 10:30 AM – 8:30 PM IST
                <br />
                Sunday: Closed (WhatsApp inquiries answered)
              </p>
            </div>
          </div>
        </div>

        <div className="md:col-span-5 bg-obsidian text-white p-7 sm:p-9 flex flex-col justify-between">
          <div>
            <p className="font-mono text-xs text-[#e3735b] mb-3">Direct Support</p>
            <h2 className="font-display text-2xl font-bold mb-3">
              Instant WhatsApp Hardware Desk
            </h2>
            <p className="text-sm text-[#b8b4aa] leading-relaxed mb-6">
              Share your laptop requirement, gaming PC budget, or part list for a same-day Jaipur quotation with GST pricing and real stock confirmation.
            </p>
            {settings.gstNumber && (
              <p className="font-mono text-xs text-[#7b786f] tabular-nums">
                GSTIN {settings.gstNumber}
              </p>
            )}
          </div>
          <a
            href={buildWhatsappUrl(
              settings.whatsappNumber,
              'Hello City Computer Jaipur, I would like a product quote or store assistance.'
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-8 h-12 px-6 bg-signal hover:bg-signal-hover text-white text-xs font-semibold tracking-wide inline-flex items-center justify-center gap-2 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            Message on WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}

export function PolicyPage({ slug, settings }: { slug: string; settings: StoreSettings }) {
  const policyMap: Record<string, { title: string; content: string }> = {
    shipping: {
      title: 'Shipping & Delivery Policy',
      content: settings.shippingPolicy,
    },
    warranty: {
      title: 'Warranty Information',
      content: settings.warrantyPolicy,
    },
    returns: {
      title: 'Returns & Refunds Policy',
      content: settings.returnPolicy,
    },
    privacy: {
      title: 'Privacy Policy',
      content: settings.privacyPolicy,
    },
  };

  const entry = policyMap[slug] || policyMap.shipping;

  useSeo({
    title: `${entry.title} – ${settings.storeName} Jaipur`,
    description: `${entry.title} for orders placed with ${settings.storeName}, ${settings.city}, ${settings.state}.`,
    canonicalPath: `/policies/${slug}`,
  });

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="bg-surface border border-rule p-8 sm:p-11">
        <p className="font-mono text-xs text-signal mb-2">
          Store Policies
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink mb-6">
          {entry.title}
        </h1>
        <div className="text-sm sm:text-[15px] text-ink-muted leading-relaxed whitespace-pre-line">
          {entry.content}
        </div>
        <div className="mt-9 pt-6 border-t border-rule text-xs text-ink-subtle">
          Questions? Contact {settings.storeEmail} or {settings.storePhone}.
        </div>
      </div>
    </div>
  );
}
