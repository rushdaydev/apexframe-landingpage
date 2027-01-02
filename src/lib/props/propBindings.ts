import type { Result } from '@/types/universe.types';

export const FETCH_BALL_GLB_URL = '/models/props/fetch-ball.glb';
export const THROW_BALL_TRACK_URL = '/models/props/throw-ball-track.json';

export type ThrowBallTrackConfig = {
  fps: number;
  duration: number;
  releaseFrame: number;
  pickupFrame: number;
  positions: readonly (readonly [number, number, number])[];
  spinX: readonly number[];
};

export type SampledFetchBallPose = {
  position: [number, number, number];
  spinX: number;
};

export type FloorPropKind = 'none' | 'stool' | 'futon';
export type HandPropKind = 'none' | 'phone' | 'coffee';

export type ClipPropSpec = {
  floorProp: FloorPropKind;
  handProp: HandPropKind;
  handMorph: 'Hand_Phone' | 'Hand_Grip' | null;
  usesDeskChair: boolean;
  groundOffsetY: number;
};

const STOOL_CLIPS = new Set(['Sit_Idle', 'Sit_Talk']);

function isTuple3(val: unknown): val is [number, number, number] {
  return (
    Array.isArray(val) &&
    val.length === 3 &&
    val.every((n) => typeof n === 'number' && Number.isFinite(n))
  );
}

export function parseThrowBallTrackJson(
  raw: unknown
): Result<ThrowBallTrackConfig> {
  if (!raw || typeof raw !== 'object') {
    return { data: null, error: 'Invalid throw-ball-track JSON root' };
  }
  const obj = raw as Record<string, unknown>;
  if (
    typeof obj.fps !== 'number' ||
    typeof obj.duration !== 'number' ||
    !Array.isArray(obj.positions) ||
    !obj.positions.every(isTuple3) ||
    !Array.isArray(obj.spinX) ||
    !obj.spinX.every((n) => typeof n === 'number' && Number.isFinite(n)) ||
    obj.positions.length === 0 ||
    obj.positions.length !== obj.spinX.length
  ) {
    return { data: null, error: 'Malformed throw-ball-track metadata' };
  }
  return {
    data: {
      fps: obj.fps,
      duration: obj.duration,
      releaseFrame:
        typeof obj.releaseFrame === 'number' ? obj.releaseFrame : 28,
      pickupFrame:
        typeof obj.pickupFrame === 'number'
          ? obj.pickupFrame
          : obj.positions.length - 1,
      positions: obj.positions,
      spinX: obj.spinX,
    },
    error: null,
  };
}

export async function loadThrowBallTrackConfig(
  url = THROW_BALL_TRACK_URL
): Promise<Result<ThrowBallTrackConfig>> {
  try {
    const res = await fetch(url);
    if (!res.ok) {
      return { data: null, error: `HTTP ${res.status} fetching ${url}` };
    }
    const json: unknown = await res.json();
    return parseThrowBallTrackJson(json);
  } catch (err) {
    return {
      data: null,
      error:
        err instanceof Error ? err.message : 'Failed to load throw-ball track',
    };
  }
}

/**
 * Samples the pair-local fetch-ball position and X-spin for a given Throw_Ball
 * action time (seconds), linearly interpolating between 24 fps baked frames.
 */
export function sampleFetchBallFrame(
  track: ThrowBallTrackConfig,
  actionTimeSec: number,
  includePickup = false
): SampledFetchBallPose {
  const maxIndex = includePickup
    ? track.positions.length - 1
    : Math.min(track.pickupFrame, track.positions.length - 1);
  const rawFrame = Math.max(0, actionTimeSec * track.fps);
  const clamped = Math.min(rawFrame, maxIndex);
  const i0 = Math.floor(clamped);
  const i1 = Math.min(i0 + 1, maxIndex);
  const alpha = clamped - i0;

  const p0 = track.positions[i0];
  const p1 = track.positions[i1];
  const s0 = track.spinX[i0];
  const s1 = track.spinX[i1];

  return {
    position: [
      p0[0] + (p1[0] - p0[0]) * alpha,
      p0[1] + (p1[1] - p0[1]) * alpha,
      p0[2] + (p1[2] - p0[2]) * alpha,
    ],
    spinX: s0 + (s1 - s0) * alpha,
  };
}

export function resolveClipPropSpec(clipName: string): ClipPropSpec {
  if (clipName === 'Sit_Type') {
    return {
      floorProp: 'none',
      handProp: 'none',
      handMorph: null,
      usesDeskChair: true,
      groundOffsetY: -0.135,
    };
  }
  if (STOOL_CLIPS.has(clipName)) {
    return {
      floorProp: 'stool',
      handProp: 'none',
      handMorph: null,
      usesDeskChair: false,
      groundOffsetY: -0.165,
    };
  }
  if (clipName === 'Sleep_LieDown') {
    return {
      floorProp: 'futon',
      handProp: 'none',
      handMorph: null,
      usesDeskChair: false,
      groundOffsetY: -0.37,
    };
  }
  if (clipName === 'Look_Phone') {
    return {
      floorProp: 'none',
      handProp: 'phone',
      handMorph: 'Hand_Phone',
      usesDeskChair: false,
      groundOffsetY: 0,
    };
  }
  if (clipName === 'Sip_Coffee') {
    return {
      floorProp: 'none',
      handProp: 'coffee',
      handMorph: 'Hand_Grip',
      usesDeskChair: false,
      groundOffsetY: 0,
    };
  }
  return {
    floorProp: 'none',
    handProp: 'none',
    handMorph: null,
    usesDeskChair: false,
    groundOffsetY: 0,
  };
}
