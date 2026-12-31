import * as THREE from 'three';
import type { CharacterId, RecolorSwatch } from '@/types/universe.types';

const FACIAL_MESH_NAMES = new Set([
  'GEO_Body_Head',
  'GEO_Eyes',
  'GEO_Eyebrows',
]);

const SEATED_CLIPS = new Set(['Sit_Idle', 'Sit_Talk', 'Sit_Type']);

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
 * - Sleep_LieDown elevates hips to bed height (~0.608 m) -> lower onto pastel rug.
 * - Sit_Type elevates pelvis ~0.135 m higher than our desk chair cushion top (0.457 m).
 * - Sit_Idle / Sit_Talk sit ~0.025 m above the cushion top.
 */
export function computeClipGroundOffsetY(clipName: string): number {
  if (clipName === 'Sleep_LieDown') {
    return -0.44;
  }
  if (clipName === 'Sit_Type') {
    return -0.135;
  }
  if (clipName === 'Sit_Idle' || clipName === 'Sit_Talk') {
    return -0.025;
  }
  return 0;
}

export const DEFAULT_CHARACTER_CLIPS: Record<CharacterId, string> = {
  raka: 'Idle',
  lila: 'Sit_Type',
};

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
 * Lila sits cleanly at the desk chair for seated clips; any standing or lying
 * clip transitions her onto the open front rug so she never clips the desk.
 */
export function needsLabCenterStaging(
  characterId: CharacterId,
  clipName: string
): boolean {
  if (characterId !== 'lila') {
    return false;
  }
  return !SEATED_CLIPS.has(clipName);
}
