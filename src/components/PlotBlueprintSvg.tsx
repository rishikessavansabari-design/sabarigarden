import type { Plot, UnitSystem } from '../types/plot';
import {
  formatArea,
  formatLength,
  getPlotAreaSqFt,
  getPlotBuildableRectFt,
} from '../utils/plotMath';

interface PlotBlueprintSvgProps {
  plot: Plot;
  unit: UnitSystem;
}

/**
 * Dynamically renders an architectural survey blueprint SVG scaled accurately
 * to the selected plot's real dimensions, setbacks, road frontage, and compass.
 */
export function PlotBlueprintSvg({ plot, unit }: PlotBlueprintSvgProps) {
  const viewW = 360;
  const viewH = 260;

  // Inner drawing area for plot rectangle
  const drawAreaW = 224;
  const drawAreaH = 160;
  const scale = Math.min(drawAreaW / plot.sizeXFt, drawAreaH / plot.sizeZFt);

  const rectW = plot.sizeXFt * scale;
  const rectH = plot.sizeZFt * scale;
  const rx = (viewW - rectW) / 2;
  const ry = (viewH - rectH) / 2 - 4;

  // Buildable setback rectangle inside plot
  const buildable = getPlotBuildableRectFt(plot);
  const bw =
    plot.roadSide === 'north' || plot.roadSide === 'south'
      ? buildable.widthFt * scale
      : buildable.widthFt * scale;
  const bh =
    plot.roadSide === 'north' || plot.roadSide === 'south'
      ? buildable.depthFt * scale
      : buildable.depthFt * scale;

  // Note: for east/west plots, sizeXFt is depth perpendicular to road
  const innerW = bw;
  const innerH = bh;
  const bx = rx + (rectW - innerW) / 2 + buildable.offsetXFt * scale;
  const by = ry + (rectH - innerH) / 2 + buildable.offsetZFt * scale;

  const roadStripThickness = 20;
  const totalArea = getPlotAreaSqFt(plot);
  const widthLabel = formatLength(plot.sizeXFt, unit);
  const depthLabel = formatLength(plot.sizeZFt, unit);
  const roadLabel = `${formatLength(plot.roadWidthFt, unit)} Tar Road`;

  return (
    <div className="rounded-md border border-[#DCD7CD] bg-[#FAF9F5] p-3">
      <svg
        viewBox={`0 0 ${viewW} ${viewH}`}
        className="w-full h-auto"
        role="img"
        aria-label={`Scaled 2D survey blueprint for Plot ${plot.id}, ${widthLabel} by ${depthLabel}`}
      >
        {/* Architectural grid lines */}
        <defs>
          <pattern id={`grid-${plot.id}`} width="16" height="16" patternUnits="userSpaceOnUse">
            <path d="M 16 0 L 0 0 0 16" fill="none" stroke="#EAE6DD" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect x="0" y="0" width={viewW} height={viewH} fill={`url(#grid-${plot.id})`} />

        {/* Adjacent Road Strip */}
        {plot.roadSide === 'south' && (
          <g>
            <rect
              x={rx - 18}
              y={ry + rectH + 4}
              width={rectW + 36}
              height={roadStripThickness}
              fill="#D9D7D0"
              rx="2"
            />
            <line
              x1={rx - 12}
              y1={ry + rectH + 4 + roadStripThickness / 2}
              x2={rx + rectW + 12}
              y2={ry + rectH + 4 + roadStripThickness / 2}
              stroke="#FAF9F5"
              strokeDasharray="6 5"
              strokeWidth="1.2"
            />
            <text
              x={viewW / 2}
              y={ry + rectH + 4 + roadStripThickness + 13}
              textAnchor="middle"
              fill="#575B64"
              fontSize="9.5"
              fontFamily="IBM Plex Mono, monospace"
            >
              {roadLabel}
            </text>
          </g>
        )}
        {plot.roadSide === 'north' && (
          <g>
            <rect
              x={rx - 18}
              y={ry - 4 - roadStripThickness}
              width={rectW + 36}
              height={roadStripThickness}
              fill="#D9D7D0"
              rx="2"
            />
            <line
              x1={rx - 12}
              y1={ry - 4 - roadStripThickness / 2}
              x2={rx + rectW + 12}
              y2={ry - 4 - roadStripThickness / 2}
              stroke="#FAF9F5"
              strokeDasharray="6 5"
              strokeWidth="1.2"
            />
            <text
              x={viewW / 2}
              y={ry - 10 - roadStripThickness}
              textAnchor="middle"
              fill="#575B64"
              fontSize="9.5"
              fontFamily="IBM Plex Mono, monospace"
            >
              {roadLabel}
            </text>
          </g>
        )}
        {plot.roadSide === 'west' && (
          <g>
            <rect
              x={rx - 4 - roadStripThickness}
              y={ry - 12}
              width={roadStripThickness}
              height={rectH + 24}
              fill="#D9D7D0"
              rx="2"
            />
            <text
              x={rx - 14 - roadStripThickness}
              y={ry + rectH / 2}
              textAnchor="middle"
              fill="#575B64"
              fontSize="9"
              fontFamily="IBM Plex Mono, monospace"
              transform={`rotate(-90 ${rx - 14 - roadStripThickness} ${ry + rectH / 2})`}
            >
              {roadLabel}
            </text>
          </g>
        )}
        {plot.roadSide === 'east' && (
          <g>
            <rect
              x={rx + rectW + 4}
              y={ry - 12}
              width={roadStripThickness}
              height={rectH + 24}
              fill="#D9D7D0"
              rx="2"
            />
            <text
              x={rx + rectW + 16 + roadStripThickness}
              y={ry + rectH / 2}
              textAnchor="middle"
              fill="#575B64"
              fontSize="9"
              fontFamily="IBM Plex Mono, monospace"
              transform={`rotate(90 ${rx + rectW + 16 + roadStripThickness} ${ry + rectH / 2})`}
            >
              {roadLabel}
            </text>
          </g>
        )}

        {/* Outer surveyed parcel boundary */}
        <rect
          x={rx}
          y={ry}
          width={rectW}
          height={rectH}
          fill="#DCE7DF"
          stroke="#1B4332"
          strokeWidth="2"
        />

        {/* Buildable setback envelope */}
        <rect
          x={bx}
          y={by}
          width={innerW}
          height={innerH}
          fill="#FFFFFF"
          fillOpacity="0.82"
          stroke="#1B4332"
          strokeWidth="1.2"
          strokeDasharray="4 3"
        />

        {/* Center label */}
        <text
          x={bx + innerW / 2}
          y={by + innerH / 2 - 5}
          textAnchor="middle"
          fill="#181A1F"
          fontSize={Math.min(10, Math.max(7.2, innerW / 9.2)).toFixed(1)}
          fontWeight="600"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          Buildable
        </text>
        <text
          x={bx + innerW / 2}
          y={by + innerH / 2 + 9}
          textAnchor="middle"
          fill="#1B4332"
          fontSize={Math.min(9.5, Math.max(7, innerW / 8.5)).toFixed(1)}
          fontFamily="IBM Plex Mono, monospace"
        >
          {formatArea(buildable.areaSqFt, unit)}
        </text>

        {/* Top X Dimension Line */}
        <g>
          <line
            x1={rx}
            y1={plot.roadSide === 'north' ? ry + rectH + 14 : ry - 12}
            x2={rx + rectW}
            y2={plot.roadSide === 'north' ? ry + rectH + 14 : ry - 12}
            stroke="#181A1F"
            strokeWidth="1"
          />
          <line
            x1={rx}
            y1={(plot.roadSide === 'north' ? ry + rectH + 14 : ry - 12) - 4}
            x2={rx}
            y2={(plot.roadSide === 'north' ? ry + rectH + 14 : ry - 12) + 4}
            stroke="#181A1F"
            strokeWidth="1.2"
          />
          <line
            x1={rx + rectW}
            y1={(plot.roadSide === 'north' ? ry + rectH + 14 : ry - 12) - 4}
            x2={rx + rectW}
            y2={(plot.roadSide === 'north' ? ry + rectH + 14 : ry - 12) + 4}
            stroke="#181A1F"
            strokeWidth="1.2"
          />
          <rect
            x={rx + rectW / 2 - 26}
            y={(plot.roadSide === 'north' ? ry + rectH + 14 : ry - 12) - 7}
            width="52"
            height="14"
            fill="#FAF9F5"
          />
          <text
            x={rx + rectW / 2}
            y={(plot.roadSide === 'north' ? ry + rectH + 14 : ry - 12) + 3.5}
            textAnchor="middle"
            fill="#181A1F"
            fontSize="10"
            fontWeight="600"
            fontFamily="IBM Plex Mono, monospace"
          >
            {widthLabel}
          </text>
        </g>

        {/* Side Z Dimension Line */}
        <g>
          <line
            x1={plot.roadSide === 'west' ? rx + rectW + 14 : rx - 14}
            y1={ry}
            x2={plot.roadSide === 'west' ? rx + rectW + 14 : rx - 14}
            y2={ry + rectH}
            stroke="#181A1F"
            strokeWidth="1"
          />
          <line
            x1={(plot.roadSide === 'west' ? rx + rectW + 14 : rx - 14) - 4}
            y1={ry}
            x2={(plot.roadSide === 'west' ? rx + rectW + 14 : rx - 14) + 4}
            y2={ry}
            stroke="#181A1F"
            strokeWidth="1.2"
          />
          <line
            x1={(plot.roadSide === 'west' ? rx + rectW + 14 : rx - 14) - 4}
            y1={ry + rectH}
            x2={(plot.roadSide === 'west' ? rx + rectW + 14 : rx - 14) + 4}
            y2={ry + rectH}
            stroke="#181A1F"
            strokeWidth="1.2"
          />
          <text
            x={plot.roadSide === 'west' ? rx + rectW + 25 : rx - 25}
            y={ry + rectH / 2}
            textAnchor="middle"
            fill="#181A1F"
            fontSize="10"
            fontWeight="600"
            fontFamily="IBM Plex Mono, monospace"
            transform={`rotate(-90 ${plot.roadSide === 'west' ? rx + rectW + 25 : rx - 25} ${ry + rectH / 2})`}
          >
            {depthLabel}
          </text>
        </g>

        {/* Mini North Compass Rose (top right corner) */}
        <g transform={`translate(${viewW - 28}, 28)`}>
          <circle cx="0" cy="0" r="14" fill="#FAF9F5" stroke="#B6B0A4" strokeWidth="1" />
          <polygon points="0,-10 3.5,2 0,-1 -3.5,2" fill="#1B4332" />
          <polygon points="0,9 2.5,2 0,4 -2.5,2" fill="#B6B0A4" />
          <text
            x="0"
            y="-16"
            textAnchor="middle"
            fill="#1B4332"
            fontSize="8.5"
            fontWeight="700"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            N
          </text>
        </g>
      </svg>

      {/* Quiet drafting title footer */}
      <div className="mt-2 flex items-center justify-between border-t border-[#E6E2D9] pt-2 text-[11px] text-[#575B64]">
        <span>Total Parcel · <strong className="font-mono tabular-nums text-[#181A1F]">{formatArea(totalArea, unit)}</strong></span>
        <span className="font-mono tabular-nums">
          Setbacks F {formatLength(plot.setbacksFt.front, unit, 1)} / R {formatLength(plot.setbacksFt.rear, unit, 1)}
        </span>
      </div>
    </div>
  );
}
