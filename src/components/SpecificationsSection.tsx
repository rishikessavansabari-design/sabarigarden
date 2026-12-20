import { useState } from 'react';
import { Building2, Trees } from 'lucide-react';
import { BROCHURE_IMAGE_PATH, DTCP_APPROVAL_NO, PARK_AREA_PCT, PARK_AREA_SQM, SABARI_AMENITIES } from '../data/sabariGarden';
import type { EstateMeta, RoadSegment, UnitSystem } from '../types/plot';
import { formatArea, formatLength, getRoadAreaSqFt, getRoadSummary } from '../utils/plotMath';

interface SpecificationsSectionProps {
  estateMeta: EstateMeta;
  roads: RoadSegment[];
  unit: UnitSystem;
}

const PAVILION_SRC = '/src/assets/images/pavilion_architecture_1797671540197.jpg';

export function SpecificationsSection({ estateMeta, roads, unit }: SpecificationsSectionProps) {
  const [brochureError, setBrochureError] = useState(false);
  const [pavilionError, setPavilionError] = useState(false);
  const roadSummary = getRoadSummary(roads);

  const specs = SABARI_AMENITIES;

  return (
    <section id="specifications" className="border-t border-[#DFDBD2] bg-[#ECE9E2]/60 py-12 sm:py-16 lg:py-20 scroll-mt-16">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12 lg:items-stretch">
          {/* Left copy & architectural standards */}
          <div className="flex flex-col justify-between lg:col-span-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
                DTCP No. {DTCP_APPROVAL_NO} · RERA Approved
              </p>
              <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-[#181A1F] text-balance sm:text-3xl">
                Approved Layout &amp; On-Site Amenities
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#575B64]">
                Every residential parcel and commercial shop site inside {estateMeta.brand} is individually demarcated with concrete drainage, TNEB lighting, and {formatLength(estateMeta.avenueWidthFt, unit, 0)} blacktop tar road access.
              </p>
            </div>

            <div className="mt-8 divide-y divide-[#D6D1C7] border-y border-[#D6D1C7]">
              {specs.map((spec) => (
                <div key={spec.index} className="py-4">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-xs font-medium text-[#1B4332]">
                      {spec.index}.
                    </span>
                    <h3 className="text-sm font-semibold text-[#181A1F]">{spec.title}</h3>
                  </div>
                  <p className="mt-1.5 pl-7 text-xs leading-relaxed text-[#575B64]">
                    {spec.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Right official DTCP brochure & OSR park pairing */}
          <div className="grid grid-cols-1 gap-5 lg:col-span-7">
            <div className="overflow-hidden rounded-lg border border-[#D8D3C9] bg-white">
              {brochureError ? (
                <div className="flex aspect-[16/10] w-full flex-col items-center justify-center bg-gradient-to-br from-[#D6E0D7] to-[#E9E6DE] p-6 text-center">
                  <Trees className="h-8 w-8 text-[#1B4332]" aria-hidden="true" />
                  <p className="mt-2 text-sm font-medium text-[#181A1F]">{estateMeta.brand} DTCP Layout Sheet</p>
                </div>
              ) : (
                <img
                  src={BROCHURE_IMAGE_PATH}
                  alt={`Official DTCP ${DTCP_APPROVAL_NO} layout sketch of ${estateMeta.brand} with 96 plots, shops A and B, and OSR park`}
                  onError={() => setBrochureError(true)}
                  className="aspect-[16/10] w-full object-contain bg-[#FAF9F6] p-2"
                />
              )}
              <div className="flex flex-col gap-1 border-t border-[#E4E0D7] bg-[#FAF9F6] px-4 py-2.5 text-xs text-[#575B64] sm:flex-row sm:items-center sm:justify-between">
                <span>Official Approved Layout Sketch · OSR Park {PARK_AREA_SQM} sq.m ({PARK_AREA_PCT}%)</span>
                <span className="shrink-0 font-mono tabular-nums text-[#181A1F]">{estateMeta.totalSiteAcres} Acres</span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 items-stretch">
              <div className="overflow-hidden rounded-lg border border-[#D8D3C9] bg-[#DCE0D9]">
                {pavilionError ? (
                  <div className="flex aspect-[4/3] w-full flex-col items-center justify-center bg-gradient-to-br from-[#DDD9CF] to-[#ECE9E2] p-6 text-center">
                    <Building2 className="h-7 w-7 text-[#1B4332]" aria-hidden="true" />
                    <p className="mt-2 text-xs font-medium text-[#181A1F]">OSR Park Shade Pavilion</p>
                  </div>
                ) : (
                  <img
                    src={PAVILION_SRC}
                    alt="Minimalist limestone and cedar timber residential pavilion overlooking a calm reflection pool"
                    referrerPolicy="no-referrer"
                    onError={() => setPavilionError(true)}
                    className="aspect-[4/3] w-full object-cover h-full"
                  />
                )}
              </div>

              <div className="flex flex-col justify-between rounded-lg border border-[#D8D3C9] bg-[#FAF9F6] p-5">
                <div>
                  <p className="text-xs font-medium text-[#1B4332]">Dedicated Green Space</p>
                  <h3 className="mt-1.5 text-base font-semibold text-[#181A1F]">
                    OSR Park &amp; Panchayat Office Proximity
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#575B64]">
                    {PARK_AREA_SQM} sq.m ({PARK_AREA_PCT}% of total layout) reserved as permanent open green space with shade pavilion and water tank access, situated close to the Panchayat office and residential neighborhood.
                  </p>
                </div>
                <div className="mt-4 border-t border-[#E6E2D9] pt-3 text-xs text-[#575B64]">
                  {estateMeta.pavilionHours}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Road & Access Measurements Schedule (synced live with Developer Roads Editor) */}
        <div className="mt-10 rounded-lg border border-[#D8D3C9] bg-[#FAF9F6] p-4 sm:mt-14 sm:p-6">
          <div className="flex flex-col gap-2 border-b border-[#E4E0D7] pb-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h3 className="text-lg font-semibold tracking-tight text-[#181A1F]">
                Road &amp; Access Measurements
              </h3>
              <p className="mt-0.5 text-xs text-[#575B64]">
                Live surveyed corridor widths, lengths, orientations, and paved surface areas. Toggle ft / m in the 3D controls to convert units.
              </p>
            </div>
            <p className="shrink-0 font-mono text-xs tabular-nums text-[#1B4332]">
              {roadSummary.count} roads · {formatLength(roadSummary.totalLengthFt, unit, 0)} total length
            </p>
          </div>

          {/* Mobile Road Measurement Cards */}
          <div className="mt-3 space-y-2.5 sm:hidden">
            {roads.map((road) => (
              <div key={road.id} className="rounded-md border border-[#E4E0D7] bg-white p-3 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-[#181A1F]">{road.name}</span>
                  <span className="shrink-0 text-[11px] text-[#575B64]">
                    {road.orientation === 'east-west' ? 'East–West' : 'North–South'}
                  </span>
                </div>
                <dl className="mt-2 grid grid-cols-3 gap-2 border-t border-[#EFECE6] pt-2 font-mono text-[11px] tabular-nums">
                  <div>
                    <dt className="font-sans text-[10px] text-[#6B7079]">Width</dt>
                    <dd className="text-[#181A1F]">{formatLength(road.widthFt, unit, 1)}</dd>
                  </div>
                  <div>
                    <dt className="font-sans text-[10px] text-[#6B7079]">Length</dt>
                    <dd className="text-[#181A1F]">{formatLength(road.lengthFt, unit, 1)}</dd>
                  </div>
                  <div className="text-right">
                    <dt className="font-sans text-[10px] text-[#6B7079]">Area</dt>
                    <dd className="text-[#1B4332]">{formatArea(getRoadAreaSqFt(road), unit)}</dd>
                  </div>
                </dl>
              </div>
            ))}
            {roads.length === 0 && (
              <p className="py-6 text-center text-xs text-[#575B64]">No road segments configured yet.</p>
            )}
            {roads.length > 0 && (
              <div className="rounded-md border border-[#CFCAC0] bg-[#F1EFE9] px-3 py-2.5 text-xs">
                <div className="flex items-center justify-between font-semibold text-[#181A1F]">
                  <span>Combined ({roadSummary.count} roads)</span>
                  <span className="font-mono tabular-nums text-[#1B4332]">
                    {formatArea(roadSummary.totalAreaSqFt, unit)}
                  </span>
                </div>
                <p className="mt-0.5 font-mono text-[11px] tabular-nums text-[#575B64]">
                  {formatLength(roadSummary.totalLengthFt, unit, 1)} combined length
                </p>
              </div>
            )}
          </div>

          <div className="mt-3 hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#D6D1C7] font-semibold text-[#5A5E67]">
                  <th className="py-3 pr-4">Road Name</th>
                  <th className="px-3 py-3">Orientation</th>
                  <th className="px-3 py-3 text-right">Width</th>
                  <th className="px-3 py-3 text-right">Length</th>
                  <th className="py-3 pl-3 text-right">Surface Area</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E0D7]">
                {roads.map((road) => (
                  <tr key={road.id} className="hover:bg-[#F1EFE9]/60">
                    <td className="py-3 pr-4 font-medium text-[#181A1F]">{road.name}</td>
                    <td className="px-3 py-3 capitalize text-[#575B64]">
                      {road.orientation === 'east-west' ? 'East – West' : 'North – South'}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-[#181A1F]">
                      {formatLength(road.widthFt, unit, 1)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-[#181A1F]">
                      {formatLength(road.lengthFt, unit, 1)}
                    </td>
                    <td className="py-3 pl-3 text-right font-mono tabular-nums text-[#575B64]">
                      {formatArea(getRoadAreaSqFt(road), unit)}
                    </td>
                  </tr>
                ))}
                {roads.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-[#575B64]">
                      No road segments configured yet.
                    </td>
                  </tr>
                )}
              </tbody>
              {roads.length > 0 && (
                <tfoot>
                  <tr className="border-t border-[#D6D1C7] font-semibold text-[#181A1F]">
                    <td className="pt-3 pr-4">Combined Road Network</td>
                    <td className="px-3 pt-3 text-[#575B64]">{roadSummary.count} corridors</td>
                    <td className="px-3 pt-3 text-right font-mono tabular-nums">
                      {roadSummary.minWidthFt === roadSummary.maxWidthFt
                        ? formatLength(roadSummary.minWidthFt, unit, 1)
                        : `${formatLength(roadSummary.minWidthFt, unit, 0)}–${formatLength(roadSummary.maxWidthFt, unit, 0)}`}
                    </td>
                    <td className="px-3 pt-3 text-right font-mono tabular-nums">
                      {formatLength(roadSummary.totalLengthFt, unit, 1)}
                    </td>
                    <td className="pt-3 pl-3 text-right font-mono tabular-nums text-[#1B4332]">
                      {formatArea(roadSummary.totalAreaSqFt, unit)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
