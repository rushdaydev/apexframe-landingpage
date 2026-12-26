import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

export type DioramaCameraPreset = 'isometric' | 'counter' | 'overhead';
export type DioramaLightMood = 'studio' | 'sunlit';

export type CameraPresetConfig = {
  id: DioramaCameraPreset;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
};

export const DIORAMA_CAMERA_PRESETS: Record<
  DioramaCameraPreset,
  CameraPresetConfig
> = {
  isometric: {
    id: 'isometric',
    label: 'Isometric',
    position: [5.55, 4.15, 5.85],
    target: [0.0, 0.56, 0.08],
  },
  counter: {
    id: 'counter',
    label: 'Counter Close-Up',
    position: [-0.22, 1.68, 1.58],
    target: [0.88, 0.9, -0.36],
  },
  overhead: {
    id: 'overhead',
    label: 'Overhead',
    position: [1.65, 8.85, 2.35],
    target: [0.0, 0.25, 0.05],
  },
};

export type DioramaMoodPalette = {
  backgroundColor: string;
  ambientLightColor: string;
  rimLightColor: string;
  plinthEdgeColor: string;
  plinthBaseColor: string;
  keyIntensity: number;
  keyPosition: [number, number, number];
  hemiIntensity: number;
  rimIntensity: number;
  fogNear: number;
  fogFar: number;
};

// Matched directly to Under The Layer's DioramaPlinth palettes (pastel_day & golden_hour).
const MOOD_PALETTES: Record<DioramaLightMood, DioramaMoodPalette> = {
  studio: {
    backgroundColor: '#EDE2D3',
    ambientLightColor: '#FFF5E8',
    rimLightColor: '#FFE0B5',
    plinthEdgeColor: '#B89876',
    plinthBaseColor: '#6E553E',
    keyIntensity: 1.56,
    keyPosition: [3.8, 6.2, 4.2],
    hemiIntensity: 0.72,
    rimIntensity: 0.62,
    fogNear: 15,
    fogFar: 34,
  },
  sunlit: {
    backgroundColor: '#E8CFAF',
    ambientLightColor: '#FFD6A5',
    rimLightColor: '#FB923C',
    plinthEdgeColor: '#A67C52',
    plinthBaseColor: '#5C4028',
    keyIntensity: 1.92,
    keyPosition: [-4.6, 4.6, 4.8],
    hemiIntensity: 0.64,
    rimIntensity: 1.15,
    fogNear: 14,
    fogFar: 32,
  },
};

// Exact room and prop constants ported from Under The Layer v4s-001-coffee-decoy.
const MODEL_BASE = '/models/cafe';
const CAFE_ROOM_SCALE = 0.78;
const CAFE_FLOOR_Y = 0.2 * CAFE_ROOM_SCALE;
const TABLE_TOP_Y = CAFE_FLOOR_Y + 0.68;
const BISTRO_POS: [number, number] = [-0.08, 0.72];
const PLINTH_WIDTH = 3.16;
const PLINTH_DEPTH = 3.16;
const PLINTH_THICKNESS = 0.22;

const COZY_MINIATURE_FRAGMENT = `
  vec3 key = normalize(vec3(-0.48, 0.86, 0.52));
  float light = dot(normal, key);
  float wrap = 0.44 + 0.56 * smoothstep(-0.35, 0.78, light);
  vec3 pigment = pow(diffuseColor.rgb, vec3(0.92));
  vec3 warmth = mix(vec3(0.96, 0.94, 0.98), vec3(1.06, 1.01, 0.94), smoothstep(-0.3, 0.8, light));
  float rim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.5);
  outgoingLight = mix(pigment * wrap * warmth, outgoingLight, 0.58)
                + vec3(0.08, 0.06, 0.04) * rim * smoothstep(-0.1, 0.65, light);
`;

const WARM_SHEEN_TINT = new THREE.Color('#FFF8F0');
const MICRO_CLAY_SIZE = 128;

export type DioramaRigHandles = {
  root: THREE.Group;
  keyLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  rimLight: THREE.DirectionalLight;
  update: (dt: number, elapsedSec: number) => void;
  dispose: () => void;
};

