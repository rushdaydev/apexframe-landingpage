import * as THREE from 'three';
import {
  PET_CAT_ANIMATIONS,
  PET_DOG_ANIMATIONS,
  PET_EXPRESSION_PRESETS,
  PET_MORPH_TARGETS,
  PET_SHARED_ANIMATIONS,
} from '@/data/cozyCatalog';
import type {
  LabSubjectId,
  PetId,
  PetSpecies,
  Result,
} from '@/types/universe.types';

export const FOOD_BOWL_GLB_URL = '/models/pets/cozy-food-bowl.glb';
export const WATER_BOWL_GLB_URL = '/models/pets/cozy-water-bowl.glb';
export const PET_INTERACTIONS_JSON_URL = '/models/pets/interactions.json';
export const MILO_EXTRA_CLIPS_URL = '/models/pets/milo-clips.json';

export type BowlTransformProfile = {
  position: [number, number, number];
  yaw: number;
  scale: [number, number, number];
  frames: number;
  contacts: number[];
};

export type PetInteractionEntry = {
  file: string;
  Eat: BowlTransformProfile;
  Drink: BowlTransformProfile;
};

export type PetInteractionsConfig = {
  version: number;
  pets: Record<string, PetInteractionEntry>;
};

export type ResolvedPetBowlSpec =
  | { kind: 'none' }
  | {
      kind: 'food' | 'water';
      position: [number, number, number];
      yaw: number;
      scale: [number, number, number];
    };

export const DEFAULT_PET_CLIPS: Record<PetId, string> = {
  milo: 'Play',
  cuking: 'Pounce',
};

export type PetDuetBeat = {
  durationSec: number;
  milo: { clip: string; expression: string };
  cuking: { clip: string; expression: string };
};

/**
 * Pool of playful duet moments between Milo and Cuking when resting in the
 * room outside of Live Rig Lab. Selected dynamically without repeating the
 * same pair back-to-back.
 */
export const PET_PLAY_DUET_BEATS: readonly PetDuetBeat[] = [
  {
    durationSec: 3.0,
    milo: { clip: 'Play', expression: 'Happy' },
    cuking: { clip: 'Head_Tilt', expression: 'Curious' },
  },
  {
    durationSec: 2.6,
    milo: { clip: 'Wag_Tail', expression: 'Happy' },
    cuking: { clip: 'Pounce', expression: 'Happy' },
  },
  {
    durationSec: 2.4,
    milo: { clip: 'Jump', expression: 'Happy' },
    cuking: { clip: 'Play', expression: 'Happy' },
  },
  {
    durationSec: 2.8,
    milo: { clip: 'Head_Tilt', expression: 'Curious' },
    cuking: { clip: 'Tail_Flick', expression: 'Curious' },
  },
  {
    durationSec: 2.4,
    milo: { clip: 'Bark', expression: 'Happy' },
    cuking: { clip: 'Startle', expression: 'Surprised' },
  },
  {
    durationSec: 3.2,
    milo: { clip: 'Sniff', expression: 'Curious' },
    cuking: { clip: 'Groom', expression: 'Neutral' },
  },
];

export function pickNextPetDuetBeatIndex(
  currentIdx: number,
  rng: () => number = Math.random
): number {
  const count = PET_PLAY_DUET_BEATS.length;
  if (count <= 1) return 0;
  const raw = Math.floor(rng() * (count - 1));
  return raw >= currentIdx ? (raw + 1) % count : raw;
}

export const DEFAULT_PET_INTERACTIONS: PetInteractionsConfig = {
  version: 1,
  pets: {
    Milo: {
      file: 'GLB/cozy-milo-golden-retriever.glb',
      Eat: {
        position: [0, 0, 0.308237],
        yaw: 0,
        scale: [1.11686, 1.002402, 1.11686],
        frames: 48,
        contacts: [8, 24, 40],
      },
      Drink: {
        position: [0, 0, 0.318962],
        yaw: 0,
        scale: [1.11686, 0.998264, 1.11686],
        frames: 36,
        contacts: [6, 18, 30],
      },
    },
    Cuking: {
      file: 'GLB/cozy-cuking-calico-cat.glb',
      Eat: {
        position: [0, 0, 0.203821],
        yaw: 0,
        scale: [0.816412, 1.261562, 0.816412],
        frames: 48,
        contacts: [8, 24, 40],
      },
      Drink: {
        position: [0, 0, 0.199864],
        yaw: 0,
        scale: [0.816412, 1.375771, 0.816412],
        frames: 36,
        contacts: [6, 18, 30],
      },
    },
  },
};

const MOUTH_BUSY_CLIPS = new Set(['Eat', 'Drink', 'Bark', 'Fetch']);

const PET_INTERACTION_KEYS: Record<PetId, string> = {
  milo: 'Milo',
  cuking: 'Cuking',
};

export function isPetSubject(id: LabSubjectId): id is PetId {
  return id === 'milo' || id === 'cuking';
}

export function getPetClipsForSpecies(species: PetSpecies): readonly string[] {
  return species === 'dog'
    ? [...PET_SHARED_ANIMATIONS, ...PET_DOG_ANIMATIONS]
    : [...PET_SHARED_ANIMATIONS, ...PET_CAT_ANIMATIONS];
}

