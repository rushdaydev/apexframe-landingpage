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

export type RakaWaypointId =
  | 'center'
  | 'petHead'
  | 'shakePaw'
  | 'feedPet'
  | 'chatCuking'
  | 'feedCuking'
  | 'nearLila'
  | 'left';

export type PetStoryReaction =
  | 'duet'
  | 'pet-head'
  | 'shake-paw'
  | 'feed-pet'
  | 'chat-cuking'
  | 'feed-cuking';

export type RakaActivityId =
  | 'wave-guest'
  | 'pet-head'
  | 'shake-paw'
  | 'feed-pet'
  | 'chat-cuking'
  | 'feed-cuking'
  | 'chat-lila'
  | 'sip-coffee'
  | 'check-phone'
  | 'look-around';

export type RakaAmbientActivity = {
  id: RakaActivityId;
  waypoint: RakaWaypointId;
  clips: readonly string[];
  expression: string;
  expressionWeight: number;
  minDurationSec: number;
  maxDurationSec: number;
  facing:
    | 'camera'
    | 'pet-head'
    | 'shake-paw'
    | 'feed-pet'
    | 'chat-cuking'
    | 'feed-cuking'
    | 'lila';
  lilaClip: 'Sit_Type' | 'Sit_Talk';
  lilaExpressionWeight: number;
  petReaction: PetStoryReaction;
};

export type RakaAmbientPose = {
  phase: 'walking' | 'acting';
  activityId: RakaActivityId;
  clip: string;
  expression: string;
  expressionWeight: number;
  x: number;
  y: number;
  z: number;
  rotY: number;
  lilaClip: 'Sit_Type' | 'Sit_Talk';
  lilaExpressionWeight: number;
  petReaction: PetStoryReaction;
};

export type PairedTransformSpec = {
  petLocalPos: readonly [number, number, number];
  petLocalYaw: number;
  pairYaw: number;
  durationSec: number;
};

/**
 * Exact pair-local records from Cozy Character v1.1 `Metadata/interactions.json`.
 * Using exact math against Milo's world anchor keeps Raka's Hand.L aligned to
 * 0.0 mm error on HeadPet (Pet_Head), PawContact.R (Shake_Paw), and the food
 * bowl (Feed_Pet).
 */
export const V11_RAKA_MILO_PAIRS: Record<
  'pet-head' | 'shake-paw' | 'feed-pet',
  PairedTransformSpec
> = {
  'pet-head': {
    petLocalPos: [0.424, 0, 0.269],
    petLocalYaw: -0.9250245035569946,
    pairYaw: 1.95,
    durationSec: 4.0,
  },
  'shake-paw': {
    petLocalPos: [0.615, 0, 0.24],
    petLocalYaw: -1.3962634015954636,
    pairYaw: 1.85,
    durationSec: 4.0,
  },
  'feed-pet': {
    petLocalPos: [0.733887, 0, 0.212],
    petLocalYaw: -1.5707963267948966,
    pairYaw: 1.8,
    durationSec: 4.0,
  },
};

/**
 * Pair-local records for Raka + Cuking (Calico Cat, 0.35 m).
 * `feed-cuking` uses exact `Raka-Oyen/Feed_Pet` coordinates from v1.1
 * `interactions.json` (Oyen & Cuking share identical height and bowl profiles).
 */
export const V11_RAKA_CUKING_PAIRS: Record<
  'chat-cuking' | 'feed-cuking' | 'play-cuking',
  PairedTransformSpec
> = {
  'feed-cuking': {
    petLocalPos: [0.604371, 0, 0.212],
    petLocalYaw: -1.5707963267948966,
    pairYaw: 1.72,
    durationSec: 4.0,
  },
  'chat-cuking': {
    petLocalPos: [0.56, 0, 0.24],
    petLocalYaw: -1.2,
    pairYaw: 1.78,
    durationSec: 4.0,
  },
  'play-cuking': {
    petLocalPos: [0.58, 0, 0.26],
    petLocalYaw: -1.25,
    pairYaw: 1.75,
    durationSec: 3.0,
  },
};