type SteamParticle = {
  mesh: THREE.Mesh;
  phase: number;
  speed: number;
  radius: number;
  angle: number;
};

type DustMote = {
  mesh: THREE.Mesh;
  base: THREE.Vector3;
  phase: number;
  speed: number;
};

type PropPlacement = {
  file: string;
  position: [number, number, number];
  rotationY?: number;
  targetHeight?: number;
  scale?: number;
  preferredClips?: string[];
  sway?: boolean;
};

const CAFE_PROPS: readonly PropPlacement[] = [
  {
    file: 'milkshake-glass.glb',
    position: [BISTRO_POS[0], TABLE_TOP_Y, BISTRO_POS[1]],
    targetHeight: 0.34,
  },
  {
    file: 'coffee-cup-saucer.glb',
    position: [BISTRO_POS[0] - 0.16, TABLE_TOP_Y, BISTRO_POS[1] + 0.08],
    targetHeight: 0.13,
  },
  {
    file: 'tip-jar.glb',
    position: [BISTRO_POS[0] + 0.16, TABLE_TOP_Y, BISTRO_POS[1] + 0.06],
    targetHeight: 0.16,
  },
  {
    file: 'cafe-menu-chalkboard-blank.glb',
    position: [0.58, CAFE_FLOOR_Y, 1.24],
    rotationY: 0.32,
    targetHeight: 0.72,
  },
  {
    file: 'monstera-plant.glb',
    position: [1.26, CAFE_FLOOR_Y, 0.98],
    targetHeight: 0.76,
    sway: true,
  },
  {
    file: 'cozy-villager-teen-rigged.glb',
    position: [-0.46, CAFE_FLOOR_Y, 0.98],
    rotationY: 1.68,
    targetHeight: 1.18,
    preferredClips: ['idle'],
  },
  {
    file: 'cozy-villager-baker-rigged.glb',
    position: [0.36, CAFE_FLOOR_Y, -0.14],
    rotationY: 0.38,
    targetHeight: 1.22,
    preferredClips: ['wave', 'greet', 'idle'],
  },
  {
    file: 'cozy-villager-librarian-rigged.glb',
    position: [-1.02, CAFE_FLOOR_Y, 0.9],
    rotationY: 1.18,
    targetHeight: 1.16,
    preferredClips: ['idle'],
  },
];

