import type { EstateMeta, MasterplanZone, Plot, RoadSegment } from '../types/plot';
import { getPlotBoundsFt, getRoadBoundsFt, zonesOverlap } from './plotMath';

/**
 * Validation constants synced verbatim with firebase-blueprint.json and firestore.rules.
 */
export const OWNER_EMAIL = 'rishikessavansabari@gmail.com';
export const E164_PHONE_RE = /^\+[1-9][0-9]{6,14}$/;
export const ENTITY_ID_RE = /^[a-zA-Z0-9_\-]+$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const ISO_DATE_RE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

export function isAuthorizedOwnerEmail(
  email: string | null | undefined,
  emailVerified: boolean | null | undefined,
): boolean {
  if (!email || emailVerified !== true) return false;
  return email.trim().toLowerCase() === OWNER_EMAIL;
}

const VALID_BLOCKS = new Set(['North', 'East', 'West', 'South']);
const VALID_PHASES = new Set(['Phase I', 'Phase II']);
const VALID_ROAD_SIDES = new Set(['north', 'south', 'east', 'west']);
const VALID_FACINGS = new Set([
  'North',
  'South',
  'East',
  'West',
  'North-East',
  'North-West',
  'South-East',
  'South-West',
]);
const VALID_STATUSES = new Set(['available', 'reserved', 'sold']);
const VALID_UNITS = new Set(['ft', 'm']);

export function normalizeE164Phone(raw: string): string {
  const cleaned = raw.trim().replace(/[\s\-().]/g, '');
  if (!cleaned) return '';
  return cleaned.startsWith('+') ? cleaned : `+${cleaned}`;
}

export function isValidE164Phone(phone: string): boolean {
  const normalized = normalizeE164Phone(phone);
  return normalized.length >= 8 && normalized.length <= 16 && E164_PHONE_RE.test(normalized);
}

export function validateEstateConfig(meta: EstateMeta): Record<string, string> {
  const errors: Record<string, string> = {};
  const brand = meta.brand.trim();
  const project = meta.project.trim();
  const location = meta.location.trim();

  if (brand.length < 2 || brand.length > 60) {
    errors.brand = 'Company name must be 2–60 characters.';
  }
  if (project.length < 2 || project.length > 80) {
    errors.project = 'Project name must be 2–80 characters.';
  }
  if (location.length < 2 || location.length > 120) {
    errors.location = 'Location must be 2–120 characters.';
  }
  if (meta.heroSubtitle.trim().length > 160) {
    errors.heroSubtitle = 'Hero subtitle must be 160 characters or fewer.';
  }
  if (!Number.isFinite(meta.greenbeltAcres) || meta.greenbeltAcres < 0 || meta.greenbeltAcres > 500) {
    errors.greenbeltAcres = 'Greenbelt acres must be between 0 and 500.';
  }
  if (!Number.isFinite(meta.avenueWidthFt) || meta.avenueWidthFt < 10 || meta.avenueWidthFt > 200) {
    errors.avenueWidthFt = 'Avenue width must be between 10 and 200 ft.';
  }
  if (!Number.isFinite(meta.totalSiteAcres) || meta.totalSiteAcres < 0.1 || meta.totalSiteAcres > 5000) {
    errors.totalSiteAcres = 'Total site acres must be between 0.1 and 5,000.';
  }
  if (meta.salesAddress.trim().length > 160) {
    errors.salesAddress = 'Sales address must be 160 characters or fewer.';
  }
  if (meta.contactPhone.trim().length > 32) {
    errors.contactPhone = 'Contact phone must be 32 characters or fewer.';
  }
  if (meta.contactEmail.trim().length > 120) {
    errors.contactEmail = 'Contact email must be 120 characters or fewer.';
  } else if (meta.contactEmail.trim().length > 0 && !EMAIL_RE.test(meta.contactEmail.trim())) {
    errors.contactEmail = 'Enter a valid email address or leave blank.';
  }
  if (meta.pavilionHours.trim().length > 100) {
    errors.pavilionHours = 'Pavilion hours must be 100 characters or fewer.';
  }
  if (!VALID_UNITS.has(meta.defaultUnit)) {
    errors.defaultUnit = 'Default unit must be ft or m.';
  }
  return errors;
}

