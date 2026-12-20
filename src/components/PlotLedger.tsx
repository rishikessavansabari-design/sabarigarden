import { useMemo, useState } from 'react';
import { ArrowUpDown, Bookmark, GitCompareArrows, Search } from 'lucide-react';
import type { Plot, PlotBlock, PlotStatus, UnitSystem } from '../types/plot';
import {
  filterAndSortPlots,
  formatArea,
  formatCurrency,
  formatDimensions,
  formatLength,
  getPlotPricing,
} from '../utils/plotMath';

interface PlotLedgerProps {
  plots: Plot[];
  unit: UnitSystem;
  statusFilter: 'all' | PlotStatus;
  onStatusFilterChange: (next: 'all' | PlotStatus) => void;
  selectedPlotId: string | null;
  savedIds: string[];
  compareIds: string[];
  onInspectIn3D: (plotId: string) => void;
  onToggleSave: (plotId: string) => void;
  onToggleCompare: (plotId: string) => void;
  onOpenCompare: () => void;
}

const STATUS_TEXT: Record<PlotStatus, { label: string; colorClass: string }> = {
  available: { label: 'Available', colorClass: 'text-[#1B4332]' },
  reserved: { label: 'Reserved', colorClass: 'text-[#8E5918]' },
  sold: { label: 'Sold', colorClass: 'text-[#666B73]' },
};

