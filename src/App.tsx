import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Eye, EyeOff, FileText, Menu, Navigation, Phone, X } from 'lucide-react';
import {
  DEFAULT_ROADS,
  ESTATE_META as DEFAULT_ESTATE_META,
  PLOTS as DEFAULT_PLOTS,
} from './data/plots';
import {
  BROCHURE_IMAGE_PATH,
  DTCP_APPROVAL_NO,
  LEGACY_STARTER_PLOT_IDS,
  LEGACY_STARTER_ROAD_IDS,
  PARK_AREA_SQM,
} from './data/sabariGarden';
import {
  fetchPublicEstateConfig,
  fetchPublicPlots,
  fetchPublicRoads,
  submitPublicInquiry,
} from './lib/estateStore';
import type {
  CameraDragMode,
  CameraPreset,
  EstateMeta,
  InquiryRecord,
  LightingMode,
  Plot,
  PlotStatus,
  RoadSegment,
  SketchReference,
  UnitSystem,
} from './types/plot';
import {
  formatArea,
  formatCompactINR,
  formatCurrency,
  formatLength,
  getMasterplanSummary,
  getPlotPricing,
  getRoadSummary,
} from './utils/plotMath';
import { Masterplan3D } from './components/Masterplan3D';
import { ControlDock } from './components/ControlDock';
import { PlotInspector } from './components/PlotInspector';
import { CompareDrawer } from './components/CompareDrawer';
import { PlotLedger } from './components/PlotLedger';
import { SpecificationsSection } from './components/SpecificationsSection';
import { SiteVisitSection } from './components/SiteVisitSection';
import { DeveloperPortal } from './components/developer/DeveloperPortal';
import { WhatsAppIcon } from './components/WhatsAppIcon';
import {
  buildGeneralWhatsAppMessage,
  buildPhoneCallUrl,
  buildWhatsAppUrl,
  WHATSAPP_RAW_NUMBER,
} from './utils/whatsapp';
import { buildGoogleMapsDirectionsUrl } from './utils/directions';

const STORAGE_SAVED_KEY = 'alderwood_saved_plots_v1';
const STORAGE_COMPARE_KEY = 'alderwood_compare_plots_v1';
const STORAGE_INQUIRIES_KEY = 'alderwood_inquiries_v1';
const STORAGE_SKETCH_KEY = 'alderwood_sketch_ref_v1';

