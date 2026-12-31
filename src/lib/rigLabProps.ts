import * as THREE from 'three';
import type { CharacterId, Result } from '@/types/universe.types';

export const PHONE_GLB_URL = '/models/props/Phone.glb';
export const COFFEE_MUG_GLB_URL = '/models/props/CoffeeMug.glb';
export const PROP_BINDINGS_URL = '/models/props/prop-bindings.json';
export const PHONE_CLEARANCE_URL = '/models/props/phone-clearance.json';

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

/**
 * Resolves our lowercase CharacterId (`'lila'`, `'raka'`) to the capitalized
 * character key used inside `phone-clearance.json` (`'Lila'`, `'Raka'`).
 */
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

    if (!isMatch) {
      return track;
    }
    if (track.times.length !== entry.threeLocalXYZW.length) {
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

/**
 * Checks whether a loaded character scene already embeds a hand prop node
 * (`Phone_HandL` or `CoffeeMug_HandL`) per prop-bindings.json Rule 1.
 */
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

/**
 * Finds the left-hand socket bone using exact names from `prop-bindings.json`
 * (`["HandL", "Hand.L"]`) with a case-insensitive fallback.
 */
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

/**
 * Maps each animation clip to its interactive Rig Lab prop (floor furniture or
 * hand-socket prop), hand pose morph, desk-chair usage, and calibrated Y offset.
 */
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

function makeClayMat(
  color: string,
  ownedMaterials: Set<THREE.Material>,
  syncedMats: THREE.MeshStandardMaterial[],
  opts?: { roughness?: number; emissive?: string; emissiveIntensity?: number }
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: opts?.roughness ?? 0.88,
    metalness: 0,
    envMapIntensity: 0.24,
    emissive: opts?.emissive ? new THREE.Color(opts.emissive) : undefined,
    emissiveIntensity: opts?.emissiveIntensity ?? 0,
  });
  ownedMaterials.add(mat);
  syncedMats.push(mat);
  return mat;
}

/**
 * Handcrafted matte clay pastel wooden stool (plush cushion top at y = 0.335 m)
 * calibrated to sit flush under the Sit_Idle / Sit_Talk pelvis (0.450 - 0.165 = 0.285 m
 * nestled softly into the rounded cushion with zero air gap).
 */
export function createStoolProp(
  shadowTex: THREE.Texture,
  ownedGeometries: Set<THREE.BufferGeometry>,
  ownedMaterials: Set<THREE.Material>,
  syncedMats: THREE.MeshStandardMaterial[]
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'RigLab_Stool';

  const woodMat = makeClayMat('#E2B998', ownedMaterials, syncedMats);
  const cushionMat = makeClayMat('#EDF3EE', ownedMaterials, syncedMats, {
    roughness: 0.92,
  });

  // Wooden seat rim
  const rimGeo = new THREE.CylinderGeometry(0.235, 0.225, 0.052, 28);
  ownedGeometries.add(rimGeo);
  const rim = new THREE.Mesh(rimGeo, woodMat);
  rim.position.set(0, 0.282, -0.045);
  group.add(rim);

  // Soft plush seat cushion (top at y = 0.335 m so pelvis sits warmly nestled)
  const cushionGeo = new THREE.CylinderGeometry(0.222, 0.232, 0.054, 28);
  ownedGeometries.add(cushionGeo);
  const cushion = new THREE.Mesh(cushionGeo, cushionMat);
  cushion.position.set(0, 0.31, -0.045);
  group.add(cushion);

  // 4 chunky splayed wooden legs reaching cleanly from seat to rug
  const legGeo = new THREE.CylinderGeometry(0.027, 0.022, 0.285, 16);
  ownedGeometries.add(legGeo);
  const footGeo = new THREE.SphereGeometry(0.024, 12, 10);
  ownedGeometries.add(footGeo);

  for (let i = 0; i < 4; i += 1) {
    const angle = Math.PI / 4 + (i * Math.PI) / 2;
    const leg = new THREE.Mesh(legGeo, woodMat);
    const r = 0.155;
    leg.position.set(
      Math.cos(angle) * r,
      0.142,
      -0.045 + Math.sin(angle) * r
    );
    leg.rotation.z = -Math.cos(angle) * 0.13;
    leg.rotation.x = Math.sin(angle) * 0.13;
    group.add(leg);

    const foot = new THREE.Mesh(footGeo, woodMat);
    foot.position.set(
      Math.cos(angle) * (r + 0.018),
      0.018,
      -0.045 + Math.sin(angle) * (r + 0.018)
    );
    group.add(foot);
  }

  // Soft contact shadow disk on rug
  const shadowGeo = new THREE.PlaneGeometry(0.68, 0.68);
  ownedGeometries.add(shadowGeo);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  ownedMaterials.add(shadowMat);
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.004, -0.045);
  group.add(shadow);

  group.visible = false;
  group.scale.setScalar(0.001);
  return group;
}

/**
 * Handcrafted pastel floor futon mattress (top at y = 0.10 m) + plush pillow
 * aligned with Sleep_LieDown (head at local -Z, feet at local +Z, offsetY = -0.37 m).
 */
