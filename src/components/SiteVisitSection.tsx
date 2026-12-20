import { useEffect, useState } from 'react';
import { CheckCircle2, Crosshair, ExternalLink, MapPin, Navigation, Phone } from 'lucide-react';
import type { EstateMeta, InquiryRecord, Plot, UnitSystem } from '../types/plot';
import { formatDimensions, validateInquiryForm } from '../utils/plotMath';
import { WhatsAppIcon } from './WhatsAppIcon';
import {
  buildGeneralWhatsAppMessage,
  buildPhoneCallUrl,
  buildWhatsAppUrl,
  WHATSAPP_DISPLAY_PHONE,
} from '../utils/whatsapp';
import {
  buildGoogleMapsDirectionsUrl,
  formatCoordsParam,
  PLOT_LOCATION_LABEL,
  PLOT_MAPS_SHARE_URL,
  type TravelMode,
} from '../utils/directions';

interface SiteVisitSectionProps {
  estateMeta: EstateMeta;
  plots: Plot[];
  unit: UnitSystem;
  prefilledPlotId: string | null;
  inquiries: InquiryRecord[];
  onSubmitInquiry: (record: InquiryRecord) => Promise<void>;
}

export function SiteVisitSection({
  estateMeta,
  plots,
  unit,
  prefilledPlotId,
  inquiries,
  onSubmitInquiry,
}: SiteVisitSectionProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [plotId, setPlotId] = useState(prefilledPlotId || plots.find((p) => p.status === 'available')?.id || plots[0]?.id || 'A-04');
  const [preferredDate, setPreferredDate] = useState('2027-01-18');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<InquiryRecord | null>(null);
  const [originInput, setOriginInput] = useState('');
  const [travelMode, setTravelMode] = useState<TravelMode>('driving');
  const [locatingGps, setLocatingGps] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);

  useEffect(() => {
    if (prefilledPlotId) {
      setPlotId(prefilledPlotId);
    }
  }, [prefilledPlotId]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Location services are unavailable in this browser. Enter your starting point or open Google Maps directly.');
      return;
    }
    setLocatingGps(true);
    setGpsStatus(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = formatCoordsParam(position.coords.latitude, position.coords.longitude);
        setOriginInput(coords);
        setGpsStatus('Current location detected. Click below for turn-by-turn directions.');
        setLocatingGps(false);
      },
      () => {
        setGpsStatus('Could not access your location. Leave blank and Google Maps will use your location automatically.');
        setLocatingGps(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  const directionsUrl = buildGoogleMapsDirectionsUrl({
    origin: originInput,
    travelMode,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const validation = validateInquiryForm({
      fullName,
      email,
      phone,
      plotId,
      preferredDate,
    });
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    const record: InquiryRecord = {
      id: `MW-${Math.floor(100000 + Math.random() * 900000)}`,
      createdAt: new Date().toISOString(),
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      plotId,
      preferredDate,
      notes: notes.trim(),
      status: 'new',
    };

    setSubmitting(true);
    try {
      await onSubmitInquiry(record);
      setSubmittedRef(record);
      setFullName('');
      setEmail('');
      setPhone('');
      setNotes('');
    } catch {
      setSubmitError('Unable to send your request right now. Please try again in a moment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="visit" className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20 scroll-mt-16">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <h2 className="text-2xl font-semibold tracking-tight text-[#181A1F] text-balance sm:text-3xl">
            Schedule a Private Site Walk
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#575B64]">
            Walk the physical boundary pegs of your shortlisted parcel with our estate team, review the geotechnical survey packet, and reserve a 7-day hold if needed.
          </p>

          <dl className="mt-8 space-y-4 border-t border-[#DFDBD2] pt-6 text-xs">
            <div>
              <dt className="font-semibold text-[#181A1F]">Sales Gallery &amp; Pavilion</dt>
              <dd className="mt-0.5 text-[#575B64]">{estateMeta.salesAddress}</dd>
              <dd className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#4E535C]">
                <MapPin className="h-3 w-3 shrink-0 text-[#1B4332]" aria-hidden="true" />
                <span>{PLOT_LOCATION_LABEL}</span>
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-[#181A1F]">Direct Advisory Line</dt>
              <dd className="mt-0.5 font-mono tabular-nums text-[#575B64]">{estateMeta.contactPhone}</dd>
            </div>
            <div>
              <dt className="font-semibold text-[#181A1F]">Survey &amp; Title Inquiries</dt>
              <dd className="mt-0.5 text-[#575B64]">{estateMeta.contactEmail}</dd>
            </div>
            <div className="grid grid-cols-1 gap-2.5 pt-2 min-[420px]:grid-cols-2 sm:flex sm:flex-wrap sm:items-center">
              <a
                href={buildPhoneCallUrl()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-[#1B4332] bg-white px-4 py-2.5 text-xs font-semibold text-[#1B4332] shadow-xs transition-colors hover:bg-[#F1F6F3] sm:w-auto"
              >
                <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Call · {WHATSAPP_DISPLAY_PHONE}</span>
              </a>
              <a
                href={buildWhatsAppUrl(buildGeneralWhatsAppMessage(estateMeta.brand))}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#1E8E4E] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#17733F] sm:w-auto"
              >
                <WhatsAppIcon className="h-4 w-4 shrink-0" />
                <span>WhatsApp · {WHATSAPP_DISPLAY_PHONE}</span>
              </a>
            </div>
          </dl>

          {/* Google Maps Directions Card */}
          <div className="mt-6 rounded-lg border border-[#D8D3C9] bg-[#FAF9F6] p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#181A1F]">
                  <Navigation className="h-3.5 w-3.5 shrink-0 text-[#1B4332]" aria-hidden="true" />
                  <span>Directions from Your Location</span>
                </h3>
                <p className="mt-0.5 text-[11px] text-[#5E626B]">
                  Leave blank to route automatically from your current location, or enter a landmark.
                </p>
              </div>
              <a
                href={PLOT_MAPS_SHARE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[11px] font-medium text-[#1B4332] hover:underline"
              >
                <span>View Pin</span>
                <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
              </a>
            </div>

            <div className="mt-3 flex flex-col gap-2 min-[420px]:flex-row">
              <label htmlFor="directions-origin" className="sr-only">
                Starting location (optional)
              </label>
              <input
                id="directions-origin"
                type="text"
                value={originInput}
                onChange={(e) => {
                  setOriginInput(e.target.value);
                  if (gpsStatus) setGpsStatus(null);
                }}
                placeholder="Starting point (optional, e.g. Gandhipuram)"
                className="min-w-0 flex-1 rounded-md border border-[#D4CFC5] bg-white px-3 py-2 text-xs text-[#181A1F] placeholder:text-[#8E929B]"
              />
              <button
                type="button"
                onClick={handleUseMyLocation}
                disabled={locatingGps}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md border border-[#D4CFC5] bg-white px-3 py-2 text-xs font-medium text-[#181A1F] transition-colors hover:bg-[#EFECE6] disabled:opacity-60 whitespace-nowrap"
              >
                <Crosshair className="h-3.5 w-3.5 shrink-0 text-[#1B4332]" aria-hidden="true" />
                <span>{locatingGps ? 'Locating…' : 'My Location'}</span>
              </button>
            </div>

            {gpsStatus && (
              <p className="mt-1.5 text-[11px] text-[#4E535C]" role="status">
                {gpsStatus}
              </p>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-md border border-[#D8D3C9] bg-white p-0.5" role="group" aria-label="Travel mode">
                {([
                  ['driving', 'Drive'],
                  ['transit', 'Transit'],
                  ['walking', 'Walk'],
                ] as const).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={travelMode === mode}
                    onClick={() => setTravelMode(mode)}
                    className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      travelMode === mode
                        ? 'bg-[#1B4332] text-white'
                        : 'text-[#575B64] hover:text-[#181A1F]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#143426] min-[420px]:w-auto whitespace-nowrap"
              >
                <Navigation className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Get Directions</span>
              </a>
            </div>
          </div>

          {inquiries.length > 0 && (
            <div className="mt-8 border-t border-[#DFDBD2] pt-6">
              <h3 className="text-xs font-semibold text-[#181A1F]">
                Your Recent Requests ({inquiries.length})
              </h3>
              <ul className="mt-3 divide-y divide-[#E6E2D9] text-xs">
                {inquiries.slice(0, 3).map((inq) => (
                  <li key={inq.id} className="flex items-center justify-between py-2 gap-3">
                    <div>
                      <span className="font-medium text-[#181A1F]">Plot {inq.plotId}</span>
                      <span aria-hidden="true" className="mx-1.5 text-[#A5A198]">·</span>
                      <span className="text-[#575B64]">{inq.preferredDate}</span>
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-[#1B4332]">
                      {inq.id}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="lg:col-span-7">
          <div className="rounded-lg border border-[#D8D3C9] bg-[#FAF9F6] p-4 sm:p-8">
            {submittedRef ? (
              <div className="py-6 sm:py-8" role="status">
                <CheckCircle2 className="h-9 w-9 text-[#1B4332]" aria-hidden="true" />
                <h3 className="mt-4 text-xl font-semibold text-[#181A1F]">
                  Visit Request Recorded
                </h3>
                <p className="mt-2 text-sm text-[#575B64]">
                  Thank you, <strong>{submittedRef.fullName}</strong>. Your walkthrough request for{' '}
                  <strong>Plot {submittedRef.plotId}</strong> on{' '}
                  <span className="font-mono tabular-nums">{submittedRef.preferredDate}</span> has been submitted securely under reference{' '}
                  <span className="font-mono font-semibold text-[#1B4332]">{submittedRef.id}</span>.
                </p>
                <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                  <a
                    href={directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#1B4332] px-4 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#143426] sm:w-auto sm:py-2"
                  >
                    <Navigation className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Open Directions</span>
                  </a>
                  <a
                    href={buildPhoneCallUrl()}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-[#1B4332] bg-white px-4 py-2.5 text-xs font-medium text-[#1B4332] transition-colors hover:bg-[#F1F6F3] sm:w-auto sm:py-2"
                  >
                    <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Call {WHATSAPP_DISPLAY_PHONE}</span>
                  </a>
                  <a
                    href={buildWhatsAppUrl(
                      `Hello ${estateMeta.brand}, I just submitted visit request ${submittedRef.id} for Plot ${submittedRef.plotId} on ${submittedRef.preferredDate} (${submittedRef.fullName}).`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#1E8E4E] px-4 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#17733F] sm:w-auto sm:py-2"
                  >
                    <WhatsAppIcon className="h-4 w-4 shrink-0" />
                    <span>Follow up on WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setSubmittedRef(null)}
                    className="w-full rounded-md border border-[#D4CFC5] bg-white px-4 py-2.5 text-xs font-medium text-[#181A1F] hover:bg-[#F2F0EB] sm:w-auto sm:py-2"
                  >
                    Submit Another Request
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-5">
                {submitError && (
                  <div
                    role="alert"
                    className="rounded-md border border-[#E5B8B5] bg-[#FDF3F2] px-4 py-2.5 text-xs text-[#8C2620]"
                  >
                    {submitError}
                  </div>
                )}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="visit-name" className="block text-xs font-medium text-[#373B42]">
                      Full Name *
                    </label>
                    <input
                      id="visit-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Clara Vance"
                      className="mt-1.5 w-full rounded-md border border-[#D4CFC5] bg-white px-3 py-2 text-sm text-[#181A1F]"
                      aria-invalid={Boolean(errors.fullName)}
                    />
                    {errors.fullName && (
                      <p className="mt-1 text-xs text-[#A3302A]">{errors.fullName}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="visit-email" className="block text-xs font-medium text-[#373B42]">
                      Email Address *
                    </label>
                    <input
                      id="visit-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="clara@example.com"
                      className="mt-1.5 w-full rounded-md border border-[#D4CFC5] bg-white px-3 py-2 text-sm text-[#181A1F]"
                      aria-invalid={Boolean(errors.email)}
                    />
                    {errors.email && (
                      <p className="mt-1 text-xs text-[#A3302A]">{errors.email}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="visit-phone" className="block text-xs font-medium text-[#373B42]">
                      Phone Number *
                    </label>
                    <input
                      id="visit-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 94424 23000"
                      className="mt-1.5 w-full rounded-md border border-[#D4CFC5] bg-white px-3 py-2 text-sm text-[#181A1F]"
                      aria-invalid={Boolean(errors.phone)}
                    />
                    {errors.phone && (
                      <p className="mt-1 text-xs text-[#A3302A]">{errors.phone}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="visit-date" className="block text-xs font-medium text-[#373B42]">
                      Preferred Visit Date *
                    </label>
                    <input
                      id="visit-date"
                      type="date"
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="mt-1.5 w-full rounded-md border border-[#D4CFC5] bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#181A1F]"
                      aria-invalid={Boolean(errors.preferredDate)}
                    />
                    {errors.preferredDate && (
                      <p className="mt-1 text-xs text-[#A3302A]">{errors.preferredDate}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="visit-plot" className="block text-xs font-medium text-[#373B42]">
                    Parcel of Interest *
                  </label>
                  <select
                    id="visit-plot"
                    value={plotId}
                    onChange={(e) => setPlotId(e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-[#D4CFC5] bg-white px-3 py-2 text-sm text-[#181A1F]"
                  >
                    {plots.map((p) => (
                      <option key={p.id} value={p.id}>
                        Plot {p.id} — {formatDimensions(p.frontageFt, p.depthFt, unit)} ({p.status})
                      </option>
                    ))}
                  </select>
                  {errors.plotId && (
                    <p className="mt-1 text-xs text-[#A3302A]">{errors.plotId}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="visit-notes" className="block text-xs font-medium text-[#373B42]">
                    Notes or Building Timeline (Optional)
                  </label>
                  <textarea
                    id="visit-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Share preferred floor plan size, corner requirement, or questions about utilities."
                    className="mt-1.5 w-full rounded-md border border-[#D4CFC5] bg-white px-3 py-2 text-sm text-[#181A1F]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-md bg-[#1B4332] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#143426] disabled:opacity-60 sm:w-auto"
                >
                  {submitting ? 'Submitting Request…' : 'Confirm Site Visit Request'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
