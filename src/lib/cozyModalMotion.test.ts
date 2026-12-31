import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveClayMotionSpec } from './cozyModalMotion';

test('resolveClayMotionSpec uses symmetric back.out(2) open and back.in(2) close from scale 0 for modals', () => {
  const spec = resolveClayMotionSpec('modal', false);
  assert.equal(spec.reducedMotion, false);
  assert.equal(spec.transformOrigin, '50% 50%');
  assert.equal(spec.open.fromScale, 0);
  assert.equal(spec.open.toScale, 1);
  assert.equal(spec.open.duration, 0.5);
  assert.equal(spec.open.ease, 'back.out(2)');
  assert.equal(spec.close.toScale, 0);
  assert.equal(spec.close.duration, 0.5);
  assert.equal(spec.close.ease, 'back.in(2)');
  assert.ok(spec.close.overlayDuration < spec.close.duration);
});

test('resolveClayMotionSpec anchors drawer transforms to right edge on desktop and bottom edge on mobile', () => {
  const desktop = resolveClayMotionSpec('drawer-desktop', false);
  const mobile = resolveClayMotionSpec('drawer-mobile', false);

  assert.equal(desktop.transformOrigin, '100% 50%');
  assert.equal(mobile.transformOrigin, '50% 100%');
  assert.equal(desktop.open.fromScale, 0);
  assert.equal(desktop.close.toScale, 0);
});

test('resolveClayMotionSpec disables scaling overshoot under reduced motion', () => {
  const spec = resolveClayMotionSpec('modal', true);
  assert.equal(spec.reducedMotion, true);
  assert.equal(spec.open.fromScale, 1);
  assert.equal(spec.close.toScale, 1);
  assert.equal(spec.open.ease, 'power1.out');
  assert.equal(spec.close.ease, 'power1.in');
});
