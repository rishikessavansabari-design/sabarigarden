import type { MasterplanZone, Plot, RoadSegment, UnitSystem } from '../types/plot';

export const FT_TO_M = 0.3048;
export const SQFT_TO_SQM = 0.09290304;
export const SQFT_PER_ACRE = 43560;
export const SQFT_PER_CENT = 435.6;

export function feetToMeters(ft: number): number {
  return ft * FT_TO_M;
}

export function sqFtToSqM(sqFt: number): number {
  return sqFt * SQFT_TO_SQM;
}

export function sqFtToCents(sqFt: number): number {
  return sqFt / SQFT_PER_CENT;
}

export function formatCents(sqFt: number): string {
  return `${sqFtToCents(sqFt).toFixed(2)} cents`;
}

export function getPlotAreaSqFt(plot: Plot): number {
  if (typeof plot.surveyAreaSqFt === 'number' && Number.isFinite(plot.surveyAreaSqFt) && plot.surveyAreaSqFt > 0) {
    return Math.round(plot.surveyAreaSqFt * 100) / 100;
  }
  return Math.round(plot.sizeXFt * plot.sizeZFt);
}

export function getPlotPerimeterFt(plot: Plot): number {
  return 2 * (plot.sizeXFt + plot.sizeZFt);
}

export function getPlotBuildableRectFt(plot: Plot): {
  widthFt: number;
  depthFt: number;
  areaSqFt: number;
  offsetXFt: number;
  offsetZFt: number;
} {
  const { front, rear, left, right } = plot.setbacksFt;

  let widthFt: number;
  let depthFt: number;
  let offsetXFt = 0;
  let offsetZFt = 0;

  if (plot.roadSide === 'south') {
    // Front is +Z, Rear is -Z, Left (facing plot from road) is -X, Right is +X
    widthFt = Math.max(0, plot.sizeXFt - left - right);
    depthFt = Math.max(0, plot.sizeZFt - front - rear);
    offsetXFt = (left - right) / 2;
    offsetZFt = (rear - front) / 2;
  } else if (plot.roadSide === 'north') {
    // Front is -Z, Rear is +Z, Left (facing plot from road) is +X, Right is -X
    widthFt = Math.max(0, plot.sizeXFt - left - right);
    depthFt = Math.max(0, plot.sizeZFt - front - rear);
    offsetXFt = (right - left) / 2;
    offsetZFt = (front - rear) / 2;
  } else if (plot.roadSide === 'west') {
    // Front is -X, Rear is +X, plot frontage runs along Z
    widthFt = Math.max(0, plot.sizeXFt - front - rear);
    depthFt = Math.max(0, plot.sizeZFt - left - right);
    offsetXFt = (front - rear) / 2;
    offsetZFt = (left - right) / 2;
  } else {
    // roadSide === 'east': Front is +X, Rear is -X
    widthFt = Math.max(0, plot.sizeXFt - front - rear);
    depthFt = Math.max(0, plot.sizeZFt - left - right);
    offsetXFt = (rear - front) / 2;
    offsetZFt = (right - left) / 2;
  }

  return {
    widthFt: round1(widthFt),
    depthFt: round1(depthFt),
    areaSqFt: Math.round(widthFt * depthFt),
    offsetXFt: round1(offsetXFt),
    offsetZFt: round1(offsetZFt),
  };
}

export function getPlotBoundsFt(plot: Plot): MasterplanZone {
  return {
    name: plot.id,
    xMinFt: plot.centerXFt - plot.sizeXFt / 2,
    xMaxFt: plot.centerXFt + plot.sizeXFt / 2,
    zMinFt: plot.centerZFt - plot.sizeZFt / 2,
    zMaxFt: plot.centerZFt + plot.sizeZFt / 2,
  };
}

export function getRoadBoundsFt(road: RoadSegment): MasterplanZone {
  const sizeX = road.orientation === 'east-west' ? road.lengthFt : road.widthFt;
  const sizeZ = road.orientation === 'east-west' ? road.widthFt : road.lengthFt;
  return {
    name: road.name,
    xMinFt: road.centerXFt - sizeX / 2,
    xMaxFt: road.centerXFt + sizeX / 2,
    zMinFt: road.centerZFt - sizeZ / 2,
    zMaxFt: road.centerZFt + sizeZ / 2,
  };
}

export function getRoadAreaSqFt(road: RoadSegment): number {
  return Math.round(road.lengthFt * road.widthFt);
}

export function getRoadSummary(roads: RoadSegment[]) {
  if (roads.length === 0) {
    return {
      count: 0,
      minWidthFt: 0,
      maxWidthFt: 0,
      totalLengthFt: 0,
      totalAreaSqFt: 0,
    };
  }
  const widths = roads.map((r) => r.widthFt);
  return {
    count: roads.length,
    minWidthFt: Math.min(...widths),
    maxWidthFt: Math.max(...widths),
    totalLengthFt: Math.round(roads.reduce((sum, r) => sum + r.lengthFt, 0)),
    totalAreaSqFt: roads.reduce((sum, r) => sum + getRoadAreaSqFt(r), 0),
  };
}

export function zonesOverlap(a: MasterplanZone, b: MasterplanZone, epsilon = 0.001): boolean {
  const overlapX = a.xMinFt < b.xMaxFt - epsilon && a.xMaxFt > b.xMinFt + epsilon;
  const overlapZ = a.zMinFt < b.zMaxFt - epsilon && a.zMaxFt > b.zMinFt + epsilon;
  return overlapX && overlapZ;
}

