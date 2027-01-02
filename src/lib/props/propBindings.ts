import * as THREE from 'three';
import type { CharacterId, Result } from '@/types/universe.types';

export const PHONE_GLB_URL = '/models/props/Phone.glb';
export const COFFEE_MUG_GLB_URL = '/models/props/CoffeeMug.glb';
export const FETCH_BALL_GLB_URL = '/models/props/fetch-ball.glb';
export const PROP_BINDINGS_URL = '/models/props/prop-bindings.json';
export const PHONE_CLEARANCE_URL = '/models/props/phone-clearance.json';
export const THROW_BALL_TRACK_URL = '/models/props/throw-ball-track.json';

export const DEFAULT_HAND_BONE_NAMES = ['HandL', 'Hand.L'] as const;

export const EXISTING_HAND_PROP_NODE_NAMES: Record<'phone' | 'coffee', string> = {
  phone: 'Phone_HandL',
  coffee: 'CoffeeMug_HandL',
};

export type SocketTransform = {
  position: readonly [number, number, number];
  quaternion: readonly [number, number, number, number];
  scale: readonly [number, number, number];
};

export type PropBindingsConfig = {
  boneNames: readonly string[];
  transforms: Record<'phone' | 'coffee', SocketTransform>;
};

export type PhoneClearanceEntry = {
  characterGLB: string;
  bone: string;
  threeTrack: string;
  threeLocalXYZW: readonly (readonly [number, number, number, number])[];
};

export type PhoneClearanceConfig = {
  clip: string;
  fps: number;
  sampleCount: number;
  characters: Record<string, PhoneClearanceEntry>;
};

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

/**
 * Default Three.js Hand.L parent-local transforms mirrored from
 * `public/models/props/prop-bindings.json` (schemaVersion 1) so unit tests
 * and offline environments have exact creator-authored values out of the box.
 */
export const HAND_SOCKET_TRANSFORMS: Record<'phone' | 'coffee', SocketTransform> = {
  phone: {
    position: [-0.030903564766049385, 0.08087137341499329, 0.026604454964399338],
    quaternion: [
      -0.6436554193496704,
      -0.48969271779060364,
      0.28684526681900024,
      0.5134477615356445,
    ],
    scale: [1, 1, 1],
  },
  coffee: {
    position: [-0.12113738805055618, 0.07100800424814224, 0.056485313922166824],
    quaternion: [
      -0.6774153709411621,
      -0.03627847507596016,
      -0.1453711837530136,
      0.7201802134513855,
    ],
    scale: [1, 1, 1],
  },
};

export const DEFAULT_PROP_BINDINGS_CONFIG: PropBindingsConfig = {
  boneNames: DEFAULT_HAND_BONE_NAMES,
  transforms: HAND_SOCKET_TRANSFORMS,
};

const STOOL_CLIPS = new Set(['Sit_Idle', 'Sit_Talk']);

function isTuple3(val: unknown): val is [number, number, number] {
  return (
    Array.isArray(val) &&
    val.length === 3 &&
    val.every((n) => typeof n === 'number' && Number.isFinite(n))
  );
}

function isTuple4(val: unknown): val is [number, number, number, number] {
  return (
    Array.isArray(val) &&
    val.length === 4 &&
    val.every((n) => typeof n === 'number' && Number.isFinite(n))
  );
}

function parseSocketTransform(raw: unknown): SocketTransform | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!isTuple3(obj.position) || !isTuple4(obj.quaternionXYZW)) return null;
  const scale = isTuple3(obj.scale) ? obj.scale : ([1, 1, 1] as const);
  return {
    position: obj.position,
    quaternion: obj.quaternionXYZW,
    scale,
  };
}

/**
 * Validates raw JSON loaded from `public/models/props/prop-bindings.json`.
 */
export function parsePropBindingsJson(raw: unknown): Result<PropBindingsConfig> {
  if (!raw || typeof raw !== 'object') {
    return { data: null, error: 'Invalid prop-bindings JSON root' };
  }
  const root = raw as Record<string, unknown>;
  const threeBlock =
    root.three && typeof root.three === 'object'
      ? (root.three as Record<string, unknown>)
      : null;
  const clipsBlock =
    root.clips && typeof root.clips === 'object'
      ? (root.clips as Record<string, unknown>)
      : null;

  if (!clipsBlock) {
    return { data: null, error: 'Missing clips block in prop-bindings.json' };
  }

  const lookPhone = clipsBlock.Look_Phone as Record<string, unknown> | undefined;
  const sipCoffee = clipsBlock.Sip_Coffee as Record<string, unknown> | undefined;
  const phoneTransform = parseSocketTransform(lookPhone?.three);
  const coffeeTransform = parseSocketTransform(sipCoffee?.three);

  if (!phoneTransform || !coffeeTransform) {
    return {
      data: null,
      error: 'Missing Look_Phone or Sip_Coffee Three.js socket transforms',
    };
  }

  const boneNames =
    Array.isArray(threeBlock?.boneNames) &&
    threeBlock.boneNames.every((b) => typeof b === 'string' && b.length > 0)
      ? (threeBlock.boneNames as string[])
      : [...DEFAULT_HAND_BONE_NAMES];

  return {
    data: {
      boneNames,
      transforms: {
        phone: phoneTransform,
        coffee: coffeeTransform,
      },
    },
    error: null,
  };
}

/**
 * Validates raw JSON loaded from `public/models/props/phone-clearance.json`.
 */
