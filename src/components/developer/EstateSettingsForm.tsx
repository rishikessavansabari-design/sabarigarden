import { useEffect, useState } from 'react';
import { Check, Save } from 'lucide-react';
import type { EstateMeta } from '../../types/plot';
import { sanitizeEstateConfig, validateEstateConfig } from '../../utils/developerValidation';

interface EstateSettingsFormProps {
  initialMeta: EstateMeta;
  onSave: (nextMeta: EstateMeta) => Promise<void>;
}

export function EstateSettingsForm({ initialMeta, onSave }: EstateSettingsFormProps) {
  const [form, setForm] = useState<EstateMeta>(initialMeta);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    setForm(initialMeta);
  }, [initialMeta]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setSavedAt(null);
    const clean = sanitizeEstateConfig(form);
    const validation = validateEstateConfig(clean);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSaving(true);
    try {
      await onSave(clean);
      setSavedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Unable to save estate settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-lg border border-[#D8D3C9] bg-[#FAF9F6] p-4 sm:p-8" noValidate>
      <div className="flex flex-col gap-2 border-b border-[#E6E2D9] pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[#181A1F]">Brand &amp; Estate Settings</h2>
          <p className="mt-0.5 text-xs text-[#575B64]">
            Customize the company name, project title, site measurements, and contact info shown on the public website.
          </p>
        </div>
        {savedAt && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B4332]">
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Saved at {savedAt}</span>
          </span>
        )}
      </div>

      {saveError && (
        <div role="alert" className="mt-4 rounded-md border border-[#E5B8B5] bg-[#FDF3F2] px-4 py-2.5 text-xs text-[#8C2620]">
          {saveError}
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="cfg-brand" className="block text-xs font-medium text-[#373B42]">
            Company / Brand Name *
          </label>
          <input
            id="cfg-brand"
            type="text"
            maxLength={60}
            value={form.brand}
            onChange={(e) => setForm({ ...form, brand: e.target.value })}
            className="mt-1.5 w-full rounded-md border border-[#D4CFC5] bg-white px-3 py-2 text-sm text-[#181A1F]"
          />
          {errors.brand && <p className="mt-1 text-xs text-[#A3302A]">{errors.brand}</p>}
        </div>

        <div>
          <label htmlFor="cfg-project" className="block text-xs font-medium text-[#373B42]">
            Project Name *
          </label>
          <input
            id="cfg-project"
            type="text"
            maxLength={80}
            value={form.project}
            onChange={(e) => setForm({ ...form, project: e.target.value })}
            className="mt-1.5 w-full rounded-md border border-[#D4CFC5] bg-white px-3 py-2 text-sm text-[#181A1F]"
          />
          {errors.project && <p className="mt-1 text-xs text-[#A3302A]">{errors.project}</p>}
        </div>

        <div>
          <label htmlFor="cfg-location" className="block text-xs font-medium text-[#373B42]">
            Location / Phase Label *
          </label>
          <input
            id="cfg-location"
            type="text"
            maxLength={120}
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            className="mt-1.5 w-full rounded-md border border-[#D4CFC5] bg-white px-3 py-2 text-sm text-[#181A1F]"
          />
          {errors.location && <p className="mt-1 text-xs text-[#A3302A]">{errors.location}</p>}
        </div>

        <div>
          <label htmlFor="cfg-unit" className="block text-xs font-medium text-[#373B42]">
            Default Measurement Unit
          </label>
          <select
            id="cfg-unit"
            value={form.defaultUnit}
            onChange={(e) => setForm({ ...form, defaultUnit: e.target.value === 'm' ? 'm' : 'ft' })}
            className="mt-1.5 w-full rounded-md border border-[#D4CFC5] bg-white px-3 py-2 text-sm text-[#181A1F]"
          >
            <option value="ft">Feet / sq.ft (ft)</option>
            <option value="m">Meters / sq.m (m)</option>
          </select>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="cfg-subtitle" className="block text-xs font-medium text-[#373B42]">
            Hero Subtitle Hint
          </label>
          <input
            id="cfg-subtitle"
            type="text"
            maxLength={160}
            value={form.heroSubtitle}
            onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })}
            className="mt-1.5 w-full rounded-md border border-[#D4CFC5] bg-white px-3 py-2 text-sm text-[#181A1F]"
          />
          {errors.heroSubtitle && <p className="mt-1 text-xs text-[#A3302A]">{errors.heroSubtitle}</p>}
        </div>

        <div>
          <label htmlFor="cfg-greenbelt" className="block text-xs font-medium text-[#373B42]">
            Dedicated Park / Greenbelt (Acres)
          </label>
          <input
            id="cfg-greenbelt"
            type="number"
            step="0.1"
            min={0}
            max={500}
            value={form.greenbeltAcres}
            onChange={(e) => setForm({ ...form, greenbeltAcres: Number(e.target.value) })}
            className="mt-1.5 w-full rounded-md border border-[#D4CFC5] bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#181A1F]"
          />
          {errors.greenbeltAcres && <p className="mt-1 text-xs text-[#A3302A]">{errors.greenbeltAcres}</p>}
        </div>

        <div>
          <label htmlFor="cfg-total-acres" className="block text-xs font-medium text-[#373B42]">
            Total Site Area (Acres)
          </label>
          <input
            id="cfg-total-acres"
            type="number"
            step="0.1"
            min={0.1}
            max={5000}
            value={form.totalSiteAcres}
            onChange={(e) => setForm({ ...form, totalSiteAcres: Number(e.target.value) })}
            className="mt-1.5 w-full rounded-md border border-[#D4CFC5] bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#181A1F]"
          />
          {errors.totalSiteAcres && <p className="mt-1 text-xs text-[#A3302A]">{errors.totalSiteAcres}</p>}
        </div>

        <div>
          <label htmlFor="cfg-avenue" className="block text-xs font-medium text-[#373B42]">
            Main Boulevard Width (ft)
          </label>
          <input
            id="cfg-avenue"
            type="number"
            min={10}
            max={200}
            value={form.avenueWidthFt}
            onChange={(e) => setForm({ ...form, avenueWidthFt: Number(e.target.value) })}
            className="mt-1.5 w-full rounded-md border border-[#D4CFC5] bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#181A1F]"
          />
          {errors.avenueWidthFt && <p className="mt-1 text-xs text-[#A3302A]">{errors.avenueWidthFt}</p>}
        </div>

        <div>
          <label htmlFor="cfg-hours" className="block text-xs font-medium text-[#373B42]">
            Pavilion Hours
          </label>
          <input
            id="cfg-hours"
            type="text"
            maxLength={100}
            value={form.pavilionHours}
            onChange={(e) => setForm({ ...form, pavilionHours: e.target.value })}
            className="mt-1.5 w-full rounded-md border border-[#D4CFC5] bg-white px-3 py-2 text-sm text-[#181A1F]"
          />
          {errors.pavilionHours && <p className="mt-1 text-xs text-[#A3302A]">{errors.pavilionHours}</p>}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="cfg-address" className="block text-xs font-medium text-[#373B42]">
            Sales Gallery Address
          </label>
          <input
            id="cfg-address"
            type="text"
            maxLength={160}
            value={form.salesAddress}
            onChange={(e) => setForm({ ...form, salesAddress: e.target.value })}
            className="mt-1.5 w-full rounded-md border border-[#D4CFC5] bg-white px-3 py-2 text-sm text-[#181A1F]"
          />
          {errors.salesAddress && <p className="mt-1 text-xs text-[#A3302A]">{errors.salesAddress}</p>}
        </div>

        <div>
          <label htmlFor="cfg-phone" className="block text-xs font-medium text-[#373B42]">
            Public Contact Phone
          </label>
          <input
            id="cfg-phone"
            type="text"
            maxLength={32}
            value={form.contactPhone}
            onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
            className="mt-1.5 w-full rounded-md border border-[#D4CFC5] bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#181A1F]"
          />
          {errors.contactPhone && <p className="mt-1 text-xs text-[#A3302A]">{errors.contactPhone}</p>}
        </div>

        <div>
          <label htmlFor="cfg-email" className="block text-xs font-medium text-[#373B42]">
            Public Contact Email
          </label>
          <input
            id="cfg-email"
            type="email"
            maxLength={120}
            value={form.contactEmail}
            onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
            className="mt-1.5 w-full rounded-md border border-[#D4CFC5] bg-white px-3 py-2 text-sm text-[#181A1F]"
          />
          {errors.contactEmail && <p className="mt-1 text-xs text-[#A3302A]">{errors.contactEmail}</p>}
        </div>
      </div>

      <div className="mt-8 flex flex-col-reverse gap-2.5 border-t border-[#E6E2D9] pt-5 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
        <button
          type="button"
          onClick={() => {
            setForm(initialMeta);
            setErrors({});
            setSaveError(null);
          }}
          className="w-full rounded-md border border-[#D4CFC5] bg-white px-4 py-2.5 text-xs font-medium text-[#181A1F] hover:bg-[#EFECE6] sm:w-auto sm:py-2"
        >
          Revert Changes
        </button>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#1B4332] px-5 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#143426] disabled:opacity-60 sm:w-auto sm:py-2"
        >
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{saving ? 'Saving…' : 'Save Estate Settings'}</span>
        </button>
      </div>
    </form>
  );
}
