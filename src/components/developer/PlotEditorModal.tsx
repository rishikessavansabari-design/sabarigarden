import { useMemo, useState } from 'react';
import { AlertTriangle, Save, X } from 'lucide-react';
import { CENTRAL_PARK_ZONE } from '../../data/plots';
import type { Plot, PlotBlock, PlotFacing, PlotStatus, RoadSegment, UnitSystem } from '../../types/plot';
import {
  findPlotOverlaps,
  sanitizePlot,
  validateCustomPlot,
} from '../../utils/developerValidation';
import {
  formatArea,
  formatCurrency,
  getPlotBuildableRectFt,
  getPlotPricing,
  getRoadBoundsFt,
} from '../../utils/plotMath';
import { PlotBlueprintSvg } from '../PlotBlueprintSvg';

interface PlotEditorModalProps {
  plot: Plot;
  isEditing: boolean;
  existingPlots: Plot[];
  roads: RoadSegment[];
  unit: UnitSystem;
  onCancel: () => void;
  onSave: (plot: Plot, isEditing: boolean) => Promise<void>;
}

const FACING_OPTIONS: PlotFacing[] = [
  'North',
  'South',
  'East',
  'West',
  'North-East',
  'North-West',
  'South-East',
  'South-West',
];

export function PlotEditorModal({
  plot: initialPlot,
  isEditing,
  existingPlots,
  roads,
  unit,
  onCancel,
  onSave,
}: PlotEditorModalProps) {
  const [form, setForm] = useState<Plot>(initialPlot);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const sanitizedPreview = useMemo(() => sanitizePlot(form), [form]);
  const restrictedZones = useMemo(
    () => [CENTRAL_PARK_ZONE, ...roads.map(getRoadBoundsFt)],
    [roads],
  );
  const overlapWarnings = useMemo(
    () => findPlotOverlaps(sanitizedPreview, existingPlots, restrictedZones),
    [sanitizedPreview, existingPlots, restrictedZones],
  );
  const pricing = useMemo(() => getPlotPricing(sanitizedPreview), [sanitizedPreview]);
  const buildable = useMemo(() => getPlotBuildableRectFt(sanitizedPreview), [sanitizedPreview]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const clean = sanitizePlot(form);
    const existingIds = existingPlots.map((p) => p.id);
    const validation = validateCustomPlot(clean, existingIds, isEditing);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSaving(true);
    try {
      await onSave(clean, isEditing);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to save plot.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[rgba(24,26,31,0.55)] p-2 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="plot-editor-title"
    >
      <div className="my-2 w-full max-w-4xl rounded-lg border border-[#D4CFC5] bg-[#FAF9F6] shadow-xl sm:my-4">
        <div className="flex items-start justify-between gap-2 border-b border-[#E4E0D7] px-4 py-3 sm:items-center sm:px-6 sm:py-4">
          <div className="min-w-0">
            <h2 id="plot-editor-title" className="text-base font-semibold text-[#181A1F] sm:text-lg">
              {isEditing ? `Edit Plot ${initialPlot.id}` : 'Add New Plot'}
            </h2>
            <p className="text-xs text-[#575B64]">
              Configure coordinates (in feet relative to Central Park center 0,0), dimensions, setbacks, and pricing.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close plot editor"
            className="shrink-0 rounded-md p-2 text-[#575B64] hover:bg-[#ECE9E2] hover:text-[#181A1F]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 p-4 sm:p-6 lg:grid-cols-12" noValidate>
          {/* Left form fields */}
          <div className="space-y-5 lg:col-span-8">
            {submitError && (
              <div role="alert" className="rounded-md border border-[#E5B8B5] bg-[#FDF3F2] px-4 py-2.5 text-xs text-[#8C2620]">
                {submitError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <label htmlFor="pe-id" className="block text-xs font-medium text-[#373B42]">
                  Plot ID *
                </label>
                <input
                  id="pe-id"
                  type="text"
                  maxLength={24}
                  disabled={isEditing}
                  value={form.id}
                  onChange={(e) => setForm({ ...form, id: e.target.value })}
                  className="mt-1 w-full rounded-md border border-[#D4CFC5] bg-white px-3 py-1.5 font-mono text-sm text-[#181A1F] disabled:bg-[#ECE9E2] disabled:text-[#666B73]"
                />
                {errors.id && <p className="mt-1 text-[11px] text-[#A3302A]">{errors.id}</p>}
              </div>

              <div>
                <label htmlFor="pe-block" className="block text-xs font-medium text-[#373B42]">
                  Block
                </label>
                <select
                  id="pe-block"
                  value={form.block}
                  onChange={(e) => setForm({ ...form, block: e.target.value as PlotBlock })}
                  className="mt-1 w-full rounded-md border border-[#D4CFC5] bg-white px-2.5 py-1.5 text-sm text-[#181A1F]"
                >
                  <option value="North">North</option>
                  <option value="East">East</option>
                  <option value="West">West</option>
                  <option value="South">South</option>
                </select>
              </div>

              <div>
                <label htmlFor="pe-phase" className="block text-xs font-medium text-[#373B42]">
                  Phase
                </label>
                <select
                  id="pe-phase"
                  value={form.phase}
                  onChange={(e) => setForm({ ...form, phase: e.target.value as 'Phase I' | 'Phase II' })}
                  className="mt-1 w-full rounded-md border border-[#D4CFC5] bg-white px-2.5 py-1.5 text-sm text-[#181A1F]"
                >
                  <option value="Phase I">Phase I</option>
                  <option value="Phase II">Phase II</option>
                </select>
              </div>

              <div>
                <label htmlFor="pe-status" className="block text-xs font-medium text-[#373B42]">
                  Status
                </label>
                <select
                  id="pe-status"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as PlotStatus })}
                  className="mt-1 w-full rounded-md border border-[#D4CFC5] bg-white px-2.5 py-1.5 text-sm text-[#181A1F]"
                >
                  <option value="available">Available</option>
                  <option value="reserved">Reserved</option>
                  <option value="sold">Sold</option>
                </select>
              </div>
            </div>

            <div className="border-t border-[#E6E2D9] pt-4">
              <h3 className="text-xs font-semibold text-[#181A1F]">Masterplan Placement &amp; Footprint (ft)</h3>
              <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <label htmlFor="pe-cx" className="block text-[11px] font-medium text-[#4F535C]">Center X (ft)</label>
                  <input
                    id="pe-cx"
                    type="number"
                    step="0.5"
                    value={form.centerXFt}
                    onChange={(e) => setForm({ ...form, centerXFt: Number(e.target.value) })}
                    className="mt-1 w-full rounded-md border border-[#D4CFC5] bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums"
                  />
                  {errors.centerXFt && <p className="mt-1 text-[11px] text-[#A3302A]">{errors.centerXFt}</p>}
                </div>
                <div>
                  <label htmlFor="pe-cz" className="block text-[11px] font-medium text-[#4F535C]">Center Z (ft)</label>
                  <input
                    id="pe-cz"
                    type="number"
                    step="0.5"
                    value={form.centerZFt}
                    onChange={(e) => setForm({ ...form, centerZFt: Number(e.target.value) })}
                    className="mt-1 w-full rounded-md border border-[#D4CFC5] bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums"
                  />
                  {errors.centerZFt && <p className="mt-1 text-[11px] text-[#A3302A]">{errors.centerZFt}</p>}
                </div>
                <div>
                  <label htmlFor="pe-sx" className="block text-[11px] font-medium text-[#4F535C]">Width X (ft)</label>
                  <input
                    id="pe-sx"
                    type="number"
                    step="1"
                    value={form.sizeXFt}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setForm({
                        ...form,
                        sizeXFt: next,
                        frontageFt: form.roadSide === 'north' || form.roadSide === 'south' ? next : form.frontageFt,
                        depthFt: form.roadSide === 'east' || form.roadSide === 'west' ? next : form.depthFt,
                      });
                    }}
                    className="mt-1 w-full rounded-md border border-[#D4CFC5] bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums"
                  />
                  {errors.sizeXFt && <p className="mt-1 text-[11px] text-[#A3302A]">{errors.sizeXFt}</p>}
                </div>
                <div>
                  <label htmlFor="pe-sz" className="block text-[11px] font-medium text-[#4F535C]">Length Z (ft)</label>
                  <input
                    id="pe-sz"
                    type="number"
                    step="1"
                    value={form.sizeZFt}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setForm({
                        ...form,
                        sizeZFt: next,
                        depthFt: form.roadSide === 'north' || form.roadSide === 'south' ? next : form.depthFt,
                        frontageFt: form.roadSide === 'east' || form.roadSide === 'west' ? next : form.frontageFt,
                      });
                    }}
                    className="mt-1 w-full rounded-md border border-[#D4CFC5] bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums"
                  />
                  {errors.sizeZFt && <p className="mt-1 text-[11px] text-[#A3302A]">{errors.sizeZFt}</p>}
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <label htmlFor="pe-frontage" className="block text-[11px] font-medium text-[#4F535C]">Frontage (ft)</label>
                  <input
                    id="pe-frontage"
                    type="number"
                    value={form.frontageFt}
                    onChange={(e) => setForm({ ...form, frontageFt: Number(e.target.value) })}
                    className="mt-1 w-full rounded-md border border-[#D4CFC5] bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="pe-depth" className="block text-[11px] font-medium text-[#4F535C]">Depth (ft)</label>
                  <input
                    id="pe-depth"
                    type="number"
                    value={form.depthFt}
                    onChange={(e) => setForm({ ...form, depthFt: Number(e.target.value) })}
                    className="mt-1 w-full rounded-md border border-[#D4CFC5] bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="pe-roadside" className="block text-[11px] font-medium text-[#4F535C]">Road Side</label>
                  <select
                    id="pe-roadside"
                    value={form.roadSide}
                    onChange={(e) => setForm({ ...form, roadSide: e.target.value as Plot['roadSide'] })}
                    className="mt-1 w-full rounded-md border border-[#D4CFC5] bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="north">North</option>
                    <option value="south">South</option>
                    <option value="east">East</option>
                    <option value="west">West</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="pe-facing" className="block text-[11px] font-medium text-[#4F535C]">Facing</label>
                  <select
                    id="pe-facing"
                    value={form.facing}
                    onChange={(e) => setForm({ ...form, facing: e.target.value as PlotFacing })}
                    className="mt-1 w-full rounded-md border border-[#D4CFC5] bg-white px-2.5 py-1.5 text-xs"
                  >
                    {FACING_OPTIONS.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="border-t border-[#E6E2D9] pt-4">
              <h3 className="text-xs font-semibold text-[#181A1F]">Pricing, Zoning &amp; Setbacks</h3>
              <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <label htmlFor="pe-rate" className="block text-[11px] font-medium text-[#4F535C]">Rate (₹ / sq.ft)</label>
                  <input
                    id="pe-rate"
                    type="number"
                    value={form.pricePerSqFt}
                    onChange={(e) => setForm({ ...form, pricePerSqFt: Number(e.target.value) })}
                    className="mt-1 w-full rounded-md border border-[#D4CFC5] bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums"
                  />
                  {errors.pricePerSqFt && <p className="mt-1 text-[11px] text-[#A3302A]">{errors.pricePerSqFt}</p>}
                </div>
                <div>
                  <label htmlFor="pe-prem" className="block text-[11px] font-medium text-[#4F535C]">Premium (%)</label>
                  <input
                    id="pe-prem"
                    type="number"
                    value={form.premiumPct}
                    onChange={(e) => setForm({ ...form, premiumPct: Number(e.target.value) })}
                    className="mt-1 w-full rounded-md border border-[#D4CFC5] bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="pe-far" className="block text-[11px] font-medium text-[#4F535C]">Max FAR</label>
                  <input
                    id="pe-far"
                    type="number"
                    step="0.05"
                    value={form.maxFar}
                    onChange={(e) => setForm({ ...form, maxFar: Number(e.target.value) })}
                    className="mt-1 w-full rounded-md border border-[#D4CFC5] bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="pe-stories" className="block text-[11px] font-medium text-[#4F535C]">Max Stories</label>
                  <input
                    id="pe-stories"
                    type="number"
                    min={1}
                    max={12}
                    value={form.maxStories}
                    onChange={(e) => setForm({ ...form, maxStories: Number(e.target.value) })}
                    className="mt-1 w-full rounded-md border border-[#D4CFC5] bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums"
                  />
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
                {(['front', 'rear', 'left', 'right'] as const).map((side) => (
                  <div key={side}>
                    <label htmlFor={`pe-sb-${side}`} className="block text-[11px] font-medium capitalize text-[#4F535C]">
                      {side} Setback (ft)
                    </label>
                    <input
                      id={`pe-sb-${side}`}
                      type="number"
                      min={0}
                      max={100}
                      value={form.setbacksFt[side]}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          setbacksFt: { ...form.setbacksFt, [side]: Number(e.target.value) },
                        })
                      }
                      className="mt-1 w-full rounded-md border border-[#D4CFC5] bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums"
                    />
                  </div>
                ))}
              </div>
              {errors.setbacksFt && <p className="mt-1 text-[11px] text-[#A3302A]">{errors.setbacksFt}</p>}

              <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="pe-roadw" className="block text-[11px] font-medium text-[#4F535C]">Road Width (ft)</label>
                  <input
                    id="pe-roadw"
                    type="number"
                    value={form.roadWidthFt}
                    onChange={(e) => setForm({ ...form, roadWidthFt: Number(e.target.value) })}
                    className="mt-1 w-full rounded-md border border-[#D4CFC5] bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="pe-elev" className="block text-[11px] font-medium text-[#4F535C]">Elevation (ft)</label>
                  <input
                    id="pe-elev"
                    type="number"
                    value={form.elevationFt}
                    onChange={(e) => setForm({ ...form, elevationFt: Number(e.target.value) })}
                    className="mt-1 w-full rounded-md border border-[#D4CFC5] bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label htmlFor="pe-soil" className="block text-[11px] font-medium text-[#4F535C]">Soil Type</label>
                  <input
                    id="pe-soil"
                    type="text"
                    maxLength={80}
                    value={form.soilType}
                    onChange={(e) => setForm({ ...form, soilType: e.target.value })}
                    className="mt-1 w-full rounded-md border border-[#D4CFC5] bg-white px-2.5 py-1.5 text-xs"
                  />
                  {errors.soilType && <p className="mt-1 text-[11px] text-[#A3302A]">{errors.soilType}</p>}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-6 text-xs text-[#373B42]">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isCorner}
                    onChange={(e) => setForm({ ...form, isCorner: e.target.checked })}
                    className="h-3.5 w-3.5 accent-[#1B4332]"
                  />
                  <span>Corner Lot</span>
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isParkFacing}
                    onChange={(e) => setForm({ ...form, isParkFacing: e.target.checked })}
                    className="h-3.5 w-3.5 accent-[#1B4332]"
                  />
                  <span>Park Facing</span>
                </label>
              </div>
            </div>

            <div>
              <label htmlFor="pe-desc" className="block text-xs font-medium text-[#373B42]">
                Plot Description
              </label>
              <textarea
                id="pe-desc"
                rows={2}
                maxLength={400}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="mt-1 w-full rounded-md border border-[#D4CFC5] bg-white px-3 py-2 text-xs text-[#181A1F]"
              />
              {errors.description && <p className="mt-1 text-[11px] text-[#A3302A]">{errors.description}</p>}
            </div>
          </div>

          {/* Right live blueprint & overlap checks */}
          <div className="flex flex-col justify-between gap-4 border-t border-[#E6E2D9] pt-4 lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold text-[#181A1F]">Scaled 2D Blueprint Preview</p>
                <div className="mt-2 rounded-md border border-[#E0DCD2] bg-white p-2">
                  <PlotBlueprintSvg plot={sanitizedPreview} unit={unit} />
                </div>
              </div>

              <dl className="divide-y divide-[#E6E2D9] border-y border-[#E6E2D9] text-xs">
                <div className="flex justify-between py-2">
                  <dt className="text-[#575B64]">Gross Area</dt>
                  <dd className="font-mono font-medium tabular-nums text-[#181A1F]">
                    {formatArea(pricing.areaSqFt, unit)}
                  </dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-[#575B64]">Buildable Footprint</dt>
                  <dd className="font-mono font-medium tabular-nums text-[#181A1F]">
                    {formatArea(buildable.areaSqFt, unit)}
                  </dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-[#575B64]">Est. Total Price</dt>
                  <dd className="font-mono font-semibold tabular-nums text-[#1B4332]">
                    {formatCurrency(pricing.totalPrice)}
                  </dd>
                </div>
              </dl>

              {overlapWarnings.length > 0 ? (
                <div className="rounded-md border border-[#E6C594] bg-[#FDF6EA] p-3 text-xs text-[#7D4F15]">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Placement Overlap Warning</span>
                  </div>
                  <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-[11px]">
                    {overlapWarnings.slice(0, 4).map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="text-[11px] text-[#1B4332]">
                  Footprint is clear of the Central Park, roads, and neighboring plots.
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[#E6E2D9] pt-4">
              <button
                type="button"
                onClick={onCancel}
                className="rounded-md border border-[#D4CFC5] bg-white px-4 py-2 text-xs font-medium text-[#181A1F] hover:bg-[#EFECE6]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#1B4332] px-4 py-2 text-xs font-medium text-white hover:bg-[#143426] disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{saving ? 'Saving…' : isEditing ? 'Save Changes' : 'Add Plot'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
