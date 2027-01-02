import type {
  DecorativePropId,
  HotspotId,
  HoverTargetId,
} from '@/types/universe.types';

export type HoverMotionProfile = {
  /** Uniform scale multiplier when hovered (1.0 = no scale). */
  scale: number;
  /** Vertical hop/lift in meters along Three.js +Y. */
  liftY: number;
  /** Local Euler rotation deltas in radians on hover. */
  rotX: number;
  rotY: number;
  rotZ: number;
  /** GSAP enter duration in seconds. */
  inDuration: number;
  /** GSAP exit duration in seconds. */
  outDuration: number;
  /** GSAP enter easing (Sooah-inspired back.out bounce). */
  inEase: string;
  /** GSAP exit easing. */
  outEase: string;
  /** Whether clicking triggers an app action (also controls cursor: pointer). */
  clickable: boolean;
  /** Whether to show a floating HUD tooltip on hover. */
  showTooltip: boolean;
  /** Extra padding (meters) around static invisible raycast hitbox for small props. */
  hitboxPad: number;
  /** Shader warm glow intensity boost on hover (0..1). */
  shaderBoost: number;
};

export const DECORATIVE_PROP_IDS: readonly DecorativePropId[] = [
  'Prop_Headphones',
  'Prop_WallClock',
  'Prop_ShelfBooks',
  'Prop_BobaCup',
  'Prop_Fishbowl',
  'Prop_FloorPlant',
  'Prop_DeskChair',
] as const;

export const STAGE_HOTSPOT_IDS: readonly HotspotId[] = [
  'Sign_Packs',
  'Sign_Cast',
  'Sign_Free',
  'Sign_Studio',
  'Prop_PetCorner',
  'Prop_DeskLamp',
  'Prop_CoffeeMug',
] as const;

const SIGN_PROFILE: HoverMotionProfile = {
  scale: 1.22,
  liftY: 0.012,
  // CCW tilt in the sign's outward-facing plane (matching Sooah's hanging wooden signs)
  rotX: 0.1,
  rotY: 0,
  rotZ: 0.07,
  inDuration: 0.38,
  outDuration: 0.32,
  inEase: 'back.out(2.1)',
  outEase: 'power2.out',
  clickable: true,
  showTooltip: false,
  hitboxPad: 0.02,
  shaderBoost: 1.0,
};

const CHARACTER_PROFILE: HoverMotionProfile = {
  scale: 1.045,
  liftY: 0,
  rotX: 0,
  rotY: 0,
  rotZ: 0,
  inDuration: 0.3,
  outDuration: 0.26,
  inEase: 'back.out(1.8)',
  outEase: 'power2.out',
  clickable: true,
  showTooltip: true,
  hitboxPad: 0,
  shaderBoost: 0,
};

/**
 * Sooah-inspired tactile toy-box hover choreography for every hoverable object
 * in the Cozy Universe 3D diorama. Small decorative objects get proportionally
 * larger pops so every hover feels delightfully responsive at overview zoom.
 */
