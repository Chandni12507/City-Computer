import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Cpu,
  Gauge,
  HardDrive,
  Layers,
  MemoryStick,
  MessageCircle,
  Monitor,
  MousePointerClick,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Wrench,
} from 'lucide-react';
import { useRouter } from '../components/RouterContext.tsx';
import { useCart } from '../components/CartContext.tsx';
import { ProductVisual } from '../components/ProductVisual.tsx';
import { IMG_GAMING_PC, HERO_IMAGE } from '../lib/seedData.ts';
import { buildWhatsappUrl, formatInr } from '../lib/format.ts';
import { useSeo } from '../lib/seo.ts';
import type { Product, StoreSettings } from '../types/index.ts';

interface CustomPcPageProps {
  products: Product[];
  settings: StoreSettings;
}

interface BuildSlotConfig {
  id: string;
  label: string;
  categorySlug: string;
  required?: boolean;
  icon: typeof Cpu;
  hint: string;
}

const BUILD_SLOTS: BuildSlotConfig[] = [
  {
    id: 'cpu',
    label: 'Processor (CPU)',
    categorySlug: 'processors',
    required: true,
    icon: Cpu,
    hint: 'Core architecture for gaming FPS, rendering & multitasking.',
  },
  {
    id: 'gpu',
    label: 'Graphics Card (GPU)',
    categorySlug: 'graphics-cards',
    icon: Gauge,
    hint: 'Optional if using integrated graphics for office builds.',
  },
  {
    id: 'motherboard',
    label: 'Motherboard',
    categorySlug: 'motherboards',
    required: true,
    icon: Layers,
    hint: 'Ensure socket matches your chosen processor (e.g. AM5 / LGA1700).',
  },
  {
    id: 'ram',
    label: 'Memory (RAM)',
    categorySlug: 'ram',
    required: true,
    icon: MemoryStick,
    hint: 'Dual-channel DDR5 recommended for modern builds.',
  },
  {
    id: 'storage',
    label: 'Storage (NVMe SSD)',
    categorySlug: 'ssds-and-hdds',
    required: true,
    icon: HardDrive,
    hint: 'Fast boot drive for OS, games, and video timelines.',
  },
  {
    id: 'monitor',
    label: 'Display / Monitor',
    categorySlug: 'monitors',
    icon: Monitor,
    hint: 'Pair your build with a color-accurate or high-refresh screen.',
  },
  {
    id: 'peripherals',
    label: 'Keyboard & Mouse Kit',
    categorySlug: 'keyboards-and-mice',
    icon: MousePointerClick,
    hint: 'Complete your desk setup ready out of the box.',
  },
];

const CHASSIS_TIERS = [
  {
    id: 'airflow-silent',
    name: 'Airflow Silent Kit',
    desc: 'Matte mesh mid-tower, 80+ Bronze/Gold PSU & tower air cooler matched to TDP.',
    estimate: 12500,
  },
  {
    id: 'creator-aio',
    name: 'Creator Quiet AIO Kit',
    desc: 'Dampened ATX chassis, 80+ Gold modular PSU & 240/360mm liquid cooler.',
    estimate: 19500,
  },
  {
    id: 'showcase-glass',
    name: 'Dual-Chamber Showcase Kit',
    desc: 'Panoramic tempered glass tower, ATX 3.0 modular PSU & quiet fan array.',
    estimate: 24500,
  },
];

const USE_CASES = [
  '1080p / 1440p Gaming',
  '4K Video Editing & VFX',
  '3D Rendering / CAD / Architecture',
  'AI / ML & Local LLMs',
  'Office / Tally / Accounting Fleet',
];

const BUILD_STEPS = [
  {
    index: '01',
    title: 'Spec Consultation',
    desc: 'Share your software, games, and budget online or at Raisar Plaza. We verify every clearance and TDP.',
  },
  {
    index: '02',
    title: 'Sealed-Box Assembly',
    desc: 'Every component is unboxed with official brand warranty and assembled with tidy rear-channel cabling.',
  },
  {
    index: '03',
    title: 'BIOS & Fan Tuning',
    desc: 'Latest BIOS update, EXPO/XMP memory profiles enabled, and custom low-noise fan curves calibrated.',
  },
  {
    index: '04',
    title: '4-Hour Stress Test',
    desc: 'Sustained CPU + GPU load benchmarks logged before pickup, complete with GST invoice and handover.',
  },
];

