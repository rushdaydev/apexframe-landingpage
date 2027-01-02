import * as THREE from 'three';
import { resolveClipPropSpec } from '@/lib/rigLabProps';
import type { CharacterId, RecolorSwatch } from '@/types/universe.types';

const FACIAL_MESH_NAMES = new Set([
  'GEO_Body_Head',
  'GEO_Eyes',
  'GEO_Eyebrows',
]);

const ROOT_MOTION_CLIPS = new Set(['Walk_Forward', 'Run_Forward']);

export type SavedOutfitColors = {
  sweater?: string;
  rib?: string;
};

/**
 * Strips horizontal XZ root-bone drift on locomotion clips so previewing
 * Walk_Forward (+1.35 m) or Run_Forward (+2.43 m) stays safely in place
 * inside the miniature diorama while preserving vertical bounce and limb motion.
 */
export function sanitizeRootMotionClip(
  clip: THREE.AnimationClip
): THREE.AnimationClip {
  if (!ROOT_MOTION_CLIPS.has(clip.name)) {
    return clip;
  }

  const cloned = clip.clone();
  cloned.tracks = cloned.tracks.map((track) => {
    const isRootPosition =
      track instanceof THREE.VectorKeyframeTrack &&
      /(^|\.)root\.position$/i.test(track.name);

    if (!isRootPosition) {
      return track;
    }

    const nextValues = new Float32Array(track.values.length);
    const baseX = track.values[0] ?? 0;
    const baseZ = track.values[2] ?? 0;

    for (let i = 0; i < track.values.length; i += 3) {
      nextValues[i] = baseX;
      nextValues[i + 1] = track.values[i + 1];
      nextValues[i + 2] = baseZ;
    }

    return new THREE.VectorKeyframeTrack(
      track.name,
      Array.from(track.times),
      Array.from(nextValues)
    );
  });

  return cloned;
}

/**
 * Applies a facial expression morph weight identically across head, eyes, and
 * eyebrow skinned meshes so blendshapes stay locked together.
 */
export function applySyncedExpression(
  root: THREE.Object3D,
  expressionName: string,
  weight = 1.0
): void {
  const clamped = Math.max(0, Math.min(1, weight));
  const isNeutral = expressionName === 'Neutral';

  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    if (!FACIAL_MESH_NAMES.has(node.name)) return;
    if (!node.morphTargetDictionary || !node.morphTargetInfluences) return;

    for (let i = 0; i < node.morphTargetInfluences.length; i += 1) {
      node.morphTargetInfluences[i] = 0;
    }

    if (isNeutral) return;

    const idx = node.morphTargetDictionary[expressionName];
    if (typeof idx === 'number') {
      node.morphTargetInfluences[idx] = clamped;
    }
  });
}

const PROP_HAND_MORPHS = ['Hand_Phone', 'Hand_Grip'] as const;

/**
 * Applies a prop-holding hand pose morph (`Hand_Phone` or `Hand_Grip`) on
 * `GEO_Hands` so chibi fingers curl naturally around held Rig Lab props.
 */
export function applyPropHandMorph(
  root: THREE.Object3D,
  morphName: 'Hand_Phone' | 'Hand_Grip' | null,
  weight = 1.0
): void {
  const clamped = Math.max(0, Math.min(1, weight));
  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh) || !/hand/i.test(node.name)) return;
    if (!node.morphTargetDictionary || !node.morphTargetInfluences) return;

    for (const key of PROP_HAND_MORPHS) {
      const idx = node.morphTargetDictionary[key];
      if (typeof idx === 'number') {
        node.morphTargetInfluences[idx] = key === morphName ? clamped : 0;
      }
    }
  });
}

function forEachNamedMaterial(
  root: THREE.Object3D,
  visitor: (mat: THREE.MeshStandardMaterial) => void
): void {
  const visited = new Set<THREE.Material>();
  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    const mats = Array.isArray(node.material) ? node.material : [node.material];
    for (const mat of mats) {
      if (mat instanceof THREE.MeshStandardMaterial && !visited.has(mat)) {
        visited.add(mat);
        visitor(mat);
      }
    }
  });
}