function hashTileable2D(x: number, y: number, period: number): number {
  const xi = ((x % period) + period) % period;
  const yi = ((y % period) + period) % period;
  let h = Math.imul(xi, 374761393) + Math.imul(yi, 668265263) + 1442695041;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function sampleTileableNoise(u: number, v: number, freq: number): number {
  const x = u * freq;
  const y = v * freq;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const n00 = hashTileable2D(x0, y0, freq);
  const n10 = hashTileable2D(x0 + 1, y0, freq);
  const n01 = hashTileable2D(x0, y0 + 1, freq);
  const n11 = hashTileable2D(x0 + 1, y0 + 1, freq);
  return (n00 + (n10 - n00) * sx) * (1 - sy) + (n01 + (n11 - n01) * sx) * sy;
}

function createMicroClayTexture(): THREE.DataTexture {
  const data = new Uint8Array(MICRO_CLAY_SIZE * MICRO_CLAY_SIZE * 4);
  for (let y = 0; y < MICRO_CLAY_SIZE; y++) {
    const v = y / MICRO_CLAY_SIZE;
    for (let x = 0; x < MICRO_CLAY_SIZE; x++) {
      const u = x / MICRO_CLAY_SIZE;
      const height = sampleTileableNoise(u, v, 8) * 0.75 + sampleTileableNoise(u, v, 20) * 0.25;
      const byte = Math.max(0, Math.min(255, Math.round(height * 255)));
      const idx = (y * MICRO_CLAY_SIZE + x) * 4;
      data[idx] = byte;
      data[idx + 1] = byte;
      data[idx + 2] = byte;
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, MICRO_CLAY_SIZE, MICRO_CLAY_SIZE, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 28, 128, 128, 124);
    grad.addColorStop(0, 'rgba(66, 44, 24, 0.34)');
    grad.addColorStop(0.55, 'rgba(66, 44, 24, 0.14)');
    grad.addColorStop(1, 'rgba(66, 44, 24, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function applyUnderTheLayerFinish(
  object: THREE.Object3D,
  clayTex: THREE.DataTexture,
  ownedMaterials: Set<THREE.Material>
): void {
  const cache = new Map<THREE.Material, THREE.Material>();

  const adapt = (source: THREE.Material, isSkinned: boolean): THREE.Material => {
    if (!(source instanceof THREE.MeshStandardMaterial)) return source;
    const cached = cache.get(source);
    if (cached) return cached;

    const target = isSkinned ? new THREE.MeshPhysicalMaterial() : source.clone();
    if (target instanceof THREE.MeshPhysicalMaterial && !(source instanceof THREE.MeshPhysicalMaterial)) {
      THREE.MeshStandardMaterial.prototype.copy.call(target, source);
    }

    target.metalness = 0;
    target.roughness = 0.88;
    target.envMapIntensity = 0.92;
    target.normalMap = null;
    target.customProgramCacheKey = () => 'cozy_miniature';
    target.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `${COZY_MINIATURE_FRAGMENT}\n#include <opaque_fragment>`
      );
    };

    if (target instanceof THREE.MeshPhysicalMaterial && isSkinned) {
      target.sheen = 0.35;
      target.sheenRoughness = 0.78;
      target.sheenColor = target.color.clone().lerp(WARM_SHEEN_TINT, 0.35);
    }

    if (!target.bumpMap) {
      target.bumpMap = clayTex;
      target.bumpScale = isSkinned ? 0.0005 : 0.001;
    }

    target.needsUpdate = true;
    cache.set(source, target);
    ownedMaterials.add(target);
    return target;
  };

  object.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    node.castShadow = true;
    node.receiveShadow = true;
    const isSkinned = node instanceof THREE.SkinnedMesh;
    node.material = Array.isArray(node.material)
      ? node.material.map((m) => adapt(m, isSkinned))
      : adapt(node.material, isSkinned);
  });
}

function seatAndScaleProp(
  model: THREE.Object3D,
  options: { targetHeight?: number; scale?: number }
): void {
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  box.getSize(size);

  if (options.targetHeight && size.y > 0.0001) {
    model.scale.setScalar(options.targetHeight / size.y);
  } else if (options.scale) {
    model.scale.setScalar(options.scale);
  }

  model.updateMatrixWorld(true);
  const groundedBox = new THREE.Box3().setFromObject(model);
  model.position.y -= groundedBox.min.y;
}

function pickPreferredClip(
  clips: THREE.AnimationClip[],
  preferred: string[]
): THREE.AnimationClip | null {
  if (clips.length === 0) return null;
  for (const name of preferred) {
    const match = clips.find((c) => c.name.toLowerCase().includes(name.toLowerCase()));
    if (match) return match;
  }
  return clips[0];
}

function loadGltf(loader: GLTFLoader, url: string): Promise<GLTF> {
  return new Promise((resolve, reject) => {
    loader.load(url, resolve, undefined, reject);
  });
}