export function getPlotPricing(plot: Plot): {
  areaSqFt: number;
  basePrice: number;
  premiumAmount: number;
  totalPrice: number;
  effectiveRatePerSqFt: number;
  estimatedRegistration: number;
  maxBuildableFloorSqFt: number;
} {
  const areaSqFt = getPlotAreaSqFt(plot);
  const basePrice = Math.round(areaSqFt * plot.pricePerSqFt);
  const premiumAmount = Math.round(basePrice * (plot.premiumPct / 100));
  const totalPrice = basePrice + premiumAmount;
  const effectiveRatePerSqFt = Math.round(totalPrice / areaSqFt);
  // Illustrative 4.5% closing & registration estimate
  const estimatedRegistration = Math.round(totalPrice * 0.045);
  const maxBuildableFloorSqFt = Math.round(areaSqFt * plot.maxFar);

  return {
    areaSqFt,
    basePrice,
    premiumAmount,
    totalPrice,
    effectiveRatePerSqFt,
    estimatedRegistration,
    maxBuildableFloorSqFt,
  };
}

export function formatLength(feet: number, unit: UnitSystem, decimals = 1): string {
  if (unit === 'm') {
    return `${feetToMeters(feet).toFixed(decimals)} m`;
  }
  const value = Number.isInteger(feet) ? feet.toString() : feet.toFixed(1);
  return `${value} ft`;
}

export function formatDimensions(frontageFt: number, depthFt: number, unit: UnitSystem): string {
  if (unit === 'm') {
    return `${feetToMeters(frontageFt).toFixed(1)} × ${feetToMeters(depthFt).toFixed(1)} m`;
  }
  return `${frontageFt} × ${depthFt} ft`;
}

export function formatArea(sqFt: number, unit: UnitSystem): string {
  if (unit === 'm') {
    return `${Math.round(sqFtToSqM(sqFt)).toLocaleString('en-US')} sq.m`;
  }
  return `${Math.round(sqFt).toLocaleString('en-US')} sq.ft`;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatRate(pricePerSqFt: number, unit: UnitSystem): string {
  if (unit === 'm') {
    const perSqM = Math.round(pricePerSqFt / SQFT_TO_SQM);
    return `₹${perSqM.toLocaleString('en-IN')} / sq.m`;
  }
  return `₹${pricePerSqFt.toLocaleString('en-IN')} / sq.ft`;
}

export function formatCompactINR(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return '₹0';
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)} Cr`;
  }
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)} L`;
  }
  return formatCurrency(amount);
}

export function getMasterplanSummary(plots: Plot[]) {
  const totalPlots = plots.length;
  if (totalPlots === 0) {
    return {
      totalPlots: 0,
      availableCount: 0,
      reservedCount: 0,
      soldCount: 0,
      minAreaSqFt: 0,
      maxAreaSqFt: 0,
      minFrontageFt: 0,
      maxFrontageFt: 0,
      totalPlotAcres: 0,
      startingPrice: 0,
    };
  }
  const availableCount = plots.filter((p) => p.status === 'available').length;
  const reservedCount = plots.filter((p) => p.status === 'reserved').length;
  const soldCount = plots.filter((p) => p.status === 'sold').length;
  const areas = plots.map(getPlotAreaSqFt);
  const frontages = plots.map((p) => p.frontageFt);
  const totalPlotAreaSqFt = areas.reduce((sum, a) => sum + a, 0);
  const availablePrices = plots
    .filter((p) => p.status === 'available')
    .map((p) => getPlotPricing(p).totalPrice);

  return {
    totalPlots,
    availableCount,
    reservedCount,
    soldCount,
    minAreaSqFt: Math.min(...areas),
    maxAreaSqFt: Math.max(...areas),
    minFrontageFt: Math.min(...frontages),
    maxFrontageFt: Math.max(...frontages),
    totalPlotAcres: round1(totalPlotAreaSqFt / SQFT_PER_ACRE),
    startingPrice: availablePrices.length > 0 ? Math.min(...availablePrices) : 0,
  };
}

export interface PlotFilterOptions {
  status: 'all' | 'available' | 'reserved' | 'sold';
  block: 'all' | 'North' | 'East' | 'West' | 'South';
  query: string;
  sortBy: 'id' | 'area' | 'price' | 'frontage';
  sortDir: 'asc' | 'desc';
}

export function filterAndSortPlots(plots: Plot[], options: PlotFilterOptions): Plot[] {
  const q = options.query.trim().toLowerCase();
  const filtered = plots.filter((plot) => {
    if (options.status !== 'all' && plot.status !== options.status) return false;
    if (options.block !== 'all' && plot.block !== options.block) return false;
    if (q.length > 0) {
      const hay = `${plot.id} ${plot.block} ${plot.facing} ${plot.status} ${plot.frontageFt}x${plot.depthFt} ${plot.description}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const dir = options.sortDir === 'asc' ? 1 : -1;
  return [...filtered].sort((a, b) => {
    switch (options.sortBy) {
      case 'area':
        return (getPlotAreaSqFt(a) - getPlotAreaSqFt(b)) * dir;
      case 'price':
        return (getPlotPricing(a).totalPrice - getPlotPricing(b).totalPrice) * dir;
      case 'frontage':
        return (a.frontageFt - b.frontageFt) * dir;
      case 'id':
      default:
        return a.id.localeCompare(b.id, undefined, { numeric: true }) * dir;
    }
  });
}

export function validateInquiryForm(data: {
  fullName: string;
  email: string;
  phone: string;
  plotId: string;
  preferredDate: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (data.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (data.phone.replace(/[^\d]/g, '').length < 7) {
    errors.phone = 'Please enter a valid phone number.';
  }
  if (!data.plotId.trim()) {
    errors.plotId = 'Please select a plot to inquire about.';
  }
  if (!data.preferredDate.trim()) {
    errors.preferredDate = 'Please choose a preferred visit date.';
  }
  return errors;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