/**
 * Applies a Cozy & Pets expression preset across all descendant skinned meshes
 * (including split multi-material primitives like GEO_Eyes_1 / GEO_Eyes_2).
 * Automatically suppresses Pet_Pant on cats and suppresses mouth-open morphs
 * during Eat, Drink, Bark, or Fetch per Cozy & Pets Technical Spec Section 4 & 5.
 */
export function applyPetExpressionPreset(
  root: THREE.Object3D,
  presetId: string,
  species: PetSpecies,
  clipName?: string
): void {
  const effectivePresetId = clipName === 'Sleep' ? 'Asleep' : presetId;
  const preset =
    PET_EXPRESSION_PRESETS.find((p) => p.id === effectivePresetId) ??
    PET_EXPRESSION_PRESETS[0];

  const mouthBusy = clipName ? MOUTH_BUSY_CLIPS.has(clipName) : false;
  const weights: Record<string, number> = {};
  for (const key of PET_MORPH_TARGETS) {
    weights[key] = 0;
  }

  for (const [key, value] of Object.entries(preset.weights)) {
    if (key === 'Pet_Pant' && (species === 'cat' || mouthBusy)) continue;
    if (key === 'Smile_Happy' && mouthBusy) continue;
    weights[key] = Math.max(0, Math.min(1, value));
  }

  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    if (!node.morphTargetDictionary || !node.morphTargetInfluences) return;

    for (const [morphName, idx] of Object.entries(node.morphTargetDictionary)) {
      if (morphName in weights) {
        node.morphTargetInfluences[idx] = weights[morphName];
      }
    }
  });
}

export function resolvePetBowlSpec(
  petId: PetId,
  clipName: string,
  config: PetInteractionsConfig = DEFAULT_PET_INTERACTIONS
): ResolvedPetBowlSpec {
  if (clipName !== 'Eat' && clipName !== 'Drink') {
    return { kind: 'none' };
  }
  const key = PET_INTERACTION_KEYS[petId];
  const entry = config.pets[key] ?? DEFAULT_PET_INTERACTIONS.pets[key];
  if (!entry) {
    return { kind: 'none' };
  }
  const profile = clipName === 'Eat' ? entry.Eat : entry.Drink;
  return {
    kind: clipName === 'Eat' ? 'food' : 'water',
    position: [...profile.position] as [number, number, number],
    yaw: profile.yaw,
    scale: [...profile.scale] as [number, number, number],
  };
}

function isTuple3(value: unknown): value is [number, number, number] {
  return (
    Array.isArray(value) &&
    value.length === 3 &&
    value.every((n) => typeof n === 'number' && Number.isFinite(n))
  );
}

function isValidBowlProfile(value: unknown): value is BowlTransformProfile {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    isTuple3(candidate.position) &&
    typeof candidate.yaw === 'number' &&
    isTuple3(candidate.scale)
  );
}

export async function loadMiloExtraClips(
  url: string = MILO_EXTRA_CLIPS_URL
): Promise<Result<THREE.AnimationClip[]>> {
  try {
    const res = await fetch(url);
    if (!res.ok) {
      return {
        data: null,
        error: `Failed to fetch Milo extra clips (${res.status})`,
      };
    }
    const raw: unknown = await res.json();
    if (!Array.isArray(raw)) {
      return { data: null, error: 'Invalid milo-clips.json payload' };
    }
    const parsed: THREE.AnimationClip[] = [];
    for (const entry of raw) {
      if (!entry || typeof entry !== 'object') continue;
      parsed.push(
        THREE.AnimationClip.parse(
          entry as Parameters<typeof THREE.AnimationClip.parse>[0]
        )
      );
    }
    return { data: parsed, error: null };
  } catch (err) {
    return {
      data: null,
      error:
        err instanceof Error ? err.message : 'Unable to load Milo extra clips',
    };
  }
}

export async function loadPetInteractionsConfig(
  url: string = PET_INTERACTIONS_JSON_URL
): Promise<Result<PetInteractionsConfig>> {
  try {
    const res = await fetch(url);
    if (!res.ok) {
      return {
        data: null,
        error: `Failed to fetch pet interactions (${res.status})`,
      };
    }
    const raw: unknown = await res.json();
    if (!raw || typeof raw !== 'object') {
      return { data: null, error: 'Invalid pet interactions JSON payload' };
    }
    const obj = raw as Record<string, unknown>;
    if (!obj.pets || typeof obj.pets !== 'object') {
      return { data: null, error: 'Missing pets map in interactions JSON' };
    }
    const validatedPets: Record<string, PetInteractionEntry> = {};
    for (const [name, entry] of Object.entries(
      obj.pets as Record<string, unknown>
    )) {
      if (!entry || typeof entry !== 'object') continue;
      const e = entry as Record<string, unknown>;
      if (isValidBowlProfile(e.Eat) && isValidBowlProfile(e.Drink)) {
        validatedPets[name] = {
          file: typeof e.file === 'string' ? e.file : '',
          Eat: e.Eat,
          Drink: e.Drink,
        };
      }
    }
    if (Object.keys(validatedPets).length === 0) {
      return { data: null, error: 'No valid pet feeding profiles found' };
    }
    return {
      data: {
        version: typeof obj.version === 'number' ? obj.version : 1,
        pets: validatedPets,
      },
      error: null,
    };
  } catch (err) {
    return {
      data: null,
      error:
        err instanceof Error ? err.message : 'Unable to load pet interactions',
    };
  }
}
