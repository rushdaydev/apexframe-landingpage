import * as THREE from 'three';

type SteamPuff = {
  mesh: THREE.Mesh;
  phase: number;
  speed: number;
  radius: number;
  angle: number;
};

type AmbientMote = {
  mesh: THREE.Mesh;
  base: THREE.Vector3;
  phase: number;
  speed: number;
};

export type AmbientEffectsController = {
  setCoffeeOrigin: (origin: THREE.Vector3) => void;
  triggerCoffeeSteamBurst: () => void;
  update: (dt: number, elapsedSec: number, nightWeight: number) => void;
};

/**
 * Creates rising coffee steam wisps and gentle floating studio dust/firefly motes.
 */
export function createAmbientEffects(
  scene: THREE.Scene,
  ownedGeometries: Set<THREE.BufferGeometry>,
  ownedMaterials: Set<THREE.Material>
): AmbientEffectsController {
  const coffeeOrigin = new THREE.Vector3(-1.04, 0.85, 0.14);
  const steamPuffs: SteamPuff[] = [];
  const ambientMotes: AmbientMote[] = [];
  let steamBurstBoost = 0;

  const steamGeo = new THREE.SphereGeometry(0.026, 10, 8);
  ownedGeometries.add(steamGeo);
  for (let i = 0; i < 7; i += 1) {
    const mat = new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    });
    ownedMaterials.add(mat);
    const mesh = new THREE.Mesh(steamGeo, mat);
    scene.add(mesh);
    steamPuffs.push({
      mesh,
      phase: i / 7,
      speed: 0.34 + (i % 3) * 0.08,
      radius: 0.018 + (i % 2) * 0.01,
      angle: i * 1.7,
    });
  }

  const moteGeo = new THREE.SphereGeometry(0.022, 8, 6);
  ownedGeometries.add(moteGeo);
  for (let i = 0; i < 14; i += 1) {
    const mat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? '#FFF6D1' : '#FBE4F2',
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    });
    ownedMaterials.add(mat);
    const mesh = new THREE.Mesh(moteGeo, mat);
    const base = new THREE.Vector3(
      (((i * 41) % 100) / 100) * 3.4 - 1.7,
      0.6 + (((i * 67) % 100) / 100) * 1.9,
      (((i * 83) % 100) / 100) * 3.2 - 1.6
    );
    mesh.position.copy(base);
    scene.add(mesh);
    ambientMotes.push({
      mesh,
      base,
      phase: i * 0.9,
      speed: 0.38 + (i % 4) * 0.12,
    });
  }

  return {
    setCoffeeOrigin(origin) {
      coffeeOrigin.copy(origin);
    },

    triggerCoffeeSteamBurst() {
      steamBurstBoost = 1.6;
    },

    update(dt, elapsedSec, nightWeight) {
      steamBurstBoost = THREE.MathUtils.damp(steamBurstBoost, 0, 2.2, dt);
      for (const puff of steamPuffs) {
        const t =
          (puff.phase + elapsedSec * (puff.speed + steamBurstBoost * 0.35)) % 1;
        puff.mesh.position.set(
          coffeeOrigin.x +
            Math.cos(puff.angle + elapsedSec * 1.4) * puff.radius * (0.5 + t),
          coffeeOrigin.y + t * (0.36 + steamBurstBoost * 0.22),
          coffeeOrigin.z +
            Math.sin(puff.angle + elapsedSec * 1.1) * puff.radius * (0.5 + t)
        );
        puff.mesh.scale.setScalar(
          (0.55 + t * 1.15) * (1 + steamBurstBoost * 0.35)
        );
        const mat = puff.mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = Math.sin(t * Math.PI) * (0.34 + steamBurstBoost * 0.26);
      }

      for (const mote of ambientMotes) {
        mote.mesh.position.set(
          mote.base.x + Math.sin(elapsedSec * mote.speed + mote.phase) * 0.12,
          mote.base.y +
            Math.cos(elapsedSec * mote.speed * 0.8 + mote.phase) * 0.09,
          mote.base.z +
            Math.sin(elapsedSec * mote.speed * 0.65 + mote.phase * 1.3) * 0.1
        );
        const mat = mote.mesh.material as THREE.MeshBasicMaterial;
        mat.opacity =
          (0.32 + nightWeight * 0.35) *
          (0.65 + 0.35 * Math.sin(elapsedSec * 1.8 + mote.phase));
      }
    },
  };
}