export function captureOriginalOutfit(root: THREE.Object3D): SavedOutfitColors {
  const saved: SavedOutfitColors = {};
  forEachNamedMaterial(root, (mat) => {
    if (mat.name === 'MAT_Sweater' && !saved.sweater) {
      saved.sweater = `#${mat.color.getHexString()}`;
    } else if (mat.name === 'MAT_Rib' && !saved.rib) {
      saved.rib = `#${mat.color.getHexString()}`;
    }
  });
  return saved;
}

export function applyOutfitSwatch(
  root: THREE.Object3D,
  swatch: RecolorSwatch
): SavedOutfitColors {
  const original = captureOriginalOutfit(root);
  forEachNamedMaterial(root, (mat) => {
    if (mat.name === 'MAT_Sweater') {
      mat.color.set(swatch.sweaterHex);
      mat.needsUpdate = true;
    } else if (mat.name === 'MAT_Rib') {
      mat.color.set(swatch.ribHex);
      mat.needsUpdate = true;
    }
  });
  return original;
}

export function restoreOriginalOutfit(
  root: THREE.Object3D,
  original: SavedOutfitColors
): void {
  forEachNamedMaterial(root, (mat) => {
    if (mat.name === 'MAT_Sweater' && original.sweater) {
      mat.color.set(original.sweater);
      mat.needsUpdate = true;
    } else if (mat.name === 'MAT_Rib' && original.rib) {
      mat.color.set(original.rib);
      mat.needsUpdate = true;
    }
  });
}

/**
 * Normalizes vertical grounding for clips authored at elevated furniture heights:
 * - Sleep_LieDown elevates hips to bed height (~0.608 m) -> rest flush on 0.10 m pastel futon.
 * - Sit_Type elevates pelvis ~0.135 m higher than our desk chair cushion top (0.457 m).
 * - Sit_Idle / Sit_Talk rest flush on our 0.285 m pop-up clay stool.
 */
export function computeClipGroundOffsetY(clipName: string): number {
  return resolveClipPropSpec(clipName).groundOffsetY;
}

export const DEFAULT_CHARACTER_CLIPS: Record<CharacterId, string> = {
  raka: 'Idle',
  lila: 'Sit_Type',
};

export type RakaWaypointId = 'center' | 'left' | 'right';

export type RakaAmbientBeat = {
  durationSec: number;
  clip: string;
  expression: string;
  expressionWeight: number;
  from: RakaWaypointId;
  to: RakaWaypointId;
};

export type RakaAmbientPose = {
  beatIndex: number;
  clip: string;
  expression: string;
  expressionWeight: number;
  x: number;
  y: number;
  z: number;
  rotY: number;
};

/**
 * Offsets relative to Raka's home spot on the open front rug so he strolls
 * comfortably left and right without clipping into Lila's chair, the fishbowl
 * stool, or Milo & Cuking in the pet corner.
 */
const RAKA_WAYPOINT_OFFSETS: Record<RakaWaypointId, [number, number]> = {
  center: [0, 0],
  left: [-0.88, 0.06],
  right: [0.18, -0.12],
};

/**
 * Cozy ambient life routine for Raka when resting in the studio room outside
 * of Live Rig Lab: greets visitors, strolls left to sip coffee, strolls right
 * to look around & check his phone, then strolls back to center.
 */