export function sanitizeEstateConfig(meta: EstateMeta): EstateMeta {
  const s = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  return {
    brand: s(meta.brand).slice(0, 60),
    project: s(meta.project).slice(0, 80),
    location: s(meta.location).slice(0, 120),
    heroSubtitle: s(meta.heroSubtitle).slice(0, 160),
    greenbeltAcres: Number(meta.greenbeltAcres),
    avenueWidthFt: Number(meta.avenueWidthFt),
    totalSiteAcres: Number(meta.totalSiteAcres),
    salesAddress: s(meta.salesAddress).slice(0, 160),
    contactPhone: s(meta.contactPhone).slice(0, 32),
    contactEmail: s(meta.contactEmail).slice(0, 120),
    pavilionHours: s(meta.pavilionHours).slice(0, 100),
    defaultUnit: meta.defaultUnit === 'm' ? 'm' : 'ft',
  };
}

export function validateCustomPlot(
  plot: Plot,
  existingIds: string[],
  isEditing: boolean,
): Record<string, string> {
  const errors: Record<string, string> = {};
  const id = plot.id.trim();

  if (id.length < 1 || id.length > 24 || !ENTITY_ID_RE.test(id)) {
    errors.id = 'Plot ID must be 1–24 letters, numbers, dashes, or underscores.';
  } else if (!isEditing && existingIds.includes(id)) {
    errors.id = `Plot ${id} already exists.`;
  }

  if (!VALID_BLOCKS.has(plot.block)) errors.block = 'Choose a valid block.';
  if (!VALID_PHASES.has(plot.phase)) errors.phase = 'Choose Phase I or Phase II.';
  if (!VALID_ROAD_SIDES.has(plot.roadSide)) errors.roadSide = 'Choose a valid road side.';
  if (!VALID_FACINGS.has(plot.facing)) errors.facing = 'Choose a valid facing.';
  if (!VALID_STATUSES.has(plot.status)) errors.status = 'Choose a valid status.';

  if (!Number.isFinite(plot.centerXFt) || plot.centerXFt < -500 || plot.centerXFt > 500) {
    errors.centerXFt = 'Center X must be between -500 and 500 ft.';
  }
  if (!Number.isFinite(plot.centerZFt) || plot.centerZFt < -500 || plot.centerZFt > 500) {
    errors.centerZFt = 'Center Z must be between -500 and 500 ft.';
  }
  if (!Number.isFinite(plot.sizeXFt) || plot.sizeXFt < 10 || plot.sizeXFt > 250) {
    errors.sizeXFt = 'Width (X) must be between 10 and 250 ft.';
  }
  if (!Number.isFinite(plot.sizeZFt) || plot.sizeZFt < 10 || plot.sizeZFt > 250) {
    errors.sizeZFt = 'Depth (Z) must be between 10 and 250 ft.';
  }
  if (!Number.isFinite(plot.frontageFt) || plot.frontageFt < 10 || plot.frontageFt > 250) {
    errors.frontageFt = 'Frontage must be between 10 and 250 ft.';
  }
  if (!Number.isFinite(plot.depthFt) || plot.depthFt < 10 || plot.depthFt > 250) {
    errors.depthFt = 'Depth must be between 10 and 250 ft.';
  }
  if (!Number.isFinite(plot.roadWidthFt) || plot.roadWidthFt < 10 || plot.roadWidthFt > 200) {
    errors.roadWidthFt = 'Road width must be between 10 and 200 ft.';
  }
  if (!Number.isFinite(plot.pricePerSqFt) || plot.pricePerSqFt < 1 || plot.pricePerSqFt > 500000) {
    errors.pricePerSqFt = 'Rate must be between ₹1 and ₹5,00,000 / sq.ft.';
  }
  if (!Number.isFinite(plot.premiumPct) || plot.premiumPct < 0 || plot.premiumPct > 100) {
    errors.premiumPct = 'Premium must be between 0% and 100%.';
  }
  if (!Number.isFinite(plot.maxFar) || plot.maxFar < 0.1 || plot.maxFar > 10) {
    errors.maxFar = 'FAR must be between 0.1 and 10.';
  }
  if (!Number.isFinite(plot.maxStories) || plot.maxStories < 1 || plot.maxStories > 12) {
    errors.maxStories = 'Stories must be between 1 and 12.';
  }
  if (!Number.isFinite(plot.elevationFt) || plot.elevationFt < -100 || plot.elevationFt > 15000) {
    errors.elevationFt = 'Elevation must be between -100 and 15,000 ft.';
  }

  const sb = plot.setbacksFt;
  if (
    !Number.isFinite(sb.front) || sb.front < 0 || sb.front > 100 ||
    !Number.isFinite(sb.rear) || sb.rear < 0 || sb.rear > 100 ||
    !Number.isFinite(sb.left) || sb.left < 0 || sb.left > 100 ||
    !Number.isFinite(sb.right) || sb.right < 0 || sb.right > 100
  ) {
    errors.setbacksFt = 'All setbacks must be between 0 and 100 ft.';
  }

  if (plot.soilType.trim().length < 1 || plot.soilType.trim().length > 80) {
    errors.soilType = 'Soil type must be 1–80 characters.';
  }
  if (plot.description.trim().length > 400) {
    errors.description = 'Description must be 400 characters or fewer.';
  }

  return errors;
}