export function createFutonProp(
  shadowTex: THREE.Texture,
  ownedGeometries: Set<THREE.BufferGeometry>,
  ownedMaterials: Set<THREE.Material>,
  syncedMats: THREE.MeshStandardMaterial[]
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'RigLab_Futon';

  const mattressMat = makeClayMat('#FAF0E6', ownedMaterials, syncedMats, {
    roughness: 0.94,
  });
  const quiltMat = makeClayMat('#F2B8A6', ownedMaterials, syncedMats, {
    roughness: 0.93,
  });
  const pillowMat = makeClayMat('#DFCEEB', ownedMaterials, syncedMats, {
    roughness: 0.94,
  });

  // Main rounded futon pad (width 0.78 m, height 0.10 m, length 1.46 m, centered z = +0.06)
  const padGeo = new THREE.BoxGeometry(0.76, 0.095, 1.46);
  ownedGeometries.add(padGeo);
  const pad = new THREE.Mesh(padGeo, mattressMat);
  pad.position.set(0, 0.05, 0.06);
  group.add(pad);

  // Soft rounded side bolsters for pillowy clay silhouette
  const sideGeo = new THREE.CapsuleGeometry(0.048, 1.36, 6, 12);
  ownedGeometries.add(sideGeo);
  for (const sx of [-0.38, 0.38]) {
    const side = new THREE.Mesh(sideGeo, mattressMat);
    side.rotation.x = Math.PI / 2;
    side.position.set(sx, 0.05, 0.06);
    group.add(side);
  }
  const endGeo = new THREE.CapsuleGeometry(0.048, 0.68, 6, 12);
  ownedGeometries.add(endGeo);
  for (const sz of [-0.67, 0.79]) {
    const end = new THREE.Mesh(endGeo, mattressMat);
    end.rotation.z = Math.PI / 2;
    end.position.set(0, 0.05, sz);
    group.add(end);
  }

  // Folded pastel coral quilt accent at foot end of the futon
  const quiltGeo = new THREE.BoxGeometry(0.79, 0.04, 0.38);
  ownedGeometries.add(quiltGeo);
  const quilt = new THREE.Mesh(quiltGeo, quiltMat);
  quilt.position.set(0, 0.088, 0.58);
  group.add(quilt);

  // Big plush tilted lavender pillow calibrated to cradle the raised Sleep_LieDown head (Y=0.258..0.34, Z=-0.62..-0.14)
  const pillowGeo = new THREE.SphereGeometry(0.18, 24, 16);
  ownedGeometries.add(pillowGeo);
  const pillow = new THREE.Mesh(pillowGeo, pillowMat);
  pillow.scale.set(1.95, 0.84, 1.38);
  pillow.position.set(0, 0.195, -0.39);
  pillow.rotation.x = 0.2;
  group.add(pillow);

  // Soft contact shadow underneath futon
  const shadowGeo = new THREE.PlaneGeometry(1.18, 1.9);
  ownedGeometries.add(shadowGeo);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });
  ownedMaterials.add(shadowMat);
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.004, 0.06);
  group.add(shadow);

  group.visible = false;
  group.scale.setScalar(0.001);
  return group;
}

/**
 * Clones a standalone Blender-authored `.glb` prop (`Phone.glb` or `CoffeeMug.glb`),
 * adapts its PBR materials to sync with Day/Night studio lighting, and applies
 * the exact `Hand.L` parent-local `position`, `quaternionXYZW`, and `scale`
 * from `prop-bindings.json` so it tracks wrist rotation natively with zero drift.
 */
export function buildSocketPropInstance(
  sourceScene: THREE.Object3D,
  kind: 'phone' | 'coffee',
  ownedMaterials: Set<THREE.Material>,
  syncedMats: THREE.MeshStandardMaterial[],
  transform: SocketTransform = HAND_SOCKET_TRANSFORMS[kind]
): THREE.Group {
  const socketGroup = new THREE.Group();
  socketGroup.name = kind === 'phone' ? 'RigLab_Smartphone' : 'RigLab_CoffeeMug';

  socketGroup.position.fromArray(transform.position);
  socketGroup.quaternion.fromArray(transform.quaternion);
  socketGroup.scale.fromArray(transform.scale);
  socketGroup.userData.targetScale = [...transform.scale];

  const instance = sourceScene.clone(true);
  const clonedMats = new Map<THREE.Material, THREE.Material>();

  instance.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    node.castShadow = false;
    node.receiveShadow = false;

    const adaptOne = (src: THREE.Material): THREE.Material => {
      if (!(src instanceof THREE.MeshStandardMaterial)) return src;
      const existing = clonedMats.get(src);
      if (existing) return existing;
      const mat = src.clone();
      mat.envMapIntensity = 0.24;
      mat.needsUpdate = true;
      clonedMats.set(src, mat);
      ownedMaterials.add(mat);
      syncedMats.push(mat);
      return mat;
    };

    node.material = Array.isArray(node.material)
      ? node.material.map(adaptOne)
      : adaptOne(node.material);
  });

  socketGroup.add(instance);
  socketGroup.visible = false;
  return socketGroup;
}
