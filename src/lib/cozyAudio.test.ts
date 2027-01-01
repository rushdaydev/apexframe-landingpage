import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BGM_TARGET_VOLUME,
  BGM_TRACKS,
  CozyAudioEngine,
  resolveCrossfadeVolumes,
} from './cozyAudio';

test('BGM_TRACKS maps day and night moods to optimized MP3 loops', () => {
  assert.equal(BGM_TRACKS.day, '/audio/cozy-day.mp3');
  assert.equal(BGM_TRACKS.night, '/audio/cozy-night.mp3');
});

test('resolveCrossfadeVolumes preserves equal power across Day/Night transition', () => {
  const start = resolveCrossfadeVolumes(0, 0.4);
  const mid = resolveCrossfadeVolumes(0.5, 0.4);
  const end = resolveCrossfadeVolumes(1, 0.4);

  assert.ok(Math.abs(start.outgoing - 0.4) < 1e-6);
  assert.ok(Math.abs(start.incoming) < 1e-6);

  // Equal-power property: outgoing^2 + incoming^2 == targetVolume^2
  const midEnergy = mid.outgoing ** 2 + mid.incoming ** 2;
  assert.ok(Math.abs(midEnergy - 0.4 ** 2) < 1e-6);
  assert.ok(Math.abs(mid.outgoing - mid.incoming) < 1e-6);

  assert.ok(Math.abs(end.outgoing) < 1e-6);
  assert.ok(Math.abs(end.incoming - 0.4) < 1e-6);
});

test('resolveCrossfadeVolumes clamps out-of-range inputs safely', () => {
  const below = resolveCrossfadeVolumes(-0.5, BGM_TARGET_VOLUME);
  const above = resolveCrossfadeVolumes(1.8, BGM_TARGET_VOLUME);

  assert.equal(below.incoming, 0);
  assert.ok(Math.abs(below.outgoing - BGM_TARGET_VOLUME) < 1e-6);
  assert.ok(Math.abs(above.outgoing) < 1e-6);
  assert.ok(Math.abs(above.incoming - BGM_TARGET_VOLUME) < 1e-6);
});

test('CozyAudioEngine defaults to muted and tracks mood updates safely without DOM', () => {
  const engine = new CozyAudioEngine('day');
  assert.equal(engine.isEnabled(), false);
  assert.equal(engine.getMood(), 'day');

  engine.setMood('night');
  assert.equal(engine.getMood(), 'night');
  assert.equal(engine.isEnabled(), false);
  engine.dispose();
});