export function computePairedHumanPose(
  petWorldPos: { x: number; y: number; z: number },
  spec: PairedTransformSpec
): { x: number; y: number; z: number; humanYaw: number; petWorldYaw: number } {
  const [px, , pz] = spec.petLocalPos;
  const c = Math.cos(spec.pairYaw);
  const s = Math.sin(spec.pairYaw);
  const dx = px * c + pz * s;
  const dz = -px * s + pz * c;
  return {
    x: petWorldPos.x - dx,
    y: petWorldPos.y,
    z: petWorldPos.z - dz,
    humanYaw: spec.pairYaw,
    petWorldYaw: spec.pairYaw + spec.petLocalYaw,
  };
}

/**
 * Offsets relative to Raka's home spot on the open front rug for non-paired
 * waypoints (`center`, `nearLila`, `left`). Paired pet waypoints are computed
 * directly from Milo's world anchor via `computePairedHumanPose` at floor Y=0.
 */
const RAKA_WAYPOINT_OFFSETS: Record<
  'center' | 'nearLila' | 'left',
  [number, number, number]
> = {
  center: [0, 0, 0],
  nearLila: [-0.68, -0.032, -0.68],
  left: [-0.86, 0, 0.04],
};

const RAKA_WALK_SPEED_MPS = 0.44;

/**
 * Dynamic pool of cozy room activities for Raka. Includes real v1.1 paired
 * pet interactions (Pet_Head, Shake_Paw, Feed_Pet) alongside chatting with
 * Lila, sipping coffee, checking his phone, and greeting visitors.
 */
export const RAKA_AMBIENT_ACTIVITIES: readonly RakaAmbientActivity[] = [
  {
    id: 'wave-guest',
    waypoint: 'center',
    clips: ['Wave', 'Celebrate'],
    expression: 'Smile_Happy',
    expressionWeight: 0.7,
    minDurationSec: 2.5,
    maxDurationSec: 3.4,
    facing: 'camera',
    lilaClip: 'Sit_Type',
    lilaExpressionWeight: 0.45,
    petReaction: 'duet',
  },
  {
    id: 'pet-head',
    waypoint: 'petHead',
    clips: ['Pet_Head'],
    expression: 'Smile_Happy',
    expressionWeight: 0.8,
    minDurationSec: 4.0,
    maxDurationSec: 4.0,
    facing: 'pet-head',
    lilaClip: 'Sit_Type',
    lilaExpressionWeight: 0.45,
    petReaction: 'pet-head',
  },
  {
    id: 'shake-paw',
    waypoint: 'shakePaw',
    clips: ['Shake_Paw'],
    expression: 'Laugh_Big',
    expressionWeight: 0.7,
    minDurationSec: 4.0,
    maxDurationSec: 4.0,
    facing: 'shake-paw',
    lilaClip: 'Sit_Type',
    lilaExpressionWeight: 0.45,
    petReaction: 'shake-paw',
  },
  {
    id: 'feed-pet',
    waypoint: 'feedPet',
    clips: ['Feed_Pet'],
    expression: 'Smile_Happy',
    expressionWeight: 0.75,
    minDurationSec: 4.0,
    maxDurationSec: 4.0,
    facing: 'feed-pet',
    lilaClip: 'Sit_Type',
    lilaExpressionWeight: 0.45,
    petReaction: 'feed-pet',
  },
  {
    id: 'chat-cuking',
    waypoint: 'chatCuking',
    clips: ['Talk', 'Nod'],
    expression: 'Smile_Happy',
    expressionWeight: 0.8,
    minDurationSec: 3.4,
    maxDurationSec: 4.2,
    facing: 'chat-cuking',
    lilaClip: 'Sit_Type',
    lilaExpressionWeight: 0.45,
    petReaction: 'chat-cuking',
  },
  {
    id: 'feed-cuking',
    waypoint: 'feedCuking',
    clips: ['Feed_Pet'],
    expression: 'Smile_Happy',
    expressionWeight: 0.75,
    minDurationSec: 4.0,
    maxDurationSec: 4.0,
    facing: 'feed-cuking',
    lilaClip: 'Sit_Type',
    lilaExpressionWeight: 0.45,
    petReaction: 'feed-cuking',
  },
  {
    id: 'chat-lila',
    waypoint: 'nearLila',
    clips: ['Talk', 'Explain', 'Nod'],
    expression: 'Smile_Happy',
    expressionWeight: 0.7,
    minDurationSec: 3.2,
    maxDurationSec: 4.8,
    facing: 'lila',
    lilaClip: 'Sit_Talk',
    lilaExpressionWeight: 0.75,
    petReaction: 'duet',
  },
  {
    id: 'sip-coffee',
    waypoint: 'left',
    clips: ['Sip_Coffee'],
    expression: 'Smile_Happy',
    expressionWeight: 0.5,
    minDurationSec: 3.4,
    maxDurationSec: 5.0,
    facing: 'camera',
    lilaClip: 'Sit_Type',
    lilaExpressionWeight: 0.45,
    petReaction: 'duet',
  },
  {
    id: 'check-phone',
    waypoint: 'center',
    clips: ['Look_Phone'],
    expression: 'Smirk',
    expressionWeight: 0.45,
    minDurationSec: 3.2,
    maxDurationSec: 4.8,
    facing: 'camera',
    lilaClip: 'Sit_Type',
    lilaExpressionWeight: 0.45,
    petReaction: 'duet',
  },
  {
    id: 'look-around',
    waypoint: 'left',
    clips: ['LookAround', 'Think', 'Idle'],
    expression: 'Smile_Happy',
    expressionWeight: 0.45,
    minDurationSec: 2.8,
    maxDurationSec: 4.2,
    facing: 'camera',
    lilaClip: 'Sit_Type',
    lilaExpressionWeight: 0.45,
    petReaction: 'duet',
  },
];