export function parsePhoneClearanceJson(
  raw: unknown
): Result<PhoneClearanceConfig> {
  if (!raw || typeof raw !== 'object') {
    return { data: null, error: 'Invalid phone-clearance JSON root' };
  }
  const root = raw as Record<string, unknown>;
  if (
    typeof root.clip !== 'string' ||
    typeof root.fps !== 'number' ||
    typeof root.sampleCount !== 'number' ||
    !root.characters ||
    typeof root.characters !== 'object'
  ) {
    return { data: null, error: 'Malformed phone-clearance metadata' };
  }

  const parsedCharacters: Record<string, PhoneClearanceEntry> = {};
  for (const [charName, val] of Object.entries(
    root.characters as Record<string, unknown>
  )) {
    if (!val || typeof val !== 'object') continue;
    const entry = val as Record<string, unknown>;
    if (
      typeof entry.characterGLB !== 'string' ||
      typeof entry.bone !== 'string' ||
      typeof entry.threeTrack !== 'string' ||
      !Array.isArray(entry.threeLocalXYZW) ||
      !entry.threeLocalXYZW.every(isTuple4)
    ) {
      continue;
    }
    parsedCharacters[charName] = {
      characterGLB: entry.characterGLB,
      bone: entry.bone,
      threeTrack: entry.threeTrack,
      threeLocalXYZW: entry.threeLocalXYZW,
    };
  }

  return {
    data: {
      clip: root.clip,
      fps: root.fps,
      sampleCount: root.sampleCount,
      characters: parsedCharacters,
    },
    error: null,
  };
}

export async function loadPropBindingsConfig(
  url = PROP_BINDINGS_URL
): Promise<Result<PropBindingsConfig>> {
  try {
    const res = await fetch(url);
    if (!res.ok) {
      return { data: null, error: `HTTP ${res.status} fetching ${url}` };
    }
    const json: unknown = await res.json();
    return parsePropBindingsJson(json);
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to load prop bindings',
    };
  }
}

export async function loadPhoneClearanceConfig(
  url = PHONE_CLEARANCE_URL
): Promise<Result<PhoneClearanceConfig>> {
  try {
    const res = await fetch(url);
    if (!res.ok) {
      return { data: null, error: `HTTP ${res.status} fetching ${url}` };
    }
    const json: unknown = await res.json();
    return parsePhoneClearanceJson(json);
  } catch (err) {
    return {
      data: null,
      error:
        err instanceof Error ? err.message : 'Failed to load phone clearance',
    };
  }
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

export function resolveClearanceCharacterKey(characterId: CharacterId): string {
  return characterId.charAt(0).toUpperCase() + characterId.slice(1);
}

function normalizeTrackName(name: string): string {
  return name.replace(/[._]/g, '').toLowerCase();
}

/**
 * Applies `phone-clearance.json` to a cloned `Look_Phone` AnimationClip by
 * replacing the named arm quaternion track values with flattened `threeLocalXYZW`
 * while preserving original sample times and linear interpolation.
 */
export function applyLookPhoneClearance(
  clip: THREE.AnimationClip,
  characterKey: string,
  clearanceConfig: PhoneClearanceConfig | null
): THREE.AnimationClip {
  if (!clearanceConfig || clip.name !== clearanceConfig.clip) {
    return clip;
  }

  const entry = clearanceConfig.characters[characterKey];
  if (!entry || entry.threeLocalXYZW.length === 0) {
    return clip;
  }

  const expectedNormalized = normalizeTrackName(entry.threeTrack);
  const cloned = clip.clone();
  let replaced = false;

  cloned.tracks = cloned.tracks.map((track) => {
    if (!(track instanceof THREE.QuaternionKeyframeTrack)) {
      return track;
    }
    const isMatch =
      track.name === entry.threeTrack ||
      normalizeTrackName(track.name) === expectedNormalized;

    if (!isMatch || track.times.length !== entry.threeLocalXYZW.length) {
      return track;
    }

    const flatValues = new Float32Array(entry.threeLocalXYZW.length * 4);
    for (let i = 0; i < entry.threeLocalXYZW.length; i += 1) {
      const q = entry.threeLocalXYZW[i];
      const base = i * 4;
      flatValues[base] = q[0];
      flatValues[base + 1] = q[1];
      flatValues[base + 2] = q[2];
      flatValues[base + 3] = q[3];
    }

    replaced = true;
    return new THREE.QuaternionKeyframeTrack(
      track.name,
      Array.from(track.times),
      Array.from(flatValues),
      track.getInterpolation()
    );
  });

  return replaced ? cloned : clip;
}

export function hasExistingHandProp(
  root: THREE.Object3D,
  kind: 'phone' | 'coffee'
): boolean {
  const targetName = EXISTING_HAND_PROP_NODE_NAMES[kind];
  let found = false;
  root.traverse((obj) => {
    if (obj.name === targetName) {
      found = true;
    }
  });
  return found;
}

export function findHandLeftBone(
  root: THREE.Object3D,
  boneNames: readonly string[] = DEFAULT_HAND_BONE_NAMES
): THREE.Object3D | null {
  for (const name of boneNames) {
    const exact = root.getObjectByName(name);
    if (exact) return exact;
  }
  let fallback: THREE.Object3D | null = null;
  root.traverse((obj) => {
    if (!fallback && /^hand[._]?l$/i.test(obj.name)) {
      fallback = obj;
    }
  });
  return fallback;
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
