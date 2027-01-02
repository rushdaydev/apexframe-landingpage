import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DECORATIVE_PROP_IDS,
  HOVER_MOTION_PROFILES,
  isClickableHotspot,
  resolveHoverCursor,
  shouldShowHoverTooltip,
  STAGE_HOTSPOT_IDS,
} from './cozyHoverMotion';

test('wooden signs pop with Sooah-style scale & CCW tilt and hide redundant tooltips', () => {
  for (const id of ['Sign_Packs', 'Sign_Cast', 'Sign_Free', 'Sign_Studio'] as const) {
    const profile = HOVER_MOTION_PROFILES[id];
    assert.equal(profile.clickable, true);
    assert.equal(profile.showTooltip, false);
    assert.ok(profile.scale >= 1.2);
    assert.ok(profile.inEase.startsWith('back.out('));
    assert.equal(resolveHoverCursor(id), 'pointer');
    assert.equal(shouldShowHoverTooltip(id, false), false);
  }
});

test('decorative toy-box props animate playfully without click cursor or tooltip clutter', () => {
  assert.equal(DECORATIVE_PROP_IDS.length, 7);
  for (const id of DECORATIVE_PROP_IDS) {
    const profile = HOVER_MOTION_PROFILES[id];
    assert.equal(profile.clickable, false);
    assert.equal(profile.showTooltip, false);
    assert.ok(profile.scale > 1.05);
    assert.equal(isClickableHotspot(id), false);
    assert.equal(resolveHoverCursor(id), 'grab');
    assert.equal(shouldShowHoverTooltip(id, false), false);
  }
});

test('tiny props (CoffeeMug, Headphones, BobaCup) get exaggerated Sooah hover pops', () => {
  assert.ok(HOVER_MOTION_PROFILES.Prop_CoffeeMug.scale >= 1.5);
  assert.ok(HOVER_MOTION_PROFILES.Prop_Headphones.scale >= 1.4);
  assert.ok(HOVER_MOTION_PROFILES.Prop_BobaCup.scale >= 1.55);
  assert.ok(HOVER_MOTION_PROFILES.Prop_PetCorner.liftY >= 0.06);
});

test('character and pet tooltips appear in overview but stay suppressed during active Rig Lab', () => {
  assert.equal(shouldShowHoverTooltip('Character_Raka', false), true);
  assert.equal(shouldShowHoverTooltip('Character_Lila', false), true);
  assert.equal(shouldShowHoverTooltip('Pet_Milo', false), true);
  assert.equal(shouldShowHoverTooltip('Pet_Cuking', false), true);
  assert.equal(shouldShowHoverTooltip('Character_Raka', true), false);
  assert.equal(shouldShowHoverTooltip('Character_Lila', true), false);
  assert.equal(shouldShowHoverTooltip('Pet_Milo', true), false);
  assert.equal(shouldShowHoverTooltip('Pet_Cuking', true), false);
  assert.equal(shouldShowHoverTooltip('Prop_PetCorner', true), true);
  assert.equal(STAGE_HOTSPOT_IDS.length, 7);
});
