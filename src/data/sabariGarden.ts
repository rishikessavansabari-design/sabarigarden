import type { EstateMeta, MasterplanZone, Plot, PlotBlock, PlotFacing, PlotStatus, RoadSegment } from '../types/plot';

export const DTCP_APPROVAL_NO = '190/2024';
export const RERA_APPROVED = true;
export const PARK_AREA_SQM = 1257.29;
export const PARK_AREA_PCT = 10.05;
export const BROCHURE_IMAGE_PATH = '/assets/aistudio/Page_002_90080d32.jpg';

/**
 * Sabari Garden (DTCP 190/2024) masterplan coordinate system in feet.
 * - Origin (0, 0) sits on the centerline of the 33 ft Main North-South Avenue,
 *   centered vertically between the North and South blocks.
 * - -Z = North, +Z = South, +X = East, -X = West (matching the brochure compass).
 * - All internal tar roads are exactly 33 ft wide.
 */
const ROAD_W = 33;
const HALF_R = ROAD_W / 2; // 16.5 ft

// Main North-South 33 ft road runs along X in [-16.5, +16.5]
const NS_WEST = -HALF_R; // -16.5
const NS_EAST = HALF_R;  // +16.5

// Three East-West 33 ft internal roads (south edge / north edge)
const Z_NORTH_RD_N = -127.5; // south edge of north strip (B,A,82-93,Park,94-96,2)
const Z_NORTH_RD_S = -94.5;  // north edge of blocks (81-74, 12-3)

const Z_MID_RD_N = 5.5;      // south edge of blocks (66-73, 13-18)
const Z_MID_RD_S = 38.5;     // north edge of blocks (65-58, 24-19)

const Z_SOUTH_RD_N = 138.5;  // south edge of blocks (50-57, 25-30)
const Z_SOUTH_RD_S = 171.5;  // north edge of south strip (49-38, 37-31)

export const SABARI_ROADS: RoadSegment[] = [
  {
    id: 'main-ns-road',
    name: '33 ft Main Avenue (N–S)',
    centerXFt: 0,
    centerZFt: 8,
    lengthFt: 396, // Z from -190 to +206 (straight to south entrance)
    widthFt: ROAD_W,
    orientation: 'north-south',
  },
  {
    id: 'north-ew-road',
    name: '33 ft North Cross Road',
    centerXFt: 29,
    centerZFt: -111, // Z in [-127.5, -94.5]
    lengthFt: 602,   // X from -272 (Shop B) to +330 (Plot 3 / Main Entrance)
    widthFt: ROAD_W,
    orientation: 'east-west',
  },
  {
    id: 'middle-ew-road',
    name: '33 ft Middle Cross Road',
    centerXFt: -29,
    centerZFt: 22,   // Z in [5.5, 38.5]
    lengthFt: 468,   // X from -263 to +205
    widthFt: ROAD_W,
    orientation: 'east-west',
  },
  {
    id: 'south-ew-road',
    name: '33 ft South Cross Road',
    centerXFt: -26,
    centerZFt: 155,  // Z in [138.5, 171.5]
    lengthFt: 458,   // X from -255 (Plot 50) to +203 (Plot 30/31)
    widthFt: ROAD_W,
    orientation: 'east-west',
  },
];

/**
 * Exact OSR Park polygon (பூங்கா — 1257.29 sq.m / 10.05%) wrapping west & north of Plots 94–96.
 */
export const PARK_POLYGON_FT: ReadonlyArray<readonly [number, number]> = [
  [NS_EAST + 5, Z_NORTH_RD_N],          // SW 5ft splay end
  [98.98, Z_NORTH_RD_N],                // bottom edge along North Road (1.5+23.64m)
  [98.98, Z_NORTH_RD_N - 34.25],        // east inner step up beside Plot 94
  [221.85, Z_NORTH_RD_N - 34.25],       // top edge of Plots 94–96 (37.45m)
  [221.85, Z_NORTH_RD_N - 34.25 - 36.5],// vertical step along Plot 1 west wall (10.00m)
  [149.8, -230.2],                      // NE slanted boundary (24.40m)
  [51.2, -208.1],                       // N slanted boundary (30.80m)
  [NS_EAST, -194.46],                   // NW boundary (11.37m)
  [NS_EAST, Z_NORTH_RD_N - 5],          // west edge along Main Road down to 5ft splay
];

export const CENTRAL_PARK_ZONE: MasterplanZone = {
  name: 'OSR Park (1257.29 sq.m)',
  xMinFt: NS_EAST,
  xMaxFt: 221.85,
  zMinFt: -230.2,
  zMaxFt: Z_NORTH_RD_N,
};

/**
 * Subtle context geometry for the external diagonal approach road east of Plots 1, 2, 3.
 */
export const EXTERNAL_NE_ROAD_POLYGON_FT: ReadonlyArray<readonly [number, number]> = [
  [215, -268],
  [255, -268],
  [265, -204],
  [370, -108],
  [370, 50],
  [329, 50],
  [329, -86],
  [313, -127.5],
  [289, -162],
  [248, -196],
  [221.85, -198.25],
];

