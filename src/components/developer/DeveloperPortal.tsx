import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  Download,
  ExternalLink,
  LogOut,
  Pencil,
  Plus,
  RotateCcw,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import { DEFAULT_ROADS, ESTATE_META, PLOTS as DEFAULT_PLOTS } from '../../data/plots';
import { LEGACY_STARTER_PLOT_IDS, LEGACY_STARTER_ROAD_IDS } from '../../data/sabariGarden';
import {
  deleteInquiryById,
  deletePlotById,
  deleteRoadById,
  fetchInquiriesForOwner,
  saveEstateConfig,
  savePlot,
  saveRoad,
  seedPlanToFirestore,
  seedRoadsToFirestore,
  updateInquiryStatus,
} from '../../lib/estateStore';
import { auth } from '../../lib/firebase';
import type {
  EstateMeta,
  InquiryRecord,
  InquiryStatus,
  Plot,
  PlotStatus,
  RoadSegment,
  SketchReference,
  UnitSystem,
} from '../../types/plot';
import {
  isAuthorizedOwnerEmail,
  parseImportedPlanJson,
} from '../../utils/developerValidation';
import {
  formatArea,
  formatCurrency,
  formatDimensions,
  getMasterplanSummary,
  getPlotPricing,
} from '../../utils/plotMath';
import { DeveloperLogin } from './DeveloperLogin';
import { EstateSettingsForm } from './EstateSettingsForm';
import { InquiriesManager } from './InquiriesManager';
import { PlotEditorModal } from './PlotEditorModal';
import { RoadsManager } from './RoadsManager';
import { SketchUploader } from './SketchUploader';

interface DeveloperPortalProps {
  estateMeta: EstateMeta;
  plots: Plot[];
  roads: RoadSegment[];
  sketchOverlay: SketchReference | null;
  isCloudSeeded: boolean;
  isRoadsSeeded: boolean;
  unit: UnitSystem;
  onEstateUpdated: (next: EstateMeta) => void;
  onPlotsUpdated: (next: Plot[], cloudSeeded: boolean) => void;
  onRoadsUpdated: (next: RoadSegment[], roadsSeeded: boolean) => void;
  onSketchUpdated: (next: SketchReference | null) => void;
  onBackToSite: () => void;
}

type PortalTab = 'plots' | 'roads' | 'sketch' | 'settings' | 'inquiries';

function makeBlankPlot(existingCount: number): Plot {
  const num = String(existingCount + 1).padStart(2, '0');
  return {
    id: `P-${num}`,
    block: 'South',
    phase: 'Phase II',
    centerXFt: 115,
    centerZFt: 185,
    sizeXFt: 45,
    sizeZFt: 50,
    frontageFt: 45,
    depthFt: 50,
    roadSide: 'west',
    roadWidthFt: 30,
    facing: 'West',
    isCorner: false,
    isParkFacing: false,
    status: 'available',
    pricePerSqFt: 2400,
    premiumPct: 5,
    maxFar: 1.25,
    maxStories: 2,
    setbacksFt: { front: 10, rear: 6, left: 5, right: 5 },
    elevationFt: 406,
    soilType: 'Silty Loam (Class I)',
    description: 'Custom surveyed residential parcel.',
  };
}

