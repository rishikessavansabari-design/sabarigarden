import { useMemo, useState } from 'react';
import { AlertTriangle, Pencil, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react';
import { CENTRAL_PARK_ZONE, DEFAULT_ROADS } from '../../data/plots';
import type { Plot, RoadOrientation, RoadSegment, UnitSystem } from '../../types/plot';
import {
  findRoadOverlaps,
  sanitizeRoadSegment,
  validateRoadSegment,
} from '../../utils/developerValidation';
import {
  formatArea,
  formatLength,
  getRoadAreaSqFt,
  getRoadSummary,
} from '../../utils/plotMath';

interface RoadsManagerProps {
  roads: RoadSegment[];
  plots: Plot[];
  isRoadsSeeded: boolean;
  unit: UnitSystem;
  onSaveRoad: (road: RoadSegment, isEditing: boolean) => Promise<void>;
  onDeleteRoad: (roadId: string) => Promise<void>;
  onPublishRoads: (roads: RoadSegment[]) => Promise<void>;
  onResetRoads: () => Promise<void>;
}

function makeBlankRoad(count: number): RoadSegment {
  const num = count + 1;
  return {
    id: `road-${num}`,
    name: `Cross Road ${num}`,
    centerXFt: 0,
    centerZFt: -180,
    lengthFt: 160,
    widthFt: 30,
    orientation: 'east-west',
  };
}

export function RoadsManager({
  roads,
  plots,
  isRoadsSeeded,
  unit,
  onSaveRoad,
  onDeleteRoad,
  onPublishRoads,
  onResetRoads,
}: RoadsManagerProps) {
  const [editing, setEditing] = useState<{ road: RoadSegment; isEditing: boolean } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const summary = useMemo(() => getRoadSummary(roads), [roads]);

  const previewOverlaps = useMemo(() => {
    if (!editing) return [];
    const clean = sanitizeRoadSegment(editing.road);
    return findRoadOverlaps(clean, plots, [CENTRAL_PARK_ZONE]);
  }, [editing, plots]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setFormError(null);
    const clean = sanitizeRoadSegment(editing.road);
    const validation = validateRoadSegment(
      clean,
      roads.map((r) => r.id),
      editing.isEditing,
    );
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSaving(true);
    try {
      await onSaveRoad(clean, editing.isEditing);
      setEditing(null);
      setErrors({});
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save road.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (roadId: string) => {
    setBusy(true);
    try {
      await onDeleteRoad(roadId);
      setConfirmDeleteId(null);
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    setBusy(true);
    try {
      await onResetRoads();
      setConfirmReset(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-[#D8D3C9] bg-[#FAF9F6] p-4 sm:p-6">
        <div className="flex flex-col gap-4 border-b border-[#E6E2D9] pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#181A1F]">
              Road Network &amp; Corridor Measurements
            </h2>
            <p className="mt-0.5 text-xs text-[#575B64]">
              Edit every road&apos;s length, width, orientation, and center position. Changes update the 3D Masterplan and the public Road &amp; Access Measurements table live.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!isRoadsSeeded && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setBusy(true);
                  void onPublishRoads(roads).finally(() => setBusy(false));
                }}
                className="rounded-md bg-[#181A1F] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#2C3038] disabled:opacity-60"
              >
                Publish Roads Live
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setErrors({});
                setFormError(null);
                setEditing({ road: makeBlankRoad(roads.length), isEditing: false });
              }}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#1B4332] px-4 py-2 text-xs font-medium text-white hover:bg-[#143426]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Road</span>
            </button>
            {confirmReset ? (
              <div className="inline-flex items-center gap-1.5 text-xs">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleReset()}
                  className="rounded-md bg-[#A3302A] px-3 py-2 font-medium text-white hover:bg-[#892520]"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-md border border-[#D4CFC5] bg-white px-3 py-2 font-medium text-[#181A1F]"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#D4CFC5] bg-white px-3 py-2 text-xs font-medium text-[#575B64] hover:bg-[#EFECE6] hover:text-[#181A1F]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset ({DEFAULT_ROADS.length})</span>
              </button>
            )}
          </div>
        </div>

        {/* Summary row */}
        <div className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-[#E4E0D7] bg-[#E4E0D7] sm:grid-cols-4">
          <div className="bg-white px-3.5 py-3 sm:px-4">
            <p className="text-[11px] text-[#5E626B]">Total Corridors</p>
            <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[#181A1F] sm:text-lg">
              {summary.count}
            </p>
          </div>
          <div className="bg-white px-3.5 py-3 sm:px-4">
            <p className="text-[11px] text-[#5E626B]">Width Range</p>
            <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[#181A1F] sm:text-lg">
              {summary.count === 0
                ? '—'
                : summary.minWidthFt === summary.maxWidthFt
                  ? formatLength(summary.minWidthFt, unit, 0)
                  : `${formatLength(summary.minWidthFt, unit, 0)}–${formatLength(summary.maxWidthFt, unit, 0)}`}
            </p>
          </div>
          <div className="bg-white px-3.5 py-3 sm:px-4">
            <p className="text-[11px] text-[#5E626B]">Combined Length</p>
            <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[#181A1F] sm:text-lg">
              {formatLength(summary.totalLengthFt, unit, 0)}
            </p>
          </div>
          <div className="bg-white px-3.5 py-3 sm:px-4">
            <p className="text-[11px] text-[#5E626B]">Total Road Area</p>
            <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[#1B4332] sm:text-lg">
              {formatArea(summary.totalAreaSqFt, unit)}
            </p>
          </div>
        </div>

        {/* Mobile road cards */}
        <div className="mt-4 space-y-2.5 md:hidden">
          {roads.map((road) => {
            const overlaps = findRoadOverlaps(road, plots, [CENTRAL_PARK_ZONE]);
            return (
              <div key={road.id} className="rounded-md border border-[#DCD7CD] bg-white p-3 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-[#181A1F]">{road.name}</div>
                    <div className="font-mono text-[10px] text-[#6B7079]">
                      {road.id} · {road.orientation === 'east-west' ? 'East–West' : 'North–South'}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] font-semibold tabular-nums text-[#1B4332]">
                    {formatArea(getRoadAreaSqFt(road), unit)}
                  </span>
                </div>
                <p className="mt-1.5 font-mono text-[11px] tabular-nums text-[#575B64]">
                  {formatLength(road.widthFt, unit, 1)} W × {formatLength(road.lengthFt, unit, 1)} L · Center ({road.centerXFt}, {road.centerZFt}) ft
                </p>
                {overlaps.length > 0 && (
                  <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-[#8C5013]">
                    <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>{overlaps[0]}{overlaps.length > 1 ? ` +${overlaps.length - 1}` : ''}</span>
                  </p>
                )}
                <div className="mt-2.5 flex items-center justify-end gap-1.5 border-t border-[#ECE8E0] pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setErrors({});
                      setFormError(null);
                      setEditing({ road: { ...road }, isEditing: true });
                    }}
                    className="inline-flex items-center gap-1 rounded border border-[#D4CFC5] bg-white px-2.5 py-1.5 font-medium text-[#181A1F]"
                  >
                    <Pencil className="h-3 w-3" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  {confirmDeleteId === road.id ? (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleDelete(road.id)}
                        className="rounded bg-[#A3302A] px-2.5 py-1.5 font-medium text-white"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded border border-[#D4CFC5] bg-white px-2 py-1.5 font-medium"
                      >
                        No
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(road.id)}
                      aria-label={`Delete ${road.name}`}
                      className="rounded border border-[#D4CFC5] bg-white p-1.5 text-[#666B73]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
          {roads.length === 0 && (
            <p className="py-8 text-center text-xs text-[#575B64]">
              No roads defined yet. Click &ldquo;Add Road&rdquo; or &ldquo;Reset&rdquo; to restore default corridors.
            </p>
          )}
        </div>

        {/* Road table */}
        <div className="mt-5 hidden overflow-x-auto md:block">
          <table className="w-full min-w-[740px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#D6D1C7] font-semibold text-[#5A5E67]">
                <th className="py-3 pr-3">Road Name</th>
                <th className="px-3 py-3">Orientation</th>
                <th className="px-3 py-3 text-right">Width</th>
                <th className="px-3 py-3 text-right">Length</th>
                <th className="px-3 py-3 text-right">Center (X, Z)</th>
                <th className="px-3 py-3 text-right">Surface Area</th>
                <th className="py-3 pl-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E0D7]">
              {roads.map((road) => {
                const overlaps = findRoadOverlaps(road, plots, [CENTRAL_PARK_ZONE]);
                return (
                  <tr key={road.id} className="hover:bg-[#F1EFE9]/60">
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <div className="font-semibold text-[#181A1F]">{road.name}</div>
                      <div className="font-mono text-[10px] text-[#6B7079]">{road.id}</div>
                      {overlaps.length > 0 && (
                        <div className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-[#8C5013]">
                          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                          <span>{overlaps[0]}{overlaps.length > 1 ? ` +${overlaps.length - 1}` : ''}</span>
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3 text-[#575B64] whitespace-nowrap">
                      {road.orientation === 'east-west' ? 'East – West' : 'North – South'}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-[#181A1F] whitespace-nowrap">
                      {formatLength(road.widthFt, unit, 1)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-[#181A1F] whitespace-nowrap">
                      {formatLength(road.lengthFt, unit, 1)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-[#575B64] whitespace-nowrap">
                      {road.centerXFt}, {road.centerZFt} ft
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-[#181A1F] whitespace-nowrap">
                      {formatArea(getRoadAreaSqFt(road), unit)}
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setErrors({});
                            setFormError(null);
                            setEditing({ road: { ...road }, isEditing: true });
                          }}
                          className="inline-flex items-center gap-1 rounded border border-[#D4CFC5] bg-white px-2.5 py-1 font-medium text-[#181A1F] hover:bg-[#EFECE6]"
                        >
                          <Pencil className="h-3 w-3" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        {confirmDeleteId === road.id ? (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleDelete(road.id)}
                              className="rounded bg-[#A3302A] px-2.5 py-1 font-medium text-white hover:bg-[#892520]"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded border border-[#D4CFC5] bg-white px-2 py-1 font-medium"
                            >
                              No
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(road.id)}
                            aria-label={`Delete ${road.name}`}
                            className="rounded border border-[#D4CFC5] bg-white p-1.5 text-[#666B73] hover:border-[#C97B76] hover:text-[#A3302A]"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {roads.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-xs text-[#575B64]">
                    No roads defined yet. Click &ldquo;Add Road&rdquo; or &ldquo;Reset&rdquo; to restore default corridors.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Inline Road Editor Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[rgba(24,26,31,0.55)] p-2 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="road-editor-title"
        >
          <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-lg border border-[#D4CFC5] bg-[#FAF9F6] shadow-xl">
            <div className="flex items-start justify-between gap-2 border-b border-[#E4E0D7] px-4 py-3 sm:items-center sm:px-6 sm:py-4">
              <div>
                <h3 id="road-editor-title" className="text-base font-semibold text-[#181A1F]">
                  {editing.isEditing ? `Edit ${editing.road.name}` : 'Add Road Corridor'}
                </h3>
                <p className="text-xs text-[#575B64]">
                  Dimensions are entered in feet and automatically convert to meters on the public site.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close road editor"
                className="shrink-0 rounded-md p-2 text-[#575B64] hover:bg-[#ECE9E2]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-4 sm:p-6" noValidate>
              {formError && (
                <div role="alert" className="rounded-md border border-[#E5B8B5] bg-[#FDF3F2] px-3.5 py-2.5 text-xs text-[#8C2620]">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="rd-id" className="block text-xs font-medium text-[#373B42]">
                    Road ID *
                  </label>
                  <input
                    id="rd-id"
                    type="text"
                    maxLength={32}
                    disabled={editing.isEditing}
                    value={editing.road.id}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        road: { ...editing.road, id: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-md border border-[#D4CFC5] bg-white px-3 py-1.5 font-mono text-xs disabled:bg-[#ECE9E2]"
                  />
                  {errors.id && <p className="mt-1 text-[11px] text-[#A3302A]">{errors.id}</p>}
                </div>

                <div>
                  <label htmlFor="rd-name" className="block text-xs font-medium text-[#373B42]">
                    Road Name *
                  </label>
                  <input
                    id="rd-name"
                    type="text"
                    maxLength={60}
                    value={editing.road.name}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        road: { ...editing.road, name: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-md border border-[#D4CFC5] bg-white px-3 py-1.5 text-xs"
                  />
                  {errors.name && <p className="mt-1 text-[11px] text-[#A3302A]">{errors.name}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="rd-orient" className="block text-xs font-medium text-[#373B42]">
                    Orientation
                  </label>
                  <select
                    id="rd-orient"
                    value={editing.road.orientation}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        road: {
                          ...editing.road,
                          orientation: e.target.value as RoadOrientation,
                        },
                      })
                    }
                    className="mt-1 w-full rounded-md border border-[#D4CFC5] bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="east-west">East – West</option>
                    <option value="north-south">North – South</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="rd-width" className="block text-xs font-medium text-[#373B42]">
                    Width (ft)
                  </label>
                  <input
                    id="rd-width"
                    type="number"
                    min={10}
                    max={200}
                    step="1"
                    value={editing.road.widthFt}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        road: { ...editing.road, widthFt: Number(e.target.value) },
                      })
                    }
                    className="mt-1 w-full rounded-md border border-[#D4CFC5] bg-white px-3 py-1.5 font-mono text-xs tabular-nums"
                  />
                  {errors.widthFt && <p className="mt-1 text-[11px] text-[#A3302A]">{errors.widthFt}</p>}
                </div>

                <div>
                  <label htmlFor="rd-length" className="block text-xs font-medium text-[#373B42]">
                    Length (ft)
                  </label>
                  <input
                    id="rd-length"
                    type="number"
                    min={10}
                    max={1200}
                    step="1"
                    value={editing.road.lengthFt}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        road: { ...editing.road, lengthFt: Number(e.target.value) },
                      })
                    }
                    className="mt-1 w-full rounded-md border border-[#D4CFC5] bg-white px-3 py-1.5 font-mono text-xs tabular-nums"
                  />
                  {errors.lengthFt && <p className="mt-1 text-[11px] text-[#A3302A]">{errors.lengthFt}</p>}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="rd-cx" className="block text-xs font-medium text-[#373B42]">
                    Center X (ft)
                  </label>
                  <input
                    id="rd-cx"
                    type="number"
                    step="1"
                    value={editing.road.centerXFt}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        road: { ...editing.road, centerXFt: Number(e.target.value) },
                      })
                    }
                    className="mt-1 w-full rounded-md border border-[#D4CFC5] bg-white px-3 py-1.5 font-mono text-xs tabular-nums"
                  />
                  {errors.centerXFt && <p className="mt-1 text-[11px] text-[#A3302A]">{errors.centerXFt}</p>}
                </div>
                <div>
                  <label htmlFor="rd-cz" className="block text-xs font-medium text-[#373B42]">
                    Center Z (ft)
                  </label>
                  <input
                    id="rd-cz"
                    type="number"
                    step="1"
                    value={editing.road.centerZFt}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        road: { ...editing.road, centerZFt: Number(e.target.value) },
                      })
                    }
                    className="mt-1 w-full rounded-md border border-[#D4CFC5] bg-white px-3 py-1.5 font-mono text-xs tabular-nums"
                  />
                  {errors.centerZFt && <p className="mt-1 text-[11px] text-[#A3302A]">{errors.centerZFt}</p>}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-md border border-[#E4E0D7] bg-white px-3.5 py-2.5 text-xs">
                <span className="text-[#575B64]">Calculated Road Surface Area</span>
                <span className="font-mono font-semibold tabular-nums text-[#1B4332]">
                  {formatArea(getRoadAreaSqFt(sanitizeRoadSegment(editing.road)), unit)}
                </span>
              </div>

              {previewOverlaps.length > 0 && (
                <div className="rounded-md border border-[#E6C594] bg-[#FDF6EA] p-3 text-xs text-[#7D4F15]">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Overlap Warning</span>
                  </div>
                  <p className="mt-1 text-[11px]">
                    {previewOverlaps.slice(0, 5).join(' · ')}
                  </p>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 border-t border-[#E6E2D9] pt-4">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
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
                  <span>{saving ? 'Saving…' : editing.isEditing ? 'Save Road' : 'Add Road'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
