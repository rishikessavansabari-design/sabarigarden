import { Trash2, X } from 'lucide-react';
import type { Plot, UnitSystem } from '../types/plot';
import {
  formatArea,
  formatCurrency,
  formatDimensions,
  formatLength,
  formatRate,
  getPlotBuildableRectFt,
  getPlotPricing,
} from '../utils/plotMath';

interface CompareDrawerProps {
  open: boolean;
  plots: Plot[];
  unit: UnitSystem;
  onClose: () => void;
  onRemove: (plotId: string) => void;
  onInspect: (plotId: string) => void;
  onClear: () => void;
}

export function CompareDrawer({
  open,
  plots,
  unit,
  onClose,
  onRemove,
  onInspect,
  onClear,
}: CompareDrawerProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Compare selected plots"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-lg border border-[#D4CFC5] bg-[#FAF9F6] shadow-2xl flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E1D8] px-4 py-3 sm:px-6 sm:py-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[#181A1F] sm:text-lg">
              Plot Comparison ({plots.length} of 3)
            </h2>
            <p className="text-[11px] text-[#5E626B] sm:text-xs">
              Side-by-side surveyed dimensions, setbacks, and pricing estimates
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {plots.length > 0 && (
              <button
                type="button"
                onClick={onClear}
                className="rounded-md px-2.5 py-1.5 text-xs font-medium text-[#5E626B] hover:bg-[#ECEAE4] hover:text-[#181A1F] sm:px-3"
              >
                Clear all
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close comparison dialog"
              className="rounded-md p-2 text-[#575B64] hover:bg-[#ECEAE4] hover:text-[#181A1F]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="overflow-auto p-3 sm:p-6">
          {plots.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-[#181A1F]">No plots selected for comparison</p>
              <p className="mt-1 text-xs text-[#5E626B]">
                Select up to 3 plots from the 3D masterplan or the Plot Ledger below to compare them side by side.
              </p>
            </div>
          ) : (
            <table className="w-full min-w-[520px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DFDBD2]">
                  <th className="sticky left-0 z-10 min-w-[130px] bg-[#FAF9F6] py-3 pr-3 text-left text-xs font-semibold text-[#5E626B] sm:w-44 sm:pr-4">
                    Specification
                  </th>
                  {plots.map((plot) => (
                    <th key={plot.id} className="px-3 py-3 text-left align-top">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onInspect(plot.id);
                            onClose();
                          }}
                          className="text-base font-semibold text-[#1B4332] hover:underline"
                        >
                          Plot {plot.id}
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemove(plot.id)}
                          aria-label={`Remove Plot ${plot.id} from comparison`}
                          className="rounded p-1 text-[#70757E] hover:bg-[#ECEAE4] hover:text-[#181A1F]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <div className="mt-0.5 text-xs font-normal capitalize text-[#5E626B]">
                        {plot.block} Block · {plot.status}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE6DE] text-xs">
                {[
                  {
                    label: 'Dimensions (W × D)',
                    render: (p: Plot) => formatDimensions(p.frontageFt, p.depthFt, unit),
                  },
                  {
                    label: 'Total Area',
                    render: (p: Plot) => formatArea(getPlotPricing(p).areaSqFt, unit),
                  },
                  {
                    label: 'Buildable Footprint',
                    render: (p: Plot) => {
                      const b = getPlotBuildableRectFt(p);
                      return `${formatLength(b.widthFt, unit)} × ${formatLength(b.depthFt, unit)}`;
                    },
                  },
                  {
                    label: 'Front / Rear Setback',
                    render: (p: Plot) =>
                      `${formatLength(p.setbacksFt.front, unit)} / ${formatLength(p.setbacksFt.rear, unit)}`,
                  },
                  {
                    label: 'Max Buildable (FAR)',
                    render: (p: Plot) => formatArea(getPlotPricing(p).maxBuildableFloorSqFt, unit),
                  },
                  {
                    label: 'Facing',
                    render: (p: Plot) => `${p.facing}${p.isCorner ? ' (Corner)' : ''}`,
                  },
                  {
                    label: 'Park Facing',
                    render: (p: Plot) => (p.isParkFacing ? 'Yes' : 'No'),
                  },
                  {
                    label: 'Base Rate',
                    render: (p: Plot) => formatRate(p.pricePerSqFt, unit),
                  },
                  {
                    label: 'Location Premium',
                    render: (p: Plot) => `${p.premiumPct}%`,
                  },
                  {
                    label: 'Total Estimated Price',
                    bold: true,
                    render: (p: Plot) => formatCurrency(getPlotPricing(p).totalPrice),
                  },
                ].map((row) => (
                  <tr key={row.label}>
                    <td className="sticky left-0 z-10 bg-[#FAF9F6] py-3 pr-3 text-[#5E626B] sm:pr-4">{row.label}</td>
                    {plots.map((plot) => (
                      <td
                        key={plot.id}
                        className={`px-3 py-3 font-mono tabular-nums text-[#181A1F] ${
                          row.bold ? 'text-sm font-semibold' : ''
                        }`}
                      >
                        {row.render(plot)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