export const SABARI_ESTATE_META: EstateMeta = {
  brand: 'Sabari Garden',
  project: 'Sabari Garden, Manjanaickanur',
  location: 'Manjanaickanur · DTCP Approved No. 190/2024 · RERA Approved',
  heroSubtitle: 'Drag to pan across map, right-drag or Orbit to rotate, click any plot',
  greenbeltAcres: 0.31,
  avenueWidthFt: 33,
  totalSiteAcres: 3.09,
  salesAddress: 'Sabari Garden, Manjanaickanur, Near Panchayat Office',
  contactPhone: '+91 94424 23000',
  contactEmail: 'rishikessavansabari@gmail.com',
  pavilionHours: 'Open Daily · 9:00 AM to 6:30 PM',
  defaultUnit: 'ft',
};

export const SABARI_AMENITIES = [
  {
    index: '01',
    title: 'Panchayat Overhead Water Connection',
    detail: 'Dedicated drinking water supply lines routed from the Panchayat overhead tank to every plot.',
  },
  {
    index: '02',
    title: '33 ft Wide Blacktop Tar Roads',
    detail: 'Four surveyed 33 ft wide tar road corridors with 5 ft splayed corners for smooth vehicle turning.',
  },
  {
    index: '03',
    title: 'Individual Plot Subdivision Facility',
    detail: 'DTCP No. 190/2024 & RERA approved clear-title plots with individual patta subdivision readiness.',
  },
  {
    index: '04',
    title: 'TNEB Street Lights & Concrete Drainage',
    detail: 'Installed TNEB street lighting poles along all avenues and concrete stormwater drainage channels.',
  },
] as const;

// Helper to compute polygon centroid & axis-aligned bounding box
function polygonMetrics(pts: ReadonlyArray<readonly [number, number]>) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  let sumX = 0;
  let sumZ = 0;
  for (const [x, z] of pts) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
    sumX += x;
    sumZ += z;
  }
  return {
    centerXFt: round3((minX + maxX) / 2),
    centerZFt: round3((minZ + maxZ) / 2),
    centroidXFt: round3(sumX / pts.length),
    centroidZFt: round3(sumZ / pts.length),
    sizeXFt: round3(maxX - minX),
    sizeZFt: round3(maxZ - minZ),
  };
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function rectPoly(xMin: number, xMax: number, zMin: number, zMax: number): Array<[number, number]> {
  return [
    [round2(xMin), round2(zMin)],
    [round2(xMax), round2(zMin)],
    [round2(xMax), round2(zMax)],
    [round2(xMin), round2(zMax)],
  ];
}

// Deterministic realistic status assignment so the masterplan opens showing live availability
function demoStatus(id: string): PlotStatus {
  const sold = new Set([
    '1', '2', '8', '9', '14', '15', '20', '21', '26', '27',
    '38', '51', '52', '59', '60', '67', '68', '75', '76', '94',
  ]);
  const reserved = new Set([
    '3', '7', '12', '13', '19', '24', '25', '37', '58', '65', '74', '81', '93', '95', 'A',
  ]);
  if (sold.has(id)) return 'sold';
  if (reserved.has(id)) return 'reserved';
  return 'available';
}

interface BuildOpts {
  id: string;
  block: PlotBlock;
  phase: 'Phase I' | 'Phase II';
  polygon: Array<[number, number]>;
  surveyAreaSqFt: number;
  frontageFt: number;
  depthFt: number;
  roadSide: 'north' | 'south' | 'east' | 'west';
  facing: PlotFacing;
  isCorner?: boolean;
  isParkFacing?: boolean;
  isCommercial?: boolean;
  rate?: number;
  premiumPct?: number;
  description?: string;
}

function makePlot(o: BuildOpts): Plot {
  const m = polygonMetrics(o.polygon);
  const w = Math.max(10, Math.min(250, m.sizeXFt));
  const d = Math.max(10, Math.min(250, m.sizeZFt));
  const isCorner = Boolean(o.isCorner);
  const isPark = Boolean(o.isParkFacing);
  const isCommercial = Boolean(o.isCommercial);
  const frontSetback = Math.min(6, Math.max(2, round2(o.depthFt * 0.14)));
  const rearSetback = Math.min(4, Math.max(1.5, round2(o.depthFt * 0.08)));
  const sideSetback = Math.min(3, Math.max(1.5, round2(o.frontageFt * 0.08)));

  const baseRate = o.rate ?? (isCommercial ? 2800 : isPark ? 2250 : isCorner ? 2150 : 1950);
  const premium = o.premiumPct ?? (isCommercial ? 12 : isCorner && isPark ? 10 : isCorner || isPark ? 6 : 0);

  return {
    id: o.id,
    block: o.block,
    phase: o.phase,
    centerXFt: m.centerXFt,
    centerZFt: m.centerZFt,
    sizeXFt: w,
    sizeZFt: d,
    frontageFt: Math.max(10, Math.min(250, round2(o.frontageFt))),
    depthFt: Math.max(10, Math.min(250, round2(o.depthFt))),
    roadSide: o.roadSide,
    roadWidthFt: ROAD_W,
    facing: o.facing,
    isCorner,
    isParkFacing: isPark,
    isCommercial,
    status: demoStatus(o.id),
    pricePerSqFt: baseRate,
    premiumPct: premium,
    maxFar: isCommercial ? 1.5 : 1.3,
    maxStories: isCommercial ? 2 : 3,
    setbacksFt: {
      front: frontSetback,
      rear: rearSetback,
      left: sideSetback,
      right: sideSetback,
    },
    elevationFt: 320,
    soilType: 'Red Gravel Loam (DTCP Verified)',
    description:
      o.description ??
      (isCommercial
        ? `Commercial shop site ${o.id} along the 33 ft North Cross Road near the western approach.`
        : isPark && isCorner
          ? `Prime corner plot ${o.id} facing the 33 ft tar road and OSR Park (1257.29 sq.m).`
          : isPark
            ? `Park-adjacent plot ${o.id} next to the 1257.29 sq.m OSR green reserve.`
            : isCorner
              ? `Corner splayed plot ${o.id} with dual 33 ft tar road frontage and 5 ft turning chamfer.`
              : `DTCP 190/2024 approved residential plot ${o.id} fronting a 33 ft blacktop tar road.`),
    surveyAreaSqFt: o.surveyAreaSqFt,
    polygonFt: o.polygon.map(([x, z]) => [round2(x), round2(z)] as const),
  };
}