const FAQ_ITEMS = [
  {
    q: 'How long does a custom PC build take in Jaipur?',
    a: 'If all selected components are in stock at our Raisar Plaza store, standard builds are assembled, BIOS-tuned, and stress-tested within 24 hours. Special-order parts usually arrive in 2–4 business days.',
  },
  {
    q: 'Can I bring my own parts or upgrade an older PC?',
    a: 'Yes. Bring your existing tower or parts list to our store desk for compatibility verification, professional re-assembly, thermal repasting, or GPU/RAM/NVMe upgrades.',
  },
  {
    q: 'How does warranty work on custom-built PCs?',
    a: 'Every component retains its full official India manufacturer warranty (typically 3 to 5 years, and limited lifetime on select RAM kits). City Computer also provides 1 year of free assembly diagnostics support at our Jaipur showroom.',
  },
  {
    q: 'Do you provide GST invoices for studios and companies?',
    a: 'Yes. 100% of custom workstations and fleet orders include proper GST tax invoices with itemized HSN codes and serial numbers for business input tax credit.',
  },
];

export function CustomPcPage({ products, settings }: CustomPcPageProps) {
  const { navigate } = useRouter();
  const { addToCart, openDrawer } = useCart();

  const [selected, setSelected] = useState<Record<string, string>>({});
  const [chassisTierId, setChassisTierId] = useState<string>('airflow-silent');
  const [includeAssembly, setIncludeAssembly] = useState(true);

  // Consultation form state (hands off cleanly to WhatsApp with full spec brief)
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [useCase, setUseCase] = useState(USE_CASES[0]);
  const [budget, setBudget] = useState('₹85,000 – ₹1,25,000');
  const [notes, setNotes] = useState('');
  const [formNotice, setFormNotice] = useState<string | null>(null);

  useSeo({
    title: `Custom PC Build Service in Jaipur – ${settings.storeName}`,
    description:
      'Build your custom gaming PC, 4K editing rig, or AI workstation at City Computer Jaipur. Expert assembly, BIOS tuning, 4-hour thermal stress test & GST billing.',
    canonicalPath: '/custom-pc',
  });

  const activeProducts = useMemo(() => products.filter((p) => p.enabled), [products]);

  const signatureBuilds = useMemo(
    () =>
      activeProducts.filter(
        (p) => p.categorySlug === 'custom-pc-builds' || p.categorySlug === 'gaming-pcs'
      ),
    [activeProducts]
  );

  const productsBySlot = useMemo(() => {
    const map: Record<string, Product[]> = {};
    for (const slot of BUILD_SLOTS) {
      map[slot.id] = activeProducts.filter((p) => p.categorySlug === slot.categorySlug);
    }
    return map;
  }, [activeProducts]);

  const selectedProducts = useMemo(() => {
    const list: { slot: BuildSlotConfig; product: Product }[] = [];
    for (const slot of BUILD_SLOTS) {
      const pid = selected[slot.id];
      if (!pid) continue;
      const prod = activeProducts.find((p) => p.id === pid);
      if (prod) list.push({ slot, product: prod });
    }
    return list;
  }, [selected, activeProducts]);

  const selectedChassis = CHASSIS_TIERS.find((t) => t.id === chassisTierId) || CHASSIS_TIERS[0];

  const partsSubtotal = selectedProducts.reduce((sum, entry) => sum + entry.product.price, 0);
  const assemblyFee =
    !includeAssembly || selectedProducts.length === 0
      ? 0
      : partsSubtotal + selectedChassis.estimate >= 60000
        ? 0
        : 1500;
  const estimatedTotal =
    selectedProducts.length > 0
      ? partsSubtotal + (includeAssembly ? selectedChassis.estimate : 0) + assemblyFee
      : 0;

  // Simple socket sanity note when CPU & motherboard both selected
  const compatibilityNote = useMemo(() => {
    const cpuProd = selectedProducts.find((e) => e.slot.id === 'cpu')?.product;
    const mbProd = selectedProducts.find((e) => e.slot.id === 'motherboard')?.product;
    if (!cpuProd || !mbProd) return null;
    const cpuSocket = (cpuProd.specs.Socket || '').toUpperCase();
    const mbSocket = (mbProd.specs.Socket || '').toUpperCase();
    if (!cpuSocket || !mbSocket) return null;
    const match =
      (cpuSocket.includes('AM5') && mbSocket.includes('AM5')) ||
      (cpuSocket.includes('AM4') && mbSocket.includes('AM4')) ||
      (cpuSocket.includes('1700') && mbSocket.includes('1700')) ||
      (cpuSocket.includes('1851') && mbSocket.includes('1851')) ||
      cpuSocket === mbSocket;
    return {
      ok: match,
      text: match
        ? `Socket match confirmed (${cpuSocket}).`
        : `Check socket compatibility: CPU is ${cpuSocket}, motherboard is ${mbSocket}. Our builder will double-check before assembly.`,
    };
  }, [selectedProducts]);

  const buildWhatsappSummary = () => {
    const lines = ['Hi City Computer Jaipur, I want a custom PC build quote.'];
    if (selectedProducts.length > 0) {
      lines.push('', 'Selected Parts:');
      for (const entry of selectedProducts) {
        lines.push(`- ${entry.slot.label}: ${entry.product.name} (${formatInr(entry.product.price)})`);
      }
      if (includeAssembly) {
        lines.push(`- Case/PSU/Cooling Kit: ${selectedChassis.name} (~${formatInr(selectedChassis.estimate)})`);
      }
      lines.push(`Estimated Total: ~${formatInr(estimatedTotal)}`);
    } else {
      lines.push('I would like your hardware desk to recommend a custom build for my workload.');
    }
    lines.push('', `Use Case: ${useCase}`, `Target Budget: ${budget}`);
    if (notes.trim()) lines.push(`Notes: ${notes.trim()}`);
    return buildWhatsappUrl(settings.whatsappNumber, lines.join('\n'));
  };

  const handleAddSelectedToCart = () => {
    if (selectedProducts.length === 0) return;
    for (let i = 0; i < selectedProducts.length; i += 1) {
      addToCart(selectedProducts[i].product, 1, i === selectedProducts.length - 1);
    }
    openDrawer();
  };

  const handleConsultationSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || phone.trim().length < 8) {
      setFormNotice('Please enter your name and mobile number to prepare your build brief.');
      return;
    }
    setFormNotice(null);
    const lines = [
      'Hi City Computer Jaipur, I would like to book a Custom PC Build consultation.',
      '',
      `Name: ${name.trim()}`,
      `Phone: ${phone.trim()}`,
      `Use Case: ${useCase}`,
      `Budget: ${budget}`,
    ];
    if (selectedProducts.length > 0) {
      lines.push('', 'Parts from Configurator:');
      for (const entry of selectedProducts) {
        lines.push(`- ${entry.product.name} (${entry.product.sku})`);
      }
      if (includeAssembly) {
        lines.push(`- ${selectedChassis.name}`);
      }
    }
    if (notes.trim()) lines.push('', `Additional Notes: ${notes.trim()}`);
    const url = buildWhatsappUrl(settings.whatsappNumber, lines.join('\n'));
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
    setFormNotice('Build brief opened in WhatsApp. You can also call our Jaipur desk directly.');
  };

  return (
    <div className="bg-canvas text-ink">
      {/* 1. Split Architectural Hero */}
      <section className="bg-obsidian text-white border-b border-obsidian-rule">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 px-6 sm:px-10 lg:px-12 py-14 sm:py-16 lg:py-20 flex flex-col justify-between gap-10">
            <div>
              <p className="font-mono text-xs text-[#e3735b] uppercase tracking-[0.14em] mb-4">
                Raisar Plaza Build Lab · Jaipur
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-white leading-[1.04] tracking-tight text-balance mb-6">
                Custom PC Builds Engineered to Your Workload.
              </h1>
              <p className="text-[15px] text-[#b8b4aa] leading-relaxed max-w-lg mb-8">
                From high-refresh esports towers to silent 4K editing and AI workstations, our technicians source factory-sealed parts, route cables cleanly, tune BIOS &amp; thermals, and run a 4-hour stress test before handover.
              </p>
              <div className="flex flex-wrap items-center gap-3.5">
                <a
                  href="#configurator"
                  className="h-12 px-7 bg-signal hover:bg-signal-hover text-white text-xs font-semibold tracking-wide inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  Start Build Estimate
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href="#consultation"
                  className="h-12 px-6 border border-[#3d3a35] hover:border-white text-white text-xs font-semibold tracking-wide inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 text-[#e3735b]" />
                  Book Consultation
                </a>
              </div>
            </div>

            <div className="pt-6 border-t border-obsidian-rule grid grid-cols-3 gap-4 text-xs">
              <div>
                <p className="font-mono text-base font-bold text-white tabular-nums">24h</p>
                <p className="text-[#9c998f] mt-0.5">In-stock turnaround</p>
              </div>
              <div>
                <p className="font-mono text-base font-bold text-white tabular-nums">4 Hrs</p>
                <p className="text-[#9c998f] mt-0.5">Thermal stress test</p>
              </div>
              <div>
                <p className="font-mono text-base font-bold text-white tabular-nums">1 Yr</p>
                <p className="text-[#9c998f] mt-0.5">Store build support</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[300px] sm:min-h-[400px] lg:min-h-0 bg-[#161513] overflow-hidden">
            <img
              src={IMG_GAMING_PC}
              alt="Technician workbench at City Computer Jaipur custom PC assembly lab"
              loading="eager"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-obsidian/80 to-transparent"
            />
            <div className="absolute bottom-5 left-6 right-6 flex items-end justify-between text-xs">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#d7d4cb]">
                  Assembly &amp; Tuning Fee
                </p>
                <p className="font-mono text-base font-semibold text-white mt-0.5">
                  Complimentary on builds over {formatInr(60000)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 4-Step Hairline-Ruled Process */}
      <section className="bg-surface border-b border-rule">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {BUILD_STEPS.map((step, idx) => (
            <div
              key={step.index}
              className={`px-6 sm:px-7 py-7 ${idx % 2 === 1 ? 'sm:border-l border-rule' : ''} ${idx >= 2 ? 'border-t border-rule lg:border-t-0 lg:border-l' : ''} ${idx === 1 ? 'border-t border-rule sm:border-t-0' : ''}`}
            >
              <p className="font-mono text-[11px] text-signal tabular-nums mb-2">
                {step.index}.
              </p>
              <h2 className="font-display text-sm font-bold text-ink mb-1.5">{step.title}</h2>
              <p className="text-xs text-ink-muted leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Interactive Custom PC Configurator */}
      <section
        id="configurator"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 scroll-mt-20"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-rule mb-10">
          <div>
            <p className="font-mono text-xs text-ink-subtle uppercase tracking-[0.12em] mb-2">
              Live Catalog Configurator
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink tracking-tight text-balance">
              Plan Your Custom Build
            </h2>
          </div>
          {selectedProducts.length > 0 && (
            <button
              type="button"
              onClick={() => setSelected({})}
              className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-muted hover:text-signal transition-colors self-start md:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Selections
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Slot Pickers */}
          <div className="lg:col-span-8 space-y-4">
            {BUILD_SLOTS.map((slot) => {
              const Icon = slot.icon;
              const options = productsBySlot[slot.id] || [];
              const chosen = options.find((o) => o.id === selected[slot.id]);
              return (
                <div key={slot.id} className="bg-surface border border-rule p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                    <div className="flex items-start gap-3">
                      <span className="w-8 h-8 bg-stone border border-rule flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="w-4 h-4 text-ink" />
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-display text-sm font-bold text-ink">
                            {slot.label}
                          </h3>
                          {slot.required && (
                            <span className="font-mono text-[10px] uppercase tracking-wider text-signal">
                              Core
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-ink-muted mt-0.5">{slot.hint}</p>
                      </div>
                    </div>

                    {chosen && (
                      <span className="font-mono text-sm font-bold text-ink tabular-nums shrink-0">
                        {formatInr(chosen.price)}
                      </span>
                    )}
                  </div>

                  {options.length === 0 ? (
                    <p className="text-xs text-ink-subtle bg-canvas border border-rule px-3.5 py-2.5">
                      Custom-sourced on request — mention your preferred model in the build consultation below.
                    </p>
                  ) : (
                    <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                      <select
                        aria-label={`Select ${slot.label}`}
                        value={selected[slot.id] || ''}
                        onChange={(e) =>
                          setSelected((prev) => ({ ...prev, [slot.id]: e.target.value }))
                        }
                        className="flex-1 h-10 px-3 bg-canvas border border-rule text-sm text-ink focus:outline-none focus:border-ink"
                      >
                        <option value="">
                          Let City Computer recommend / skip for now
                        </option>
                        {options.map((prod) => (
                          <option key={prod.id} value={prod.id}>
                            {prod.name} — {formatInr(prod.price)}
                            {prod.stock <= 0 ? ' (On order)' : ''}
                          </option>
                        ))}
                      </select>

                      {chosen && (
                        <button
                          type="button"
                          onClick={() => navigate(`/product/${chosen.slug}`)}
                          className="h-10 px-3.5 border border-rule hover:border-ink text-xs font-semibold text-ink inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                        >
                          Specs
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}

                  {chosen && (
                    <div className="mt-3 pt-3 border-t border-rule/70 flex items-center gap-3 text-xs">
                      <ProductVisual
                        src={chosen.images[0]}
                        alt={chosen.name}
                        visualKey={chosen.visualKey}
                        className="w-12 h-9 border border-rule shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
                          {chosen.brandName} · {chosen.sku}
                        </p>
                        <p className="text-ink-muted truncate">{chosen.shortSpecs}</p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Case, PSU & Cooling Allowance Tier */}
            <div className="bg-stone border border-rule p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-start gap-3">
                  <span className="w-8 h-8 bg-obsidian text-white flex items-center justify-center shrink-0 mt-0.5">
                    <Wrench className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="font-display text-sm font-bold text-ink">
                      Chassis, PSU &amp; Cooling Allowance
                    </h3>
                    <p className="text-xs text-ink-muted mt-0.5">
                      Include an estimated allowance for cabinet, power supply, and cooler sized to your build.
                    </p>
                  </div>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink shrink-0 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeAssembly}
                    onChange={(e) => setIncludeAssembly(e.target.checked)}
                    className="accent-signal"
                  />
                  Include in estimate
                </label>
              </div>

              {includeAssembly && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {CHASSIS_TIERS.map((tier) => {
                    const active = tier.id === chassisTierId;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setChassisTierId(tier.id)}
                        className={`p-4 text-left border transition-colors ${
                          active
                            ? 'bg-obsidian text-white border-obsidian'
                            : 'bg-surface text-ink border-rule hover:border-ink/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="font-display text-xs font-bold">{tier.name}</span>
                          {active && <Check className="w-3.5 h-3.5 text-[#e3735b] shrink-0" />}
                        </div>
                        <p
                          className={`text-[11px] leading-relaxed mb-2.5 ${
                            active ? 'text-[#b8b4aa]' : 'text-ink-muted'
                          }`}
                        >
                          {tier.desc}
                        </p>
                        <p className="font-mono text-xs font-semibold tabular-nums">
                          ~{formatInr(tier.estimate)}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right: Sticky Build Estimate Summary */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-obsidian text-white border border-obsidian-rule p-6 space-y-5">
            <div className="border-b border-obsidian-rule pb-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#e3735b]">
                Build Summary
              </p>
              <h3 className="font-display text-xl font-bold text-white mt-1">
                Estimated Quote
              </h3>
            </div>

            {selectedProducts.length === 0 ? (
              <p className="text-xs text-[#b8b4aa] leading-relaxed">
                Pick one or more components on the left to calculate your estimate, add them straight to your cart, or send the part list to our Jaipur build desk on WhatsApp.
              </p>
            ) : (
              <div className="space-y-2.5 text-xs border-b border-obsidian-rule pb-4">
                {selectedProducts.map(({ slot, product }) => (
                  <div key={slot.id} className="flex items-start justify-between gap-3">
                    <span className="text-[#b8b4aa] min-w-0 truncate">
                      {product.name}
                    </span>
                    <span className="font-mono text-white tabular-nums shrink-0">
                      {formatInr(product.price)}
                    </span>
                  </div>
                ))}
                {includeAssembly && (
                  <div className="flex items-start justify-between gap-3 pt-1 border-t border-obsidian-rule/60">
                    <span className="text-[#b8b4aa]">
                      {selectedChassis.name} (est.)
                    </span>
                    <span className="font-mono text-white tabular-nums shrink-0">
                      {formatInr(selectedChassis.estimate)}
                    </span>
                  </div>
                )}
              </div>
            )}

            {compatibilityNote && (
              <div
                className={`p-3 border text-xs leading-relaxed ${
                  compatibilityNote.ok
                    ? 'border-emerald-700/60 bg-emerald-950/40 text-emerald-200'
                    : 'border-amber-600/60 bg-amber-950/40 text-amber-200'
                }`}
              >
                {compatibilityNote.text}
              </div>
            )}

            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-[#b8b4aa]">
                <span>Selected Parts ({selectedProducts.length})</span>
                <span className="font-mono text-white tabular-nums">
                  {formatInr(partsSubtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#b8b4aa]">
                <span>Assembly, BIOS &amp; Stress Test</span>
                <span className="font-mono text-white tabular-nums">
                  {selectedProducts.length === 0
                    ? '—'
                    : assemblyFee === 0
                      ? 'Free'
                      : formatInr(assemblyFee)}
                </span>
              </div>
              <div className="flex justify-between items-baseline pt-3 border-t border-obsidian-rule">
                <span className="font-display text-sm font-bold text-white">
                  Estimated Total
                </span>
                <span className="font-mono text-2xl font-bold text-white tabular-nums">
                  {formatInr(estimatedTotal)}
                </span>
              </div>
              <p className="text-[11px] text-[#838077]">
                Includes GST. Final build price confirmed after stock &amp; chassis check.
              </p>
            </div>

            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                disabled={selectedProducts.length === 0}
                onClick={handleAddSelectedToCart}
                className="w-full h-11 bg-signal hover:bg-signal-hover disabled:opacity-45 disabled:hover:bg-signal text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                Add Selected Parts to Cart
              </button>
              <a
                href={buildWhatsappSummary()}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-11 border border-[#3d3a35] hover:border-white text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#e3735b]" />
                Send Build to WhatsApp
              </a>
            </div>
          </aside>
        </div>
      </section>

      {/* 4. Signature Ready-to-Build Systems */}
      {signatureBuilds.length > 0 && (
        <section className="bg-stone border-y border-rule py-16 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-rule mb-9">
              <div>
                <p className="font-mono text-xs text-ink-subtle uppercase tracking-[0.12em] mb-2">
                  Tested Blueprints
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight">
                  Signature Pre-Engineered Rigs
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/category/custom-pc-builds')}
                className="text-xs font-semibold text-ink hover:text-signal inline-flex items-center gap-1 whitespace-nowrap transition-colors"
              >
                View All Rigs
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
              {signatureBuilds.map((rig) => (
                <article
                  key={rig.id}
                  className="bg-surface border border-rule flex flex-col sm:flex-row overflow-hidden"
                >
                  <div className="sm:w-2/5 bg-stone min-h-[200px] overflow-hidden">
                    <img
                      src={rig.images[0] || HERO_IMAGE}
                      alt={rig.name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <div className="sm:w-3/5 p-6 flex flex-col justify-between gap-4">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-signal mb-1.5">
                        {rig.categoryName} · {rig.sku}
                      </p>
                      <h3 className="font-display text-lg font-bold text-ink mb-2">
                        {rig.name}
                      </h3>
                      <p className="text-xs text-ink-muted leading-relaxed mb-3">
                        {rig.shortSpecs}
                      </p>
                      <p className="font-mono text-xs text-ink-subtle">
                        {rig.warranty}
                      </p>
                    </div>
                    <div className="pt-4 border-t border-rule flex items-center justify-between gap-3">
                      <span className="font-mono text-lg font-bold text-ink tabular-nums">
                        {formatInr(rig.price)}
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate(`/product/${rig.slug}`)}
                        className="h-9 px-4 bg-obsidian hover:bg-signal text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                      >
                        View Specs
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. Build Consultation Form + FAQ */}
      <section
        id="consultation"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 scroll-mt-20"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-6">
            <p className="font-mono text-xs text-signal uppercase tracking-[0.12em] mb-2">
              Free Advice · Jaipur Desk
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight mb-3">
              Request a Tailored Build Quote
            </h2>
            <p className="text-sm text-ink-muted leading-relaxed mb-7">
              Tell us what you want to run and your budget. We will reply on WhatsApp with a balanced, bottleneck-free parts sheet and exact Jaipur store pricing.
            </p>

            <form
              onSubmit={handleConsultationSubmit}
              className="bg-surface border border-rule p-6 sm:p-7 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1.5">
                    Your Name *
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Rahul Sharma"
                    className="w-full h-10 px-3 bg-canvas border border-rule text-sm text-ink focus:outline-none focus:border-ink"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1.5">
                    Mobile Number *
                  </label>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98290 XXXXX"
                    className="w-full h-10 px-3 bg-canvas border border-rule text-sm font-mono text-ink focus:outline-none focus:border-ink"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1.5">
                    Primary Workload
                  </label>
                  <select
                    value={useCase}
                    onChange={(e) => setUseCase(e.target.value)}
                    className="w-full h-10 px-3 bg-canvas border border-rule text-sm text-ink focus:outline-none focus:border-ink"
                  >
                    {USE_CASES.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1.5">
                    Target Budget
                  </label>
                  <select
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="w-full h-10 px-3 bg-canvas border border-rule text-sm text-ink focus:outline-none focus:border-ink"
                  >
                    <option value="₹45,000 – ₹75,000">₹45,000 – ₹75,000</option>
                    <option value="₹75,000 – ₹1,25,000">₹75,000 – ₹1,25,000</option>
                    <option value="₹1,25,000 – ₹2,00,000">₹1,25,000 – ₹2,00,000</option>
                    <option value="₹2,00,000+ (Workstation / AI)">₹2,00,000+ (Workstation / AI)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1.5">
                  Software, Games or Preferences (Optional)
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Premiere Pro 4K, Blender, AutoCAD, prefer quiet non-RGB matte black cabinet..."
                  className="w-full px-3 py-2 bg-canvas border border-rule text-sm text-ink focus:outline-none focus:border-ink"
                />
              </div>

              {formNotice && (
                <p className="text-xs font-medium text-signal">{formNotice}</p>
              )}

              <button
                type="submit"
                className="w-full h-11 bg-obsidian hover:bg-signal text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Send Quote Request via WhatsApp
              </button>
            </form>
          </div>

          <div className="lg:col-span-6">
            <p className="font-mono text-xs text-ink-subtle uppercase tracking-[0.12em] mb-2">
              Questions
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink tracking-tight mb-7">
              Build Service FAQ
            </h2>

            <div className="border-t border-rule divide-y divide-rule">
              {FAQ_ITEMS.map((item) => (
                <details key={item.q} className="group py-5">
                  <summary className="list-none flex items-center justify-between gap-4 cursor-pointer font-display text-sm font-bold text-ink group-open:text-signal transition-colors">
                    <span>{item.q}</span>
                    <span className="font-mono text-base text-ink-subtle shrink-0 group-open:rotate-45 transition-transform">
                      +
                    </span>
                  </summary>
                  <p className="text-sm text-ink-muted leading-relaxed mt-3 pr-6">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>

            <div className="mt-8 bg-stone border border-rule p-5 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-signal shrink-0 mt-0.5" />
              <div className="text-xs leading-relaxed">
                <p className="font-display text-sm font-bold text-ink mb-1">
                  Transparent Serial-Tracked Warranty
                </p>
                <p className="text-ink-muted">
                  Every custom build is delivered with all original component boxes, spare modular cables, stress-test temperature confirmation, and an itemized GST tax invoice from {settings.address}, {settings.city}.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
