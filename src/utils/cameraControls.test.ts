import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PAN_BOUNDS,
  clampPanTarget,
  computeMasterplanPanBounds,
  getCanvasCursor,
  isClickWithinThreshold,
} from './cameraControls';

test('computeMasterplanPanBounds covers default site bounds when lists are empty', () => {
  const bounds = computeMasterplanPanBounds([], []);
  assert.ok(bounds.minX <= DEFAULT_PAN_BOUNDS.minX);
  assert.ok(bounds.maxX >= DEFAULT_PAN_BOUNDS.maxX);
  assert.ok(bounds.minZ <= DEFAULT_PAN_BOUNDS.minZ);
  assert.ok(bounds.maxZ >= DEFAULT_PAN_BOUNDS.maxZ);
});

test('computeMasterplanPanBounds expands when plots or roads lie outside default bounds', () => {
  const bounds = computeMasterplanPanBounds(
    [{ centerXFt: 600, centerZFt: -500, sizeXFt: 40, sizeZFt: 40 }],
    [{ centerXFt: -600, centerZFt: 500, lengthFt: 100, widthFt: 33, orientation: 'east-west' }],
    20,
  );
  assert.ok(bounds.maxX > 180);
  assert.ok(bounds.minZ < -150);
  assert.ok(bounds.minX < -180);
  assert.ok(bounds.maxZ > 150);
});

test('clampPanTarget leaves in-bounds target unchanged', () => {
  const res = clampPanTarget(22, 0, -4, DEFAULT_PAN_BOUNDS);
  assert.equal(res.clamped, false);
  assert.equal(res.x, 22);
  assert.equal(res.y, 0);
  assert.equal(res.z, -4);
  assert.equal(res.dx, 0);
  assert.equal(res.dy, 0);
  assert.equal(res.dz, 0);
});

test('clampPanTarget clamps out-of-bounds target and returns exact shift delta', () => {
  const res = clampPanTarget(200, -5, -180, DEFAULT_PAN_BOUNDS);
  assert.equal(res.clamped, true);
  assert.equal(res.x, DEFAULT_PAN_BOUNDS.maxX);
  assert.equal(res.y, DEFAULT_PAN_BOUNDS.minY);
  assert.equal(res.z, DEFAULT_PAN_BOUNDS.minZ);
  assert.equal(res.dx, DEFAULT_PAN_BOUNDS.maxX - 200);
  assert.equal(res.dy, 5);
  assert.equal(res.dz, DEFAULT_PAN_BOUNDS.minZ - -180);
});

test('isClickWithinThreshold distinguishes clicks from drags', () => {
  assert.equal(isClickWithinThreshold(100, 100, 103, 104), true);
  assert.equal(isClickWithinThreshold(100, 100, 107, 100), false);
  assert.equal(isClickWithinThreshold(100, 100, 140, 120), false);
});

test('getCanvasCursor prioritizes grabbing while dragging, pointer on hover, grab otherwise', () => {
  assert.equal(getCanvasCursor({ dragMode: 'pan', isDragging: true, isHoveringPlot: true }), 'grabbing');
  assert.equal(getCanvasCursor({ dragMode: 'orbit', isDragging: true, isHoveringPlot: false }), 'grabbing');
  assert.equal(getCanvasCursor({ dragMode: 'pan', isDragging: false, isHoveringPlot: true }), 'pointer');
  assert.equal(getCanvasCursor({ dragMode: 'pan', isDragging: false, isHoveringPlot: false }), 'grab');
  assert.equal(getCanvasCursor({ dragMode: 'orbit', isDragging: false, isHoveringPlot: false }), 'grab');
});
