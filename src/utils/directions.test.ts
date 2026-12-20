import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildGoogleMapsDirectionsUrl,
  formatCoordsParam,
  PLOT_COORDS,
  PLOT_LOCATION_LABEL,
  PLOT_MAPS_SHARE_URL,
} from './directions.ts';

test('uses exact owner-provided Sabari Garden coordinates for pin and label', () => {
  assert.equal(PLOT_COORDS.lat, 10.548385501838483);
  assert.equal(PLOT_COORDS.lng, 77.0192701394142);
  assert.equal(
    PLOT_MAPS_SHARE_URL,
    'https://maps.app.goo.gl/nCnH482LhRu36rMy6',
  );
  assert.equal(PLOT_LOCATION_LABEL, 'Sabari Garden, Manjanaickanur (10.548386, 77.019270)');
});

test('builds directions URL from visitor current location when origin is omitted', () => {
  const url = buildGoogleMapsDirectionsUrl();
  const parsed = new URL(url);
  assert.equal(parsed.origin, 'https://www.google.com');
  assert.equal(parsed.pathname, '/maps/dir/');
  assert.equal(parsed.searchParams.get('api'), '1');
  assert.equal(parsed.searchParams.get('destination'), '10.548385501838483,77.0192701394142');
  assert.equal(parsed.searchParams.get('travelmode'), 'driving');
  assert.equal(parsed.searchParams.get('origin'), null);
});

test('includes encoded origin and selected travel mode when provided', () => {
  const url = buildGoogleMapsDirectionsUrl({
    origin: 'Gandhipuram, Coimbatore',
    travelMode: 'transit',
  });
  const parsed = new URL(url);
  assert.equal(parsed.searchParams.get('origin'), 'Gandhipuram, Coimbatore');
  assert.equal(parsed.searchParams.get('travelmode'), 'transit');
});

test('formats numeric GPS coordinates for origin parameter', () => {
  assert.equal(formatCoordsParam(10.5483855, 77.0192701), '10.548386,77.019270');
});
