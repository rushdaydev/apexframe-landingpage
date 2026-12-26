import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCardTilt,
  computeMagneticOffset,
  getHeroTotalDuration,
  MOTION_PROFILES,
  resolveLitProcessNodes,
  resolveMotionProfile,
} from './motion';

test('resolveMotionProfile returns reduced profile when prefers-reduced-motion is true regardless of viewport', () => {
  const desktopReduced = resolveMotionProfile({
    viewportWidth: 1440,
    prefersReducedMotion: true,
  });
  const mobileReduced = resolveMotionProfile({
    viewportWidth: 375,
    prefersReducedMotion: true,
  });

  assert.equal(desktopReduced.tier, 'reduced');
  assert.equal(desktopReduced.enabled, false);
  assert.equal(desktopReduced.drawProcessLine, false);
  assert.equal(desktopReduced.enableMagnetic, false);
  assert.equal(desktopReduced.enableCardTilt, false);
  assert.equal(desktopReduced.enableFlipTabs, false);
  assert.equal(desktopReduced.scrollToDuration, 0);
  assert.deepEqual(desktopReduced, mobileReduced);
});

test('resolveMotionProfile returns lighter fast profile on mobile viewports (<768px)', () => {
  const mobile = resolveMotionProfile({
    viewportWidth: 390,
    prefersReducedMotion: false,
  });
  const desktop = resolveMotionProfile({
    viewportWidth: 1440,
    prefersReducedMotion: false,
  });

  assert.equal(mobile.tier, 'mobile');
  assert.equal(mobile.enabled, true);
  assert.equal(mobile.drawProcessLine, false);
  assert.equal(mobile.enableMagnetic, false);
  assert.equal(mobile.enableCardTilt, false);
  assert.equal(desktop.enableMagnetic, true);
  assert.equal(desktop.enableCardTilt, true);
  assert.equal(desktop.enableScrubbedDepth, true);
  assert.ok(mobile.heroItemDuration < desktop.heroItemDuration);
  assert.ok(mobile.cardY < desktop.cardY);
  assert.ok(mobile.cardStagger < desktop.cardStagger);
});

test('desktop profile enables process line draw and keeps hero choreography crisp and bounded', () => {
  const desktop = MOTION_PROFILES.desktop;
  assert.equal(desktop.drawProcessLine, true);
  assert.ok(desktop.tabDuration <= 0.3);

  const heroTotal = getHeroTotalDuration(desktop, 5);
  assert.ok(heroTotal > 0.5 && heroTotal <= 1.3);
  assert.equal(getHeroTotalDuration(MOTION_PROFILES.reduced, 5), 0);
});

test('computeMagneticOffset returns zero at center and clamps cleanly at bounds', () => {
  const rect = { left: 100, top: 200, width: 200, height: 50 };
  assert.deepEqual(computeMagneticOffset(200, 225, rect, 7), { x: 0, y: 0 });
  assert.deepEqual(computeMagneticOffset(300, 250, rect, 7), { x: 7, y: 7 });
  assert.deepEqual(computeMagneticOffset(0, 0, rect, 7), { x: -7, y: -7 });
});

test('computeCardTilt computes subtle clamped 3D perspective angles', () => {
  const rect = { left: 0, top: 0, width: 300, height: 400 };
  assert.deepEqual(computeCardTilt(150, 200, rect, 4), {
    rotateX: 0,
    rotateY: 0,
  });
  const topRight = computeCardTilt(300, 0, rect, 4);
  assert.equal(topRight.rotateX, 4);
  assert.equal(topRight.rotateY, 4);
  const bottomLeft = computeCardTilt(0, 400, rect, 4);
  assert.equal(bottomLeft.rotateX, -4);
  assert.equal(bottomLeft.rotateY, -4);
});

test('resolveLitProcessNodes lights up steps 01, 02, and 03 progressively along scrub range', () => {
  assert.deepEqual(resolveLitProcessNodes(0), [false, false, false]);
  assert.deepEqual(resolveLitProcessNodes(0.1), [true, false, false]);
  assert.deepEqual(resolveLitProcessNodes(0.5), [true, true, false]);
  assert.deepEqual(resolveLitProcessNodes(0.95), [true, true, true]);
});
