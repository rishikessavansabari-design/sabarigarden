import type { CameraDragMode, Plot, RoadSegment } from '../types/plot';
import { FT_TO_M } from './plotMath';

export interface PanBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
}

/**
 * Default generous bounds (meters) covering all 96 plots, 2 shops, OSR Park,
 * eastern arterial Main Road, and the Bus Stop bay opposite Plot 31.
 */
export const DEFAULT_PAN_BOUNDS: PanBounds = {
  minX: -120,
  maxX: 145,
  minZ: -125,
  maxZ: 125,
  minY: 0,
  maxY: 12,
};

/**
 * Compute world-space (meters) pan bounds encompassing every plot, road segment,
 * and the default Sabari Garden Main Road / Bus Stop corridor.
 */
export function computeMasterplanPanBounds(
  plots: ReadonlyArray<Pick<Plot, 'centerXFt' | 'centerZFt' | 'sizeXFt' | 'sizeZFt'>>,
  roads: ReadonlyArray<Pick<RoadSegment, 'centerXFt' | 'centerZFt' | 'lengthFt' | 'widthFt' | 'orientation'>>,
  marginM = 34,
): PanBounds {
  let minX = DEFAULT_PAN_BOUNDS.minX + marginM;
  let maxX = DEFAULT_PAN_BOUNDS.maxX - marginM;
  let minZ = DEFAULT_PAN_BOUNDS.minZ + marginM;
  let maxZ = DEFAULT_PAN_BOUNDS.maxZ - marginM;

  for (const p of plots) {
    const halfX = (p.sizeXFt / 2) * FT_TO_M;
    const halfZ = (p.sizeZFt / 2) * FT_TO_M;
    const cx = p.centerXFt * FT_TO_M;
    const cz = p.centerZFt * FT_TO_M;
    if (cx - halfX < minX) minX = cx - halfX;
    if (cx + halfX > maxX) maxX = cx + halfX;
    if (cz - halfZ < minZ) minZ = cz - halfZ;
    if (cz + halfZ > maxZ) maxZ = cz + halfZ;
  }

  for (const r of roads) {
    const isEW = r.orientation === 'east-west';
    const halfX = ((isEW ? r.lengthFt : r.widthFt) / 2) * FT_TO_M;
    const halfZ = ((isEW ? r.widthFt : r.lengthFt) / 2) * FT_TO_M;
    const cx = r.centerXFt * FT_TO_M;
    const cz = r.centerZFt * FT_TO_M;
    if (cx - halfX < minX) minX = cx - halfX;
    if (cx + halfX > maxX) maxX = cx + halfX;
    if (cz - halfZ < minZ) minZ = cz - halfZ;
    if (cz + halfZ > maxZ) maxZ = cz + halfZ;
  }

  return {
    minX: Math.min(DEFAULT_PAN_BOUNDS.minX, Math.floor(minX - marginM)),
    maxX: Math.max(DEFAULT_PAN_BOUNDS.maxX, Math.ceil(maxX + marginM)),
    minZ: Math.min(DEFAULT_PAN_BOUNDS.minZ, Math.floor(minZ - marginM)),
    maxZ: Math.max(DEFAULT_PAN_BOUNDS.maxZ, Math.ceil(maxZ + marginM)),
    minY: 0,
    maxY: 12,
  };
}

function clamp(value: number, min: number, max: number): number {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

/**
 * Clamp a camera target position inside pan bounds and return the exact delta
 * so camera.position can shift identically without tilting the view angle.
 */
export function clampPanTarget(
  x: number,
  y: number,
  z: number,
  bounds: PanBounds,
): { x: number; y: number; z: number; dx: number; dy: number; dz: number; clamped: boolean } {
  const nx = clamp(x, bounds.minX, bounds.maxX);
  const ny = clamp(y, bounds.minY, bounds.maxY);
  const nz = clamp(z, bounds.minZ, bounds.maxZ);
  const dx = nx - x;
  const dy = ny - y;
  const dz = nz - z;
  return {
    x: nx,
    y: ny,
    z: nz,
    dx,
    dy,
    dz,
    clamped: dx !== 0 || dy !== 0 || dz !== 0,
  };
}

/**
 * Determine if a pointer release represents a click (vs. a drag) using a pixel threshold.
 */
export function isClickWithinThreshold(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  maxDistancePx = 6,
): boolean {
  return Math.hypot(endX - startX, endY - startY) <= maxDistancePx;
}

/**
 * Resolve CSS cursor for the 3D masterplan canvas based on interaction state.
 */
export function getCanvasCursor(opts: {
  dragMode: CameraDragMode;
  isDragging: boolean;
  isHoveringPlot: boolean;
}): 'grab' | 'grabbing' | 'pointer' {
  if (opts.isDragging) return 'grabbing';
  if (opts.isHoveringPlot) return 'pointer';
  return 'grab';
}
