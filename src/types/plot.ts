export type PlotStatus = 'available' | 'reserved' | 'sold';
export type UnitSystem = 'ft' | 'm';
export type CameraPreset = 'overview' | 'top' | 'street' | 'mainroad' | 'focus';
export type CameraDragMode = 'pan' | 'orbit';
export type LightingMode = 'day' | 'golden';
export type PlotFacing = 'North' | 'South' | 'East' | 'West' | 'North-East' | 'North-West' | 'South-East' | 'South-West';
export type PlotBlock = 'North' | 'East' | 'West' | 'South';

export interface SetbacksFt {
  front: number;
  rear: number;
  left: number;
  right: number;
}

export interface Plot {
  id: string;
  block: PlotBlock;
  phase: 'Phase I' | 'Phase II';
  /** Center X in masterplan feet (Three.js X = centerX * FT_TO_M) */
  centerXFt: number;
  /** Center Z in masterplan feet (Three.js Z = centerZ * FT_TO_M) */
  centerZFt: number;
  /** East-West extent in feet */
  sizeXFt: number;
  /** North-South extent in feet */
  sizeZFt: number;
  /** Road-facing frontage in feet */
  frontageFt: number;
  /** Depth perpendicular to road frontage in feet */
  depthFt: number;
  /** Cardinal side adjacent to the primary road */
  roadSide: 'north' | 'south' | 'east' | 'west';
  roadWidthFt: number;
  facing: PlotFacing;
  isCorner: boolean;
  isParkFacing: boolean;
  status: PlotStatus;
  /** Base rate in INR (₹) per sq.ft */
  pricePerSqFt: number;
  /** Premium percentage for corner or park-facing frontage */
  premiumPct: number;
  /** Permissible FAR / Floor Area Ratio */
  maxFar: number;
  maxStories: number;
  setbacksFt: SetbacksFt;
  elevationFt: number;
  soilType: string;
  description: string;
  /** Official brochure/surveyed area in sq.ft (used for trapezoidal/splayed plots) */
  surveyAreaSqFt?: number;
  /** Optional exact footprint polygon in masterplan feet [x, z][] */
  polygonFt?: ReadonlyArray<readonly [number, number]>;
  /** True for commercial shop sites (e.g. A, B) */
  isCommercial?: boolean;
}

export type RoadOrientation = 'east-west' | 'north-south';

export interface RoadSegment {
  id: string;
  name: string;
  centerXFt: number;
  centerZFt: number;
  /** Road length along travel axis in feet */
  lengthFt: number;
  /** Total right-of-way road width perpendicular to travel axis in feet */
  widthFt: number;
  orientation: RoadOrientation;
}

export interface SketchReference {
  dataUrl: string;
  fileName: string;
  visible: boolean;
  opacity: number;
  widthFt: number;
  lengthFt: number;
  offsetXFt: number;
  offsetZFt: number;
  rotationDeg: number;
}

export type InquiryStatus = 'new' | 'contacted' | 'scheduled' | 'closed';

export interface EstateMeta {
  brand: string;
  project: string;
  location: string;
  heroSubtitle: string;
  greenbeltAcres: number;
  avenueWidthFt: number;
  totalSiteAcres: number;
  salesAddress: string;
  contactPhone: string;
  contactEmail: string;
  pavilionHours: string;
  defaultUnit: UnitSystem;
}

export interface InquiryRecord {
  id: string;
  createdAt: string;
  fullName: string;
  email: string;
  phone: string;
  plotId: string;
  preferredDate: string;
  notes: string;
  status?: InquiryStatus;
}

export interface MasterplanZone {
  name: string;
  xMinFt: number;
  xMaxFt: number;
  zMinFt: number;
  zMaxFt: number;
}