function resolveStationaryFacing(
  facing: RakaAmbientActivity['facing'],
  homeRotY: number
): number {
  if (facing === 'pet-head') return V11_RAKA_MILO_PAIRS['pet-head'].pairYaw;
  if (facing === 'shake-paw') return V11_RAKA_MILO_PAIRS['shake-paw'].pairYaw;
  if (facing === 'feed-pet') return V11_RAKA_MILO_PAIRS['feed-pet'].pairYaw;
  if (facing === 'chat-cuking')
    return V11_RAKA_CUKING_PAIRS['chat-cuking'].pairYaw;
  if (facing === 'feed-cuking')
    return V11_RAKA_CUKING_PAIRS['feed-cuking'].pairYaw;
  if (facing === 'lila') return -1.96;
  return homeRotY;
}

export type RakaAmbientDirector = {
  reset: () => RakaAmbientPose;
  step: (dt: number) => RakaAmbientPose;
};

export function createRakaAmbientDirector(
  homePos: { x: number; y: number; z: number },
  homeRotY: number,
  rng: () => number = Math.random,
  miloHomePos: { x: number; y: number; z: number } = { x: 0.62, y: 0, z: -0.84 },
  cukingHomePos: { x: number; y: number; z: number } = {
    x: 1.14,
    y: 0,
    z: -0.88,
  }
): RakaAmbientDirector {
  const resolveWaypointWorld = (
    wp: RakaWaypointId
  ): [number, number, number] => {
    if (wp === 'petHead') {
      const p = computePairedHumanPose(
        miloHomePos,
        V11_RAKA_MILO_PAIRS['pet-head']
      );
      return [p.x, p.y, p.z];
    }
    if (wp === 'shakePaw') {
      const p = computePairedHumanPose(
        miloHomePos,
        V11_RAKA_MILO_PAIRS['shake-paw']
      );
      return [p.x, p.y, p.z];
    }
    if (wp === 'feedPet') {
      const p = computePairedHumanPose(
        miloHomePos,
        V11_RAKA_MILO_PAIRS['feed-pet']
      );
      return [p.x, p.y, p.z];
    }
    if (wp === 'chatCuking') {
      const p = computePairedHumanPose(
        cukingHomePos,
        V11_RAKA_CUKING_PAIRS['chat-cuking']
      );
      return [p.x, p.y, p.z];
    }
    if (wp === 'feedCuking') {
      const p = computePairedHumanPose(
        cukingHomePos,
        V11_RAKA_CUKING_PAIRS['feed-cuking']
      );
      return [p.x, p.y, p.z];
    }
    const [ox, oy, oz] = RAKA_WAYPOINT_OFFSETS[wp];
    return [homePos.x + ox, Math.max(0, homePos.y + oy), homePos.z + oz];
  };

  let currentWaypoint: RakaWaypointId = 'center';
  let targetWaypoint: RakaWaypointId = 'center';
  let activeActivity: RakaAmbientActivity = RAKA_AMBIENT_ACTIVITIES[0];
  let activeClip = 'Wave';
  let phase: 'walking' | 'acting' = 'acting';
  let phaseElapsed = 0;
  let phaseDuration = 2.6;

  const pickNextActivity = (): RakaAmbientActivity => {
    const candidates = RAKA_AMBIENT_ACTIVITIES.filter(
      (a) => a.id !== activeActivity.id
    );
    // Prefer moving to a new waypoint ~70% of the time so Raka keeps strolling
    const differentSpot = candidates.filter(
      (a) => a.waypoint !== currentWaypoint
    );
    const pool =
      differentSpot.length > 0 && rng() < 0.72 ? differentSpot : candidates;
    const idx = Math.floor(rng() * pool.length) % pool.length;
    return pool[idx] ?? candidates[0] ?? RAKA_AMBIENT_ACTIVITIES[0];
  };

  const beginActivity = (activity: RakaAmbientActivity) => {
    activeActivity = activity;
    const clipIdx =
      Math.floor(rng() * activity.clips.length) % activity.clips.length;
    activeClip = activity.clips[clipIdx] ?? activity.clips[0];
    targetWaypoint = activity.waypoint;
    phaseElapsed = 0;

    const [fx, , fz] = resolveWaypointWorld(currentWaypoint);
    const [tx, , tz] = resolveWaypointWorld(targetWaypoint);
    const dist = Math.hypot(tx - fx, tz - fz);

    if (dist > 0.05) {
      phase = 'walking';
      phaseDuration = Math.max(0.8, dist / RAKA_WALK_SPEED_MPS);
    } else {
      phase = 'acting';
      phaseDuration =
        activity.minDurationSec +
        rng() * (activity.maxDurationSec - activity.minDurationSec);
    }
  };

  const buildPose = (): RakaAmbientPose => {
    const [fx, fy, fz] = resolveWaypointWorld(currentWaypoint);
    const [tx, ty, tz] = resolveWaypointWorld(targetWaypoint);

    if (phase === 'walking') {
      const t = Math.max(0, Math.min(1, phaseElapsed / phaseDuration));
      const dx = tx - fx;
      const dy = ty - fy;
      const dz = tz - fz;
      return {
        phase: 'walking',
        activityId: activeActivity.id,
        clip: 'Walk',
        expression: 'Smile_Happy',
        expressionWeight: 0.45,
        x: fx + dx * t,
        y: fy + dy * t,
        z: fz + dz * t,
        rotY: Math.atan2(dx, dz),
        lilaClip: 'Sit_Type',
        lilaExpressionWeight: 0.45,
        petReaction: 'duet',
      };
    }

    return {
      phase: 'acting',
      activityId: activeActivity.id,
      clip: activeClip,
      expression: activeActivity.expression,
      expressionWeight: activeActivity.expressionWeight,
      x: tx,
      y: ty,
      z: tz,
      rotY: resolveStationaryFacing(activeActivity.facing, homeRotY),
      lilaClip: activeActivity.lilaClip,
      lilaExpressionWeight: activeActivity.lilaExpressionWeight,
      petReaction: activeActivity.petReaction,
    };
  };

  return {
    reset() {
      currentWaypoint = 'center';
      targetWaypoint = 'center';
      activeActivity = RAKA_AMBIENT_ACTIVITIES[0];
      activeClip = 'Wave';
      phase = 'acting';
      phaseElapsed = 0;
      phaseDuration = 2.4;
      return buildPose();
    },

    step(dt: number) {
      phaseElapsed += Math.max(0, dt);
      if (phaseElapsed >= phaseDuration) {
        if (phase === 'walking') {
          currentWaypoint = targetWaypoint;
          phase = 'acting';
          phaseElapsed = 0;
          phaseDuration =
            activeActivity.minDurationSec +
            rng() *
              (activeActivity.maxDurationSec - activeActivity.minDurationSec);
        } else {
          beginActivity(pickNextActivity());
        }
      }
      return buildPose();
    },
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
