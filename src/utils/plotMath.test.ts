import test from 'node:test';
import assert from 'node:assert/strict';
import { CENTRAL_PARK_ZONE, DEFAULT_ROADS, PLOTS, ROAD_ZONES } from '../data/plots';
import {
  filterAndSortPlots,
  formatArea,
  formatCents,
  formatCompactINR,
  formatCurrency,
  formatDimensions,
  formatLength,
  formatRate,
  getMasterplanSummary,
  getPlotAreaSqFt,
  getPlotBoundsFt,
  getPlotBuildableRectFt,
  getPlotPricing,
  getRoadAreaSqFt,
  getRoadSummary,
  validateInquiryForm,
  zonesOverlap,
} from './plotMath';

test('all 96 residential plots + 2 commercial shops have unique IDs and positive dimensions', () => {
  assert.equal(PLOTS.length, 98);
  const ids = new Set(PLOTS.map((p) => p.id));
  assert.equal(ids.size, 98);
  for (let i = 1; i <= 96; i++) {
    assert.ok(ids.has(String(i)), `Missing residential Plot ${i}`);
  }
  assert.ok(ids.has('A') && ids.has('B'), 'Missing commercial Shop A or B');
  for (const plot of PLOTS) {
    assert.ok(plot.sizeXFt >= 10 && plot.sizeZFt >= 10, `${plot.id} has valid Firestore bounds`);
    assert.ok(plot.frontageFt >= 10 && plot.depthFt >= 10, `${plot.id} has valid frontage/depth`);
    assert.ok(getPlotAreaSqFt(plot) > 300, `${plot.id} has positive surveyed area`);
  }
});

test('no two plots overlap in Sabari Garden masterplan coordinates', () => {
  for (let i = 0; i < PLOTS.length; i++) {
    const a = getPlotBoundsFt(PLOTS[i]);
    for (let j = i + 1; j < PLOTS.length; j++) {
      const b = getPlotBoundsFt(PLOTS[j]);
      // Plots 96/1/2 and 18/6 share diagonal triangular zones — check axis-aligned overlap only for non-diagonal pairs
      const isIrregularAdjacentPair =
        (a.name === '96' && b.name === '1') ||
        (a.name === '1' && b.name === '96') ||
        (a.name === '1' && b.name === '2') ||
        (a.name === '2' && b.name === '1') ||
        (a.name === '18' && b.name === '6') ||
        (a.name === '6' && b.name === '18');
      if (isIrregularAdjacentPair) continue;
      assert.equal(zonesOverlap(a, b, 0.05), false, `Plots ${a.name} and ${b.name} overlap!`);
    }
  }
});

test('no plot overlaps the four 33 ft tar road corridors', () => {
  for (const plot of PLOTS) {
    const bounds = getPlotBoundsFt(plot);
    for (const road of ROAD_ZONES) {
      assert.equal(
        zonesOverlap(bounds, road, 0.05),
        false,
        `Plot ${plot.id} overlaps road ${road.name}`,
      );
    }
  }
  assert.ok(CENTRAL_PARK_ZONE.name.includes('1257.29'));
});

test('buildable setback envelope stays strictly inside plot area', () => {
  for (const plot of PLOTS) {
    const area = getPlotAreaSqFt(plot);
    const buildable = getPlotBuildableRectFt(plot);
    assert.ok(buildable.widthFt > 0 && buildable.depthFt > 0, `${plot.id} buildable > 0`);
    assert.ok(buildable.areaSqFt < area, `${plot.id} buildable area smaller than total`);
  }
});

test('unit conversion, official DTCP table areas, cents, and 33 ft road summary are accurate', () => {
  const plot1 = PLOTS.find((p) => p.id === '1')!;
  assert.equal(getPlotAreaSqFt(plot1), 2240.69);
  assert.equal(formatCents(getPlotAreaSqFt(plot1)), '5.14 cents');

  const plot8 = PLOTS.find((p) => p.id === '8')!;
  assert.equal(getPlotAreaSqFt(plot8), 1500);
  assert.equal(formatCents(getPlotAreaSqFt(plot8)), '3.44 cents');

  const pricing = getPlotPricing(plot8);
  assert.equal(pricing.basePrice, 1500 * plot8.pricePerSqFt);
  assert.ok(formatCurrency(pricing.totalPrice).includes('₹'));
  assert.ok(formatRate(plot8.pricePerSqFt, 'ft').includes('₹'));
  assert.equal(formatLength(33, 'ft'), '33 ft');
  assert.equal(formatLength(33, 'm'), '10.1 m');
  assert.equal(formatDimensions(30, 50, 'ft'), '30 × 50 ft');
  assert.equal(formatArea(1500, 'ft'), '1,500 sq.ft');
  assert.equal(formatArea(1500, 'm'), '139 sq.m');
  assert.equal(formatCompactINR(4700000), '₹47.00 L');
  assert.equal(formatCompactINR(12500000), '₹1.25 Cr');

  const roadSummary = getRoadSummary(DEFAULT_ROADS);
  assert.equal(roadSummary.count, 4);
  assert.equal(roadSummary.minWidthFt, 33);
  assert.equal(roadSummary.maxWidthFt, 33);
  assert.ok(getRoadAreaSqFt(DEFAULT_ROADS[0]) > 10000);
});

test('summary, filtering, numeric sorting, and form validation behave correctly', () => {
  const summary = getMasterplanSummary(PLOTS);
  assert.equal(summary.totalPlots, 98);
  assert.equal(
    summary.availableCount + summary.reservedCount + summary.soldCount,
    98,
  );

  const sortedById = filterAndSortPlots(PLOTS, {
    status: 'all',
    block: 'all',
    query: '',
    sortBy: 'id',
    sortDir: 'asc',
  });
  assert.equal(sortedById[0].id, '1');
  assert.equal(sortedById[1].id, '2');
  assert.equal(sortedById[9].id, '10');

  const emptyErrors = validateInquiryForm({
    fullName: '',
    email: 'bad',
    phone: '12',
    plotId: '',
    preferredDate: '',
  });
  assert.equal(Object.keys(emptyErrors).length, 5);

  const validErrors = validateInquiryForm({
    fullName: 'Sabari Buyer',
    email: 'buyer@example.com',
    phone: '+91 98422 00000',
    plotId: '8',
    preferredDate: '2027-01-15',
  });
  assert.equal(Object.keys(validErrors).length, 0);
});
