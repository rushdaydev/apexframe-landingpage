import * as THREE from 'three';
import {
  HAND_SOCKET_TRANSFORMS,
  type SocketTransform,
} from '@/lib/props/propBindings';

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
 * calibrated to sit flush under the Sit_Idle / Sit_Talk pelvis.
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

  const rimGeo = new THREE.CylinderGeometry(0.235, 0.225, 0.052, 28);
  ownedGeometries.add(rimGeo);
  const rim = new THREE.Mesh(rimGeo, woodMat);
  rim.position.set(0, 0.282, -0.045);
  group.add(rim);

  const cushionGeo = new THREE.CylinderGeometry(0.222, 0.232, 0.054, 28);
  ownedGeometries.add(cushionGeo);
  const cushion = new THREE.Mesh(cushionGeo, cushionMat);
  cushion.position.set(0, 0.31, -0.045);
  group.add(cushion);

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
 * aligned with Sleep_LieDown (offsetY = -0.37 m).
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

  const padGeo = new THREE.BoxGeometry(0.76, 0.095, 1.46);
  ownedGeometries.add(padGeo);
  const pad = new THREE.Mesh(padGeo, mattressMat);
  pad.position.set(0, 0.05, 0.06);
  group.add(pad);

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

  const quiltGeo = new THREE.BoxGeometry(0.79, 0.04, 0.38);
  ownedGeometries.add(quiltGeo);
  const quilt = new THREE.Mesh(quiltGeo, quiltMat);
  quilt.position.set(0, 0.088, 0.58);
  group.add(quilt);

  const pillowGeo = new THREE.SphereGeometry(0.18, 24, 16);
  ownedGeometries.add(pillowGeo);
  const pillow = new THREE.Mesh(pillowGeo, pillowMat);
  pillow.scale.set(1.95, 0.84, 1.38);
  pillow.position.set(0, 0.195, -0.39);
  pillow.rotation.x = 0.2;
  group.add(pillow);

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
 * the exact `Hand.L` parent-local transform from `prop-bindings.json`.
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