export async function buildCafeDioramaScene(
  scene: THREE.Scene,
  _renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  onProgress?: (loaded: number, total: number) => void
): Promise<DioramaRigHandles> {
  const root = new THREE.Group();
  root.name = 'underthelayer-cafe-diorama';
  scene.add(root);

  const ownedMaterials = new Set<THREE.Material>();
  const ownedGeometries = new Set<THREE.BufferGeometry>();
  const ownedTextures = new Set<THREE.Texture>();
  const mixers: THREE.AnimationMixer[] = [];
  const swayNodes: THREE.Object3D[] = [];

  const clayTex = createMicroClayTexture();
  const shadowTex = createContactShadowTexture();
  ownedTextures.add(clayTex);
  ownedTextures.add(shadowTex);

  // Seamless studio backdrop dome (keeps pastel cream clean across ACES tone mapping)
  const backdropGeo = new THREE.SphereGeometry(28, 24, 16);
  const backdropMat = new THREE.MeshBasicMaterial({
    color: MOOD_PALETTES.studio.backgroundColor,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const backdropDome = new THREE.Mesh(backdropGeo, backdropMat);
  backdropDome.name = 'diorama-backdrop-dome';
  backdropDome.renderOrder = -10;
  root.add(backdropDome);
  ownedGeometries.add(backdropGeo);
  ownedMaterials.add(backdropMat);

  // Floating DioramaPlinth (top surface exact y = 0)
  const upperH = PLINTH_THICKNESS * 0.62;
  const lowerH = PLINTH_THICKNESS * 0.38;

  const upperSlabGeo = new THREE.BoxGeometry(PLINTH_WIDTH, upperH, PLINTH_DEPTH);
  const upperSlabMat = new THREE.MeshStandardMaterial({
    color: '#C7AC8E',
    roughness: 0.8,
    metalness: 0.0,
  });
  const upperSlab = new THREE.Mesh(upperSlabGeo, upperSlabMat);
  upperSlab.position.y = -upperH / 2;
  upperSlab.castShadow = true;
  upperSlab.receiveShadow = true;
  root.add(upperSlab);

  const lowerBaseGeo = new THREE.BoxGeometry(PLINTH_WIDTH - 0.1, lowerH, PLINTH_DEPTH - 0.1);
  const lowerBaseMat = new THREE.MeshStandardMaterial({
    color: MOOD_PALETTES.studio.plinthBaseColor,
    roughness: 0.84,
    metalness: 0.0,
  });
  const lowerBase = new THREE.Mesh(lowerBaseGeo, lowerBaseMat);
  lowerBase.position.y = -upperH - lowerH / 2;
  lowerBase.castShadow = true;
  lowerBase.receiveShadow = true;
  root.add(lowerBase);

  const contactGeo = new THREE.CircleGeometry(2.85, 42);
  const contactMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(contactGeo, contactMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = -PLINTH_THICKNESS - 0.08;
  root.add(contactShadow);
  ownedGeometries.add(upperSlabGeo);
  ownedGeometries.add(lowerBaseGeo);
  ownedGeometries.add(contactGeo);
  ownedMaterials.add(upperSlabMat);
  ownedMaterials.add(lowerBaseMat);
  ownedMaterials.add(contactMat);

  // Compact circular bistro pedestal table seated cleanly in the open front-center zone.
  const bistroGroup = new THREE.Group();
  bistroGroup.position.set(BISTRO_POS[0], CAFE_FLOOR_Y, BISTRO_POS[1]);

  const baseGeo = new THREE.CylinderGeometry(0.16, 0.2, 0.04, 24);
  const baseMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.36, metalness: 0.65 });
  const stemGeo = new THREE.CylinderGeometry(0.04, 0.05, 0.64, 18);
  const stemMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.38, metalness: 0.65 });
  const topGeo = new THREE.CylinderGeometry(0.25, 0.24, 0.032, 32);
  const topMat = new THREE.MeshStandardMaterial({ color: '#F3ECE2', roughness: 0.28, metalness: 0.02 });

  const baseMesh = new THREE.Mesh(baseGeo, baseMat);
  baseMesh.position.y = 0.02;
  baseMesh.castShadow = baseMesh.receiveShadow = true;
  const stemMesh = new THREE.Mesh(stemGeo, stemMat);
  stemMesh.position.y = 0.34;
  stemMesh.castShadow = stemMesh.receiveShadow = true;
  const topMesh = new THREE.Mesh(topGeo, topMat);
  topMesh.position.y = 0.665;
  topMesh.castShadow = topMesh.receiveShadow = true;
  bistroGroup.add(baseMesh, stemMesh, topMesh);
  root.add(bistroGroup);
  ownedGeometries.add(baseGeo);
  ownedGeometries.add(stemGeo);
  ownedGeometries.add(topGeo);
  ownedMaterials.add(baseMat);
  ownedMaterials.add(stemMat);
  ownedMaterials.add(topMat);

  // Load real prebuilt Grab3D cafe room + cast + props in parallel
  const loader = new GLTFLoader();
  const totalAssets = 1 + CAFE_PROPS.length;
  let loadedCount = 0;
  const bumpProgress = () => {
    loadedCount += 1;
    onProgress?.(loadedCount, totalAssets);
  };

  const roomPromise = loadGltf(loader, `${MODEL_BASE}/cafe-interior.glb`).then((gltf) => {
    bumpProgress();
    return gltf;
  });

  const propPromises = CAFE_PROPS.map((spec) =>
    loadGltf(loader, `${MODEL_BASE}/${spec.file}`).then((gltf) => {
      bumpProgress();
      return { spec, gltf };
    })
  );

  const [roomGltf, ...loadedProps] = await Promise.all([roomPromise, ...propPromises]);

  const roomClone = roomGltf.scene.clone(true);
  roomClone.scale.setScalar(CAFE_ROOM_SCALE);
  applyUnderTheLayerFinish(roomClone, clayTex, ownedMaterials);
  root.add(roomClone);

  for (const { spec, gltf } of loadedProps) {
    const holder = new THREE.Group();
    holder.position.set(...spec.position);
    if (spec.rotationY) holder.rotation.y = spec.rotationY;

    const isRigged = gltf.animations.length > 0;
    const model = isRigged ? SkeletonUtils.clone(gltf.scene) : gltf.scene.clone(true);
    seatAndScaleProp(model, { targetHeight: spec.targetHeight, scale: spec.scale });
    applyUnderTheLayerFinish(model, clayTex, ownedMaterials);
    holder.add(model);
    root.add(holder);

    if (spec.sway) {
      swayNodes.push(holder);
    }

    if (isRigged && spec.preferredClips?.length) {
      const clip = pickPreferredClip(gltf.animations, spec.preferredClips);
      if (clip) {
        const mixer = new THREE.AnimationMixer(model);
        const action = mixer.clipAction(clip);
        action.play();
        mixers.push(mixer);
      }
    }
  }

  // Subtle animated steam wisps rising from the hero $6 milkshake/coffee glass
  const steamParticles: SteamParticle[] = [];
  const steamGeo = new THREE.SphereGeometry(0.03, 10, 8);
  const steamMat = new THREE.MeshBasicMaterial({
    color: '#FFFFFF',
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  ownedGeometries.add(steamGeo);
  ownedMaterials.add(steamMat);

  for (let i = 0; i < 8; i++) {
    const mesh = new THREE.Mesh(steamGeo, steamMat.clone());
    ownedMaterials.add(mesh.material as THREE.Material);
    mesh.position.set(BISTRO_POS[0], TABLE_TOP_Y + 0.36, BISTRO_POS[1]);
    root.add(mesh);
    steamParticles.push({
      mesh,
      phase: i / 8,
      speed: 0.35 + (i % 3) * 0.08,
      radius: 0.018 + (i % 2) * 0.012,
      angle: i * 1.9,
    });
  }

  // Soft warm sunbeam dust motes drifting across the miniature room
  const dustMotes: DustMote[] = [];
  const dustGeo = new THREE.SphereGeometry(0.012, 8, 6);
  const dustMat = new THREE.MeshBasicMaterial({
    color: '#FFFBEB',
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  ownedGeometries.add(dustGeo);
  ownedMaterials.add(dustMat);

  for (let i = 0; i < 16; i++) {
    const mesh = new THREE.Mesh(dustGeo, dustMat);
    const base = new THREE.Vector3(
      ((i * 37) % 100) / 100 * 2.2 - 1.1,
      0.55 + (((i * 53) % 100) / 100) * 1.25,
      ((i * 71) % 100) / 100 * 1.8 - 0.5
    );
    mesh.position.copy(base);
    root.add(mesh);
    dustMotes.push({
      mesh,
      base,
      phase: i * 0.85,
      speed: 0.45 + (i % 4) * 0.14,
    });
  }

  // Calibrated 3-point soft miniature lighting matching Under The Layer's DioramaPlinth
  const hemiLight = new THREE.HemisphereLight(
    MOOD_PALETTES.studio.ambientLightColor,
    MOOD_PALETTES.studio.plinthEdgeColor,
    MOOD_PALETTES.studio.hemiIntensity
  );
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(
    MOOD_PALETTES.studio.ambientLightColor,
    MOOD_PALETTES.studio.keyIntensity
  );
  keyLight.position.set(...MOOD_PALETTES.studio.keyPosition);
  keyLight.castShadow = !isSoftwareGl;
  if (!isSoftwareGl) {
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 18;
    keyLight.shadow.camera.left = -3.6;
    keyLight.shadow.camera.right = 3.6;
    keyLight.shadow.camera.top = 3.6;
    keyLight.shadow.camera.bottom = -3.6;
    keyLight.shadow.normalBias = 0.03;
    keyLight.shadow.radius = 3;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(
    MOOD_PALETTES.studio.rimLightColor,
    MOOD_PALETTES.studio.rimIntensity
  );
  rimLight.position.set(-4.2, 3.4, -3.6);
  scene.add(rimLight);

  root.userData.backdropMat = backdropMat;
  root.userData.lowerBaseMat = lowerBaseMat;

  function update(dt: number, elapsedSec: number) {
    for (const mixer of mixers) {
      mixer.update(dt);
    }

    for (let i = 0; i < swayNodes.length; i++) {
      swayNodes[i].rotation.z = Math.sin(elapsedSec * 1.1 + i) * 0.025;
    }

    for (const p of steamParticles) {
      const t = (p.phase + elapsedSec * p.speed) % 1;
      p.mesh.position.set(
        BISTRO_POS[0] + Math.cos(p.angle + elapsedSec * 1.2) * p.radius * (0.6 + t),
        TABLE_TOP_Y + 0.36 + t * 0.42,
        BISTRO_POS[1] + Math.sin(p.angle + elapsedSec * 1.0) * p.radius * (0.6 + t)
      );
      const scale = 0.6 + t * 1.2;
      p.mesh.scale.setScalar(scale);
      const mat = p.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.sin(t * Math.PI) * 0.4;
    }

    for (const d of dustMotes) {
      d.mesh.position.set(
        d.base.x + Math.sin(elapsedSec * d.speed + d.phase) * 0.08,
        d.base.y + Math.cos(elapsedSec * d.speed * 0.8 + d.phase) * 0.06,
        d.base.z + Math.sin(elapsedSec * d.speed * 0.6 + d.phase * 1.4) * 0.05
      );
    }
  }

  function dispose() {
    for (const mixer of mixers) {
      mixer.stopAllAction();
    }
    ownedMaterials.forEach((mat) => mat.dispose());
    ownedGeometries.forEach((geo) => geo.dispose());
    ownedTextures.forEach((tex) => tex.dispose());
    scene.remove(root);
    scene.remove(hemiLight);
    scene.remove(keyLight);
    scene.remove(rimLight);
  }

  return {
    root,
    keyLight,
    hemiLight,
    rimLight,
    update,
    dispose,
  };
}

export function applyLightingMood(
  scene: THREE.Scene,
  handles: DioramaRigHandles,
  mood: DioramaLightMood
): void {
  const palette = MOOD_PALETTES[mood];
  scene.background = new THREE.Color(palette.backgroundColor);
  scene.fog = new THREE.Fog(palette.backgroundColor, palette.fogNear, palette.fogFar);

  const backdropMat = handles.root.userData.backdropMat as THREE.MeshBasicMaterial | undefined;
  if (backdropMat) backdropMat.color.set(palette.backgroundColor);

  const lowerBaseMat = handles.root.userData.lowerBaseMat as THREE.MeshStandardMaterial | undefined;
  if (lowerBaseMat) lowerBaseMat.color.set(palette.plinthBaseColor);

  handles.keyLight.color.set(palette.ambientLightColor);
  handles.keyLight.intensity = palette.keyIntensity;
  handles.keyLight.position.set(...palette.keyPosition);

  handles.hemiLight.color.set(palette.ambientLightColor);
  handles.hemiLight.groundColor.set(palette.plinthEdgeColor);
  handles.hemiLight.intensity = palette.hemiIntensity;

  handles.rimLight.color.set(palette.rimLightColor);
  handles.rimLight.intensity = palette.rimIntensity;
}
