import { ChevronDown, ChevronUp, Compass, Hand, Layers, RotateCw, Ruler, Sun, Moon } from 'lucide-react';
import type {
  CameraDragMode,
  CameraPreset,
  LightingMode,
  PlotStatus,
  UnitSystem,
} from '../types/plot';

interface ControlDockProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  statusFilter: 'all' | PlotStatus;
  onStatusFilterChange: (next: 'all' | PlotStatus) => void;
  unit: UnitSystem;
  onUnitChange: (unit: UnitSystem) => void;
  showDimensions: boolean;
  onToggleDimensions: () => void;
  showSetbacks: boolean;
  onToggleSetbacks: () => void;
  showMassing: boolean;
  onToggleMassing: () => void;
  cameraPreset: CameraPreset;
  onCameraPreset: (preset: CameraPreset) => void;
  dragMode: CameraDragMode;
  onDragModeChange: (mode: CameraDragMode) => void;
  lightingMode: LightingMode;
  onLightingChange: (mode: LightingMode) => void;
  hasSelectedPlot: boolean;
}

export function ControlDock({
  collapsed,
  onToggleCollapsed,
  statusFilter,
  onStatusFilterChange,
  unit,
  onUnitChange,
  showDimensions,
  onToggleDimensions,
  showSetbacks,
  onToggleSetbacks,
  showMassing,
  onToggleMassing,
  cameraPreset,
  onCameraPreset,
  dragMode,
  onDragModeChange,
  lightingMode,
  onLightingChange,
  hasSelectedPlot,
}: ControlDockProps) {
  return (
    <div
      className="pointer-events-none absolute inset-x-0 bottom-2.5 z-20 flex flex-col items-center px-2 transition-all duration-200 sm:bottom-4 sm:px-3"
      aria-label="3D Masterplan Controls"
    >
      {/* Collapse / expand toggle attached to top edge of dock */}
      <button
        type="button"
        onClick={onToggleCollapsed}
        aria-expanded={!collapsed}
        className="pointer-events-auto mb-1 inline-flex items-center gap-1 rounded-t-md rounded-b-sm border border-[#D4CFC5] bg-[rgba(250,249,246,0.96)] px-2.5 py-1 text-[10px] font-medium text-[#373B42] shadow-sm transition-colors hover:bg-white whitespace-nowrap shrink-0 sm:mb-1.5 sm:gap-1.5 sm:px-3 sm:text-[11px]"
      >
        {collapsed ? (
          <>
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Show Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Hide Controls</span>
          </>
        )}
      </button>

      {/* Main horizontal dock (wraps neatly to 2 compact rows on mobile, single row on sm+) */}
      <div
        className={`pointer-events-auto w-fit max-w-full rounded-lg border border-[#D4CFC5] bg-[rgba(250,249,246,0.97)] p-1.5 shadow-md transition-transform duration-200 sm:max-w-[96vw] sm:overflow-x-auto ${
          collapsed ? 'translate-y-[140%] opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
        }`}
      >
        <div className="flex flex-wrap items-center justify-center gap-1 sm:min-w-max sm:flex-nowrap sm:gap-2">
          {/* Measurement unit toggle */}
          <div className="order-1 flex items-center gap-0.5 rounded-md bg-[#ECEAE4] p-0.5 sm:order-none" role="group" aria-label="Measurement unit">
            <button
              type="button"
              onClick={() => onUnitChange('ft')}
              className={`rounded px-2 py-1 font-mono text-[10px] font-medium transition-colors whitespace-nowrap shrink-0 sm:text-[11px] ${
                unit === 'ft'
                  ? 'bg-white text-[#181A1F] shadow-xs'
                  : 'text-[#575B64] hover:text-[#181A1F]'
              }`}
              aria-pressed={unit === 'ft'}
            >
              ft
            </button>
            <button
              type="button"
              onClick={() => onUnitChange('m')}
              className={`rounded px-2 py-1 font-mono text-[10px] font-medium transition-colors whitespace-nowrap shrink-0 sm:text-[11px] ${
                unit === 'm'
                  ? 'bg-white text-[#181A1F] shadow-xs'
                  : 'text-[#575B64] hover:text-[#181A1F]'
              }`}
              aria-pressed={unit === 'm'}
            >
              m
            </button>
          </div>

          <div className="hidden h-5 w-px bg-[#D9D5CC] shrink-0 sm:block" aria-hidden="true" />

          {/* 3D Architectural layer toggles */}
          <div className="order-2 flex items-center gap-1 sm:order-none" role="group" aria-label="3D overlay layers">
            <button
              type="button"
              onClick={onToggleDimensions}
              aria-pressed={showDimensions}
              className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-1 text-[10px] font-medium transition-colors whitespace-nowrap shrink-0 sm:px-2 sm:text-[11px] ${
                showDimensions
                  ? 'border-[#1B4332] bg-[#1B4332] text-white'
                  : 'border-[#D4CFC5] bg-white text-[#41454D] hover:bg-[#F5F3EF]'
              }`}
            >
              <Ruler className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
              <span>Dimensions</span>
            </button>
            <button
              type="button"
              onClick={onToggleSetbacks}
              aria-pressed={showSetbacks}
              className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-1 text-[10px] font-medium transition-colors whitespace-nowrap shrink-0 sm:px-2 sm:text-[11px] ${
                showSetbacks
                  ? 'border-[#1B4332] bg-[#1B4332] text-white'
                  : 'border-[#D4CFC5] bg-white text-[#41454D] hover:bg-[#F5F3EF]'
              }`}
            >
              <Compass className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
              <span>Setbacks</span>
            </button>
            <button
              type="button"
              onClick={onToggleMassing}
              aria-pressed={showMassing}
              className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-1 text-[10px] font-medium transition-colors whitespace-nowrap shrink-0 sm:px-2 sm:text-[11px] ${
                showMassing
                  ? 'border-[#1B4332] bg-[#1B4332] text-white'
                  : 'border-[#D4CFC5] bg-white text-[#41454D] hover:bg-[#F5F3EF]'
              }`}
            >
              <Layers className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
              <span>Villas</span>
            </button>
          </div>

          <div className="hidden h-5 w-px bg-[#D9D5CC] shrink-0 sm:block" aria-hidden="true" />

          {/* Click & drag interaction mode toggle (Pan across map vs Orbit rotate) */}
          <div className="order-4 flex items-center gap-0.5 rounded-md bg-[#ECEAE4] p-0.5 sm:order-none" role="group" aria-label="Drag mode">
            <button
              type="button"
              onClick={() => onDragModeChange('pan')}
              aria-pressed={dragMode === 'pan'}
              className={`inline-flex items-center gap-1 rounded px-1.5 py-1 text-[10px] font-medium transition-colors whitespace-nowrap shrink-0 sm:px-2 sm:text-[11px] ${
                dragMode === 'pan'
                  ? 'bg-white text-[#181A1F] shadow-xs'
                  : 'text-[#575B64] hover:text-[#181A1F]'
              }`}
            >
              <Hand className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Pan</span>
            </button>
            <button
              type="button"
              onClick={() => onDragModeChange('orbit')}
              aria-pressed={dragMode === 'orbit'}
              className={`inline-flex items-center gap-1 rounded px-1.5 py-1 text-[10px] font-medium transition-colors whitespace-nowrap shrink-0 sm:px-2 sm:text-[11px] ${
                dragMode === 'orbit'
                  ? 'bg-white text-[#181A1F] shadow-xs'
                  : 'text-[#575B64] hover:text-[#181A1F]'
              }`}
            >
              <RotateCw className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Orbit</span>
            </button>
          </div>

          <div className="hidden h-5 w-px bg-[#D9D5CC] shrink-0 sm:block" aria-hidden="true" />

          {/* Camera preset controls */}
          <div className="order-5 flex items-center gap-0.5 rounded-md bg-[#ECEAE4] p-0.5 sm:order-none" role="group" aria-label="Camera views">
            {([
              ['overview', 'Overview'],
              ['top', 'Top Plan'],
              ['street', 'Avenue'],
              ['mainroad', 'Main Rd'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => onCameraPreset(key)}
                className={`rounded px-1.5 py-1 text-[10px] font-medium transition-colors whitespace-nowrap shrink-0 sm:px-2 sm:text-[11px] ${
                  cameraPreset === key
                    ? 'bg-white text-[#181A1F] shadow-xs'
                    : 'text-[#575B64] hover:text-[#181A1F]'
                }`}
              >
                {label}
              </button>
            ))}
            {hasSelectedPlot && (
              <button
                type="button"
                onClick={() => onCameraPreset('focus')}
                className={`rounded px-1.5 py-1 text-[10px] font-medium transition-colors whitespace-nowrap shrink-0 sm:px-2 sm:text-[11px] ${
                  cameraPreset === 'focus'
                    ? 'bg-white text-[#181A1F] shadow-xs'
                    : 'text-[#1B4332] hover:bg-white/70'
                }`}
              >
                Focus
              </button>
            )}
          </div>

          <div className="hidden h-5 w-px bg-[#D9D5CC] shrink-0 sm:block" aria-hidden="true" />

          {/* Day / Golden hour lighting toggle */}
          <button
            type="button"
            onClick={() => onLightingChange(lightingMode === 'day' ? 'golden' : 'day')}
            className="order-3 inline-flex items-center gap-1 rounded-md border border-[#D4CFC5] bg-white px-1.5 py-1 text-[10px] font-medium text-[#41454D] transition-colors hover:bg-[#F5F3EF] whitespace-nowrap shrink-0 sm:order-none sm:px-2 sm:text-[11px]"
            aria-label={`Switch lighting to ${lightingMode === 'day' ? 'golden hour' : 'daylight'}`}
          >
            {lightingMode === 'day' ? (
              <>
                <Sun className="h-3 w-3 text-[#A7742A] sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                <span>Daylight</span>
              </>
            ) : (
              <>
                <Moon className="h-3 w-3 text-[#6D5538] sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                <span>Golden</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