function buildSabariGardenPlots(): Plot[] {
  const out: Plot[] = [];

  // =========================================================================
  // 1. NORTH-EAST STRIP: Plots 94, 95, 96, 1, 2 (East of OSR Park)
  // =========================================================================
  const x94 = 98.98;
  out.push(
    makePlot({
      id: '94',
      block: 'North',
      phase: 'Phase I',
      polygon: rectPoly(x94, x94 + 50, Z_NORTH_RD_N - 34.25, Z_NORTH_RD_N),
      surveyAreaSqFt: 1712.5,
      frontageFt: 50,
      depthFt: 34.25,
      roadSide: 'south',
      facing: 'South',
      isParkFacing: true,
    }),
    makePlot({
      id: '95',
      block: 'North',
      phase: 'Phase I',
      polygon: rectPoly(x94 + 50, x94 + 100, Z_NORTH_RD_N - 34.25, Z_NORTH_RD_N),
      surveyAreaSqFt: 1712.5,
      frontageFt: 50,
      depthFt: 34.25,
      roadSide: 'south',
      facing: 'South',
      isParkFacing: true,
    }),
    makePlot({
      id: '96',
      block: 'North',
      phase: 'Phase I',
      polygon: rectPoly(x94 + 100, x94 + 150, Z_NORTH_RD_N - 34.25, Z_NORTH_RD_N),
      surveyAreaSqFt: 1712.5,
      frontageFt: 50,
      depthFt: 34.25,
      roadSide: 'south',
      facing: 'South',
      isParkFacing: true,
    }),
    makePlot({
      id: '2',
      block: 'North',
      phase: 'Phase I',
      polygon: [
        [248.98, Z_NORTH_RD_N - 34.25],
        [292.98, Z_NORTH_RD_N - 34.25],
        [312.73, Z_NORTH_RD_N - 5],
        [307.73, Z_NORTH_RD_N],
        [248.98, Z_NORTH_RD_N],
      ],
      surveyAreaSqFt: 1808.57,
      frontageFt: 58.75,
      depthFt: 34.25,
      roadSide: 'south',
      facing: 'South-East',
      isCorner: true,
      description: 'Premium NE corner Plot 2 with 33 ft tar road frontage and diagonal approach road edge.',
    }),
    makePlot({
      id: '1',
      block: 'North',
      phase: 'Phase I',
      polygon: [
        [221.85, Z_NORTH_RD_N - 34.25 - 36.5],
        [258.5, Z_NORTH_RD_N - 34.25 - 33.0],
        [292.98, Z_NORTH_RD_N - 34.25],
        [221.85, Z_NORTH_RD_N - 34.25],
      ],
      surveyAreaSqFt: 2240.69,
      frontageFt: 71,
      depthFt: 36.5,
      roadSide: 'east',
      facing: 'North-East',
      isCorner: true,
      isParkFacing: true,
      description: 'Largest Plot 1 (2,240.69 sq.ft / 5.14 cents) bordering the OSR Park and NE approach road.',
    }),
  );

  // =========================================================================
  // 2. NORTH-WEST STRIP: Shops B, A & Plots 82–93 (North of 33 ft North Road)
  // =========================================================================
  // Plot 93 (corner west of Main NS Road with 5ft splay)
  out.push(
    makePlot({
      id: '93',
      block: 'North',
      phase: 'Phase I',
      polygon: [
        [NS_WEST - 33.25, Z_NORTH_RD_N - 30],
        [NS_WEST, Z_NORTH_RD_N - 45],
        [NS_WEST, Z_NORTH_RD_N - 5],
        [NS_WEST - 5, Z_NORTH_RD_N],
        [NS_WEST - 33.25, Z_NORTH_RD_N],
      ],
      surveyAreaSqFt: 1234.38,
      frontageFt: 33.25,
      depthFt: 45,
      roadSide: 'south',
      facing: 'South-East',
      isCorner: true,
      isParkFacing: true,
      description: 'Corner Plot 93 with dual 33 ft road access across from the OSR Park.',
    }),
  );

  // Plots 92 down to 82 (going west from X = -49.75)
  const nwHeights: Array<{ id: string; width: number; hEast: number; hWest: number; area: number }> = [
    { id: '92', width: 15, hEast: 30.0, hWest: 28.0, area: 435.4 },
    { id: '91', width: 15, hEast: 28.0, hWest: 26.0, area: 405.0 },
    { id: '90', width: 15, hEast: 26.0, hWest: 24.25, area: 376.88 },
    { id: '89', width: 15, hEast: 24.25, hWest: 23.75, area: 360.0 },
    { id: '88', width: 15, hEast: 23.75, hWest: 23.0, area: 350.63 },
    { id: '87', width: 15, hEast: 23.0, hWest: 22.25, area: 339.38 },
    { id: '86', width: 15, hEast: 22.25, hWest: 24.25, area: 348.75 },
    { id: '85', width: 15, hEast: 24.25, hWest: 26.75, area: 382.5 },
    { id: '84', width: 15, hEast: 26.75, hWest: 28.5, area: 414.38 },
    { id: '83', width: 14, hEast: 28.5, hWest: 27.25, area: 390.25 },
    { id: '82', width: 14, hEast: 27.25, hWest: 25.75, area: 371.0 },
  ];

  let nwX = NS_WEST - 33.25; // -49.75
  for (const item of nwHeights) {
    const xE = nwX;
    const xW = nwX - item.width;
    out.push(
      makePlot({
        id: item.id,
        block: 'North',
        phase: 'Phase I',
        polygon: [
          [xW, Z_NORTH_RD_N - item.hWest],
          [xE, Z_NORTH_RD_N - item.hEast],
          [xE, Z_NORTH_RD_N],
          [xW, Z_NORTH_RD_N],
        ],
        surveyAreaSqFt: item.area,
        frontageFt: item.width,
        depthFt: round2((item.hEast + item.hWest) / 2),
        roadSide: 'south',
        facing: 'South',
        rate: 2050,
      }),
    );
    nwX = xW;
  }

  // Commercial Shop A (8.30m bottom, 8.39m east, 7.34m west)
  const shopAW = 27.23;
  const shopAXE = nwX;
  const shopAXW = nwX - shopAW;
  out.push(
    makePlot({
      id: 'A',
      block: 'North',
      phase: 'Phase I',
      polygon: [
        [shopAXW, Z_NORTH_RD_N - 24.08],
        [shopAXE, Z_NORTH_RD_N - 27.53],
        [shopAXE, Z_NORTH_RD_N],
        [shopAXW, Z_NORTH_RD_N],
      ],
      surveyAreaSqFt: 703.4,
      frontageFt: 27.2,
      depthFt: 25.8,
      roadSide: 'south',
      facing: 'South',
      isCommercial: true,
    }),
  );

  // Commercial Shop B (9.44m bottom, 9.92m top, 7.34m east, 6.11m west)
  const shopBW = 30.97;
  const shopBXE = shopAXW;
  const shopBXW = shopBXE - shopBW;
  out.push(
    makePlot({
      id: 'B',
      block: 'North',
      phase: 'Phase I',
      polygon: [
        [shopBXW, Z_NORTH_RD_N - 20.05],
        [shopBXE, Z_NORTH_RD_N - 24.08],
        [shopBXE, Z_NORTH_RD_N],
        [shopBXW, Z_NORTH_RD_N],
      ],
      surveyAreaSqFt: 700.1,
      frontageFt: 31.0,
      depthFt: 22.1,
      roadSide: 'south',
      facing: 'South-West',
      isCorner: true,
      isCommercial: true,
    }),
  );

  // =========================================================================
  // 3. WEST UPPER BLOCK: Plots 81–74 (top) & 66–73 (bottom)
  // =========================================================================
  // Row 81..74 (Z: -94.5 to -44.5)
  const wCols = ['74', '75', '76', '77', '78', '79', '80'];
  wCols.forEach((id, idx) => {
    const xE = NS_WEST - idx * 30;
    const xW = xE - 30;
    const isCorner = idx === 0;
    out.push(
      makePlot({
        id,
        block: 'West',
        phase: 'Phase I',
        polygon: isCorner
          ? [
              [xW, Z_NORTH_RD_S],
              [xE - 5, Z_NORTH_RD_S],
              [xE, Z_NORTH_RD_S + 5],
              [xE, Z_NORTH_RD_S + 50],
              [xW, Z_NORTH_RD_S + 50],
            ]
          : rectPoly(xW, xE, Z_NORTH_RD_S, Z_NORTH_RD_S + 50),
        surveyAreaSqFt: isCorner ? 1487.5 : 1500,
        frontageFt: 30,
        depthFt: 50,
        roadSide: 'north',
        facing: isCorner ? 'North-East' : 'North',
        isCorner,
      }),
    );
  });
  // Plot 81 (slanted west edge: top 42'-6", bottom 39'-3")
  out.push(
    makePlot({
      id: '81',
      block: 'West',
      phase: 'Phase I',
      polygon: [
        [NS_WEST - 210 - 42.5, Z_NORTH_RD_S],
        [NS_WEST - 210, Z_NORTH_RD_S],
        [NS_WEST - 210, Z_NORTH_RD_S + 50],
        [NS_WEST - 210 - 39.25, Z_NORTH_RD_S + 50],
      ],
      surveyAreaSqFt: 2043.75,
      frontageFt: 42.5,
      depthFt: 50,
      roadSide: 'north',
      facing: 'North-West',
      isCorner: true,
    }),
  );

  // Row 73..66 (Z: -44.5 to +5.5)
  const wCols2 = ['73', '72', '71', '70', '69', '68', '67'];
  wCols2.forEach((id, idx) => {
    const xE = NS_WEST - idx * 30;
    const xW = xE - 30;
    const isCorner = idx === 0;
    out.push(
      makePlot({
        id,
        block: 'West',
        phase: 'Phase I',
        polygon: isCorner
          ? [
              [xW, Z_MID_RD_N - 50],
              [xE, Z_MID_RD_N - 50],
              [xE, Z_MID_RD_N - 5],
              [xE - 5, Z_MID_RD_N],
              [xW, Z_MID_RD_N],
            ]
          : rectPoly(xW, xE, Z_MID_RD_N - 50, Z_MID_RD_N),
        surveyAreaSqFt: isCorner ? 1487.5 : 1500,
        frontageFt: 30,
        depthFt: 50,
        roadSide: 'south',
        facing: isCorner ? 'South-East' : 'South',
        isCorner,
      }),
    );
  });
  // Plot 66 (slanted west edge: top 39'-3", bottom 36'-3")
  out.push(
    makePlot({
      id: '66',
      block: 'West',
      phase: 'Phase I',
      polygon: [
        [NS_WEST - 210 - 39.25, Z_MID_RD_N - 50],
        [NS_WEST - 210, Z_MID_RD_N - 50],
        [NS_WEST - 210, Z_MID_RD_N],
        [NS_WEST - 210 - 36.25, Z_MID_RD_N],
      ],
      surveyAreaSqFt: 1887.5,
      frontageFt: 36.25,
      depthFt: 50,
      roadSide: 'south',
      facing: 'South-West',
      isCorner: true,
    }),
  );

  // =========================================================================
  // 4. WEST LOWER BLOCK: Plots 65–58 (top) & 50–57 (bottom)
  // =========================================================================
  const wCols3 = ['58', '59', '60', '61', '62', '63', '64'];
  wCols3.forEach((id, idx) => {
    const xE = NS_WEST - idx * 30;
    const xW = xE - 30;
    const isCorner = idx === 0;
    out.push(
      makePlot({
        id,
        block: 'West',
        phase: 'Phase II',
        polygon: isCorner
          ? [
              [xW, Z_MID_RD_S],
              [xE - 5, Z_MID_RD_S],
              [xE, Z_MID_RD_S + 5],
              [xE, Z_MID_RD_S + 50],
              [xW, Z_MID_RD_S + 50],
            ]
          : rectPoly(xW, xE, Z_MID_RD_S, Z_MID_RD_S + 50),
        surveyAreaSqFt: isCorner ? 1487.5 : 1500,
        frontageFt: 30,
        depthFt: 50,
        roadSide: 'north',
        facing: isCorner ? 'North-East' : 'North',
        isCorner,
      }),
    );
  });
  out.push(
    makePlot({
      id: '65',
      block: 'West',
      phase: 'Phase II',
      polygon: [
        [NS_WEST - 210 - 34.25, Z_MID_RD_S],
        [NS_WEST - 210, Z_MID_RD_S],
        [NS_WEST - 210, Z_MID_RD_S + 50],
        [NS_WEST - 210 - 31.0, Z_MID_RD_S + 50],
      ],
      surveyAreaSqFt: 1631.25,
      frontageFt: 34.25,
      depthFt: 50,
      roadSide: 'north',
      facing: 'North-West',
      isCorner: true,
    }),
  );

  const wCols4 = ['57', '56', '55', '54', '53', '52', '51'];
  wCols4.forEach((id, idx) => {
    const xE = NS_WEST - idx * 30;
    const xW = xE - 30;
    const isCorner = idx === 0;
    out.push(
      makePlot({
        id,
        block: 'West',
        phase: 'Phase II',
        polygon: isCorner
          ? [
              [xW, Z_SOUTH_RD_N - 50],
              [xE, Z_SOUTH_RD_N - 50],
              [xE, Z_SOUTH_RD_N - 5],
              [xE - 5, Z_SOUTH_RD_N],
              [xW, Z_SOUTH_RD_N],
            ]
          : rectPoly(xW, xE, Z_SOUTH_RD_N - 50, Z_SOUTH_RD_N),
        surveyAreaSqFt: isCorner ? 1487.5 : 1500,
        frontageFt: 30,
        depthFt: 50,
        roadSide: 'south',
        facing: isCorner ? 'South-East' : 'South',
        isCorner,
      }),
    );
  });
  out.push(
    makePlot({
      id: '50',
      block: 'West',
      phase: 'Phase II',
      polygon: [
        [NS_WEST - 210 - 31.0, Z_SOUTH_RD_N - 50],
        [NS_WEST - 210, Z_SOUTH_RD_N - 50],
        [NS_WEST - 210, Z_SOUTH_RD_N],
        [NS_WEST - 210 - 27.75, Z_SOUTH_RD_N],
      ],
      surveyAreaSqFt: 1468.75,
      frontageFt: 27.75,
      depthFt: 50,
      roadSide: 'south',
      facing: 'South-West',
      isCorner: true,
    }),
  );

  // =========================================================================
  // 5. EAST UPPER BLOCK: Plots 12–3 (top) & 13–18 (bottom)
  // =========================================================================
  const eTopIds = ['12', '11', '10', '9', '8'];
  eTopIds.forEach((id, idx) => {
    const xW = NS_EAST + idx * 30;
    const xE = xW + 30;
    const isCorner = idx === 0;
    out.push(
      makePlot({
        id,
        block: 'East',
        phase: 'Phase I',
        polygon: isCorner
          ? [
              [xW + 5, Z_NORTH_RD_S],
              [xE, Z_NORTH_RD_S],
              [xE, Z_NORTH_RD_S + 50],
              [xW, Z_NORTH_RD_S + 50],
              [xW, Z_NORTH_RD_S + 5],
            ]
          : rectPoly(xW, xE, Z_NORTH_RD_S, Z_NORTH_RD_S + 50),
        surveyAreaSqFt: isCorner ? 1487.5 : 1500,
        frontageFt: 30,
        depthFt: 50,
        roadSide: 'north',
        facing: isCorner ? 'North-West' : 'North',
        isCorner,
      }),
    );
  });
  // Plot 7 (32'-6" × 50')
  const x7W = NS_EAST + 150;
  const x7E = x7W + 32.5;
  out.push(
    makePlot({
      id: '7',
      block: 'East',
      phase: 'Phase I',
      polygon: rectPoly(x7W, x7E, Z_NORTH_RD_S, Z_NORTH_RD_S + 50),
      surveyAreaSqFt: 1625,
      frontageFt: 32.5,
      depthFt: 50,
      roadSide: 'north',
      facing: 'North',
      isParkFacing: true,
    }),
  );
  // Slanted Plots 6, 5, 4, 3 east of Plot 7
  const eastIrreg = [
    { id: '6', xW: x7E, xE: x7E + 30, dW: 62, dE: 56, area: 1770 },
    { id: '5', xW: x7E + 30, xE: x7E + 60, dW: 56, dE: 51, area: 1605 },
    { id: '4', xW: x7E + 60, xE: x7E + 90, dW: 51, dE: 46, area: 1455.06 },
  ];
  for (const p of eastIrreg) {
    out.push(
      makePlot({
        id: p.id,
        block: 'East',
        phase: 'Phase I',
        polygon: [
          [p.xW, Z_NORTH_RD_S],
          [p.xE, Z_NORTH_RD_S],
          [p.xE, Z_NORTH_RD_S + p.dE],
          [p.xW, Z_NORTH_RD_S + p.dW],
        ],
        surveyAreaSqFt: p.area,
        frontageFt: 30,
        depthFt: round2((p.dW + p.dE) / 2),
        roadSide: 'north',
        facing: 'North',
        isParkFacing: p.id === '6',
      }),
    );
  }
  // Plot 3 (NE corner touching external approach road)
  const x3W = x7E + 90;
  const x3E = x3W + 41;
  out.push(
    makePlot({
      id: '3',
      block: 'East',
      phase: 'Phase I',
      polygon: [
        [x3W, Z_NORTH_RD_S],
        [x3E - 5, Z_NORTH_RD_S],
        [x3E, Z_NORTH_RD_S + 5],
        [x3E, Z_NORTH_RD_S + 39.5],
        [x3W, Z_NORTH_RD_S + 46],
      ],
      surveyAreaSqFt: 1927.09,
      frontageFt: 41,
      depthFt: 46,
      roadSide: 'north',
      facing: 'North-East',
      isCorner: true,
      description: 'Corner Plot 3 (1,927.09 sq.ft / 4.42 cents) at the junction of the 33 ft road and eastern approach.',
    }),
  );

  // Row 13..17 + 18 (Z: -44.5 to +5.5)
  const eBotIds = ['13', '14', '15', '16', '17'];
  eBotIds.forEach((id, idx) => {
    const xW = NS_EAST + idx * 30;
    const xE = xW + 30;
    const isCorner = idx === 0;
    out.push(
      makePlot({
        id,
        block: 'East',
        phase: 'Phase I',
        polygon: isCorner
          ? [
              [xW, Z_MID_RD_N - 50],
              [xE, Z_MID_RD_N - 50],
              [xE, Z_MID_RD_N],
              [xW + 5, Z_MID_RD_N],
              [xW, Z_MID_RD_N - 5],
            ]
          : rectPoly(xW, xE, Z_MID_RD_N - 50, Z_MID_RD_N),
        surveyAreaSqFt: isCorner ? 1487.5 : 1500,
        frontageFt: 30,
        depthFt: 50,
        roadSide: 'south',
        facing: isCorner ? 'South-West' : 'South',
        isCorner,
      }),
    );
  });
  out.push(
    makePlot({
      id: '18',
      block: 'East',
      phase: 'Phase I',
      polygon: [
        [x7W, Z_MID_RD_N - 50],
        [x7E, Z_MID_RD_N - 50],
        [x7E, Z_NORTH_RD_S + 62],
        [x7W + 37.75, Z_MID_RD_N],
        [x7W, Z_MID_RD_N],
      ],
      surveyAreaSqFt: 1877.46,
      frontageFt: 37.75,
      depthFt: 50,
      roadSide: 'south',
      facing: 'South-East',
      isCorner: true,
    }),
  );

  // =========================================================================
  // 6. EAST LOWER BLOCK: Plots 24–19 (top) & 25–30 (bottom)
  // =========================================================================
  const e2TopIds = ['24', '23', '22', '21', '20'];
  e2TopIds.forEach((id, idx) => {
    const xW = NS_EAST + idx * 30;
    const xE = xW + 30;
    const isCorner = idx === 0;
    out.push(
      makePlot({
        id,
        block: 'East',
        phase: 'Phase II',
        polygon: isCorner
          ? [
              [xW + 5, Z_MID_RD_S],
              [xE, Z_MID_RD_S],
              [xE, Z_MID_RD_S + 50],
              [xW, Z_MID_RD_S + 50],
              [xW, Z_MID_RD_S + 5],
            ]
          : rectPoly(xW, xE, Z_MID_RD_S, Z_MID_RD_S + 50),
        surveyAreaSqFt: isCorner ? 1487.5 : 1500,
        frontageFt: 30,
        depthFt: 50,
        roadSide: 'north',
        facing: isCorner ? 'North-West' : 'North',
        isCorner,
      }),
    );
  });
  out.push(
    makePlot({
      id: '19',
      block: 'East',
      phase: 'Phase II',
      polygon: [
        [NS_EAST + 150, Z_MID_RD_S],
        [NS_EAST + 150 + 36.25, Z_MID_RD_S],
        [NS_EAST + 150 + 33.5, Z_MID_RD_S + 50],
        [NS_EAST + 150, Z_MID_RD_S + 50],
      ],
      surveyAreaSqFt: 1743.75,
      frontageFt: 36.25,
      depthFt: 50,
      roadSide: 'north',
      facing: 'North-East',
    }),
  );

  const e2BotIds = ['25', '26', '27', '28', '29'];
  e2BotIds.forEach((id, idx) => {
    const xW = NS_EAST + idx * 30;
    const xE = xW + 30;
    const isCorner = idx === 0;
    out.push(
      makePlot({
        id,
        block: 'East',
        phase: 'Phase II',
        polygon: isCorner
          ? [
              [xW, Z_SOUTH_RD_N - 50],
              [xE, Z_SOUTH_RD_N - 50],
              [xE, Z_SOUTH_RD_N],
              [xW + 5, Z_SOUTH_RD_N],
              [xW, Z_SOUTH_RD_N - 5],
            ]
          : rectPoly(xW, xE, Z_SOUTH_RD_N - 50, Z_SOUTH_RD_N),
        surveyAreaSqFt: isCorner ? 1487.5 : 1500,
        frontageFt: 30,
        depthFt: 50,
        roadSide: 'south',
        facing: isCorner ? 'South-West' : 'South',
        isCorner,
      }),
    );
  });
  out.push(
    makePlot({
      id: '30',
      block: 'East',
      phase: 'Phase II',
      polygon: [
        [NS_EAST + 150, Z_SOUTH_RD_N - 50],
        [NS_EAST + 150 + 33.5, Z_SOUTH_RD_N - 50],
        [NS_EAST + 150 + 30.75, Z_SOUTH_RD_N],
        [NS_EAST + 150, Z_SOUTH_RD_N],
      ],
      surveyAreaSqFt: 1606.25,
      frontageFt: 30.75,
      depthFt: 50,
      roadSide: 'south',
      facing: 'South-East',
    }),
  );

  // =========================================================================
  // 7. SOUTH-WEST STRIP: Plots 38..49 (South of 33 ft South Road, West of Main)
  // =========================================================================
  out.push(
    makePlot({
      id: '38',
      block: 'South',
      phase: 'Phase II',
      polygon: [
        [NS_WEST - 60, Z_SOUTH_RD_S],
        [NS_WEST - 5, Z_SOUTH_RD_S],
        [NS_WEST, Z_SOUTH_RD_S + 5],
        [NS_WEST, Z_SOUTH_RD_S + 30.25],
        [NS_WEST - 60, Z_SOUTH_RD_S + 33.5],
      ],
      surveyAreaSqFt: 1900,
      frontageFt: 60,
      depthFt: 33.5,
      roadSide: 'north',
      facing: 'North-East',
      isCorner: true,
      description: 'Wide 60 ft corner Plot 38 flanking the main south entrance avenue.',
    }),
  );

  const swSpecs: Array<{ id: string; width: number; dE: number; dW: number; area: number; wBot?: number }> = [
    { id: '39', width: 20, dE: 33.5, dW: 34.5, area: 680 },
    { id: '40', width: 20, dE: 34.5, dW: 35.5, area: 700 },
    { id: '41', width: 15, dE: 35.5, dW: 36.5, area: 540 },
    { id: '42', width: 15, dE: 36.5, dW: 37.25, area: 553.31 },
    { id: '43', width: 15, dE: 37.25, dW: 38.0, area: 564.38 },
    { id: '44', width: 15, dE: 38.0, dW: 38.75, area: 575.63 },
    { id: '45', width: 15, dE: 38.75, dW: 39.5, area: 586.88 },
    { id: '46', width: 15, dE: 39.5, dW: 40.25, area: 598.13 },
    { id: '47', width: 15, dE: 40.25, dW: 41.25, area: 611.25 },
    { id: '48', width: 15, dE: 41.25, dW: 42.0, area: 624.38 },
    { id: '49', width: 15.75, dE: 42.0, dW: 43.0, area: 610.94, wBot: 13 },
  ];
  let swX = NS_WEST - 60;
  for (const s of swSpecs) {
    const xE = swX;
    const xW = swX - s.width;
    const xWBot = s.wBot ? xE - s.wBot : xW;
    out.push(
      makePlot({
        id: s.id,
        block: 'South',
        phase: 'Phase II',
        polygon: [
          [xW, Z_SOUTH_RD_S],
          [xE, Z_SOUTH_RD_S],
          [xE, Z_SOUTH_RD_S + s.dE],
          [xWBot, Z_SOUTH_RD_S + s.dW],
        ],
        surveyAreaSqFt: s.area,
        frontageFt: s.width,
        depthFt: round2((s.dE + s.dW) / 2),
        roadSide: 'north',
        facing: 'North',
      }),
    );
    swX = xW;
  }

  // =========================================================================
  // 8. SOUTH-EAST STRIP: Plots 37..31 (South of 33 ft South Road, East of Main)
  // =========================================================================
  out.push(
    makePlot({
      id: '37',
      block: 'South',
      phase: 'Phase II',
      polygon: [
        [NS_EAST + 5, Z_SOUTH_RD_S],
        [NS_EAST + 50, Z_SOUTH_RD_S],
        [NS_EAST + 50, Z_SOUTH_RD_S + 26],
        [NS_EAST, Z_SOUTH_RD_S + 28.75],
        [NS_EAST, Z_SOUTH_RD_S + 5],
      ],
      surveyAreaSqFt: 1356.25,
      frontageFt: 50,
      depthFt: 28.75,
      roadSide: 'north',
      facing: 'North-West',
      isCorner: true,
      description: 'Entrance corner Plot 37 fronting both the 33 ft Main Avenue and South Cross Road.',
    }),
  );

  const seSpecs: Array<{ id: string; width: number; dW: number; dE: number; area: number; wBot?: number }> = [
    { id: '36', width: 20, dW: 26.0, dE: 25.0, area: 510 },
    { id: '35', width: 20, dW: 25.0, dE: 23.75, area: 487.5 },
    { id: '34', width: 20, dW: 23.75, dE: 22.75, area: 465 },
    { id: '33', width: 20, dW: 22.75, dE: 21.75, area: 445 },
    { id: '32', width: 20, dW: 21.75, dE: 20.75, area: 425 },
    { id: '31', width: 25.25, dW: 20.75, dE: 19.25, area: 500, wBot: 24.75 },
  ];
  let seX = NS_EAST + 50;
  for (const s of seSpecs) {
    const xW = seX;
    const xE = seX + s.width;
    const xEBot = s.wBot ? xW + s.wBot : xE;
    out.push(
      makePlot({
        id: s.id,
        block: 'South',
        phase: 'Phase II',
        polygon: [
          [xW, Z_SOUTH_RD_S],
          [xE, Z_SOUTH_RD_S],
          [xEBot, Z_SOUTH_RD_S + s.dE],
          [xW, Z_SOUTH_RD_S + s.dW],
        ],
        surveyAreaSqFt: s.area,
        frontageFt: s.width,
        depthFt: round2((s.dW + s.dE) / 2),
        roadSide: 'north',
        facing: 'North',
      }),
    );
    seX = xE;
  }

  // Sort numerically (1, 2, ... 96, then A, B)
  return out.sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
}

