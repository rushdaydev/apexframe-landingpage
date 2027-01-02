export type CameraFocusPreset =
  | 'overview'
  | 'raka'
  | 'lila'
  | 'milo'
  | 'cuking'
  | 'paired'
  | 'pairedCuking'
  | 'pairedThrow'
  | 'signs'
  | 'pets';

export type CameraPose = {
  pos: [number, number, number];
  target: [number, number, number];
};

export const CAMERA_PRESETS: Record<CameraFocusPreset, CameraPose> = {
  overview: { pos: [7.25, 5.15, 7.25], target: [-0.22, 0.98, 0.12] },
  raka: { pos: [3.35, 1.85, 3.25], target: [0.68, 0.78, 0.52] },
  lila: { pos: [1.55, 2.05, 1.95], target: [-0.62, 0.85, -0.42] },
  milo: { pos: [2.05, 1.15, 0.52], target: [0.64, 0.28, -0.82] },
  cuking: { pos: [2.25, 1.05, 0.42], target: [1.08, 0.22, -0.88] },
  paired: { pos: [2.85, 1.52, 1.35], target: [0.58, 0.46, -0.58] },
  pairedCuking: { pos: [3.05, 1.48, 1.25], target: [1.02, 0.42, -0.58] },
  pairedThrow: { pos: [3.55, 2.15, 2.55], target: [0.46, 0.42, 0.14] },
  signs: { pos: [2.85, 2.4, 4.85], target: [-1.8, 1.45, 2.2] },
  pets: { pos: [3.2, 2.2, 1.6], target: [0.78, 0.4, -0.92] },
};

export const INTRO_START_POS: [number, number, number] = [5.6, 6.2, 8.6];

export function resolveMaxOrbitDistance(aspect: number): number {
  return aspect < 0.9 ? 26 : 16.5;
}

export function getResponsivePreset(
  preset: CameraFocusPreset,
  aspect: number
): CameraPose {
  const base = CAMERA_PRESETS[preset];
  if (aspect >= 0.9) {
    return base;
  }

  if (preset === 'overview') {
    const pullback = Math.min(2.2, Math.max(1.2, 0.96 / Math.max(aspect, 0.43)));
    const target: [number, number, number] = [-0.42, 0.96, 0.16];
    const dx = base.pos[0] - base.target[0];
    const dy = base.pos[1] - base.target[1];
    const dz = base.pos[2] - base.target[2];
    return {
      pos: [
        target[0] + dx * pullback,
        target[1] + dy * pullback,
        target[2] + dz * pullback,
      ],
      target,
    };
  }

  if (
    preset === 'raka' ||
    preset === 'lila' ||
    preset === 'milo' ||
    preset === 'cuking' ||
    preset === 'paired' ||
    preset === 'pairedCuking' ||
    preset === 'pairedThrow'
  ) {
    const pullback =
      preset === 'raka'
        ? 1.52
        : preset === 'lila'
          ? 1.58
          : preset === 'milo'
            ? 1.38
            : preset === 'cuking'
              ? 1.42
              : 1.45;
    const dx = base.pos[0] - base.target[0];
    const dy = base.pos[1] - base.target[1];
    const dz = base.pos[2] - base.target[2];
    const loweredTargetY =
      preset === 'raka'
        ? 0.08
        : preset === 'lila'
          ? 0.14
          : preset === 'milo' || preset === 'cuking'
            ? -0.06
            : 0.04;
    const target: [number, number, number] = [
      base.target[0],
      loweredTargetY,
      base.target[2],
    ];
    return {
      pos: [
        target[0] + dx * pullback,
        target[1] + dy * pullback + 0.35,
        target[2] + dz * pullback,
      ],
      target,
    };
  }

  return base;
}