export const HOVER_MOTION_PROFILES: Record<HoverTargetId, HoverMotionProfile> = {
  Sign_Packs: SIGN_PROFILE,
  Sign_Cast: SIGN_PROFILE,
  Sign_Free: SIGN_PROFILE,
  Sign_Studio: SIGN_PROFILE,

  Prop_PetCorner: {
    scale: 1.14,
    // Kirby-style playful vertical hop
    liftY: 0.075,
    rotX: -0.05,
    rotY: 0.04,
    rotZ: 0.06,
    inDuration: 0.42,
    outDuration: 0.34,
    inEase: 'back.out(2.0)',
    outEase: 'power2.out',
    clickable: true,
    showTooltip: true,
    hitboxPad: 0.03,
    shaderBoost: 0.9,
  },

  Prop_DeskLamp: {
    scale: 1.24,
    liftY: 0.024,
    rotX: 0.08,
    rotY: 0,
    rotZ: -0.1,
    inDuration: 0.38,
    outDuration: 0.3,
    inEase: 'back.out(2.1)',
    outEase: 'power2.out',
    clickable: true,
    showTooltip: true,
    hitboxPad: 0.03,
    shaderBoost: 1.0,
  },

  Prop_CoffeeMug: {
    scale: 1.56,
    liftY: 0.034,
    rotX: 0.1,
    rotY: 0.12,
    rotZ: -0.15,
    inDuration: 0.36,
    outDuration: 0.28,
    inEase: 'back.out(2.3)',
    outEase: 'power2.out',
    clickable: true,
    showTooltip: true,
    hitboxPad: 0.05,
    shaderBoost: 1.0,
  },

  Character_Raka: CHARACTER_PROFILE,
  Character_Lila: CHARACTER_PROFILE,
  Pet_Milo: {
    ...CHARACTER_PROFILE,
    scale: 1.08,
  },
  Pet_Cuking: {
    ...CHARACTER_PROFILE,
    scale: 1.09,
  },

  Prop_Headphones: {
    scale: 1.46,
    liftY: 0.03,
    rotX: 0.04,
    rotY: 0.22,
    rotZ: -0.1,
    inDuration: 0.38,
    outDuration: 0.3,
    inEase: 'back.out(2.2)',
    outEase: 'power2.out',
    clickable: false,
    showTooltip: false,
    hitboxPad: 0.045,
    shaderBoost: 0.75,
  },

  Prop_BobaCup: {
    scale: 1.62,
    liftY: 0.036,
    rotX: 0.1,
    rotY: -0.14,
    rotZ: 0.15,
    inDuration: 0.36,
    outDuration: 0.28,
    inEase: 'back.out(2.3)',
    outEase: 'power2.out',
    clickable: false,
    showTooltip: false,
    hitboxPad: 0.055,
    shaderBoost: 0.75,
  },

  Prop_Fishbowl: {
    scale: 1.24,
    liftY: 0.03,
    rotX: 0.06,
    rotY: 0.1,
    rotZ: -0.1,
    inDuration: 0.4,
    outDuration: 0.32,
    inEase: 'back.out(2.1)',
    outEase: 'power2.out',
    clickable: false,
    showTooltip: false,
    hitboxPad: 0.03,
    shaderBoost: 0.75,
  },

  Prop_WallClock: {
    scale: 1.28,
    liftY: 0,
    // Wall clock sits on the left wall facing +X, so rotX gives a playful dial twist
    rotX: 0.22,
    rotY: 0,
    rotZ: 0.04,
    inDuration: 0.36,
    outDuration: 0.3,
    inEase: 'back.out(2.2)',
    outEase: 'power2.out',
    clickable: false,
    showTooltip: false,
    hitboxPad: 0.05,
    shaderBoost: 0.75,
  },

  Prop_ShelfBooks: {
    scale: 1.22,
    liftY: 0.026,
    rotX: 0.08,
    rotY: 0,
    rotZ: -0.09,
    inDuration: 0.38,
    outDuration: 0.3,
    inEase: 'back.out(2.0)',
    outEase: 'power2.out',
    clickable: false,
    showTooltip: false,
    hitboxPad: 0.035,
    shaderBoost: 0.75,
  },

  Prop_FloorPlant: {
    scale: 1.18,
    liftY: 0.024,
    rotX: -0.05,
    rotY: 0.14,
    rotZ: 0.06,
    inDuration: 0.4,
    outDuration: 0.32,
    inEase: 'back.out(2.0)',
    outEase: 'power2.out',
    clickable: false,
    showTooltip: false,
    hitboxPad: 0.03,
    shaderBoost: 0.75,
  },

  Prop_DeskChair: {
    scale: 1.06,
    liftY: 0,
    rotX: 0,
    rotY: 0,
    rotZ: 0,
    inDuration: 0.34,
    outDuration: 0.28,
    inEase: 'back.out(1.9)',
    outEase: 'power2.out',
    clickable: false,
    showTooltip: false,
    hitboxPad: 0,
    shaderBoost: 0.55,
  },
};

export function isClickableHotspot(id: HoverTargetId): id is HotspotId {
  return HOVER_MOTION_PROFILES[id].clickable;
}

export function shouldShowHoverTooltip(
  id: HoverTargetId,
  labActive: boolean
): boolean {
  const profile = HOVER_MOTION_PROFILES[id];
  if (!profile.showTooltip) return false;
  if (labActive && (id.startsWith('Character_') || id.startsWith('Pet_'))) {
    return false;
  }
  return true;
}

export function resolveHoverCursor(id: HoverTargetId | null): 'pointer' | 'grab' {
  if (!id) return 'grab';
  return isClickableHotspot(id) ? 'pointer' : 'grab';
}