function readStoredIds(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function readStoredInquiries(): InquiryRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_INQUIRIES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readStoredSketch(): SketchReference | null {
  try {
    const raw = localStorage.getItem(STORAGE_SKETCH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SketchReference>;
    if (typeof parsed.dataUrl !== 'string' || !parsed.dataUrl.startsWith('data:image/')) {
      return null;
    }
    return {
      fileName: String(parsed.fileName ?? 'reference-sketch.jpg'),
      dataUrl: parsed.dataUrl,
      visible: Boolean(parsed.visible),
      opacity: Number.isFinite(parsed.opacity) ? Number(parsed.opacity) : 0.55,
      widthFt: Number.isFinite(parsed.widthFt) ? Number(parsed.widthFt) : 420,
      lengthFt: Number.isFinite(parsed.lengthFt) ? Number(parsed.lengthFt) : 420,
      offsetXFt: Number.isFinite(parsed.offsetXFt) ? Number(parsed.offsetXFt) : 0,
      offsetZFt: Number.isFinite(parsed.offsetZFt) ? Number(parsed.offsetZFt) : 25,
      rotationDeg: Number.isFinite(parsed.rotationDeg) ? Number(parsed.rotationDeg) : 0,
    };
  } catch {
    return null;
  }
}

function isDeveloperRoute(): boolean {
  return (
    window.location.hash === '#developer' ||
    window.location.hash.startsWith('#developer/') ||
    window.location.pathname === '/developer'
  );
}

export default function App() {
  const [devView, setDevView] = useState<boolean>(() => isDeveloperRoute());
  const [estateMeta, setEstateMeta] = useState<EstateMeta>(DEFAULT_ESTATE_META);
  const [plots, setPlots] = useState<Plot[]>(DEFAULT_PLOTS);
  const [roads, setRoads] = useState<RoadSegment[]>(DEFAULT_ROADS);
  const [sketchOverlay, setSketchOverlay] = useState<SketchReference | null>(() => readStoredSketch());
  const [isCloudSeeded, setIsCloudSeeded] = useState(false);
  const [isRoadsSeeded, setIsRoadsSeeded] = useState(false);

  const [selectedPlotId, setSelectedPlotId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | PlotStatus>('all');
  const [facingFilter, setFacingFilter] = useState<string>('all');
  const [cornerOnly, setCornerOnly] = useState(false);
  const [maxBudget, setMaxBudget] = useState<number | null>(null);

  const [unit, setUnit] = useState<UnitSystem>(DEFAULT_ESTATE_META.defaultUnit);
  const [showDimensions, setShowDimensions] = useState(false);
  const [showSetbacks, setShowSetbacks] = useState(false);
  const [showMassing, setShowMassing] = useState(false);
  const [lightingMode, setLightingMode] = useState<LightingMode>('day');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [cameraCommandSeq, setCameraCommandSeq] = useState(0);
  const [dragMode, setDragMode] = useState<CameraDragMode>('pan');
  const [dockCollapsed, setDockCollapsed] = useState(false);

  const [savedIds, setSavedIds] = useState<string[]>(() => readStoredIds(STORAGE_SAVED_KEY));
  const [compareIds, setCompareIds] = useState<string[]>(() => readStoredIds(STORAGE_COMPARE_KEY));
  const [inquiries, setInquiries] = useState<InquiryRecord[]>(() => readStoredInquiries());
  const [compareOpen, setCompareOpen] = useState(false);
  const [brochureOpen, setBrochureOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileRoadsOpen, setMobileRoadsOpen] = useState(false);
  const [scrolledPastHero, setScrolledPastHero] = useState(false);
  const [prefilledPlotId, setPrefilledPlotId] = useState<string | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolledPastHero(window.scrollY > 360);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Hash/pathname routing listener for #developer website view
  useEffect(() => {
    const syncRoute = () => setDevView(isDeveloperRoute());
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  // Load published estate config, custom plots, and road network from Firestore on startup
  useEffect(() => {
    let active = true;
    const hydrate = async () => {
      try {
        const [remoteMeta, remotePlots, remoteRoads] = await Promise.all([
          fetchPublicEstateConfig(),
          fetchPublicPlots(),
          fetchPublicRoads(),
        ]);
        if (!active) return;
        const activeRemotePlots = remotePlots.filter((p) => !LEGACY_STARTER_PLOT_IDS.has(p.id));
        if (activeRemotePlots.length > 0) {
          setPlots(activeRemotePlots);
          setIsCloudSeeded(true);
          if (remoteMeta) {
            setEstateMeta(remoteMeta);
            setUnit(remoteMeta.defaultUnit);
          }
        }
        const activeRemoteRoads = remoteRoads.filter((r) => !LEGACY_STARTER_ROAD_IDS.has(r.id));
        if (activeRemoteRoads.length > 0) {
          setRoads(activeRemoteRoads);
          setIsRoadsSeeded(true);
        }
      } catch {
        // Keep starter defaults when offline or before cloud seeding
      }
    };
    void hydrate();
    return () => {
      active = false;
    };
  }, []);

  // Keep browser tab title synced with customizable project name
  useEffect(() => {
    const titleBase = estateMeta.project.toLowerCase().includes(estateMeta.brand.toLowerCase())
      ? estateMeta.project
      : `${estateMeta.brand} — ${estateMeta.project}`;
    document.title = devView
      ? `${estateMeta.brand} — Developer Portal`
      : `${titleBase} — 3D Plot Masterplan`;
  }, [devView, estateMeta.brand, estateMeta.project]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_COMPARE_KEY, JSON.stringify(compareIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [compareIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_INQUIRIES_KEY, JSON.stringify(inquiries));
    } catch {
      // Ignore storage quota errors
    }
  }, [inquiries]);

  useEffect(() => {
    try {
      if (sketchOverlay) {
        localStorage.setItem(STORAGE_SKETCH_KEY, JSON.stringify(sketchOverlay));
      } else {
        localStorage.removeItem(STORAGE_SKETCH_KEY);
      }
    } catch {
      // Ignore storage quota errors for large sketches
    }
  }, [sketchOverlay]);

  // Keyboard shortcut: H toggles dock, Escape closes inspector/dialog
  useEffect(() => {
    if (devView) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inField =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');
      if (e.key === 'Escape') {
        if (mobileMenuOpen) setMobileMenuOpen(false);
        else if (brochureOpen) setBrochureOpen(false);
        else if (compareOpen) setCompareOpen(false);
        else if (selectedPlotId) setSelectedPlotId(null);
      } else if (!inField && (e.key === 'h' || e.key === 'H')) {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen, brochureOpen, compareOpen, selectedPlotId, devView]);

  const summary = useMemo(() => getMasterplanSummary(plots), [plots]);
  const roadSummary = useMemo(() => getRoadSummary(roads), [roads]);

  const priceBounds = useMemo(() => {
    if (plots.length === 0) return { min: 0, max: 10000000 };
    const totals = plots.map((p) => getPlotPricing(p).totalPrice);
    const min = Math.floor(Math.min(...totals) / 100000) * 100000;
    const max = Math.ceil(Math.max(...totals) / 100000) * 100000;
    return { min, max: Math.max(min + 100000, max) };
  }, [plots]);

  const effectiveBudget = maxBudget ?? priceBounds.max;

  const matchingPlots = useMemo(
    () =>
      plots.filter((p) => {
        if (statusFilter !== 'all' && p.status !== statusFilter) return false;
        if (facingFilter !== 'all' && !p.facing.toLowerCase().includes(facingFilter.toLowerCase())) {
          return false;
        }
        if (cornerOnly && !p.isCorner) return false;
        if (getPlotPricing(p).totalPrice > effectiveBudget) return false;
        return true;
      }),
    [plots, statusFilter, facingFilter, cornerOnly, effectiveBudget],
  );

  const selectedPlot = useMemo(
    () => plots.find((p) => p.id === selectedPlotId) ?? null,
    [plots, selectedPlotId],
  );

  const comparedPlots = useMemo(
    () =>
      compareIds
        .map((id) => plots.find((p) => p.id === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p)),
    [plots, compareIds],
  );

  const navigateToDeveloper = () => {
    window.location.hash = 'developer';
    setDevView(true);
    window.scrollTo({ top: 0 });
  };

  const navigateToPublicSite = () => {
    if (window.location.pathname === '/developer') {
      window.history.pushState(null, '', '/');
    } else {
      window.location.hash = 'masterplan';
    }
    setDevView(false);
    window.scrollTo({ top: 0 });
  };

  const triggerCamera = (preset: CameraPreset) => {
    setCameraPreset(preset);
    setCameraCommandSeq((n) => n + 1);
  };

  const handleInspectIn3D = (plotId: string) => {
    setSelectedPlotId(plotId);
    setCameraPreset('focus');
    setCameraCommandSeq((n) => n + 1);
    document.getElementById('masterplan')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleToggleSave = (plotId: string) => {
    setSavedIds((prev) =>
      prev.includes(plotId) ? prev.filter((id) => id !== plotId) : [...prev, plotId],
    );
  };

  const handleToggleCompare = (plotId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(plotId)) return prev.filter((id) => id !== plotId);
      if (prev.length >= 3) return prev;
      return [...prev, plotId];
    });
  };

  const handleReserveInquiry = (plotId: string) => {
    setPrefilledPlotId(plotId);
    document.getElementById('visit')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleAddInquiry = async (record: InquiryRecord) => {
    const saved = await submitPublicInquiry(record);
    setInquiries((prev) => [saved, ...prev]);
  };

  if (devView) {
    return (
      <DeveloperPortal
        estateMeta={estateMeta}
        plots={plots}
        roads={roads}
        sketchOverlay={sketchOverlay}
        isCloudSeeded={isCloudSeeded}
        isRoadsSeeded={isRoadsSeeded}
        unit={unit}
        onEstateUpdated={(next) => {
          setEstateMeta(next);
          setUnit(next.defaultUnit);
        }}
        onPlotsUpdated={(next, cloudSeeded) => {
          setPlots(next);
          setIsCloudSeeded(cloudSeeded);
          if (selectedPlotId && !next.some((p) => p.id === selectedPlotId)) {
            setSelectedPlotId(null);
          }
        }}
        onRoadsUpdated={(next, roadsSeeded) => {
          setRoads(next);
          setIsRoadsSeeded(roadsSeeded);
        }}
        onSketchUpdated={setSketchOverlay}
        onBackToSite={navigateToPublicSite}
      />
    );
  }

  const hasActiveFilters =
    statusFilter !== 'all' || facingFilter !== 'all' || cornerOnly || effectiveBudget < priceBounds.max;

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F4F2EE] text-[#181A1F]">
      {/* Strict 3-Zone Top Bar Contract with responsive mobile navigation drawer */}
      <header className="sticky top-0 z-40 border-b border-[#DCD7CD] bg-[#FAF9F6]">
        <div className="flex h-16 items-center justify-between gap-2 px-3 sm:gap-6 sm:px-6 lg:px-8">
          <a
            href="#masterplan"
            className="font-display text-base font-bold tracking-tight text-[#181A1F] truncate sm:text-lg whitespace-nowrap shrink-0"
          >
            {estateMeta.brand}
          </a>

          <nav className="hidden items-center gap-3.5 text-xs font-medium text-[#545861] md:flex lg:gap-6 lg:text-sm" aria-label="Primary navigation">
            <a href="#masterplan" className="transition-colors hover:text-[#181A1F] whitespace-nowrap shrink-0">
              3D Masterplan
            </a>
            <a href="#ledger" className="transition-colors hover:text-[#181A1F] whitespace-nowrap shrink-0">
              Plot Ledger
            </a>
            <a href="#specifications" className="transition-colors hover:text-[#181A1F] whitespace-nowrap shrink-0">
              Specifications
            </a>
            <a href="#visit" className="transition-colors hover:text-[#181A1F] whitespace-nowrap shrink-0">
              Site Visit
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <a
              href={buildGoogleMapsDirectionsUrl()}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Get Google Maps directions to Sabari Garden"
              className="hidden h-9 w-9 items-center justify-center rounded-md border border-[#D4CFC5] bg-white text-xs font-medium text-[#181A1F] transition-colors hover:bg-[#EFECE6] whitespace-nowrap shrink-0 sm:inline-flex xl:h-auto xl:w-auto xl:gap-1.5 xl:px-3 xl:py-2"
            >
              <Navigation className="h-3.5 w-3.5 shrink-0 text-[#1B4332]" aria-hidden="true" />
              <span className="hidden xl:inline">Directions</span>
            </a>
            <a
              href={buildPhoneCallUrl()}
              aria-label={`Call ${WHATSAPP_RAW_NUMBER} for enquiries`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#1B4332] bg-white text-xs font-medium text-[#1B4332] transition-colors hover:bg-[#F1F6F3] whitespace-nowrap shrink-0 lg:h-auto lg:w-auto lg:gap-1.5 lg:px-3 lg:py-2"
            >
              <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden lg:inline">Call</span>
            </a>
            <a
              href={buildWhatsAppUrl(buildGeneralWhatsAppMessage(estateMeta.brand))}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Enquire on WhatsApp at ${WHATSAPP_RAW_NUMBER}`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-[#1E8E4E] text-xs font-medium text-white transition-colors hover:bg-[#17733F] whitespace-nowrap shrink-0 lg:h-auto lg:w-auto lg:gap-1.5 lg:px-3 lg:py-2"
            >
              <WhatsAppIcon className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden lg:inline">WhatsApp</span>
            </a>
            <a
              href="#visit"
              className="inline-flex h-9 items-center justify-center rounded-md bg-[#1B4332] px-2.5 text-xs font-medium text-white transition-colors hover:bg-[#143426] whitespace-nowrap shrink-0 sm:h-auto sm:px-3.5 sm:py-2 lg:px-4"
            >
              <span className="hidden sm:inline">Schedule Visit</span>
              <span className="sm:hidden">Visit</span>
            </a>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#D4CFC5] bg-white text-[#181A1F] transition-colors hover:bg-[#EFECE6] md:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-[#E4E0D7] bg-[#FAF9F6] px-4 py-3 md:hidden"
          >
            <div className="flex flex-col gap-1 text-sm font-medium text-[#373B42]">
              {[
                ['#masterplan', '3D Masterplan'],
                ['#ledger', 'Plot Ledger'],
                ['#specifications', 'Specifications'],
                ['#visit', 'Site Visit'],
              ].map(([href, label]) => (
                <a
                  key={href}
                  href={href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-md px-3 py-2.5 transition-colors hover:bg-[#EFECE6] hover:text-[#181A1F]"
                >
                  {label}
                </a>
              ))}
              <a
                href={buildGoogleMapsDirectionsUrl()}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex items-center gap-2 rounded-md px-3 py-2.5 text-[#1B4332] transition-colors hover:bg-[#EFECE6]"
              >
                <Navigation className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Directions (Google Maps)</span>
              </a>
              <div className="my-1 border-t border-[#E4E0D7]" />
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigateToDeveloper();
                }}
                className="rounded-md px-3 py-2.5 text-left text-xs font-semibold text-[#1B4332] hover:bg-[#EFECE6]"
              >
                Developer Login
              </button>
            </div>
          </nav>
        )}
      </header>

      <main>
        {/* Promoter Summary Band (inspired by reference layout) */}
        <section className="bg-[#1B4332] text-[#FAF9F6]" aria-label="Layout overview">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-3 py-3.5 sm:gap-4 sm:px-6 sm:py-4 lg:flex-row lg:items-center lg:justify-between lg:px-8">
            <div className="min-w-0">
              <h1 className="font-display text-lg font-bold tracking-tight sm:text-2xl">
                {estateMeta.project}
              </h1>
              <p className="mt-0.5 text-[11px] text-[#D1DFD6] sm:text-xs">
                {estateMeta.location} · {estateMeta.totalSiteAcres} Acres · {roadSummary.count} surveyed roads
              </p>
            </div>
            <div className="grid grid-cols-4 gap-1.5 sm:flex sm:items-center sm:gap-2.5">
              <div className="rounded-md border border-white/15 bg-white/10 px-2 py-2 text-center sm:min-w-[88px] sm:px-3 sm:text-left">
                <p className="font-mono text-base font-semibold leading-none tabular-nums sm:text-lg">
                  {summary.totalPlots}
                </p>
                <p className="mt-1 text-[9px] uppercase tracking-wider text-[#D1DFD6] sm:text-[10px]">Total</p>
              </div>
              <div className="rounded-md border border-white/15 bg-white/10 px-2 py-2 text-center sm:min-w-[88px] sm:px-3 sm:text-left">
                <p className="font-mono text-base font-semibold leading-none tabular-nums text-[#8FE0B0] sm:text-lg">
                  {summary.availableCount}
                </p>
                <p className="mt-1 text-[9px] uppercase tracking-wider text-[#D1DFD6] sm:text-[10px]">Available</p>
              </div>
              <div className="rounded-md border border-white/15 bg-white/10 px-2 py-2 text-center sm:min-w-[88px] sm:px-3 sm:text-left">
                <p className="font-mono text-base font-semibold leading-none tabular-nums text-[#F2CA7B] sm:text-lg">
                  {summary.reservedCount}
                </p>
                <p className="mt-1 text-[9px] uppercase tracking-wider text-[#D1DFD6] sm:text-[10px]">Reserved</p>
              </div>
              <div className="rounded-md border border-white/15 bg-white/10 px-2 py-2 text-center sm:min-w-[88px] sm:px-3 sm:text-left">
                <p className="font-mono text-base font-semibold leading-none tabular-nums text-[#D4D9DC] sm:text-lg">
                  {summary.soldCount}
                </p>
                <p className="mt-1 text-[9px] uppercase tracking-wider text-[#D1DFD6] sm:text-[10px]">Sold</p>
              </div>
            </div>
          </div>
        </section>

        {/* Buyer Filter Strip (Facing, Corner, INR Budget ceiling) */}
        <div className="border-b border-[#DCD7CD] bg-[#FAF9F6]">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-2 px-3 py-2.5 text-xs sm:gap-3 sm:px-6 lg:px-8">
            <div className="flex max-w-full items-center gap-0.5 overflow-x-auto rounded-md bg-[#ECEAE4] p-0.5" role="group" aria-label="Quick status filter">
              {(['all', 'available', 'reserved', 'sold'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`rounded px-2 py-1 text-[11px] font-medium capitalize transition-colors whitespace-nowrap sm:px-2.5 ${
                    statusFilter === status
                      ? 'bg-white text-[#181A1F] shadow-xs'
                      : 'text-[#575B64] hover:text-[#181A1F]'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter by facing direction"
              value={facingFilter}
              onChange={(e) => setFacingFilter(e.target.value)}
              className="rounded-md border border-[#D4CFC5] bg-white px-2 py-1.5 text-[11px] font-medium text-[#181A1F] sm:px-2.5"
            >
              <option value="all">All Facings</option>
              <option value="north">North Facing</option>
              <option value="south">South Facing</option>
              <option value="east">East Facing</option>
              <option value="west">West Facing</option>
            </select>

            <button
              type="button"
              aria-pressed={cornerOnly}
              onClick={() => setCornerOnly((prev) => !prev)}
              className={`rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap sm:px-2.5 ${
                cornerOnly
                  ? 'border-[#1B4332] bg-[#1B4332] text-white'
                  : 'border-[#D4CFC5] bg-white text-[#373B42] hover:bg-[#F2F0EB]'
              }`}
            >
              Corner Plots
            </button>

            <label className="flex w-full items-center gap-2 text-[11px] text-[#4F535C] sm:ml-auto sm:w-auto sm:gap-2.5">
              <span className="font-medium whitespace-nowrap">Budget</span>
              <input
                type="range"
                aria-label={`Budget up to ${formatCompactINR(effectiveBudget)}`}
                min={priceBounds.min}
                max={priceBounds.max}
                step={100000}
                value={effectiveBudget}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setMaxBudget(val >= priceBounds.max ? null : val);
                }}
                className="min-w-0 flex-1 accent-[#1B4332] sm:w-36 sm:flex-none"
              />
              <span className="min-w-[78px] text-right font-mono font-semibold tabular-nums text-[#181A1F] whitespace-nowrap sm:min-w-[82px]">
                up to {formatCompactINR(effectiveBudget)}
              </span>
            </label>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  setFacingFilter('all');
                  setCornerOnly(false);
                  setMaxBudget(null);
                }}
                className="text-[11px] font-medium text-[#1B4332] hover:underline whitespace-nowrap"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Hero Interactive 3D Masterplan + Side Quick-Select Rail */}
        <section
          id="masterplan"
          className="relative grid w-full grid-cols-1 border-b border-[#D6D1C7] lg:grid-cols-[1fr_340px] scroll-mt-16"
          aria-label="Interactive 3D Estate Masterplan"
        >
          {/* Left: 3D Masterplan Canvas */}
          <div className="relative h-[56vh] min-h-[410px] max-h-[560px] w-full overflow-hidden sm:h-[62vh] sm:min-h-[480px] sm:max-h-[720px] lg:h-[calc(100vh-12rem)] lg:min-h-[480px] lg:max-h-[760px]">
            <Masterplan3D
              plots={plots}
              roads={roads}
              sketchOverlay={sketchOverlay}
              selectedPlotId={selectedPlotId}
              statusFilter={statusFilter}
              facingFilter={facingFilter}
              cornerOnly={cornerOnly}
              maxBudget={maxBudget}
              unit={unit}
              showDimensions={showDimensions}
              showSetbacks={showSetbacks}
              showMassing={showMassing}
              lightingMode={lightingMode}
              cameraPreset={cameraPreset}
              cameraCommandSeq={cameraCommandSeq}
              dragMode={dragMode}
              onSelectPlot={(id) => {
                setSelectedPlotId(id);
              }}
            />

            {/* Responsive Top Overlay Row (prevents Legend & Official Layout colliding on narrow phones) */}
            <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-20 flex flex-wrap items-start justify-between gap-2 sm:inset-x-4 sm:top-4">
              {/* Minimal Top-Left Legend Plaque (solid rgba, no backdrop-blur over WebGL) */}
              <div className="rounded-md border border-[#D4CFC5] bg-[rgba(250,249,246,0.95)] px-2.5 py-1.5 shadow-sm sm:px-3.5 sm:py-2.5">
                <p className="hidden text-[11px] font-medium text-[#373B42] sm:block">
                  {estateMeta.heroSubtitle.replace(/^Drag to orbit\b/i, 'Drag to pan across map, Orbit to rotate')}
                </p>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] text-[#4E525B] sm:mt-1.5 sm:gap-3 sm:text-[11px]">
                  <span className="inline-flex items-center gap-1 sm:gap-1.5">
                    <span className="inline-block h-2 w-2 rounded-[2px] bg-[#3F835E] sm:h-2.5 sm:w-2.5" aria-hidden="true" />
                    <span>Available</span>
                  </span>
                  <span className="inline-flex items-center gap-1 sm:gap-1.5">
                    <span className="inline-block h-2 w-2 rounded-[2px] bg-[#C99242] sm:h-2.5 sm:w-2.5" aria-hidden="true" />
                    <span>Reserved</span>
                  </span>
                  <span className="inline-flex items-center gap-1 sm:gap-1.5">
                    <span className="inline-block h-2 w-2 rounded-[2px] bg-[#8F969E] sm:h-2.5 sm:w-2.5" aria-hidden="true" />
                    <span>Sold</span>
                  </span>
                  <span className="inline-flex items-center gap-1 sm:gap-1.5">
                    <span className="inline-block h-2 w-2 rounded-[2px] bg-[#6F4282] sm:h-2.5 sm:w-2.5" aria-hidden="true" />
                    <span>Shop</span>
                  </span>
                </div>
              </div>

              {/* Top-right Official Brochure & optional Reference Sketch toggle */}
              <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => setBrochureOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#D4CFC5] bg-[rgba(250,249,246,0.95)] px-2.5 py-1.5 text-[10px] font-medium text-[#181A1F] shadow-sm hover:bg-white whitespace-nowrap sm:px-3 sm:py-2 sm:text-[11px]"
                >
                  <FileText className="h-3.5 w-3.5 shrink-0 text-[#1B4332]" aria-hidden="true" />
                  <span className="sm:hidden">Layout</span>
                  <span className="hidden sm:inline">Official Layout</span>
                </button>
                {sketchOverlay && (
                  <button
                    type="button"
                    onClick={() =>
                      setSketchOverlay((prev) => (prev ? { ...prev, visible: !prev.visible } : null))
                    }
                    aria-pressed={sketchOverlay.visible}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#D4CFC5] bg-[rgba(250,249,246,0.95)] px-2.5 py-1.5 text-[10px] font-medium text-[#181A1F] shadow-sm hover:bg-white whitespace-nowrap sm:px-3 sm:py-2 sm:text-[11px]"
                  >
                    {sketchOverlay.visible ? (
                      <Eye className="h-3.5 w-3.5 shrink-0 text-[#1B4332]" aria-hidden="true" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5 shrink-0 text-[#666B73]" aria-hidden="true" />
                    )}
                    <span className="sm:hidden">Sketch</span>
                    <span className="hidden sm:inline">Reference Sketch</span>
                  </button>
                )}
              </div>
            </div>

            {/* Unified Collapsible Bottom Control Dock */}
            <ControlDock
              collapsed={dockCollapsed}
              onToggleCollapsed={() => setDockCollapsed((prev) => !prev)}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              unit={unit}
              onUnitChange={setUnit}
              showDimensions={showDimensions}
              onToggleDimensions={() => setShowDimensions((prev) => !prev)}
              showSetbacks={showSetbacks}
              onToggleSetbacks={() => setShowSetbacks((prev) => !prev)}
              showMassing={showMassing}
              onToggleMassing={() => setShowMassing((prev) => !prev)}
              cameraPreset={cameraPreset}
              onCameraPreset={triggerCamera}
              dragMode={dragMode}
              onDragModeChange={setDragMode}
              lightingMode={lightingMode}
              onLightingChange={setLightingMode}
              hasSelectedPlot={selectedPlot !== null}
            />

            {/* Mobile bottom-sheet Plot Inspector when a plot is selected on <lg */}
            {selectedPlot && (
              <div className="lg:hidden">
                <PlotInspector
                  plot={selectedPlot}
                  unit={unit}
                  brandName={estateMeta.brand}
                  isSaved={savedIds.includes(selectedPlot.id)}
                  isCompared={compareIds.includes(selectedPlot.id)}
                  compareLimitReached={compareIds.length >= 3}
                  onClose={() => setSelectedPlotId(null)}
                  onFocusCamera={() => triggerCamera('focus')}
                  onToggleSave={handleToggleSave}
                  onToggleCompare={handleToggleCompare}
                  onReserveInquiry={handleReserveInquiry}
                />
              </div>
            )}
          </div>

          {/* Mobile & Tablet Quick Plot Select + Road Measurements Strip (<lg) */}
          <div className="border-t border-[#D6D1C7] bg-[#FAF9F6] px-3 py-3 sm:px-6 lg:hidden">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-semibold text-[#181A1F]">
                  Quick Select Plot ({matchingPlots.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setShowDimensions((prev) => !prev)}
                  className="text-[11px] font-medium text-[#1B4332] hover:underline"
                >
                  {showDimensions ? 'Hide sizes' : '3D sizes'}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setMobileRoadsOpen((prev) => !prev)}
                aria-expanded={mobileRoadsOpen}
                className="inline-flex items-center gap-1 rounded-md border border-[#D4CFC5] bg-white px-2.5 py-1 text-[11px] font-medium text-[#373B42]"
              >
                <span>Roads ({roads.length})</span>
                {mobileRoadsOpen ? (
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </div>

            <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-1">
              {matchingPlots.map((p) => {
                const dotClass =
                  p.status === 'available'
                    ? 'bg-[#3F835E]'
                    : p.status === 'reserved'
                      ? 'bg-[#C99242]'
                      : 'bg-[#8F969E]';
                const isSelected = p.id === selectedPlotId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSelectedPlotId(p.id);
                      setCameraPreset('focus');
                      setCameraCommandSeq((n) => n + 1);
                    }}
                    className={`flex shrink-0 flex-col items-start rounded-md border px-2.5 py-1.5 text-left transition-colors ${
                      isSelected
                        ? 'border-[#1B4332] bg-[#E5ECE6]'
                        : 'border-[#DCD7CD] bg-white hover:border-[#1B4332]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs font-semibold text-[#181A1F]">
                        {p.isCommercial ? `S-${p.id}` : p.id}
                      </span>
                      <span
                        className={`h-2 w-2 rounded-[2px] ${
                          p.isCommercial && p.status === 'available' ? 'bg-[#6F4282]' : dotClass
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                    <span className="font-mono text-[10px] tabular-nums text-[#5E626B]">
                      {formatCompactINR(getPlotPricing(p).totalPrice)}
                    </span>
                  </button>
                );
              })}
              {matchingPlots.length === 0 && (
                <p className="py-2 text-xs text-[#575B64]">No plots match active filters.</p>
              )}
            </div>

            {mobileRoadsOpen && (
              <div className="mt-2.5 border-t border-[#E4E0D7] pt-2.5">
                <ul className="divide-y divide-[#EAE6DE] text-[11px]">
                  {roads.map((road) => (
                    <li key={road.id} className="flex items-center justify-between gap-2 py-1.5">
                      <span className="truncate font-medium text-[#373B42]">{road.name}</span>
                      <span className="shrink-0 font-mono tabular-nums text-[#1B4332]">
                        {formatLength(road.widthFt, unit, 0)} × {formatLength(road.lengthFt, unit, 0)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right Desktop Rail: Plot Quick-Select + Live Road Measurements OR Docked Plot Inspector */}
          <div className="hidden h-[calc(100vh-12rem)] min-h-[480px] max-h-[760px] flex-col border-l border-[#D6D1C7] bg-[#FAF9F6] lg:flex">
            {selectedPlot ? (
              <PlotInspector
                docked
                plot={selectedPlot}
                unit={unit}
                brandName={estateMeta.brand}
                isSaved={savedIds.includes(selectedPlot.id)}
                isCompared={compareIds.includes(selectedPlot.id)}
                compareLimitReached={compareIds.length >= 3}
                onClose={() => setSelectedPlotId(null)}
                onFocusCamera={() => triggerCamera('focus')}
                onToggleSave={handleToggleSave}
                onToggleCompare={handleToggleCompare}
                onReserveInquiry={handleReserveInquiry}
              />
            ) : (
              <div className="flex h-full flex-col overflow-y-auto p-5 pb-16">
                <h2 className="text-base font-semibold tracking-tight text-[#181A1F]">
                  Select a Plot
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#575B64]">
                  Click any parcel on the 3D map or pick one below to fly the camera in and inspect dimensions, setbacks, and Rupee pricing.
                </p>

                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#181A1F]">
                      Matching Plots ({matchingPlots.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowDimensions(true)}
                      className="text-[11px] font-medium text-[#1B4332] hover:underline"
                    >
                      Show 3D sizes
                    </button>
                  </div>
                  <div className="mt-2.5 grid max-h-[236px] grid-cols-3 gap-1.5 overflow-y-auto pr-1">
                    {matchingPlots.map((p) => {
                      const dotClass =
                        p.status === 'available'
                          ? 'bg-[#3F835E]'
                          : p.status === 'reserved'
                            ? 'bg-[#C99242]'
                            : 'bg-[#8F969E]';
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setSelectedPlotId(p.id);
                            setCameraPreset('focus');
                            setCameraCommandSeq((n) => n + 1);
                          }}
                          className="flex flex-col items-start rounded-md border border-[#DCD7CD] bg-white px-2.5 py-2 text-left transition-colors hover:border-[#1B4332] hover:bg-[#F1F6F3]"
                        >
                          <div className="flex w-full items-center justify-between gap-1">
                            <span className="font-mono text-xs font-semibold text-[#181A1F]">
                              {p.isCommercial ? `S-${p.id}` : p.id}
                            </span>
                            <span
                              className={`h-2 w-2 rounded-[2px] ${
                                p.isCommercial && p.status === 'available' ? 'bg-[#6F4282]' : dotClass
                              }`}
                              aria-hidden="true"
                            />
                          </div>
                          <span className="mt-0.5 font-mono text-[10px] tabular-nums text-[#5E626B]">
                            {formatCompactINR(getPlotPricing(p).totalPrice)}
                          </span>
                        </button>
                      );
                    })}
                    {matchingPlots.length === 0 && (
                      <p className="col-span-3 rounded-md border border-[#E4E0D7] bg-white px-3 py-4 text-center text-xs text-[#575B64]">
                        No plots match the active filters.
                      </p>
                    )}
                  </div>
                </div>

                {/* Live Road Measurements snapshot directly in the right panel */}
                <div className="mt-4 border-t border-[#E4E0D7] pt-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-[#181A1F]">
                      Road Measurements
                    </h3>
                    <span className="font-mono text-[10px] uppercase text-[#5E626B]">
                      {unit === 'ft' ? 'Feet' : 'Meters'}
                    </span>
                  </div>
                  <ul className="mt-2 divide-y divide-[#EAE6DE] text-[11px]">
                    {roads.map((road) => (
                      <li key={road.id} className="flex items-center justify-between gap-2 py-2">
                        <span className="truncate font-medium text-[#373B42]">{road.name}</span>
                        <span className="shrink-0 font-mono tabular-nums text-[#1B4332]">
                          {formatLength(road.widthFt, unit, 0)} × {formatLength(road.lengthFt, unit, 0)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <a
                    href="#specifications"
                    className="mt-2 inline-block text-[11px] font-medium text-[#1B4332] hover:underline"
                  >
                    View full road schedule →
                  </a>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Full-Width Masterplan Summary Metrics Strip */}
        <section className="border-b border-[#DFDBD2] bg-[#FAF9F6]" aria-label="Estate key metrics">
          <div className="mx-auto grid max-w-[1200px] grid-cols-2 gap-px bg-[#E6E2D9] sm:grid-cols-4">
            <div className="bg-[#FAF9F6] px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
              <p className="text-[11px] text-[#5E626B] sm:text-xs">Available / Total Plots</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#181A1F] sm:text-2xl">
                {summary.availableCount} / {summary.totalPlots}
              </p>
            </div>
            <div className="bg-[#FAF9F6] px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
              <p className="text-[11px] text-[#5E626B] sm:text-xs">Parcel Size Range</p>
              <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#181A1F] sm:text-2xl">
                {formatArea(summary.minAreaSqFt, unit)}
              </p>
              <p className="text-[10px] font-mono tabular-nums text-[#6B7079] sm:text-[11px]">
                Up to {formatArea(summary.maxAreaSqFt, unit)}
              </p>
            </div>
            <div className="bg-[#FAF9F6] px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
              <p className="text-[11px] text-[#5E626B] sm:text-xs">Road Widths &amp; Length</p>
              <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[#181A1F] sm:text-2xl">
                {roadSummary.count === 0
                  ? '—'
                  : roadSummary.minWidthFt === roadSummary.maxWidthFt
                    ? formatLength(roadSummary.minWidthFt, unit, 0)
                    : `${formatLength(roadSummary.minWidthFt, unit, 0)}–${formatLength(roadSummary.maxWidthFt, unit, 0)}`}
              </p>
              <p className="text-[10px] font-mono tabular-nums text-[#6B7079] sm:text-[11px]">
                {formatLength(roadSummary.totalLengthFt, unit, 0)} across {roadSummary.count} roads
              </p>
            </div>
            <div className="bg-[#FAF9F6] px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
              <p className="text-[11px] text-[#5E626B] sm:text-xs">Starting Price</p>
              <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#1B4332] sm:text-2xl">
                {formatCurrency(summary.startingPrice)}
              </p>
              <p className="text-[10px] text-[#6B7079] sm:text-[11px]">
                Approx. {formatCompactINR(summary.startingPrice)} · {PARK_AREA_SQM} sq.m Park
              </p>
            </div>
          </div>
        </section>

        {/* Interactive Plot Ledger Table */}
        <PlotLedger
          plots={plots}
          unit={unit}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          selectedPlotId={selectedPlotId}
          savedIds={savedIds}
          compareIds={compareIds}
          onInspectIn3D={handleInspectIn3D}
          onToggleSave={handleToggleSave}
          onToggleCompare={handleToggleCompare}
          onOpenCompare={() => setCompareOpen(true)}
        />

        {/* Architectural Specifications, Road Measurements Schedule & Photography */}
        <SpecificationsSection estateMeta={estateMeta} roads={roads} unit={unit} />

        {/* Site Visit & Inquiry Form */}
        <SiteVisitSection
          estateMeta={estateMeta}
          plots={plots}
          unit={unit}
          prefilledPlotId={prefilledPlotId}
          inquiries={inquiries}
          onSubmitInquiry={handleAddInquiry}
        />
      </main>

      <footer className="border-t border-[#DCD7CD] bg-[#FAF9F6] py-8 pb-24 sm:py-10">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-4 px-4 text-xs text-[#5E626B] sm:flex-row sm:items-center sm:px-6 sm:pr-40 lg:px-8 lg:pr-44">
          <div className="shrink-0">
            <span className="font-display font-semibold text-[#181A1F]">{estateMeta.brand}</span>
            <span aria-hidden="true" className="mx-2">·</span>
            <span>DTCP {DTCP_APPROVAL_NO} · RERA Approved</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:gap-x-5">
            <a href="#masterplan" className="whitespace-nowrap hover:text-[#181A1F]">3D Masterplan</a>
            <a href="#ledger" className="whitespace-nowrap hover:text-[#181A1F]">Plot Ledger</a>
            <a href="#specifications" className="whitespace-nowrap hover:text-[#181A1F]">Specifications</a>
            <a href="#visit" className="whitespace-nowrap hover:text-[#181A1F]">Site Visit</a>
            <a
              href={buildGoogleMapsDirectionsUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-[#181A1F] hover:underline"
            >
              <Navigation className="h-3.5 w-3.5 shrink-0 text-[#1B4332]" aria-hidden="true" />
              <span>Directions</span>
            </a>
            <a
              href={buildPhoneCallUrl()}
              className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-[#1B4332] hover:underline"
            >
              <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Call ({WHATSAPP_RAW_NUMBER})</span>
            </a>
            <a
              href={buildWhatsAppUrl(buildGeneralWhatsAppMessage(estateMeta.brand))}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-[#1E8E4E] hover:underline"
            >
              <WhatsAppIcon className="h-3.5 w-3.5 shrink-0" />
              <span>WhatsApp ({WHATSAPP_RAW_NUMBER})</span>
            </a>
            <button
              type="button"
              onClick={navigateToDeveloper}
              className="whitespace-nowrap text-[#1B4332] font-medium hover:underline"
            >
              Developer Login
            </button>
          </div>
          <p className="shrink-0 whitespace-nowrap">© {new Date().getFullYear()} {estateMeta.brand}</p>
        </div>
      </footer>

      {/* Side-by-Side Comparison Modal */}
      <CompareDrawer
        open={compareOpen}
        plots={comparedPlots}
        unit={unit}
        onClose={() => setCompareOpen(false)}
        onRemove={(id) => setCompareIds((prev) => prev.filter((x) => x !== id))}
        onInspect={handleInspectIn3D}
        onClear={() => setCompareIds([])}
      />

      {/* Official Approved Brochure Lightbox Modal */}
      {brochureOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Official ${estateMeta.brand} DTCP ${DTCP_APPROVAL_NO} layout sketch`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-2 sm:p-4"
          onClick={() => setBrochureOpen(false)}
        >
          <div
            className="relative max-h-[92vh] w-full max-w-5xl overflow-hidden rounded-lg bg-[#FAF9F6] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 border-b border-[#DCD7CD] px-3.5 py-2.5 sm:items-center sm:px-5 sm:py-3">
              <div className="min-w-0">
                <h2 className="text-xs font-semibold text-[#181A1F] sm:text-sm">
                  {estateMeta.brand} — Official DTCP Layout ({DTCP_APPROVAL_NO})
                </h2>
                <p className="mt-0.5 text-[10px] text-[#5E626B] sm:text-[11px]">
                  96 residential plots + Shops A &amp; B · 33 ft tar roads · OSR Park {PARK_AREA_SQM} sq.m
                </p>
              </div>
              <button
                type="button"
                aria-label="Close layout brochure"
                onClick={() => setBrochureOpen(false)}
                className="shrink-0 rounded-md p-2 text-[#575B64] hover:bg-[#ECE9E2] hover:text-[#181A1F]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="max-h-[82vh] overflow-auto bg-white p-2 sm:p-3">
              <img
                src={BROCHURE_IMAGE_PATH}
                alt={`Official DTCP ${DTCP_APPROVAL_NO} layout sketch of ${estateMeta.brand}`}
                className="mx-auto w-full h-auto"
              />
            </div>
          </div>
        </div>
      )}
      {/* Dedicated Floating Directions, Call & WhatsApp Buttons (hidden while PlotInspector is open, and tucked on mobile/tablet until scrolled past hero strip) */}
      {!selectedPlot && (
        <div
          className={`fixed bottom-4 right-4 z-40 flex-row items-center gap-2 ${
            scrolledPastHero ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <a
            href={buildGoogleMapsDirectionsUrl()}
            target="_blank"
            rel="noopener noreferrer"
            title="Get Directions on Google Maps"
            aria-label="Get Google Maps directions to Sabari Garden"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#1B4332]/25 bg-white text-[#1B4332] shadow-lg transition-all hover:scale-105 hover:bg-[#F1F6F3] hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332]"
          >
            <Navigation className="h-5 w-5" aria-hidden="true" />
          </a>
          <a
            href={buildPhoneCallUrl()}
            title={`Call for Enquiries (${WHATSAPP_RAW_NUMBER})`}
            aria-label={`Call ${WHATSAPP_RAW_NUMBER} for enquiries`}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#1B4332]/20 bg-[#1B4332] text-white shadow-lg transition-all hover:scale-105 hover:bg-[#143426] hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332]"
          >
            <Phone className="h-5 w-5" aria-hidden="true" />
          </a>
          <a
            href={buildWhatsAppUrl(buildGeneralWhatsAppMessage(estateMeta.brand))}
            target="_blank"
            rel="noopener noreferrer"
            title={`WhatsApp Enquiries (${WHATSAPP_RAW_NUMBER})`}
            aria-label={`Chat on WhatsApp for enquiries (${WHATSAPP_RAW_NUMBER})`}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#1E8E4E] text-white shadow-lg transition-all hover:scale-105 hover:bg-[#17733F] hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E8E4E]"
          >
            <WhatsAppIcon className="h-5 w-5" />
          </a>
        </div>
      )}
    </div>
  );
}
