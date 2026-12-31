import type * as THREE from 'three';

export type PcFanAxis = 'x' | 'z';

export type PcFanSpec = {
  axis: PcFanAxis;
  /** Angular velocity in radians per second. */
  speedRadPerSec: number;
};

export type SpinningPcFan = {
  node: THREE.Object3D;
  axis: PcFanAxis;
  speedRadPerSec: number;
};

/**
 * Exact Blender-to-Three.js spin axes for the 6 separated PC fan rotors:
 * - GPU fans face Blender -Y (out the side window) -> spin around Three.js Z.
 * - Case fans face Blender +/-X (front/rear airflow) -> spin around Three.js X.
 */
export const PC_FAN_SPECS: Record<string, PcFanSpec> = {
  PC_GPUFan_0: { axis: 'z', speedRadPerSec: 7.4 },
  PC_GPUFan_1: { axis: 'z', speedRadPerSec: 7.8 },
  PC_GPUFan_2: { axis: 'z', speedRadPerSec: 7.2 },
  PC_CaseFan_Rear: { axis: 'x', speedRadPerSec: 5.8 },
  PC_CaseFan_FrontTop: { axis: 'x', speedRadPerSec: 6.2 },
  PC_CaseFan_FrontBot: { axis: 'x', speedRadPerSec: 6.0 },
};

export function resolvePcFanSpec(nodeName: string): PcFanSpec | null {
  return PC_FAN_SPECS[nodeName] ?? null;
}

/**
 * Advances all detected spinning PC fan rotors cleanly per frame,
 * halting motion automatically when `prefersReducedMotion` is enabled.
 */
export function stepSpinningPcFans(
  fans: readonly SpinningPcFan[],
  dtSeconds: number,
  prefersReducedMotion: boolean
): void {
  if (prefersReducedMotion || dtSeconds <= 0) return;
  for (const fan of fans) {
    if (fan.axis === 'z') {
      fan.node.rotation.z += dtSeconds * fan.speedRadPerSec;
    } else {
      fan.node.rotation.x += dtSeconds * fan.speedRadPerSec;
    }
  }
}