export function sanitizePlot(plot: Plot): Plot {
  const s = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  const sb = plot.setbacksFt && typeof plot.setbacksFt === 'object' ? plot.setbacksFt : { front: NaN, rear: NaN, left: NaN, right: NaN };
  return {
    ...plot,
    id: s(plot.id).slice(0, 24),
    centerXFt: Number(plot.centerXFt),
    centerZFt: Number(plot.centerZFt),
    sizeXFt: Number(plot.sizeXFt),
    sizeZFt: Number(plot.sizeZFt),
    frontageFt: Number(plot.frontageFt),
    depthFt: Number(plot.depthFt),
    roadWidthFt: Number(plot.roadWidthFt),
    pricePerSqFt: Number(plot.pricePerSqFt),
    premiumPct: Number(plot.premiumPct),
    maxFar: Number(plot.maxFar),
    maxStories: Math.round(Number(plot.maxStories)),
    setbacksFt: {
      front: Number(sb.front),
      rear: Number(sb.rear),
      left: Number(sb.left),
      right: Number(sb.right),
    },
    elevationFt: Number(plot.elevationFt),
    soilType: s(plot.soilType).slice(0, 80),
    description: s(plot.description).slice(0, 400),
    isCorner: Boolean(plot.isCorner),
    isParkFacing: Boolean(plot.isParkFacing),
  };
}

export function findPlotOverlaps(
  candidate: Plot,
  otherPlots: Plot[],
  restrictedZones: MasterplanZone[],
): string[] {
  const candidateBounds = getPlotBoundsFt(candidate);
  const warnings: string[] = [];

  for (const zone of restrictedZones) {
    if (zonesOverlap(candidateBounds, zone)) {
      warnings.push(`Overlaps ${zone.name}`);
    }
  }

  for (const other of otherPlots) {
    if (other.id === candidate.id) continue;
    if (zonesOverlap(candidateBounds, getPlotBoundsFt(other))) {
      warnings.push(`Overlaps Plot ${other.id}`);
    }
  }

  return warnings;
}

const VALID_ROAD_ORIENTATIONS = new Set(['east-west', 'north-south']);

export function sanitizeRoadSegment(road: RoadSegment): RoadSegment {
  const s = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  return {
    id: s(road.id).slice(0, 32),
    name: s(road.name).slice(0, 60),
    centerXFt: Number(road.centerXFt),
    centerZFt: Number(road.centerZFt),
    lengthFt: Number(road.lengthFt),
    widthFt: Number(road.widthFt),
    orientation: road.orientation === 'north-south' ? 'north-south' : 'east-west',
  };
}

