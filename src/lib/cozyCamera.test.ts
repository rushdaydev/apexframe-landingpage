import assert from 'node:assert/strict';
import test from 'node:test';
import { getResponsivePreset } from './cozyScene';

test('getResponsivePreset pulls back overview camera on narrow portrait viewports so signpost stays in frame', () => {
  const desktop = getResponsivePreset('overview', 1440 / 900);
  const mobile = getResponsivePreset('overview', 375 / 812);

  const dist = (p: [number, number, number], t: [number, number, number]) =>
    Math.hypot(p[0] - t[0], p[1] - t[1], p[2] - t[2]);

  const desktopDist = dist(desktop.pos, desktop.target);
  const mobileDist = dist(mobile.pos, mobile.target);

  assert.ok(mobileDist > desktopDist * 1.9);
  assert.ok(mobileDist < 25.5);
  assert.ok(mobile.target[0] < desktop.target[0]);
});

test('getResponsivePreset lowers look target on portrait viewports for Rig Lab characters so they stay above the mobile drawer', () => {
  const desktopRaka = getResponsivePreset('raka', 1440 / 900);
  const mobileRaka = getResponsivePreset('raka', 375 / 812);
  const desktopLila = getResponsivePreset('lila', 1440 / 900);
  const mobileLila = getResponsivePreset('lila', 375 / 812);

  assert.ok(mobileRaka.target[1] < desktopRaka.target[1] - 0.5);
  assert.ok(mobileLila.target[1] < desktopLila.target[1] - 0.5);
});
