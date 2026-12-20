import { Bookmark, GitCompareArrows, LocateFixed, Navigation, Phone, X } from 'lucide-react';
import type { Plot, UnitSystem } from '../types/plot';
import {
  formatArea,
  formatCents,
  formatCurrency,
  formatDimensions,
  formatLength,
  formatRate,
  getPlotBuildableRectFt,
  getPlotPerimeterFt,
  getPlotPricing,
  sqFtToSqM,
} from '../utils/plotMath';
import { PlotBlueprintSvg } from './PlotBlueprintSvg';
import { WhatsAppIcon } from './WhatsAppIcon';
import {
  buildPhoneCallUrl,
  buildPlotWhatsAppMessage,
  buildWhatsAppUrl,
  WHATSAPP_RAW_NUMBER,
} from '../utils/whatsapp';
import { buildGoogleMapsDirectionsUrl } from '../utils/directions';

interface PlotInspectorProps {
  plot: Plot;
  unit: UnitSystem;
  brandName?: string;
  isSaved: boolean;
  isCompared: boolean;
  compareLimitReached: boolean;
  docked?: boolean;
  onClose: () => void;
  onFocusCamera: () => void;
  onToggleSave: (plotId: string) => void;
  onToggleCompare: (plotId: string) => void;
  onReserveInquiry: (plotId: string) => void;
}

const STATUS_META = {
  available: { label: 'Available', textClass: 'text-[#1B4332]', dotClass: 'bg-[#2F6F4E]' },
  reserved: { label: 'Reserved', textClass: 'text-[#8E5918]', dotClass: 'bg-[#C99242]' },
  sold: { label: 'Sold', textClass: 'text-[#5C626A]', dotClass: 'bg-[#8F969E]' },
};