export const RAKA_AMBIENT_BEATS: readonly RakaAmbientBeat[] = [
  { durationSec: 2.8, clip: 'Wave', expression: 'Smile_Happy', expressionWeight: 0.7, from: 'center', to: 'center' },
  { durationSec: 2.2, clip: 'Walk', expression: 'Smile_Happy', expressionWeight: 0.45, from: 'center', to: 'left' },
  { durationSec: 4.2, clip: 'Sip_Coffee', expression: 'Smile_Happy', expressionWeight: 0.5, from: 'left', to: 'left' },
  { durationSec: 2.6, clip: 'Walk', expression: 'Smile_Happy', expressionWeight: 0.45, from: 'left', to: 'right' },
  { durationSec: 3.2, clip: 'LookAround', expression: 'Smile_Happy', expressionWeight: 0.45, from: 'right', to: 'right' },
  { durationSec: 4.2, clip: 'Look_Phone', expression: 'Smirk', expressionWeight: 0.45, from: 'right', to: 'right' },
  { durationSec: 1.6, clip: 'Walk', expression: 'Smile_Happy', expressionWeight: 0.45, from: 'right', to: 'center' },
  { durationSec: 2.6, clip: 'Idle', expression: 'Smile_Happy', expressionWeight: 0.55, from: 'center', to: 'center' },
];

export function resolveRakaAmbientBeatIndex(elapsedSec: number): number {
  const totalDuration = RAKA_AMBIENT_BEATS.reduce(
    (sum, beat) => sum + beat.durationSec,
    0
  );
  if (totalDuration <= 0) return 0;
  let t = ((elapsedSec % totalDuration) + totalDuration) % totalDuration;
  for (let i = 0; i < RAKA_AMBIENT_BEATS.length; i += 1) {
    if (t < RAKA_AMBIENT_BEATS[i].durationSec) {
      return i;
    }
    t -= RAKA_AMBIENT_BEATS[i].durationSec;
  }
  return 0;
}

export function sampleRakaAmbientPose(
  elapsedSec: number,
  homePos: { x: number; y: number; z: number },
  homeRotY: number
): RakaAmbientPose {
  const totalDuration = RAKA_AMBIENT_BEATS.reduce(
    (sum, beat) => sum + beat.durationSec,
    0
  );
  let t =
    totalDuration > 0
      ? ((elapsedSec % totalDuration) + totalDuration) % totalDuration
      : 0;
  let beatIndex = 0;
  for (let i = 0; i < RAKA_AMBIENT_BEATS.length; i += 1) {
    if (t < RAKA_AMBIENT_BEATS[i].durationSec) {
      beatIndex = i;
      break;
    }
    t -= RAKA_AMBIENT_BEATS[i].durationSec;
  }

  const beat = RAKA_AMBIENT_BEATS[beatIndex] ?? RAKA_AMBIENT_BEATS[0];
  const progress =
    beat.durationSec > 0 ? Math.max(0, Math.min(1, t / beat.durationSec)) : 0;

  const [fx, fz] = RAKA_WAYPOINT_OFFSETS[beat.from];
  const [tx, tz] = RAKA_WAYPOINT_OFFSETS[beat.to];
  const dx = tx - fx;
  const dz = tz - fz;
  const isMoving = Math.hypot(dx, dz) > 1e-4;

  return {
    beatIndex,
    clip: beat.clip,
    expression: beat.expression,
    expressionWeight: beat.expressionWeight,
    x: homePos.x + fx + dx * progress,
    y: homePos.y,
    z: homePos.z + fz + dz * progress,
    rotY: isMoving ? Math.atan2(dx, dz) : homeRotY,
  };
}

/**
 * Returns the inactive character and its resting default clip whenever focus
 * switches inside the Live Rig Lab so Lila never slides back into her desk
 * chair while stuck in a standing animation.
 */
export function resolveInactiveCharacterReset(activeCharacter: CharacterId): {
  inactiveId: CharacterId;
  defaultClip: string;
} {
  const inactiveId: CharacterId = activeCharacter === 'raka' ? 'lila' : 'raka';
  return {
    inactiveId,
    defaultClip: DEFAULT_CHARACTER_CLIPS[inactiveId],
  };
}

/**
 * Only Sit_Type uses the desk chair at the computer; all other clips (standing,
 * Sit_Idle/Sit_Talk on the pop-up stool, and Sleep_LieDown on the futon) stage
 * Lila on the open front rug facing the camera.
 */
export function needsLabCenterStaging(
  characterId: CharacterId,
  clipName: string
): boolean {
  if (characterId !== 'lila') {
    return false;
  }
  return !resolveClipPropSpec(clipName).usesDeskChair;
}