export const SABARI_PLOTS: Plot[] = buildSabariGardenPlots();

export const SABARI_PLOTS_BY_ID: Readonly<Record<string, Plot>> = Object.fromEntries(
  SABARI_PLOTS.map((p) => [p.id, p]),
);

export const SABARI_POLYGONS_BY_ID: Readonly<Record<string, ReadonlyArray<readonly [number, number]>>> =
  Object.fromEntries(
    SABARI_PLOTS.filter((p) => p.polygonFt && p.polygonFt.length >= 3).map((p) => [p.id, p.polygonFt!]),
  );

export const SABARI_SURVEY_AREAS_BY_ID: Readonly<Record<string, number>> = Object.fromEntries(
  SABARI_PLOTS.filter((p) => typeof p.surveyAreaSqFt === 'number').map((p) => [p.id, p.surveyAreaSqFt!]),
);

export const LEGACY_STARTER_PLOT_IDS = new Set([
  'A-01', 'A-02', 'A-03', 'A-04', 'A-05', 'A-06',
  'B-01', 'B-02', 'B-03', 'B-04', 'B-05', 'B-06',
  'C-01', 'C-02', 'C-03', 'C-04', 'C-05', 'C-06',
  'D-01', 'D-02', 'D-03', 'D-04', 'D-05', 'D-06',
]);

export const LEGACY_STARTER_ROAD_IDS = new Set([
  'north-blvd', 'south-blvd', 'west-blvd', 'east-blvd', 'grand-ave',
]);
