import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COFFEE_MUG_GLB_URL,
  HAND_SOCKET_TRANSFORMS,
  PHONE_GLB_URL,
  resolveClipPropSpec,
} from './rigLabProps';

test('HAND_SOCKET_TRANSFORMS exposes normalized quaternions and standalone Blender prop URLs', () => {
  assert.equal(PHONE_GLB_URL, '/models/props/cozy-phone.glb');
  assert.equal(COFFEE_MUG_GLB_URL, '/models/props/cozy-coffee-mug.glb');

  for (const kind of ['phone', 'coffee'] as const) {
    const q = HAND_SOCKET_TRANSFORMS[kind].quaternion;
    const mag = Math.hypot(q[0], q[1], q[2], q[3]);
    assert.ok(Math.abs(mag - 1) < 0.002);
  }
});

test('resolveClipPropSpec maps Sit_Type to real desk chair and Sit_Idle/Sit_Talk to pop-up stool', () => {
  const sitType = resolveClipPropSpec('Sit_Type');
  assert.equal(sitType.usesDeskChair, true);
  assert.equal(sitType.floorProp, 'none');
  assert.equal(sitType.handProp, 'none');
  assert.equal(sitType.groundOffsetY, -0.135);

  for (const clip of ['Sit_Idle', 'Sit_Talk']) {
    const spec = resolveClipPropSpec(clip);
    assert.equal(spec.usesDeskChair, false);
    assert.equal(spec.floorProp, 'stool');
    assert.equal(spec.handProp, 'none');
    assert.equal(spec.handMorph, null);
    assert.equal(spec.groundOffsetY, -0.165);
  }
});

test('resolveClipPropSpec maps Sleep_LieDown to futon mattress with calibrated grounding', () => {
  const spec = resolveClipPropSpec('Sleep_LieDown');
  assert.equal(spec.floorProp, 'futon');
  assert.equal(spec.handProp, 'none');
  assert.equal(spec.usesDeskChair, false);
  assert.equal(spec.groundOffsetY, -0.37);
});

test('resolveClipPropSpec maps Look_Phone and Sip_Coffee to Hand.L socket props and matching hand morphs', () => {
  const phone = resolveClipPropSpec('Look_Phone');
  assert.equal(phone.handProp, 'phone');
  assert.equal(phone.handMorph, 'Hand_Phone');
  assert.equal(phone.floorProp, 'none');
  assert.equal(phone.groundOffsetY, 0);

  const coffee = resolveClipPropSpec('Sip_Coffee');
  assert.equal(coffee.handProp, 'coffee');
  assert.equal(coffee.handMorph, 'Hand_Grip');
  assert.equal(coffee.floorProp, 'none');
  assert.equal(coffee.groundOffsetY, 0);
});

test('resolveClipPropSpec returns clean defaults for standard standing clips', () => {
  const wave = resolveClipPropSpec('Wave');
  assert.equal(wave.floorProp, 'none');
  assert.equal(wave.handProp, 'none');
  assert.equal(wave.usesDeskChair, false);
  assert.equal(wave.groundOffsetY, 0);
});