export function PlotLedger({
  plots,
  unit,
  statusFilter,
  onStatusFilterChange,
  selectedPlotId,
  savedIds,
  compareIds,
  onInspectIn3D,
  onToggleSave,
  onToggleCompare,
  onOpenCompare,
}: PlotLedgerProps) {
  const [blockFilter, setBlockFilter] = useState<'all' | PlotBlock>('all');
  const [query, setQuery] = useState('');
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'id' | 'area' | 'price' | 'frontage'>('id');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const visiblePlots = useMemo(() => {
    const base = showSavedOnly ? plots.filter((p) => savedIds.includes(p.id)) : plots;
    return filterAndSortPlots(base, {
      status: statusFilter,
      block: blockFilter,
      query,
      sortBy,
      sortDir,
    });
  }, [plots, showSavedOnly, savedIds, statusFilter, blockFilter, query, sortBy, sortDir]);

  const handleSort = (col: 'id' | 'area' | 'price' | 'frontage') => {
    if (sortBy === col) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(col);
      setSortDir(col === 'id' ? 'asc' : 'desc');
    }
  };

  return (
    <section id="ledger" className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20 scroll-mt-16">
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between md:gap-6">
        <div className="max-w-xl">
          <h2 className="text-2xl font-semibold tracking-tight text-[#181A1F] sm:text-3xl">
            Masterplan Plot Ledger
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#575B64]">
            Browse all {plots.length} surveyed parcels with live unit conversion ({unit === 'ft' ? 'feet / sq.ft' : 'meters / sq.m'}), facing orientation, and estimated pricing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSavedOnly((prev) => !prev)}
            aria-pressed={showSavedOnly}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              showSavedOnly
                ? 'border-[#1B4332] bg-[#1B4332] text-white'
                : 'border-[#D4CFC5] bg-white text-[#181A1F] hover:bg-[#F2F0EB]'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Saved ({savedIds.length})</span>
          </button>

          <button
            type="button"
            onClick={onOpenCompare}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#181A1F] bg-[#181A1F] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#2C3038] whitespace-nowrap shrink-0"
          >
            <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Compare ({compareIds.length}/3)</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="mt-8 flex flex-col gap-3 border-y border-[#DFDBD2] py-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          {/* Status filter tabs */}
          <div className="flex max-w-full items-center gap-0.5 overflow-x-auto rounded-md bg-[#E9E6DE] p-0.5" role="group" aria-label="Ledger status filter">
            {(['all', 'available', 'reserved', 'sold'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => onStatusFilterChange(st)}
                className={`rounded px-2.5 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 sm:px-3 ${
                  statusFilter === st
                    ? 'bg-white text-[#181A1F] shadow-xs'
                    : 'text-[#575B64] hover:text-[#181A1F]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {/* Block filter select */}
          <label className="sr-only" htmlFor="block-filter">
            Filter by block
          </label>
          <select
            id="block-filter"
            value={blockFilter}
            onChange={(e) => setBlockFilter(e.target.value as 'all' | PlotBlock)}
            className="rounded-md border border-[#D4CFC5] bg-white px-3 py-1.5 text-xs font-medium text-[#181A1F]"
          >
            <option value="all">All Blocks</option>
            <option value="North">North Block (A)</option>
            <option value="East">East Block (B)</option>
            <option value="West">West Block (C)</option>
            <option value="South">South Block (D)</option>
          </select>
        </div>

        {/* Search input */}
        <div className="relative w-full lg:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6E737D]"
            aria-hidden="true"
          />
          <label htmlFor="plot-search" className="sr-only">
            Search plots by ID, facing, or dimension
          </label>
          <input
            id="plot-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ID, facing, or size..."
            className="w-full rounded-md border border-[#D4CFC5] bg-white py-1.5 pl-9 pr-3 text-xs text-[#181A1F] placeholder:text-[#7A7E87]"
          />
        </div>
      </div>

      {/* Results count */}
      <div className="mt-4 flex items-center justify-between text-xs text-[#5E626B]">
        <span>
          Showing <strong className="font-mono tabular-nums text-[#181A1F]">{visiblePlots.length}</strong> of {plots.length} parcels
        </span>
        {(statusFilter !== 'all' || blockFilter !== 'all' || query || showSavedOnly) && (
          <button
            type="button"
            onClick={() => {
              onStatusFilterChange('all');
              setBlockFilter('all');
              setQuery('');
              setShowSavedOnly(false);
            }}
            className="font-medium text-[#1B4332] hover:underline"
          >
            Reset filters
          </button>
        )}
      </div>

      {/* Responsive Cards (mobile <md) & Table (tablet/desktop md+) */}
      <div className="mt-3">
        {visiblePlots.length === 0 ? (
          <div className="border-y border-[#DFDBD2] py-14 text-center">
            <p className="text-sm font-medium text-[#181A1F]">No plots match your current filters</p>
            <p className="mt-1 text-xs text-[#5E626B]">
              Try clearing your search term or switching back to all statuses and blocks.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Plot Cards */}
            <div className="grid grid-cols-1 gap-3 md:hidden">
              {visiblePlots.map((plot) => {
                const pricing = getPlotPricing(plot);
                const statusInfo = STATUS_TEXT[plot.status];
                const isSelected = plot.id === selectedPlotId;
                const isSaved = savedIds.includes(plot.id);
                const isCompared = compareIds.includes(plot.id);

                return (
                  <article
                    key={plot.id}
                    className={`rounded-lg border p-3.5 transition-colors ${
                      isSelected
                        ? 'border-[#1B4332] bg-[#E5ECE6]'
                        : 'border-[#DCD7CD] bg-[#FAF9F6]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-[#181A1F]">
                            {plot.isCommercial ? `Shop ${plot.id}` : `Plot ${plot.id}`}
                          </span>
                          <span className={`text-[11px] font-medium ${statusInfo.colorClass}`}>
                            {statusInfo.label}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#575B64]">
                          {plot.block} Block · {plot.phase} · {plot.facing} · {formatLength(plot.roadWidthFt, unit, 0)} rd
                        </p>
                      </div>
                      <p className="shrink-0 font-mono text-sm font-semibold tabular-nums text-[#181A1F]">
                        {formatCurrency(pricing.totalPrice)}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-3 border-t border-[#E6E2D9] pt-2.5 text-[11px]">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono tabular-nums text-[#373B42]">
                        <span>{formatDimensions(plot.frontageFt, plot.depthFt, unit)}</span>
                        <span className="text-[#9E9B92]" aria-hidden="true">·</span>
                        <span>{formatArea(pricing.areaSqFt, unit)}</span>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onInspectIn3D(plot.id)}
                        className="flex-1 rounded-md border border-[#1B4332] bg-[#1B4332] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#143426]"
                      >
                        Inspect 3D
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleCompare(plot.id)}
                        disabled={!isCompared && compareIds.length >= 3}
                        aria-label={`${isCompared ? 'Remove' : 'Add'} Plot ${plot.id} ${isCompared ? 'from' : 'to'} comparison`}
                        aria-pressed={isCompared}
                        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border transition-colors disabled:opacity-40 ${
                          isCompared
                            ? 'border-[#181A1F] bg-[#181A1F] text-white'
                            : 'border-[#D4CFC5] bg-white text-[#4F535C] hover:bg-[#F1EFEA]'
                        }`}
                      >
                        <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleSave(plot.id)}
                        aria-label={`${isSaved ? 'Unsave' : 'Save'} Plot ${plot.id}`}
                        aria-pressed={isSaved}
                        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border transition-colors ${
                          isSaved
                            ? 'border-[#1B4332] bg-[#1B4332] text-white'
                            : 'border-[#D4CFC5] bg-white text-[#4F535C] hover:bg-[#F1EFEA]'
                        }`}
                      >
                        <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Desktop Sortable Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#D6D1C7] text-xs font-semibold text-[#5A5E67]">
                    <th className="py-3 pr-3">
                  <button
                    type="button"
                    onClick={() => handleSort('id')}
                    className="inline-flex items-center gap-1 hover:text-[#181A1F]"
                  >
                    <span>Plot</span>
                    <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="px-3 py-3">Block / Phase</th>
                <th className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => handleSort('frontage')}
                    className="inline-flex items-center gap-1 hover:text-[#181A1F]"
                  >
                    <span>Dimensions</span>
                    <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => handleSort('area')}
                    className="inline-flex items-center gap-1 hover:text-[#181A1F]"
                  >
                    <span>Area</span>
                    <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="px-3 py-3">Facing / Road</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('price')}
                    className="ml-auto inline-flex items-center gap-1 hover:text-[#181A1F]"
                  >
                    <span>Total Price</span>
                    <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="py-3 pl-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E0D7]">
              {visiblePlots.map((plot) => {
                const pricing = getPlotPricing(plot);
                const statusInfo = STATUS_TEXT[plot.status];
                const isSelected = plot.id === selectedPlotId;
                const isSaved = savedIds.includes(plot.id);
                const isCompared = compareIds.includes(plot.id);

                return (
                  <tr
                    key={plot.id}
                    className={`transition-colors ${
                      isSelected ? 'bg-[#E5ECE6]' : 'hover:bg-[#ECEAE3]/60'
                    }`}
                  >
                    <td className="py-3.5 pr-3 font-semibold text-[#181A1F] whitespace-nowrap">
                      {plot.id}
                    </td>
                    <td className="px-3 py-3.5 text-xs text-[#575B64] whitespace-nowrap">
                      {plot.block}
                      <span aria-hidden="true" className="mx-1.5 text-[#A5A198]">·</span>
                      {plot.phase}
                    </td>
                    <td className="px-3 py-3.5 font-mono text-xs tabular-nums text-[#181A1F] whitespace-nowrap">
                      {formatDimensions(plot.frontageFt, plot.depthFt, unit)}
                    </td>
                    <td className="px-3 py-3.5 font-mono text-xs tabular-nums text-[#181A1F] whitespace-nowrap">
                      {formatArea(pricing.areaSqFt, unit)}
                    </td>
                    <td className="px-3 py-3.5 text-xs text-[#4F535C] whitespace-nowrap">
                      {plot.facing}
                      <span aria-hidden="true" className="mx-1.5 text-[#A5A198]">·</span>
                      {formatLength(plot.roadWidthFt, unit, 0)} rd
                    </td>
                    <td className={`px-3 py-3.5 text-xs font-medium whitespace-nowrap ${statusInfo.colorClass}`}>
                      {statusInfo.label}
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono text-xs font-semibold tabular-nums text-[#181A1F] whitespace-nowrap">
                      {formatCurrency(pricing.totalPrice)}
                    </td>
                    <td className="py-3.5 pl-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onInspectIn3D(plot.id)}
                          className="rounded border border-[#D4CFC5] bg-white px-2.5 py-1 text-xs font-medium text-[#1B4332] transition-colors hover:bg-[#1B4332] hover:text-white"
                        >
                          Inspect 3D
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleCompare(plot.id)}
                          disabled={!isCompared && compareIds.length >= 3}
                          aria-label={`${isCompared ? 'Remove' : 'Add'} Plot ${plot.id} ${isCompared ? 'from' : 'to'} comparison`}
                          aria-pressed={isCompared}
                          className={`rounded border p-1.5 transition-colors disabled:opacity-40 ${
                            isCompared
                              ? 'border-[#181A1F] bg-[#181A1F] text-white'
                              : 'border-[#D4CFC5] bg-white text-[#4F535C] hover:bg-[#F1EFEA]'
                          }`}
                        >
                          <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleSave(plot.id)}
                          aria-label={`${isSaved ? 'Unsave' : 'Save'} Plot ${plot.id}`}
                          aria-pressed={isSaved}
                          className={`rounded border p-1.5 transition-colors ${
                            isSaved
                              ? 'border-[#1B4332] bg-[#1B4332] text-white'
                              : 'border-[#D4CFC5] bg-white text-[#4F535C] hover:bg-[#F1EFEA]'
                          }`}
                        >
                          <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