export function DeveloperPortal({
  estateMeta,
  plots,
  roads,
  sketchOverlay,
  isCloudSeeded,
  isRoadsSeeded,
  unit,
  onEstateUpdated,
  onPlotsUpdated,
  onRoadsUpdated,
  onSketchUpdated,
  onBackToSite,
}: DeveloperPortalProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const [activeTab, setActiveTab] = useState<PortalTab>('plots');
  const [plotQuery, setPlotQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PlotStatus>('all');
  const [editorState, setEditorState] = useState<{ plot: Plot; isEditing: boolean } | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [cloudBusy, setCloudBusy] = useState(false);

  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [inquiriesLoading, setInquiriesLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const isAuthorizedOwner = Boolean(
    user && isAuthorizedOwnerEmail(user.email, user.emailVerified),
  );

  const loadInquiries = useCallback(async () => {
    if (!isAuthorizedOwner) return;
    setInquiriesLoading(true);
    try {
      const list = await fetchInquiriesForOwner();
      setInquiries(list);
    } catch {
      setBanner({ kind: 'error', text: 'Unable to load visitor inquiries.' });
    } finally {
      setInquiriesLoading(false);
    }
  }, [isAuthorizedOwner]);

  useEffect(() => {
    if (isAuthorizedOwner && activeTab === 'inquiries') {
      void loadInquiries();
    }
  }, [isAuthorizedOwner, activeTab, loadInquiries]);

  const summary = useMemo(() => getMasterplanSummary(plots), [plots]);

  const filteredPlots = useMemo(() => {
    const q = plotQuery.trim().toLowerCase();
    return plots.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (q && !`${p.id} ${p.block} ${p.phase} ${p.facing} ${p.description}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [plots, statusFilter, plotQuery]);

  const handleSignOut = async () => {
    await signOut(auth);
    setInquiries([]);
    setBanner(null);
  };

  const handleSavePlot = async (nextPlot: Plot, isEditing: boolean) => {
    const saved = await savePlot(nextPlot, plots.map((p) => p.id), isEditing);
    if (!isCloudSeeded) {
      const merged = isEditing
        ? plots.map((p) => (p.id === saved.id ? saved : p))
        : [...plots, saved].sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
      await seedPlanToFirestore(merged, estateMeta);
      onPlotsUpdated(merged, true);
    } else {
      const updated = isEditing
        ? plots.map((p) => (p.id === saved.id ? saved : p))
        : [...plots, saved].sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
      onPlotsUpdated(updated, true);
    }
    setEditorState(null);
    setBanner({
      kind: 'success',
      text: isEditing ? `Updated Plot ${saved.id} live.` : `Added Plot ${saved.id} to your masterplan.`,
    });
  };

  const handleQuickStatus = async (plot: Plot, nextStatus: PlotStatus) => {
    setBanner(null);
    try {
      const updatedPlot: Plot = { ...plot, status: nextStatus };
      await handleSavePlot(updatedPlot, true);
    } catch (err) {
      setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'Status update failed.' });
    }
  };

  const handleDeletePlot = async (plotId: string) => {
    setBanner(null);
    setCloudBusy(true);
    try {
      if (!isCloudSeeded) {
        const remaining = plots.filter((p) => p.id !== plotId);
        await seedPlanToFirestore(remaining, estateMeta);
        onPlotsUpdated(remaining, true);
      } else {
        await deletePlotById(plotId);
        onPlotsUpdated(plots.filter((p) => p.id !== plotId), true);
      }
      setConfirmDeleteId(null);
      setBanner({ kind: 'success', text: `Deleted Plot ${plotId}.` });
    } catch (err) {
      setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'Unable to delete plot.' });
    } finally {
      setCloudBusy(false);
    }
  };

  const handlePublishCurrentPlan = async () => {
    setCloudBusy(true);
    setBanner(null);
    try {
      await seedPlanToFirestore(
        plots,
        estateMeta,
        Array.from(LEGACY_STARTER_PLOT_IDS),
        roads,
        Array.from(LEGACY_STARTER_ROAD_IDS),
      );
      onPlotsUpdated(plots, true);
      setBanner({ kind: 'success', text: 'Current masterplan published to Firestore.' });
    } catch (err) {
      setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'Publish failed.' });
    } finally {
      setCloudBusy(false);
    }
  };

  const handleResetDefaults = async () => {
    setCloudBusy(true);
    setBanner(null);
    try {
      await seedPlanToFirestore(
        DEFAULT_PLOTS,
        ESTATE_META,
        [...plots.map((p) => p.id), ...Array.from(LEGACY_STARTER_PLOT_IDS)],
        DEFAULT_ROADS,
        [...roads.map((r) => r.id), ...Array.from(LEGACY_STARTER_ROAD_IDS)],
      );
      onEstateUpdated(ESTATE_META);
      onPlotsUpdated(DEFAULT_PLOTS, true);
      onRoadsUpdated(DEFAULT_ROADS, true);
      setConfirmReset(false);
      setBanner({ kind: 'success', text: 'Restored official Sabari Garden DTCP 190/2024 plan (96 plots + 2 shops + 33 ft roads).' });
    } catch (err) {
      setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'Reset failed.' });
    } finally {
      setCloudBusy(false);
    }
  };

  const handleSaveEstateSettings = async (nextMeta: EstateMeta) => {
    const saved = await saveEstateConfig(nextMeta);
    onEstateUpdated(saved);
    setBanner({ kind: 'success', text: 'Estate settings saved and published.' });
  };

  const handleSaveRoad = async (nextRoad: RoadSegment, isEditing: boolean) => {
    const saved = await saveRoad(nextRoad, roads.map((r) => r.id), isEditing);
    const updated = isEditing
      ? roads.map((r) => (r.id === saved.id ? saved : r))
      : [...roads, saved].sort((a, b) => a.name.localeCompare(b.name));
    if (!isRoadsSeeded) {
      await seedRoadsToFirestore(updated);
    }
    onRoadsUpdated(updated, true);
    setBanner({
      kind: 'success',
      text: isEditing ? `Updated road "${saved.name}" live.` : `Added road "${saved.name}" to your masterplan.`,
    });
  };

  const handleDeleteRoad = async (roadId: string) => {
    setBanner(null);
    const remaining = roads.filter((r) => r.id !== roadId);
    if (!isRoadsSeeded) {
      await seedRoadsToFirestore(remaining);
    } else {
      await deleteRoadById(roadId);
    }
    onRoadsUpdated(remaining, true);
    setBanner({ kind: 'success', text: 'Removed road corridor.' });
  };

  const handlePublishRoads = async (nextRoads: RoadSegment[]) => {
    setBanner(null);
    await seedRoadsToFirestore(nextRoads);
    onRoadsUpdated(nextRoads, true);
    setBanner({ kind: 'success', text: 'Published road network and measurements live.' });
  };

  const handleResetRoads = async () => {
    setBanner(null);
    await seedRoadsToFirestore(
      DEFAULT_ROADS,
      roads.map((r) => r.id),
    );
    onRoadsUpdated(DEFAULT_ROADS, true);
    setBanner({ kind: 'success', text: 'Restored default road corridors and measurements.' });
  };

  const handleExportJson = () => {
    const payload = JSON.stringify({ estate: estateMeta, plots }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${estateMeta.project.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-plan.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBanner(null);
    const text = await file.text();
    const parsed = parseImportedPlanJson(text);
    if (parsed.error) {
      setBanner({ kind: 'error', text: parsed.error });
      return;
    }
    setCloudBusy(true);
    try {
      if (parsed.plots) {
        await seedPlanToFirestore(
          parsed.plots,
          parsed.estate ?? estateMeta,
          plots.map((p) => p.id),
        );
        onPlotsUpdated(parsed.plots, true);
        if (parsed.estate) onEstateUpdated(parsed.estate);
      } else if (parsed.estate) {
        const saved = await saveEstateConfig(parsed.estate);
        onEstateUpdated(saved);
      }
      setBanner({ kind: 'success', text: 'Imported custom plan and saved it live.' });
    } catch (err) {
      setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'Import failed.' });
    } finally {
      setCloudBusy(false);
    }
  };

  const handleUpdateInquiry = async (id: string, status: InquiryStatus) => {
    await updateInquiryStatus(id, status);
    setInquiries((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)));
  };

  const handleDeleteInquiry = async (id: string) => {
    await deleteInquiryById(id);
    setInquiries((prev) => prev.filter((i) => i.id !== id));
  };

  // Loading auth state
  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F2EE] text-sm text-[#575B64]">
        Verifying secure session…
      </div>
    );
  }

  // Unauthenticated -> Google Sign-In Website View
  if (!user) {
    return (
      <DeveloperLogin
        brand={estateMeta.brand}
        onBackToSite={onBackToSite}
      />
    );
  }

  // Signed in, but NOT the authorized owner Gmail account
  if (!isAuthorizedOwner) {
    return (
      <div className="flex min-h-screen flex-col bg-[#F4F2EE] text-[#181A1F]">
        <header className="flex h-16 items-center justify-between gap-3 border-b border-[#DCD7CD] bg-[#FAF9F6] px-4 sm:px-6 lg:px-8">
          <span className="font-display text-base font-bold tracking-tight truncate sm:text-lg">
            {estateMeta.brand}
          </span>
          <button
            type="button"
            onClick={onBackToSite}
            className="shrink-0 rounded-md border border-[#D4CFC5] bg-white px-3.5 py-2 text-xs font-medium hover:bg-[#EFECE6]"
          >
            Back to Website
          </button>
        </header>
        <main className="flex flex-1 items-center justify-center px-6 py-16">
          <div className="w-full max-w-lg rounded-lg border border-[#E5B8B5] bg-[#FAF9F6] p-8 shadow-sm">
            <ShieldAlert className="h-8 w-8 text-[#A3302A]" aria-hidden="true" />
            <h1 className="mt-4 font-display text-2xl font-semibold tracking-tight">
              Access Restricted to Owner
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#575B64]">
              The signed-in Google account{' '}
              <span className="font-mono font-medium text-[#181A1F] break-all">
                {user.email ?? user.uid}
              </span>{' '}
              is not authorized to manage this estate plan or read visitor inquiries. Please sign out and sign in with the owner Gmail account.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="rounded-md bg-[#181A1F] px-4 py-2 text-xs font-medium text-white hover:bg-[#2E323B]"
              >
                Sign Out &amp; Switch Account
              </button>
              <button
                type="button"
                onClick={onBackToSite}
                className="rounded-md border border-[#D4CFC5] bg-white px-4 py-2 text-xs font-medium text-[#181A1F] hover:bg-[#EFECE6]"
              >
                Return to Public Site
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Authorized Owner Website Dashboard
  return (
    <div className="min-h-screen bg-[#F4F2EE] text-[#181A1F]">
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#DCD7CD] bg-[#FAF9F6] px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="font-display text-base font-bold tracking-tight truncate sm:text-lg">
            {estateMeta.brand}
          </span>
          <span className="hidden text-[#C7C2B7] sm:inline" aria-hidden="true">/</span>
          <span className="hidden text-xs font-medium text-[#1B4332] whitespace-nowrap sm:inline">
            Developer Console
          </span>
        </div>

        <nav className="hidden items-center gap-6 text-sm font-medium text-[#545861] md:flex" aria-label="Developer sections">
          {(
            [
              ['plots', 'Plots'],
              ['roads', 'Roads'],
              ['sketch', 'Sketch'],
              ['settings', 'Settings'],
              ['inquiries', 'Inquiries'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`whitespace-nowrap border-b-2 py-5 text-xs font-semibold transition-colors ${
                activeTab === id
                  ? 'border-[#1B4332] text-[#181A1F]'
                  : 'border-transparent text-[#5E626B] hover:text-[#181A1F]'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onBackToSite}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1B4332] px-3 py-2 text-xs font-medium text-white hover:bg-[#143426] whitespace-nowrap sm:px-3.5"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">View Live Site</span>
            <span className="sm:hidden">Site</span>
          </button>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            aria-label="Sign out of Developer Console"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D4CFC5] bg-white px-3 py-2 text-xs font-medium text-[#181A1F] hover:bg-[#EFECE6]"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </header>

      {/* Mobile tab switcher */}
      <div className="flex overflow-x-auto border-b border-[#DCD7CD] bg-[#FAF9F6] px-2 md:hidden">
        {(
          [
            ['plots', 'Plots'],
            ['roads', 'Roads'],
            ['sketch', 'Sketch'],
            ['settings', 'Settings'],
            ['inquiries', 'Inquiries'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`shrink-0 whitespace-nowrap border-b-2 px-3.5 py-3 text-xs font-semibold sm:flex-1 ${
              activeTab === id ? 'border-[#1B4332] text-[#181A1F]' : 'border-transparent text-[#5E626B]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <main className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Owner header line */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1 className="font-display text-xl font-semibold tracking-tight text-[#181A1F] sm:text-2xl">
              {estateMeta.project}
            </h1>
            <p className="mt-1 break-words text-xs text-[#575B64]">
              Authorized owner: <span className="break-all font-mono font-medium text-[#181A1F]">{user.email}</span>
              <span aria-hidden="true" className="mx-2">·</span>
              <span>{isCloudSeeded ? 'Synced with live database' : 'Using default starter plan (save to publish)'}</span>
            </p>
          </div>
          {!isCloudSeeded && (
            <button
              type="button"
              disabled={cloudBusy}
              onClick={() => void handlePublishCurrentPlan()}
              className="w-full rounded-md bg-[#1B4332] px-4 py-2 text-xs font-medium text-white hover:bg-[#143426] disabled:opacity-60 sm:w-auto"
            >
              {cloudBusy ? 'Publishing…' : 'Publish Starter Plan Live'}
            </button>
          )}
        </div>

        {/* Summary figures strip */}
        <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-[#D8D3C9] bg-[#E4E0D7] sm:grid-cols-4">
          <div className="bg-[#FAF9F6] px-4 py-3.5 sm:px-5 sm:py-4">
            <p className="text-[11px] text-[#5E626B]">Total Plots</p>
            <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-[#181A1F]">{summary.totalPlots}</p>
          </div>
          <div className="bg-[#FAF9F6] px-4 py-3.5 sm:px-5 sm:py-4">
            <p className="text-[11px] text-[#5E626B]">Available</p>
            <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-[#1B4332]">{summary.availableCount}</p>
          </div>
          <div className="bg-[#FAF9F6] px-4 py-3.5 sm:px-5 sm:py-4">
            <p className="text-[11px] text-[#5E626B]">Reserved</p>
            <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-[#8E5918]">{summary.reservedCount}</p>
          </div>
          <div className="bg-[#FAF9F6] px-4 py-3.5 sm:px-5 sm:py-4">
            <p className="text-[11px] text-[#5E626B]">Sold</p>
            <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-[#666B73]">{summary.soldCount}</p>
          </div>
        </div>

        {banner && (
          <div
            role={banner.kind === 'error' ? 'alert' : 'status'}
            className={`mt-5 flex flex-wrap items-center justify-between gap-2 rounded-md border px-4 py-3 text-xs ${
              banner.kind === 'error'
                ? 'border-[#E5B8B5] bg-[#FDF3F2] text-[#8C2620]'
                : 'border-[#B9D2C4] bg-[#EFF6F2] text-[#1B4332]'
            }`}
          >
            <span className="min-w-0 flex-1">{banner.text}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="shrink-0 font-semibold hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Active Tab Body */}
        <div className="mt-6">
          {activeTab === 'plots' && (
            <div className="rounded-lg border border-[#D8D3C9] bg-[#FAF9F6] p-4 sm:p-6">
              <div className="flex flex-col gap-4 border-b border-[#E6E2D9] pb-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setEditorState({ plot: makeBlankPlot(plots.length), isEditing: false })}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#1B4332] px-4 py-2 text-xs font-medium text-white hover:bg-[#143426]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add New Plot</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#D4CFC5] bg-white px-3 py-2 text-xs font-medium text-[#181A1F] hover:bg-[#EFECE6]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Export JSON</span>
                  </button>

                  <button
                    type="button"
                    disabled={cloudBusy}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#D4CFC5] bg-white px-3 py-2 text-xs font-medium text-[#181A1F] hover:bg-[#EFECE6] disabled:opacity-50"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Import JSON</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json"
                    className="hidden"
                    onChange={(e) => void handleImportJson(e)}
                  />

                  {confirmReset ? (
                    <div className="inline-flex items-center gap-1.5 text-xs">
                      <button
                        type="button"
                        disabled={cloudBusy}
                        onClick={() => void handleResetDefaults()}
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
                      <span>Reset Default</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Filter plots by status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as 'all' | PlotStatus)}
                    className="rounded-md border border-[#D4CFC5] bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="all">All Statuses</option>
                    <option value="available">Available</option>
                    <option value="reserved">Reserved</option>
                    <option value="sold">Sold</option>
                  </select>
                  <input
                    type="search"
                    value={plotQuery}
                    onChange={(e) => setPlotQuery(e.target.value)}
                    placeholder="Search plot ID or block…"
                    className="min-w-0 flex-1 rounded-md border border-[#D4CFC5] bg-white px-3 py-1.5 text-xs sm:w-52 sm:flex-none"
                  />
                </div>
              </div>

              {/* Mobile plot cards */}
              <div className="mt-4 grid grid-cols-1 gap-2.5 md:hidden">
                {filteredPlots.map((plot) => {
                  const pricing = getPlotPricing(plot);
                  return (
                    <div key={plot.id} className="rounded-md border border-[#DCD7CD] bg-white p-3 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-semibold text-[#181A1F]">Plot {plot.id}</span>
                          <span className="ml-2 text-[#575B64]">{plot.block} · {plot.phase}</span>
                        </div>
                        <span className="shrink-0 font-mono font-semibold tabular-nums text-[#181A1F]">
                          {formatCurrency(pricing.totalPrice)}
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-[11px] tabular-nums text-[#575B64]">
                        {formatDimensions(plot.frontageFt, plot.depthFt, unit)} · {formatArea(pricing.areaSqFt, unit)}
                      </p>
                      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#ECE8E0] pt-2.5">
                        <select
                          aria-label={`Status for Plot ${plot.id}`}
                          value={plot.status}
                          onChange={(e) => void handleQuickStatus(plot, e.target.value as PlotStatus)}
                          className="rounded border border-[#D4CFC5] bg-white px-2 py-1.5 text-xs capitalize"
                        >
                          <option value="available">available</option>
                          <option value="reserved">reserved</option>
                          <option value="sold">sold</option>
                        </select>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditorState({ plot, isEditing: true })}
                            className="inline-flex items-center gap-1 rounded border border-[#D4CFC5] bg-white px-2.5 py-1.5 font-medium text-[#181A1F] hover:bg-[#EFECE6]"
                          >
                            <Pencil className="h-3 w-3" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          {confirmDeleteId === plot.id ? (
                            <>
                              <button
                                type="button"
                                disabled={cloudBusy}
                                onClick={() => void handleDeletePlot(plot.id)}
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
                              onClick={() => setConfirmDeleteId(plot.id)}
                              aria-label={`Delete Plot ${plot.id}`}
                              className="rounded border border-[#D4CFC5] bg-white p-1.5 text-[#666B73] hover:border-[#C97B76] hover:text-[#A3302A]"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
                {filteredPlots.length === 0 && (
                  <p className="py-10 text-center text-xs text-[#575B64]">
                    No plots match your search filter.
                  </p>
                )}
              </div>

              <div className="mt-4 hidden overflow-x-auto md:block">
                <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#D6D1C7] font-semibold text-[#5A5E67]">
                      <th className="py-3 pr-3">Plot</th>
                      <th className="px-3 py-3">Block · Phase</th>
                      <th className="px-3 py-3">Dimensions</th>
                      <th className="px-3 py-3">Area</th>
                      <th className="px-3 py-3">Position (X, Z)</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="px-3 py-3 text-right">Est. Total</th>
                      <th className="py-3 pl-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E0D7]">
                    {filteredPlots.map((plot) => {
                      const pricing = getPlotPricing(plot);
                      return (
                        <tr key={plot.id} className="hover:bg-[#F1EFE9]/60">
                          <td className="py-3 pr-3 font-semibold text-[#181A1F] whitespace-nowrap">
                            {plot.id}
                          </td>
                          <td className="px-3 py-3 text-[#575B64] whitespace-nowrap">
                            {plot.block} · {plot.phase}
                          </td>
                          <td className="px-3 py-3 font-mono tabular-nums text-[#181A1F] whitespace-nowrap">
                            {formatDimensions(plot.frontageFt, plot.depthFt, unit)}
                          </td>
                          <td className="px-3 py-3 font-mono tabular-nums text-[#181A1F] whitespace-nowrap">
                            {formatArea(pricing.areaSqFt, unit)}
                          </td>
                          <td className="px-3 py-3 font-mono tabular-nums text-[#575B64] whitespace-nowrap">
                            {plot.centerXFt}, {plot.centerZFt} ft
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <select
                              aria-label={`Status for Plot ${plot.id}`}
                              value={plot.status}
                              onChange={(e) => void handleQuickStatus(plot, e.target.value as PlotStatus)}
                              className="rounded border border-[#D4CFC5] bg-white px-2 py-1 text-xs capitalize"
                            >
                              <option value="available">available</option>
                              <option value="reserved">reserved</option>
                              <option value="sold">sold</option>
                            </select>
                          </td>
                          <td className="px-3 py-3 text-right font-mono font-semibold tabular-nums text-[#181A1F] whitespace-nowrap">
                            {formatCurrency(pricing.totalPrice)}
                          </td>
                          <td className="py-3 pl-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setEditorState({ plot, isEditing: true })}
                                className="inline-flex items-center gap-1 rounded border border-[#D4CFC5] bg-white px-2.5 py-1 font-medium text-[#181A1F] hover:bg-[#EFECE6]"
                              >
                                <Pencil className="h-3 w-3" aria-hidden="true" />
                                <span>Edit</span>
                              </button>
                              {confirmDeleteId === plot.id ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={cloudBusy}
                                    onClick={() => void handleDeletePlot(plot.id)}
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
                                  onClick={() => setConfirmDeleteId(plot.id)}
                                  aria-label={`Delete Plot ${plot.id}`}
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
                  </tbody>
                </table>
                {filteredPlots.length === 0 && (
                  <p className="py-10 text-center text-xs text-[#575B64]">
                    No plots match your search filter.
                  </p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'roads' && (
            <RoadsManager
              roads={roads}
              plots={plots}
              isRoadsSeeded={isRoadsSeeded}
              unit={unit}
              onSaveRoad={handleSaveRoad}
              onDeleteRoad={handleDeleteRoad}
              onPublishRoads={handlePublishRoads}
              onResetRoads={handleResetRoads}
            />
          )}

          {activeTab === 'sketch' && (
            <SketchUploader
              sketch={sketchOverlay}
              onChange={(next) => {
                onSketchUpdated(next);
                setBanner(
                  next
                    ? { kind: 'success', text: 'Reference sketch updated locally on the 3D ground plane.' }
                    : { kind: 'success', text: 'Reference sketch removed.' },
                );
              }}
              onViewOnMasterplan={onBackToSite}
            />
          )}

          {activeTab === 'settings' && (
            <EstateSettingsForm initialMeta={estateMeta} onSave={handleSaveEstateSettings} />
          )}

          {activeTab === 'inquiries' && (
            <InquiriesManager
              inquiries={inquiries}
              loading={inquiriesLoading}
              onRefresh={loadInquiries}
              onUpdateStatus={handleUpdateInquiry}
              onDelete={handleDeleteInquiry}
            />
          )}
        </div>
      </main>

      {editorState && (
        <PlotEditorModal
          plot={editorState.plot}
          isEditing={editorState.isEditing}
          existingPlots={plots}
          roads={roads}
          unit={unit}
          onCancel={() => setEditorState(null)}
          onSave={handleSavePlot}
        />
      )}
    </div>
  );
}
