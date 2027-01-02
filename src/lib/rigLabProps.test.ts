import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  FETCH_BALL_GLB_URL,
  parseThrowBallTrackJson,
  resolveClipPropSpec,
  sampleFetchBallFrame,
} from './rigLabProps';

const PROPS_DIR = path.resolve(process.cwd(), 'public/models/props');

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

test('resolveClipPropSpec maps Look_Phone and Sip_Coffee to hand morphs and embedded props', () => {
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
