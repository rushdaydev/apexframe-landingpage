import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveClayEntranceSpec } from './cozyModalMotion';

test('resolveClayEntranceSpec uses squishy elastic squash-and-stretch for modals', () => {
  const spec = resolveClayEntranceSpec('modal', false);
  assert.equal(spec.reducedMotion, false);
  assert.equal(spec.ease, 'elastic.out(1, 0.56)');
  assert.ok(spec.from.scaleX < 1 && spec.from.scaleY > 1);
  assert.ok(spec.from.rotation < 0);
  assert.ok(spec.stagger > 0);
});

test('resolveClayEntranceSpec adapts horizontal and vertical squash for desktop vs mobile drawer', () => {
  const desktop = resolveClayEntranceSpec('drawer-desktop', false);
  const mobile = resolveClayEntranceSpec('drawer-mobile', false);

  assert.ok(desktop.from.x > 0 && desktop.from.y === 0);
  assert.ok(desktop.from.scaleX > 1 && desktop.from.scaleY < 1);
  assert.ok(mobile.from.y > 0 && mobile.from.x === 0);
  assert.ok(mobile.from.scaleX < 1 && mobile.from.scaleY > 1);
});

test('resolveClayEntranceSpec disables bounce, rotation, and stagger under reduced motion', () => {
  const spec = resolveClayEntranceSpec('modal', true);
  assert.equal(spec.reducedMotion, true);
  assert.equal(spec.from.scaleX, 1);
  assert.equal(spec.from.scaleY, 1);
  assert.equal(spec.from.rotation, 0);
  assert.equal(spec.stagger, 0);
});
