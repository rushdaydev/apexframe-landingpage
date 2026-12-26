export type MotionTier = 'desktop' | 'mobile' | 'reduced';

export interface MotionProfile {
  tier: MotionTier;
  enabled: boolean;
  easePrimary: string;
  easeClip: string;
  easeTab: string;
  heroItemDuration: number;
  heroItemStagger: number;
  heroItemY: number;
  heroShowreelDuration: number;
  heroShowreelY: number;
  heroShowreelScale: number;
  sectionDuration: number;
  sectionY: number;
  cardDuration: number;
  cardStagger: number;
  cardY: number;
  tabDuration: number;
  tabY: number;
  drawProcessLine: boolean;
  processLineDuration: number;
  enableScrubbedDepth: boolean;
  enableMagnetic: boolean;
  enableCardTilt: boolean;
  enableFlipTabs: boolean;
  scrollToDuration: number;
  scrollStart: string;
}

export const MOTION_QUERIES = {
  desktop: '(min-width: 768px) and (prefers-reduced-motion: no-preference)',
  mobile: '(max-width: 767px) and (prefers-reduced-motion: no-preference)',
  reduced: '(prefers-reduced-motion: reduce)',
} as const;

export const MOTION_PROFILES: Record<MotionTier, MotionProfile> = {
  desktop: {
    tier: 'desktop',
    enabled: true,
    easePrimary: 'power3.out',
    easeClip: 'power4.out',
    easeTab: 'power2.out',
    heroItemDuration: 0.54,
    heroItemStagger: 0.07,
    heroItemY: 16,
    heroShowreelDuration: 0.68,
    heroShowreelY: 24,
    heroShowreelScale: 0.978,
    sectionDuration: 0.52,
    sectionY: 18,
    cardDuration: 0.5,
    cardStagger: 0.09,
    cardY: 20,
    tabDuration: 0.28,
    tabY: 12,
    drawProcessLine: true,
    processLineDuration: 0.68,
    enableScrubbedDepth: true,
    enableMagnetic: true,
    enableCardTilt: true,
    enableFlipTabs: true,
    scrollToDuration: 0.78,
    scrollStart: 'top 84%',
  },
  mobile: {
    tier: 'mobile',
    enabled: true,
    easePrimary: 'power2.out',
    easeClip: 'power3.out',
    easeTab: 'power2.out',
    heroItemDuration: 0.34,
    heroItemStagger: 0.045,
    heroItemY: 10,
    heroShowreelDuration: 0.42,
    heroShowreelY: 12,
    heroShowreelScale: 0.992,
    sectionDuration: 0.34,
    sectionY: 10,
    cardDuration: 0.34,
    cardStagger: 0.05,
    cardY: 12,
    tabDuration: 0.2,
    tabY: 8,
    drawProcessLine: false,
    processLineDuration: 0,
    enableScrubbedDepth: false,
    enableMagnetic: false,
    enableCardTilt: false,
    enableFlipTabs: true,
    scrollToDuration: 0.55,
    scrollStart: 'top 90%',
  },
  reduced: {
    tier: 'reduced',
    enabled: false,
    easePrimary: 'none',
    easeClip: 'none',
    easeTab: 'none',
    heroItemDuration: 0,
    heroItemStagger: 0,
    heroItemY: 0,
    heroShowreelDuration: 0,
    heroShowreelY: 0,
    heroShowreelScale: 1,
    sectionDuration: 0,
    sectionY: 0,
    cardDuration: 0,
    cardStagger: 0,
    cardY: 0,
    tabDuration: 0,
    tabY: 0,
    drawProcessLine: false,
    processLineDuration: 0,
    enableScrubbedDepth: false,
    enableMagnetic: false,
    enableCardTilt: false,
    enableFlipTabs: false,
    scrollToDuration: 0,
    scrollStart: 'top 100%',
  },
};

export interface ViewportMotionContext {
  viewportWidth: number;
  prefersReducedMotion: boolean;
}

export function resolveMotionProfile({
  viewportWidth,
  prefersReducedMotion,
}: ViewportMotionContext): MotionProfile {
  if (prefersReducedMotion) {
    return MOTION_PROFILES.reduced;
  }
  if (viewportWidth < 768) {
    return MOTION_PROFILES.mobile;
  }
  return MOTION_PROFILES.desktop;
}

export function getHeroTotalDuration(
  profile: MotionProfile,
  itemCount: number
): number {
  if (!profile.enabled || itemCount <= 0) {
    return 0;
  }
  const itemsEnd =
    profile.heroItemDuration +
    Math.max(0, itemCount - 1) * profile.heroItemStagger;
  const showreelStart = Math.max(0, itemsEnd - profile.heroItemDuration * 0.45);
  return Number((showreelStart + profile.heroShowreelDuration).toFixed(3));
}

export interface RectBounds {
  left: number;
  top: number;
  width: number;
  height: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function computeMagneticOffset(
  cursorX: number,
  cursorY: number,
  rect: RectBounds,
  maxPullPx = 7
): { x: number; y: number } {
  if (rect.width <= 0 || rect.height <= 0 || maxPullPx <= 0) {
    return { x: 0, y: 0 };
  }

  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const normX = clamp((cursorX - centerX) / (rect.width / 2), -1, 1);
  const normY = clamp((cursorY - centerY) / (rect.height / 2), -1, 1);

  return {
    x: Number((normX * maxPullPx).toFixed(2)),
    y: Number((normY * maxPullPx).toFixed(2)),
  };
}

export function computeCardTilt(
  cursorX: number,
  cursorY: number,
  rect: RectBounds,
  maxDeg = 4.2
): { rotateX: number; rotateY: number } {
  if (rect.width <= 0 || rect.height <= 0 || maxDeg <= 0) {
    return { rotateX: 0, rotateY: 0 };
  }

  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const normX = clamp((cursorX - centerX) / (rect.width / 2), -1, 1);
  const normY = clamp((cursorY - centerY) / (rect.height / 2), -1, 1);

  // Tilting top edge backward when cursor is near top (positive rotateX)
  return {
    rotateX: Number((-normY * maxDeg).toFixed(2)),
    rotateY: Number((normX * maxDeg).toFixed(2)),
  };
}

export const PROCESS_NODE_THRESHOLDS = [0.02, 0.46, 0.88] as const;

export function resolveLitProcessNodes(progress: number): boolean[] {
  const clamped = clamp(progress, 0, 1);
  return PROCESS_NODE_THRESHOLDS.map((threshold) => clamped >= threshold);
}