export function validateRoadSegment(
  road: RoadSegment,
  existingIds: string[],
  isEditing: boolean,
): Record<string, string> {
  const errors: Record<string, string> = {};
  const id = road.id.trim();
  const name = road.name.trim();

  if (id.length < 1 || id.length > 32 || !ENTITY_ID_RE.test(id)) {
    errors.id = 'Road ID must be 1–32 letters, numbers, dashes, or underscores.';
  } else if (!isEditing && existingIds.includes(id)) {
    errors.id = `Road "${id}" already exists.`;
  }
  if (name.length < 2 || name.length > 60) {
    errors.name = 'Road name must be 2–60 characters.';
  }
  if (!Number.isFinite(road.centerXFt) || road.centerXFt < -600 || road.centerXFt > 600) {
    errors.centerXFt = 'Center X must be between -600 and 600 ft.';
  }
  if (!Number.isFinite(road.centerZFt) || road.centerZFt < -600 || road.centerZFt > 600) {
    errors.centerZFt = 'Center Z must be between -600 and 600 ft.';
  }
  if (!Number.isFinite(road.lengthFt) || road.lengthFt < 10 || road.lengthFt > 1200) {
    errors.lengthFt = 'Road length must be between 10 and 1,200 ft.';
  }
  if (!Number.isFinite(road.widthFt) || road.widthFt < 10 || road.widthFt > 200) {
    errors.widthFt = 'Road width must be between 10 and 200 ft.';
  }
  if (!VALID_ROAD_ORIENTATIONS.has(road.orientation)) {
    errors.orientation = 'Orientation must be east-west or north-south.';
  }
  return errors;
}

export function findRoadOverlaps(
  road: RoadSegment,
  plots: Plot[],
  restrictedZones: MasterplanZone[] = [],
): string[] {
  const bounds = getRoadBoundsFt(road);
  const warnings: string[] = [];
  for (const zone of restrictedZones) {
    if (zonesOverlap(bounds, zone)) {
      warnings.push(`Overlaps ${zone.name}`);
    }
  }
  for (const plot of plots) {
    if (zonesOverlap(bounds, getPlotBoundsFt(plot))) {
      warnings.push(`Overlaps Plot ${plot.id}`);
    }
  }
  return warnings;
}

export function parseImportedPlanJson(raw: string): {
  estate?: EstateMeta;
  plots?: Plot[];
  error?: string;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { error: 'Invalid JSON file format.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { error: 'JSON root must be an object containing estate and/or plots.' };
  }

  const record = parsed as { estate?: unknown; plots?: unknown };
  const result: { estate?: EstateMeta; plots?: Plot[] } = {};

  if (record.estate !== undefined) {
    if (!record.estate || typeof record.estate !== 'object') {
      return { error: 'estate field must be an object.' };
    }
    const candidate = sanitizeEstateConfig(record.estate as EstateMeta);
    const errs = validateEstateConfig(candidate);
    if (Object.keys(errs).length > 0) {
      return { error: `Invalid estate settings: ${Object.values(errs)[0]}` };
    }
    result.estate = candidate;
  }

  if (record.plots !== undefined) {
    if (!Array.isArray(record.plots)) {
      return { error: 'plots field must be an array.' };
    }
    if (record.plots.length > 100) {
      return { error: 'Import supports up to 100 plots at once.' };
    }
    const validated: Plot[] = [];
    const seenIds: string[] = [];
    for (const item of record.plots) {
      if (!item || typeof item !== 'object') {
        return { error: 'Every plot entry must be an object.' };
      }
      const p = sanitizePlot(item as Plot);
      const errs = validateCustomPlot(p, seenIds, false);
      if (Object.keys(errs).length > 0) {
        return { error: `Plot "${p.id || '?'}" invalid: ${Object.values(errs)[0]}` };
      }
      seenIds.push(p.id);
      validated.push(p);
    }
    result.plots = validated;
  }

  if (!result.estate && !result.plots) {
    return { error: 'File must contain at least "estate" or "plots".' };
  }

  return result;
}