export function PlotInspector({
  plot,
  unit,
  brandName = 'Sabari Garden',
  isSaved,
  isCompared,
  compareLimitReached,
  docked = false,
  onClose,
  onFocusCamera,
  onToggleSave,
  onToggleCompare,
  onReserveInquiry,
}: PlotInspectorProps) {
  const pricing = getPlotPricing(plot);
  const buildable = getPlotBuildableRectFt(plot);
  const statusMeta = STATUS_META[plot.status];
  const perimeter = getPlotPerimeterFt(plot);

  const content = (
    <aside
      aria-label={`Details for Plot ${plot.id}`}
      className={
        docked
          ? 'flex h-full w-full flex-col bg-[#FAF9F6]'
          : 'flex max-h-[85vh] w-full max-w-lg flex-col rounded-t-xl border-t border-[#D6D1C7] bg-[#FAF9F6] shadow-2xl'
      }
      onClick={(e) => e.stopPropagation()}
    >
      {/* Mobile bottom-sheet grab handle */}
      {!docked && (
        <div className="flex justify-center pt-2 pb-1" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-[#CFCAC0]" />
        </div>
      )}

      {/* Header */}
      <div className={`flex items-start justify-between border-b border-[#E5E1D8] px-4 sm:px-5 ${docked ? 'py-4' : 'py-3'}`}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#575B64]">
            <span>{plot.block} Block</span>
            <span aria-hidden="true">·</span>
            <span>{plot.phase}</span>
            <span aria-hidden="true">·</span>
            <span className={`font-medium ${statusMeta.textClass}`}>
              {statusMeta.label}
            </span>
          </div>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#181A1F] sm:text-2xl">
            {plot.isCommercial ? `Shop ${plot.id}` : `Plot ${plot.id}`}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close plot details"
          className="shrink-0 rounded-md p-2 text-[#575B64] transition-colors hover:bg-[#ECE9E2] hover:text-[#181A1F]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Scrollable Inspector Body */}
      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4 sm:px-5">
        <p className="text-sm leading-relaxed text-[#4F535C]">{plot.description}</p>

        {/* Action row: Focus 3D, Save, Compare */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onFocusCamera}
            className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-[#D4CFC5] bg-white px-2 py-2 text-[11px] font-medium text-[#181A1F] transition-colors hover:bg-[#F2F0EB] whitespace-nowrap sm:gap-1.5 sm:px-3 sm:text-xs"
          >
            <LocateFixed className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Focus 3D</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleSave(plot.id)}
            aria-pressed={isSaved}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
              isSaved
                ? 'border-[#1B4332] bg-[#1B4332] text-white'
                : 'border-[#D4CFC5] bg-white text-[#181A1F] hover:bg-[#F2F0EB]'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isSaved ? 'Saved' : 'Save'}</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleCompare(plot.id)}
            disabled={!isCompared && compareLimitReached}
            aria-pressed={isCompared}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-45 ${
              isCompared
                ? 'border-[#181A1F] bg-[#181A1F] text-white'
                : 'border-[#D4CFC5] bg-white text-[#181A1F] hover:bg-[#F2F0EB]'
            }`}
          >
            <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isCompared ? 'Added' : 'Compare'}</span>
          </button>
        </div>

        {/* Dynamic 2D Survey Blueprint SVG */}
        <div>
          <h3 className="mb-2 text-xs font-semibold tracking-wide text-[#4E535C]">
            Survey Blueprint ({unit === 'ft' ? 'Imperial' : 'Metric'})
          </h3>
          <PlotBlueprintSvg plot={plot} unit={unit} />
        </div>

        {/* Dimensions & Orientation Table */}
        <div>
          <h3 className="mb-2 text-xs font-semibold tracking-wide text-[#4E535C]">
            Dimensions & Site Profile
          </h3>
          <dl className="divide-y divide-[#EAE6DE] border-y border-[#EAE6DE] text-xs">
            {[
              ['Frontage × Depth', formatDimensions(plot.frontageFt, plot.depthFt, unit)],
              ['Total Parcel Area', `${formatArea(pricing.areaSqFt, unit)} (${sqFtToSqM(pricing.areaSqFt).toFixed(2)} sq.m)`],
              ['Area in Cents', formatCents(pricing.areaSqFt)],
              ['Perimeter', formatLength(perimeter, unit)],
              ['Buildable Envelope', `${formatLength(buildable.widthFt, unit)} × ${formatLength(buildable.depthFt, unit)}`],
              ['Max Floor Area (FAR ' + plot.maxFar + ')', formatArea(pricing.maxBuildableFloorSqFt, unit)],
              ['Facing Orientation', plot.facing + (plot.isCorner ? ' (Corner)' : '')],
              ['Road Frontage', `${formatLength(plot.roadWidthFt, unit, 0)} Tar Road`],
              ['Elevation / Stories', `${formatLength(plot.elevationFt, unit, 0)} · Up to ${plot.maxStories} levels`],
              ['Soil Classification', plot.soilType],
            ].map(([label, val]) => (
              <div key={label} className="flex items-start justify-between py-2 gap-3">
                <dt className="shrink-0 text-[#5E626B]">{label}</dt>
                <dd className="min-w-0 break-words font-mono font-medium tabular-nums text-[#181A1F] text-right">
                  {val}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Pricing Breakdown */}
        <div>
          <h3 className="mb-2 text-xs font-semibold tracking-wide text-[#4E535C]">
            Pricing Estimate
          </h3>
          <dl className="divide-y divide-[#EAE6DE] border-y border-[#EAE6DE] text-xs">
            <div className="flex items-center justify-between py-2">
              <dt className="text-[#5E626B]">Base Rate</dt>
              <dd className="font-mono tabular-nums text-[#181A1F]">
                {formatRate(plot.pricePerSqFt, unit)}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2">
              <dt className="text-[#5E626B]">Base Land Price</dt>
              <dd className="font-mono tabular-nums text-[#181A1F]">
                {formatCurrency(pricing.basePrice)}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2">
              <dt className="text-[#5E626B]">
                Location Premium ({plot.premiumPct}%)
              </dt>
              <dd className="font-mono tabular-nums text-[#181A1F]">
                {formatCurrency(pricing.premiumAmount)}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5 text-sm font-semibold text-[#181A1F]">
              <dt>Total Estimated Price</dt>
              <dd className="font-mono tabular-nums">{formatCurrency(pricing.totalPrice)}</dd>
            </div>
          </dl>
          <p className="mt-2 text-[11px] text-[#6B7079]">
            Est. closing &amp; registration (~4.5%): <span className="font-mono tabular-nums">{formatCurrency(pricing.estimatedRegistration)}</span>
          </p>
        </div>
      </div>

      {/* Footer Primary Actions */}
      <div className="space-y-2 border-t border-[#E5E1D8] bg-white px-4 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-5">
        <button
          type="button"
          onClick={() => onReserveInquiry(plot.id)}
          className="w-full rounded-md bg-[#1B4332] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#143426] disabled:bg-[#8E939B]"
        >
          {plot.status === 'available'
            ? `Schedule Visit for ${plot.isCommercial ? `Shop ${plot.id}` : `Plot ${plot.id}`}`
            : plot.status === 'reserved'
              ? `Join Waitlist for ${plot.isCommercial ? `Shop ${plot.id}` : `Plot ${plot.id}`}`
              : `Inquire About Similar Plots`}
        </button>
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
          <a
            href={buildGoogleMapsDirectionsUrl()}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Get Google Maps directions to Sabari Garden"
            className="inline-flex w-full items-center justify-center gap-1 rounded-md border border-[#D4CFC5] bg-white px-2 py-2.5 text-[11px] font-semibold text-[#181A1F] transition-colors hover:bg-[#F2F0EB] whitespace-nowrap sm:gap-1.5 sm:px-3 sm:text-xs"
          >
            <Navigation className="h-3.5 w-3.5 shrink-0 text-[#1B4332]" aria-hidden="true" />
            <span>Directions</span>
          </a>
          <a
            href={buildPhoneCallUrl()}
            aria-label={`Call ${WHATSAPP_RAW_NUMBER} for enquiries`}
            className="inline-flex w-full items-center justify-center gap-1 rounded-md border border-[#1B4332] bg-white px-2 py-2.5 text-[11px] font-semibold text-[#1B4332] transition-colors hover:bg-[#F1F6F3] whitespace-nowrap sm:gap-1.5 sm:px-3 sm:text-xs"
          >
            <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Call</span>
          </a>
          <a
            href={buildWhatsAppUrl(
              buildPlotWhatsAppMessage(
                plot,
                brandName,
                formatArea(pricing.areaSqFt, unit),
                formatCurrency(pricing.totalPrice),
              ),
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-1 rounded-md border border-[#1E8E4E] bg-[#1E8E4E] px-2 py-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#17733F] whitespace-nowrap sm:gap-1.5 sm:px-3 sm:text-xs"
          >
            <WhatsAppIcon className="h-3.5 w-3.5 shrink-0" />
            <span>WhatsApp</span>
          </a>
        </div>
      </div>
    </aside>
  );

  if (docked) return content;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Plot ${plot.id} details`}
    >
      {content}
    </div>
  );
}
