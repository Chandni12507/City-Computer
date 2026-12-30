import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, Mail, MessageCircle, Image as ImageIcon } from 'lucide-react';
import {
  adminFetchIntegrationStatus,
  adminSaveSettings,
  type IntegrationStatus,
} from '../../lib/storeApi.ts';
import type { StoreSettings } from '../../types/index.ts';
import { TempLoginsPanel } from './TempLoginsPanel.tsx';

interface AdminSettingsProps {
  settings: StoreSettings;
  sessionToken?: string | null;
  tempSessionToken?: string | null;
  canManageTempLogins?: boolean;
  onRefresh: () => Promise<void>;
}

export function AdminSettings({
  settings,
  sessionToken,
  tempSessionToken,
  canManageTempLogins,
  onRefresh,
}: AdminSettingsProps) {
  const [form, setForm] = useState<StoreSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [integration, setIntegration] = useState<IntegrationStatus | null>(null);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  useEffect(() => {
    if (!sessionToken) {
      setIntegration(null);
      return;
    }
    adminFetchIntegrationStatus(sessionToken).then(setIntegration);
  }, [sessionToken]);

  const updateField = <K extends keyof StoreSettings>(key: K, val: StoreSettings[K]) => {
    setForm((prev) => ({ ...prev, [key]: val }));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await adminSaveSettings(form);
      await onRefresh();
      setMessage('Store settings saved successfully.');
    } catch {
      setMessage('Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-rule pb-5">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-subtle mb-1">
          Configuration
        </p>
        <h1 className="font-display text-2xl font-bold text-ink tracking-tight">Store Settings &amp; Notifications</h1>
        <p className="text-sm text-ink-muted mt-0.5">
          Manage branding, Jaipur address, shipping rules, policies, and review notification credentials.
        </p>
      </div>

      {/* Integration Status Panel (real server checks — never mocks success) */}
      <div className="grid grid-cols-1 md:grid-cols-3 border border-rule bg-surface divide-y md:divide-y-0 md:divide-x divide-rule">
        <div className="p-5 space-y-1.5">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider font-semibold text-ink">
            <Mail className="w-4 h-4 text-signal" />
            Email Notifications
          </div>
          <p className={`text-xs font-semibold ${integration?.email.configured ? 'text-emerald-700' : 'text-amber-700'}`}>
            {integration?.email.configured
              ? `Configured (${integration.email.provider})`
              : 'Not configured'}
          </p>
          <p className="text-[11px] text-ink-muted">
            Set <span className="font-mono text-ink">RESEND_API_KEY</span> or <span className="font-mono text-ink">SMTP_HOST/USER/PASS</span> in environment secrets.
          </p>
        </div>

        <div className="p-5 space-y-1.5">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider font-semibold text-ink">
            <MessageCircle className="w-4 h-4 text-emerald-700" />
            WhatsApp Cloud API
          </div>
          <p className={`text-xs font-semibold ${integration?.whatsapp.configured ? 'text-emerald-700' : 'text-amber-700'}`}>
            {integration?.whatsapp.configured ? 'Configured' : 'Credentials required'}
          </p>
          <p className="text-[11px] text-ink-muted">
            Set <span className="font-mono text-ink">WHATSAPP_CLOUD_TOKEN</span>, <span className="font-mono text-ink">WHATSAPP_PHONE_NUMBER_ID</span>, and <span className="font-mono text-ink">WHATSAPP_OWNER_NUMBER</span>.
          </p>
        </div>

        <div className="p-5 space-y-1.5">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider font-semibold text-ink">
            <ImageIcon className="w-4 h-4 text-ink-muted" />
            Cloudinary Uploads
          </div>
          <p className={`text-xs font-semibold ${integration?.cloudinary.configured ? 'text-emerald-700' : 'text-amber-700'}`}>
            {integration?.cloudinary.configured ? 'Configured' : 'Optional (URL mode active)'}
          </p>
          <p className="text-[11px] text-ink-muted">
            Set <span className="font-mono text-ink">VITE_CLOUDINARY_CLOUD_NAME</span> &amp; <span className="font-mono text-ink">VITE_CLOUDINARY_UPLOAD_PRESET</span>.
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="bg-surface border border-rule p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Store Name</label>
            <input value={form.storeName} onChange={(e) => updateField('storeName', e.target.value)} className="w-full h-10 px-3 border border-rule bg-canvas text-ink focus:outline-none focus:border-ink" />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">GSTIN Number</label>
            <input value={form.gstNumber} onChange={(e) => updateField('gstNumber', e.target.value)} className="w-full h-10 px-3 border border-rule bg-canvas text-ink font-mono focus:outline-none focus:border-ink" />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Store Email</label>
            <input type="email" value={form.storeEmail} onChange={(e) => updateField('storeEmail', e.target.value)} className="w-full h-10 px-3 border border-rule bg-canvas text-ink focus:outline-none focus:border-ink" />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Order Notification Email</label>
            <input type="email" value={form.notificationEmail} onChange={(e) => updateField('notificationEmail', e.target.value)} className="w-full h-10 px-3 border border-rule bg-canvas text-ink focus:outline-none focus:border-ink" />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Store Phone</label>
            <input value={form.storePhone} onChange={(e) => updateField('storePhone', e.target.value)} className="w-full h-10 px-3 border border-rule bg-canvas text-ink font-mono focus:outline-none focus:border-ink" />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">WhatsApp Number (with 91)</label>
            <input value={form.whatsappNumber} onChange={(e) => updateField('whatsappNumber', e.target.value)} className="w-full h-10 px-3 border border-rule bg-canvas text-ink font-mono focus:outline-none focus:border-ink" />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Store Address</label>
            <input value={form.address} onChange={(e) => updateField('address', e.target.value)} className="w-full h-10 px-3 border border-rule bg-canvas text-ink focus:outline-none focus:border-ink" />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">City</label>
            <input value={form.city} onChange={(e) => updateField('city', e.target.value)} className="w-full h-10 px-3 border border-rule bg-canvas text-ink focus:outline-none focus:border-ink" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">State</label>
              <input value={form.state} onChange={(e) => updateField('state', e.target.value)} className="w-full h-10 px-3 border border-rule bg-canvas text-ink focus:outline-none focus:border-ink" />
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">PIN Code</label>
              <input value={form.pinCode} onChange={(e) => updateField('pinCode', e.target.value)} className="w-full h-10 px-3 border border-rule bg-canvas text-ink font-mono focus:outline-none focus:border-ink" />
            </div>
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Shipping Charge (₹)</label>
            <input type="number" min={0} value={form.shippingCharge} onChange={(e) => updateField('shippingCharge', Number(e.target.value))} className="w-full h-10 px-3 border border-rule bg-canvas text-ink font-mono focus:outline-none focus:border-ink" />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Free Shipping Threshold (₹)</label>
            <input type="number" min={0} value={form.freeShippingThreshold} onChange={(e) => updateField('freeShippingThreshold', Number(e.target.value))} className="w-full h-10 px-3 border border-rule bg-canvas text-ink font-mono focus:outline-none focus:border-ink" />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Low-Stock Alert Threshold</label>
            <input type="number" min={0} value={form.lowStockThreshold} onChange={(e) => updateField('lowStockThreshold', Number(e.target.value))} className="w-full h-10 px-3 border border-rule bg-canvas text-ink font-mono focus:outline-none focus:border-ink" />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Homepage Promo Label</label>
            <input value={form.heroPromoLabel} onChange={(e) => updateField('heroPromoLabel', e.target.value)} className="w-full h-10 px-3 border border-rule bg-canvas text-ink focus:outline-none focus:border-ink" />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Hero Banner Headline</label>
            <input value={form.heroTitle} onChange={(e) => updateField('heroTitle', e.target.value)} className="w-full h-10 px-3 border border-rule bg-canvas text-ink focus:outline-none focus:border-ink" />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Hero Banner Subtitle</label>
            <textarea rows={2} value={form.heroSubtitle} onChange={(e) => updateField('heroSubtitle', e.target.value)} className="w-full px-3 py-2 border border-rule bg-canvas text-ink focus:outline-none focus:border-ink" />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Shipping Policy</label>
            <textarea rows={3} value={form.shippingPolicy} onChange={(e) => updateField('shippingPolicy', e.target.value)} className="w-full px-3 py-2 border border-rule bg-canvas text-ink text-xs focus:outline-none focus:border-ink" />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted mb-1">Warranty Policy</label>
            <textarea rows={3} value={form.warrantyPolicy} onChange={(e) => updateField('warrantyPolicy', e.target.value)} className="w-full px-3 py-2 border border-rule bg-canvas text-ink text-xs focus:outline-none focus:border-ink" />
          </div>
        </div>

        {message && <p className="text-xs font-semibold text-signal">{message}</p>}

        <button
          type="submit"
          disabled={saving}
          className="h-11 px-6 bg-signal hover:bg-signal-hover text-white font-mono text-xs uppercase tracking-wider font-semibold inline-flex items-center gap-2 disabled:opacity-60 transition-colors"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          Save Store Settings
        </button>
      </form>

      {canManageTempLogins && (
        <TempLoginsPanel
          sessionToken={sessionToken}
          tempSessionToken={tempSessionToken}
        />
      )}
    </div>
  );
}
