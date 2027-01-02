import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import * as THREE from 'three';
import {
  applyLookPhoneClearance,
  buildSocketPropInstance,
  COFFEE_MUG_GLB_URL,
  FETCH_BALL_GLB_URL,
  findHandLeftBone,
  HAND_SOCKET_TRANSFORMS,
  hasExistingHandProp,
  parsePhoneClearanceJson,
  parsePropBindingsJson,
  parseThrowBallTrackJson,
  PHONE_GLB_URL,
  resolveClearanceCharacterKey,
  resolveClipPropSpec,
  sampleFetchBallFrame,
} from './rigLabProps';

const PROPS_DIR = path.resolve(process.cwd(), 'public/models/props');

test('HAND_SOCKET_TRANSFORMS matches public/models/props/prop-bindings.json and exposes normalized quaternions', () => {
  assert.equal(PHONE_GLB_URL, '/models/props/Phone.glb');
  assert.equal(COFFEE_MUG_GLB_URL, '/models/props/CoffeeMug.glb');

  const rawJson = JSON.parse(
    fs.readFileSync(path.join(PROPS_DIR, 'prop-bindings.json'), 'utf8')
  );
  const parsed = parsePropBindingsJson(rawJson);
  assert.equal(parsed.error, null);
  assert.ok(parsed.data);
  assert.deepEqual(parsed.data.boneNames, ['HandL', 'Hand.L']);

  for (const kind of ['phone', 'coffee'] as const) {
    assert.deepEqual(
      parsed.data.transforms[kind].position,
      HAND_SOCKET_TRANSFORMS[kind].position
    );
    assert.deepEqual(
      parsed.data.transforms[kind].quaternion,
      HAND_SOCKET_TRANSFORMS[kind].quaternion
    );
    assert.deepEqual(
      parsed.data.transforms[kind].scale,
      HAND_SOCKET_TRANSFORMS[kind].scale
    );

    const q = parsed.data.transforms[kind].quaternion;
    const mag = Math.hypot(q[0], q[1], q[2], q[3]);
    assert.ok(Math.abs(mag - 1) < 0.002);
  }
});

test('applyLookPhoneClearance replaces Lila UpperArmL.quaternion track values while keeping times and leaving Raka untouched', () => {
  const rawClearance = JSON.parse(
    fs.readFileSync(path.join(PROPS_DIR, 'phone-clearance.json'), 'utf8')
  );
  const parsed = parsePhoneClearanceJson(rawClearance);
  assert.equal(parsed.error, null);
  assert.ok(parsed.data);
  assert.equal(parsed.data.sampleCount, 97);
  assert.ok(parsed.data.characters.Lila);

  const times = Array.from({ length: 97 }, (_, i) => i / 24);
  const dummyValues = new Array(97 * 4).fill(0);
  for (let i = 0; i < 97; i += 1) {
    dummyValues[i * 4 + 3] = 1;
  }

  const origTrack = new THREE.QuaternionKeyframeTrack(
    'UpperArmL.quaternion',
    times,
    dummyValues
  );
  const lookPhoneClip = new THREE.AnimationClip('Look_Phone', 4.0, [origTrack]);

  // Lila gets exact clearance track replacement
  const lilaClip = applyLookPhoneClearance(
    lookPhoneClip,
    resolveClearanceCharacterKey('lila'),
    parsed.data
  );
  assert.notEqual(lilaClip, lookPhoneClip);
  const replacedTrack = lilaClip.tracks[0];
  assert.equal(replacedTrack.name, 'UpperArmL.quaternion');
  assert.equal(replacedTrack.times.length, 97);
  assert.equal(replacedTrack.values.length, 97 * 4);
  const expectedFirst = parsed.data.characters.Lila.threeLocalXYZW[0];
  assert.ok(Math.abs(replacedTrack.values[0] - expectedFirst[0]) < 1e-6);
  assert.ok(Math.abs(replacedTrack.values[1] - expectedFirst[1]) < 1e-6);
  assert.ok(Math.abs(replacedTrack.values[2] - expectedFirst[2]) < 1e-6);
  assert.ok(Math.abs(replacedTrack.values[3] - expectedFirst[3]) < 1e-6);

  // Raka is not in clearance list and returns original clip untouched
  const rakaClip = applyLookPhoneClearance(
    lookPhoneClip,
    resolveClearanceCharacterKey('raka'),
    parsed.data
  );
  assert.equal(rakaClip, lookPhoneClip);
});

test('hasExistingHandProp and findHandLeftBone enforce prop-bindings.json bone & skip rules', () => {
  const root = new THREE.Group();
  const handBone = new THREE.Group();
  handBone.name = 'Hand.L';
  root.add(handBone);

  assert.equal(findHandLeftBone(root, ['HandL', 'Hand.L']), handBone);
  assert.equal(hasExistingHandProp(root, 'phone'), false);
  assert.equal(hasExistingHandProp(root, 'coffee'), false);

  const embeddedPhone = new THREE.Group();
  embeddedPhone.name = 'Phone_HandL';
  handBone.add(embeddedPhone);
  assert.equal(hasExistingHandProp(root, 'phone'), true);
  assert.equal(hasExistingHandProp(root, 'coffee'), false);

  const propGroup = buildSocketPropInstance(
    new THREE.Group(),
    'phone',
    new Set(),
    []
  );
  assert.equal(propGroup.visible, false);
  assert.deepEqual(propGroup.scale.toArray(), [1, 1, 1]);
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

test('resolveClipPropSpec maps Look_Phone and Sip_Coffee to Hand.L socket props', () => {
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

test('parseThrowBallTrackJson and sampleFetchBallFrame interpolate throw arc and floor settle', () => {
  assert.equal(FETCH_BALL_GLB_URL, '/models/props/fetch-ball.glb');
  const raw = JSON.parse(
    fs.readFileSync(path.join(PROPS_DIR, 'throw-ball-track.json'), 'utf8')
  );
  const parsed = parseThrowBallTrackJson(raw);
  assert.equal(parsed.error, null);
  assert.ok(parsed.data);
  assert.equal(parsed.data.positions.length, 121);

  // Frame 0: in hand
  const start = sampleFetchBallFrame(parsed.data, 0);
  assert.ok(start.position[1] > 0.5);

  // Frame 36 (1.5s): mid-air peak arc
  const peak = sampleFetchBallFrame(parsed.data, 1.5);
  assert.ok(peak.position[1] > 0.85);
  assert.ok(peak.position[2] > 0.7);

  // Solo mode clamps at pickupFrame (floor settle)
  const settledSolo = sampleFetchBallFrame(parsed.data, 115 / 24, false);
  assert.ok(settledSolo.position[1] < 0.04);

  // Paired mode lifts ball into Milo's mouth after pickupFrame
  const caughtPaired = sampleFetchBallFrame(parsed.data, 115 / 24, true);
  assert.ok(caughtPaired.position[1] > 0.25);
});
