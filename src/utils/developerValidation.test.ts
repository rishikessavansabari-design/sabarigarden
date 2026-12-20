import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CENTRAL_PARK_ZONE, DEFAULT_ROADS, ESTATE_META, PLOTS, ROAD_ZONES } from '../data/plots';
import type { Plot, RoadSegment } from '../types/plot';
import {
  OWNER_EMAIL,
  findPlotOverlaps,
  findRoadOverlaps,
  isAuthorizedOwnerEmail,
  isValidE164Phone,
  normalizeE164Phone,
  parseImportedPlanJson,
  validateCustomPlot,
  validateEstateConfig,
  validateRoadSegment,
} from './developerValidation';
import { getMasterplanSummary } from './plotMath';

const SAMPLE_NEW_PLOT: Plot = {
  id: '97',
  block: 'East',
  phase: 'Phase II',
  centerXFt: 320,
  centerZFt: 110,
  sizeXFt: 30,
  sizeZFt: 50,
  frontageFt: 30,
  depthFt: 50,
  roadSide: 'west',
  roadWidthFt: 33,
  facing: 'West',
  isCorner: false,
  isParkFacing: false,
  status: 'available',
  pricePerSqFt: 1950,
  premiumPct: 0,
  maxFar: 1.3,
  maxStories: 3,
  setbacksFt: { front: 6, rear: 4, left: 2.5, right: 2.5 },
  elevationFt: 320,
  soilType: 'Red Gravel Loam',
  description: 'Custom added expansion plot.',
};

describe('developerValidation', () => {
  it('authorizes only the verified owner Gmail address', () => {
    assert.equal(isAuthorizedOwnerEmail(OWNER_EMAIL, true), true);
    assert.equal(isAuthorizedOwnerEmail('RishikessavanSabari@gmail.com', true), true);
    assert.equal(isAuthorizedOwnerEmail(OWNER_EMAIL, false), false);
    assert.equal(isAuthorizedOwnerEmail(OWNER_EMAIL, undefined), false);
    assert.equal(isAuthorizedOwnerEmail('someoneelse@gmail.com', true), false);
    assert.equal(isAuthorizedOwnerEmail(null, true), false);
  });

  it('normalizes and validates E.164 phone numbers', () => {
    assert.equal(normalizeE164Phone(' +1 (503) 555-0194 '), '+15035550194');
    assert.equal(normalizeE164Phone('919876543210'), '+919876543210');
    assert.equal(isValidE164Phone('+1 (503) 555-0194'), true);
    assert.equal(isValidE164Phone('+919876543210'), true);
    assert.equal(isValidE164Phone('555-12'), false);
    assert.equal(isValidE164Phone('+0123456789'), false);
    assert.equal(isValidE164Phone(''), false);
  });

  it('validates Sabari Garden estate config and rejects out-of-range values', () => {
    assert.deepEqual(validateEstateConfig(ESTATE_META), {});
    const bad = validateEstateConfig({
      ...ESTATE_META,
      brand: 'A',
      avenueWidthFt: 5,
      contactEmail: 'not-an-email',
      defaultUnit: 'yd' as 'ft',
    });
    assert.ok(bad.brand);
    assert.ok(bad.avenueWidthFt);
    assert.ok(bad.contactEmail);
    assert.ok(bad.defaultUnit);
  });

  it('accepts all 98 Sabari Garden plots against Firestore validation rules', () => {
    const existingIds = PLOTS.map((p) => p.id);
    for (const p of PLOTS) {
      assert.deepEqual(validateCustomPlot(p, existingIds, true), {}, `Plot ${p.id} failed validation`);
    }
    assert.deepEqual(validateCustomPlot(SAMPLE_NEW_PLOT, existingIds, false), {});

    const duplicateErrs = validateCustomPlot({ ...SAMPLE_NEW_PLOT, id: '1' }, existingIds, false);
    assert.ok(duplicateErrs.id);

    const badErrs = validateCustomPlot(
      { ...SAMPLE_NEW_PLOT, id: 'bad id!', sizeXFt: 5, pricePerSqFt: -10, setbacksFt: { front: 120, rear: 0, left: 0, right: 0 } },
      existingIds,
      false,
    );
    assert.ok(badErrs.id);
    assert.ok(badErrs.sizeXFt);
    assert.ok(badErrs.pricePerSqFt);
    assert.ok(badErrs.setbacksFt);
  });

  it('detects overlaps with OSR park, 33 ft roads, and neighboring plots', () => {
    const restricted = [CENTRAL_PARK_ZONE, ...ROAD_ZONES];
    assert.deepEqual(findPlotOverlaps(SAMPLE_NEW_PLOT, PLOTS, restricted), []);

    const parkOverlap = findPlotOverlaps(
      { ...SAMPLE_NEW_PLOT, centerXFt: 60, centerZFt: -165 },
      PLOTS,
      restricted,
    );
    assert.ok(parkOverlap.some((w) => w.includes('OSR Park')));

    const plotOverlap = findPlotOverlaps(
      { ...SAMPLE_NEW_PLOT, centerXFt: PLOTS[0].centerXFt, centerZFt: PLOTS[0].centerZFt },
      PLOTS,
      restricted,
    );
    assert.ok(plotOverlap.some((w) => w.includes(PLOTS[0].id)));
  });

  it('parses valid imported plan JSON and rejects malformed payloads', () => {
    const validRaw = JSON.stringify({ estate: ESTATE_META, plots: [SAMPLE_NEW_PLOT] });
    const parsed = parseImportedPlanJson(validRaw);
    assert.equal(parsed.error, undefined);
    assert.equal(parsed.estate?.brand, ESTATE_META.brand);
    assert.equal(parsed.plots?.length, 1);

    assert.ok(parseImportedPlanJson('not json').error);
    assert.ok(parseImportedPlanJson('{}').error);
    assert.ok(parseImportedPlanJson(JSON.stringify({ plots: [{ id: '1' }, { id: '1' }] })).error);
  });

  it('returns zeroed masterplan summary for empty plot list', () => {
    const summary = getMasterplanSummary([]);
    assert.equal(summary.totalPlots, 0);
    assert.equal(summary.minAreaSqFt, 0);
    assert.equal(summary.maxAreaSqFt, 0);
    assert.equal(summary.startingPrice, 0);
  });

  it('validates all four 33 ft Sabari Garden roads with zero plot overlap', () => {
    const existingRoadIds = DEFAULT_ROADS.map((r) => r.id);
    for (const r of DEFAULT_ROADS) {
      assert.deepEqual(validateRoadSegment(r, existingRoadIds, true), {});
      assert.deepEqual(findRoadOverlaps(r, PLOTS, []), [], `Road ${r.name} overlaps a plot`);
    }

    const newRoad: RoadSegment = {
      id: 'east-ext-lane',
      name: 'East Extension Lane',
      centerXFt: 355,
      centerZFt: 110,
      lengthFt: 120,
      widthFt: 33,
      orientation: 'north-south',
    };
    assert.deepEqual(validateRoadSegment(newRoad, existingRoadIds, false), {});

    const badRoad = validateRoadSegment(
      { ...newRoad, id: 'main-ns-road', widthFt: 250, lengthFt: 4 },
      existingRoadIds,
      false,
    );
    assert.ok(badRoad.id);
    assert.ok(badRoad.widthFt);
    assert.ok(badRoad.lengthFt);
  });
});
