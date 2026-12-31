import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { gsap } from '@/lib/gsap';
import {
  HOTSPOT_CONFIG,
  SHOWCASE_CHARACTERS,
} from '@/data/cozyCatalog';
import {
  applyOutfitSwatch,
  applyPropHandMorph,
  applySyncedExpression,
  captureOriginalOutfit,
  computeClipGroundOffsetY,
  needsLabCenterStaging,
  resolveInactiveCharacterReset,
  restoreOriginalOutfit,
  sanitizeRootMotionClip,
  type SavedOutfitColors,
} from '@/lib/characterController';
import {
  createCoffeeMugProp,
  createFutonProp,
  createPhoneProp,
  createStoolProp,
  resolveClipPropSpec,
} from '@/lib/rigLabProps';
import type {
  CharacterId,
  HotspotId,
  RecolorSwatch,
  ThemeMood,
} from '@/types/universe.types';

export type CameraFocusPreset = 'overview' | 'raka' | 'lila' | 'signs' | 'pets';

export type HoverTooltipState = {
  hotspotId: HotspotId;
  label: string;
  x: number;
  y: number;
};

export type CozySceneCallbacks = {
  onProgress?: (progress01: number, label: string) => void;
  onHoverChange?: (hover: HoverTooltipState | null) => void;
  onHotspotClick?: (hotspotId: HotspotId) => void;
  onReady?: () => void;
  onError?: (message: string) => void;
};

export type CozySceneApi = {
  setMood: (mood: ThemeMood) => void;
  focusCamera: (preset: CameraFocusPreset) => void;
  playCharacterClip: (characterId: CharacterId, clipName: string) => void;
  setCharacterExpression: (
    characterId: CharacterId,
    expressionName: string
  ) => void;
  recolorCharacterOutfit: (
    characterId: CharacterId,
    swatch: RecolorSwatch | null
  ) => void;
  enterCharacterLab: (characterId: CharacterId) => void;
  exitCharacterLab: () => void;
  triggerCoffeeSteamBurst: () => void;
  dispose: () => void;
};

const STAGE_GLB_URL = '/models/stage/cozy-room-stage.glb';
const ROOM_DAY_TEX_URL = '/models/stage/stage-room-day.webp';
const ROOM_NIGHT_TEX_URL = '/models/stage/stage-room-night.webp';
const PROPS_DAY_TEX_URL = '/models/stage/stage-props-day.webp';
const PROPS_NIGHT_TEX_URL = '/models/stage/stage-props-night.webp';
const BACKDROP_DAY_TEX_URL = '/models/stage/stage-backdrop-day.webp';
const BACKDROP_NIGHT_TEX_URL = '/models/stage/stage-backdrop-night.webp';

const CAMERA_PRESETS: Record<
  CameraFocusPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: { pos: [7.25, 5.15, 7.25], target: [-0.22, 0.98, 0.12] },
  raka: { pos: [3.35, 1.85, 3.25], target: [0.68, 0.78, 0.52] },
  lila: { pos: [1.55, 2.05, 1.95], target: [-0.62, 0.85, -0.42] },
  signs: { pos: [2.85, 2.4, 4.85], target: [-1.8, 1.45, 2.2] },
  pets: { pos: [3.2, 2.2, 1.6], target: [0.78, 0.4, -0.92] },
};

const INTRO_START_POS: [number, number, number] = [5.6, 6.2, 8.6];

export function getResponsivePreset(
  preset: CameraFocusPreset,
  aspect: number
): { pos: [number, number, number]; target: [number, number, number] } {
  const base = CAMERA_PRESETS[preset];
  if (aspect >= 0.9) {
    return base;
  }

  if (preset === 'overview') {
    // Pull back cleanly on portrait phones so the entire room + left wooden signpost fit with margin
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

  if (preset === 'raka' || preset === 'lila') {
    // On portrait phones, the Rig Lab drawer occupies the lower ~44% of the screen.
    // Pull back slightly and lower the look target so the character sits cleanly in the upper half.
    const pullback = preset === 'raka' ? 1.52 : 1.58;
    const dx = base.pos[0] - base.target[0];
    const dy = base.pos[1] - base.target[1];
    const dz = base.pos[2] - base.target[2];
    const loweredTargetY = preset === 'raka' ? 0.08 : 0.14;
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

const BAKED_STAGE_VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const BAKED_STAGE_FRAGMENT = `
  uniform sampler2D uDayMap;
  uniform sampler2D uNightMap;
  uniform float uNightMix;
  uniform float uHoverBoost;
  varying vec2 vUv;
  void main() {
    vec4 dayCol = texture2D(uDayMap, vUv);
    vec4 nightCol = texture2D(uNightMap, vUv);
    // Pure linear mix preserving Blender AgX baked highlights & shadows (no double-tonemapping)
    vec3 col = mix(dayCol.rgb, nightCol.rgb, uNightMix);
    col += vec3(0.08, 0.065, 0.055) * uHoverBoost;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(96, 96, 14, 96, 96, 92);
    grad.addColorStop(0, 'rgba(62, 42, 52, 0.44)');
    grad.addColorStop(0.52, 'rgba(62, 42, 52, 0.16)');
    grad.addColorStop(1, 'rgba(62, 42, 52, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 192, 192);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function adaptCharacterMaterials(
  root: THREE.Object3D,
  ownedMaterials: Set<THREE.Material>,
  characterMats: THREE.MeshStandardMaterial[]
): void {
  const clonedMap = new Map<THREE.Material, THREE.Material>();

  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    node.castShadow = false;
    node.receiveShadow = false;

    const adaptOne = (src: THREE.Material): THREE.Material => {
      if (!(src instanceof THREE.MeshStandardMaterial)) return src;
      const existing = clonedMap.get(src);
      if (existing) return existing;

      const mat = src.clone();
      mat.metalness = 0;
      mat.envMapIntensity = 0.24;
      // Preserve eye sparkle smoothness while keeping clay clothes soft and matte like Cycles
      if (!/eye|pupil|glint/i.test(mat.name)) {
        mat.roughness = Math.max(mat.roughness, 0.84);
      }
      mat.needsUpdate = true;
      clonedMap.set(src, mat);
      ownedMaterials.add(mat);
      characterMats.push(mat);
      return mat;
    };

    node.material = Array.isArray(node.material)
      ? node.material.map(adaptOne)
      : adaptOne(node.material);
  });
}

function loadGltf(loader: GLTFLoader, url: string): Promise<GLTF> {
  return new Promise((resolve, reject) => {
    loader.load(url, resolve, undefined, reject);
  });
}

function loadTexture(
  loader: THREE.TextureLoader,
  url: string
): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.flipY = false;
        tex.generateMipmaps = true;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      reject
    );
  });
}

type ManagedCharacter = {
  id: CharacterId;
  holder: THREE.Group;
  model: THREE.Object3D;
  handLeftSocket: THREE.Object3D | null;
  shadowDisc: THREE.Mesh;
  floorPropsGroup: THREE.Group;
  stoolProp: THREE.Group;
  futonProp: THREE.Group;
  phoneProp: THREE.Group;
  coffeeProp: THREE.Group;
  mixer: THREE.AnimationMixer;
  clips: Map<string, THREE.AnimationClip>;
  currentAction: THREE.AnimationAction | null;
  currentClipName: string;
  activeExpression: string;
  originalOutfit: SavedOutfitColors;
  homePos: THREE.Vector3;
  homeRotY: number;
  targetPos: THREE.Vector3;
  targetRotY: number;
  targetOffsetY: number;
};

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

export function mountCozyRoomScene(
  container: HTMLElement,
  callbacks: CozySceneCallbacks = {}
): CozySceneApi {
  const isSoftwareGl = detectSoftwareWebGL();
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const initialWidth = Math.max(container.clientWidth, 320);
  const initialHeight = Math.max(container.clientHeight, 320);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#D9CAD1');
  const camera = new THREE.PerspectiveCamera(
    32,
    initialWidth / initialHeight,
    0.1,
    180
  );
  const initialOverview = getResponsivePreset(
    'overview',
    initialWidth / initialHeight
  );
  camera.position.set(
    ...(prefersReducedMotion ? initialOverview.pos : INTRO_START_POS)
  );

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // Use Blender-matching AgXToneMapping for live PBR characters (Lila & Raka),
  // while baked room ShaderMaterials set toneMapped: false to avoid double-tonemapping.
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setPixelRatio(
    isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
  );
  renderer.setSize(initialWidth, initialHeight);
  renderer.shadowMap.enabled = false;
  renderer.domElement.className =
    'block h-full w-full touch-none select-none cursor-grab active:cursor-grabbing';
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.setAttribute(
    'aria-label',
    'Interactive 3D Cozy Universe studio room diorama featuring Lila and Raka. Drag to orbit, scroll to zoom, and click wooden signs or characters to explore.'
  );
  container.appendChild(renderer.domElement);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envTarget = pmrem.fromScene(roomEnv, 0.04);
  scene.environment = envTarget.texture;
  roomEnv.dispose();
  pmrem.dispose();

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...initialOverview.target);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.065;
  controls.enablePan = false;
  controls.minDistance = 2.6;
  controls.maxDistance = initialWidth / initialHeight < 0.9 ? 26 : 16.5;
  controls.minPolarAngle = 0.25;
  controls.maxPolarAngle = Math.PI / 2 - 0.04;
  // Match sooahs-room-folio front-quadrant azimuth lock so camera never reveals cutaway backs
  controls.minAzimuthAngle = 0.02;
  controls.maxAzimuthAngle = Math.PI / 2 - 0.02;
  controls.update();

  // Calibrated soft 3-point lights for dynamic PBR characters under AgXToneMapping
  // so Lila & Raka match Blender's Cycles AgX PNG renders 1:1 with zero clipped highlights.
  const hemiLight = new THREE.HemisphereLight('#EFE6F8', '#9684A0', 0.72);
  scene.add(hemiLight);

  // Matches Blender Sun_DawnKey (+7.2, +0.2, +3.7) -> Three.js Y-up (+7.2, +3.7, -0.2)
  const keyLight = new THREE.DirectionalLight('#FFEDD6', 1.55);
  keyLight.position.set(7.2, 3.7, -0.2);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#F4D5F6', 0.32);
  rimLight.position.set(-3.2, 2.6, -2.5);
  scene.add(rimLight);

  const ownedMaterials = new Set<THREE.Material>();
  const characterMaterials: THREE.MeshStandardMaterial[] = [];
  const ownedGeometries = new Set<THREE.BufferGeometry>();
  const ownedTextures = new Set<THREE.Texture>();

  const shadowTex = createContactShadowTexture();
  ownedTextures.add(shadowTex);

  const stageUniforms = {
    nightMix: { value: 0 },
  };
  const hotspotShaderMaterials = new Map<HotspotId, THREE.ShaderMaterial>();
  const hotspotTargets = new Map<HotspotId, THREE.Object3D>();
  const hotspotBaseScales = new Map<HotspotId, THREE.Vector3>();
  const raycastMeshes: THREE.Object3D[] = [];
  const characters = new Map<CharacterId, ManagedCharacter>();

  let labCenterPos = new THREE.Vector3(0.35, 0.028, 0.42);
  let coffeeOrigin = new THREE.Vector3(-1.04, 0.85, 0.14);
  let stringLightMat: THREE.MeshBasicMaterial | null = null;
  let windowGlowMat: THREE.MeshBasicMaterial | null = null;

  const steamPuffs: SteamPuff[] = [];
  const ambientMotes: AmbientMote[] = [];
  let steamBurstBoost = 0;

  let disposed = false;
  let frameId = 0;
  let lastNow = performance.now();
  let elapsedSec = 0;
  let hoveredHotspot: HotspotId | null = null;
  let labActive = false;
  let activeCameraTween: gsap.core.Timeline | null = null;

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2(-10, -10);
  let pointerDownXY: { x: number; y: number } | null = null;

  const stopCameraTween = () => {
    if (activeCameraTween) {
      activeCameraTween.kill();
      activeCameraTween = null;
    }
  };
  controls.addEventListener('start', stopCameraTween);

  function animateCameraTo(
    pos: [number, number, number],
    target: [number, number, number],
    duration = 1.05
  ) {
    stopCameraTween();
    if (prefersReducedMotion || isSoftwareGl) {
      camera.position.set(...pos);
      controls.target.set(...target);
      controls.update();
      renderer.render(scene, camera);
      return;
    }
    activeCameraTween = gsap
      .timeline({ defaults: { duration, ease: 'power3.out' } })
      .to(camera.position, { x: pos[0], y: pos[1], z: pos[2] }, 0)
      .to(controls.target, { x: target[0], y: target[1], z: target[2] }, 0);
  }

  function findHotspotId(obj: THREE.Object3D | null): HotspotId | null {
    let cur = obj;
    while (cur) {
      if (cur.userData?.hotspotId) {
        return cur.userData.hotspotId as HotspotId;
      }
      cur = cur.parent;
    }
    return null;
  }

  function updatePointerNdc(clientX: number, clientY: number) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    return { x: clientX - rect.left, y: clientY - rect.top };
  }

  function performRaycast(clientX: number, clientY: number) {
    const local = updatePointerNdc(clientX, clientY);
    if (raycastMeshes.length === 0) return null;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(raycastMeshes, true);
    const hitId = hits.length > 0 ? findHotspotId(hits[0].object) : null;
    return { hitId, x: local.x, y: local.y };
  }

  const onPointerMove = (e: PointerEvent) => {
    const result = performRaycast(e.clientX, e.clientY);
    const nextId = result?.hitId ?? null;
    renderer.domElement.style.cursor = nextId ? 'pointer' : 'grab';

    if (nextId !== hoveredHotspot) {
      hoveredHotspot = nextId;
    }
    if (nextId && result) {
      callbacks.onHoverChange?.({
        hotspotId: nextId,
        label: HOTSPOT_CONFIG[nextId].tooltip,
        x: result.x,
        y: result.y,
      });
    } else {
      callbacks.onHoverChange?.(null);
    }
  };

  const onPointerLeave = () => {
    hoveredHotspot = null;
    renderer.domElement.style.cursor = 'grab';
    callbacks.onHoverChange?.(null);
  };

  const onPointerDown = (e: PointerEvent) => {
    pointerDownXY = { x: e.clientX, y: e.clientY };
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!pointerDownXY) return;
    const dist = Math.hypot(
      e.clientX - pointerDownXY.x,
      e.clientY - pointerDownXY.y
    );
    pointerDownXY = null;
    if (dist > 7) return;

    const result = performRaycast(e.clientX, e.clientY);
    if (result?.hitId) {
      callbacks.onHotspotClick?.(result.hitId);
    }
  };

  renderer.domElement.addEventListener('pointermove', onPointerMove);
  renderer.domElement.addEventListener('pointerleave', onPointerLeave);
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);

  const resizeObserver = new ResizeObserver((entries) => {
    const entry = entries[0];
    if (!entry) return;
    const w = Math.max(Math.round(entry.contentRect.width), 280);
    const h = Math.max(Math.round(entry.contentRect.height), 280);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    controls.maxDistance = w / h < 0.9 ? 26 : 16.5;
    renderer.setSize(w, h);
    if (isSoftwareGl) {
      renderer.render(scene, camera);
    }
  });
  resizeObserver.observe(container);

  function setLabPropVisible(prop: THREE.Group, visible: boolean) {
    gsap.killTweensOf(prop.scale);
    if (visible) {
      prop.visible = true;
      if (prefersReducedMotion || isSoftwareGl) {
        prop.scale.setScalar(1);
        return;
      }
      gsap.to(prop.scale, {
        x: 1,
        y: 1,
        z: 1,
        duration: 0.42,
        ease: 'back.out(1.85)',
      });
      return;
    }

    if (!prop.visible) {
      prop.scale.setScalar(0.001);
      return;
    }
    if (prefersReducedMotion || isSoftwareGl) {
      prop.scale.setScalar(0.001);
      prop.visible = false;
      return;
    }
    gsap.to(prop.scale, {
      x: 0.001,
      y: 0.001,
      z: 0.001,
      duration: 0.28,
      ease: 'back.in(1.8)',
      onComplete: () => {
        prop.visible = false;
      },
    });
  }

  function syncCharacterProps(char: ManagedCharacter, clipName: string) {
    const spec = resolveClipPropSpec(clipName);
    setLabPropVisible(char.stoolProp, spec.floorProp === 'stool');
    setLabPropVisible(char.futonProp, spec.floorProp === 'futon');
    setLabPropVisible(char.phoneProp, spec.handProp === 'phone');
    setLabPropVisible(char.coffeeProp, spec.handProp === 'coffee');
    applyPropHandMorph(char.model, spec.handMorph, 1.0);
    char.shadowDisc.visible = spec.floorProp === 'none';
  }

  function playClipInternal(
    char: ManagedCharacter,
    clipName: string,
    fadeSec = 0.25,
    loopOnce = false,
    onFinishedReturnTo?: string
  ) {
    const clip = char.clips.get(clipName) ?? char.clips.get('Idle');
    if (!clip) return;

    const nextAction = char.mixer.clipAction(clip);
    nextAction.reset();
    if (loopOnce) {
      nextAction.setLoop(THREE.LoopOnce, 1);
      nextAction.clampWhenFinished = true;
    } else {
      nextAction.setLoop(THREE.LoopRepeat, Infinity);
      nextAction.clampWhenFinished = false;
    }

    if (char.currentAction && char.currentAction !== nextAction) {
      nextAction.play();
      char.currentAction.crossFadeTo(nextAction, fadeSec, false);
    } else {
      nextAction.play();
    }

    char.currentAction = nextAction;
    char.currentClipName = clip.name;
    char.targetOffsetY = computeClipGroundOffsetY(clip.name);
    syncCharacterProps(char, clip.name);

    if (loopOnce && onFinishedReturnTo) {
      const handleFinished = (evt: { action: THREE.AnimationAction }) => {
        if (evt.action !== nextAction) return;
        char.mixer.removeEventListener('finished', handleFinished);
        if (!labActive) {
          playClipInternal(char, onFinishedReturnTo, 0.35, false);
        }
      };
      char.mixer.addEventListener('finished', handleFinished);
    }
  }

  function updateStagingForCharacter(characterId: CharacterId, clipName: string) {
    const lila = characters.get('lila');
    const raka = characters.get('raka');
    if (!lila || !raka) return;

    const spec = resolveClipPropSpec(clipName);

    if (characterId === 'raka' && spec.usesDeskChair) {
      // Raka borrows the real desk chair for Sit_Type while Lila politely steps to the rug
      raka.targetPos.copy(lila.homePos);
      raka.targetRotY = lila.homeRotY;
      lila.targetPos.copy(raka.homePos);
      lila.targetRotY = raka.homeRotY;
      if (lila.currentClipName !== 'Idle') {
        playClipInternal(lila, 'Idle', 0.25, false);
      }
      return;
    }

    if (needsLabCenterStaging(characterId, clipName)) {
      lila.targetPos.copy(labCenterPos);
      lila.targetRotY = Math.PI * 0.22;
      // Politely step Raka slightly to the side while Lila tests front-rug clips
      raka.targetPos.set(
        raka.homePos.x + 0.65,
        raka.homePos.y,
        raka.homePos.z + 0.32
      );
      raka.targetRotY = Math.PI * 0.1;
      return;
    }

    lila.targetPos.copy(lila.homePos);
    lila.targetRotY = lila.homeRotY;
    raka.targetPos.copy(raka.homePos);
    raka.targetRotY = raka.homeRotY;
    // Center Raka neatly onto the purple rug when lying on the futon so it stays inside the floor planks
    if (characterId === 'raka' && spec.floorProp === 'futon') {
      raka.targetPos.set(
        raka.homePos.x - 0.18,
        raka.homePos.y,
        raka.homePos.z - 0.28
      );
    }
    if (characterId === 'raka' && lila.currentClipName !== 'Sit_Type') {
      playClipInternal(lila, 'Sit_Type', 0.25, false);
    }
  }

  function animate(now: number) {
    if (disposed) return;
    const dt = Math.min((now - lastNow) / 1000, 0.05);
    lastNow = now;
    elapsedSec += dt;

    // Update characters, smooth lab staging transitions, and Talk_Open pulse
    for (const char of characters.values()) {
      char.mixer.update(dt);

      const lambda = 7.5;
      char.holder.position.x = THREE.MathUtils.damp(
        char.holder.position.x,
        char.targetPos.x,
        lambda,
        dt
      );
      char.holder.position.y = THREE.MathUtils.damp(
        char.holder.position.y,
        char.targetPos.y + char.targetOffsetY,
        lambda,
        dt
      );
      char.holder.position.z = THREE.MathUtils.damp(
        char.holder.position.z,
        char.targetPos.z,
        lambda,
        dt
      );
      char.holder.rotation.y = THREE.MathUtils.damp(
        char.holder.rotation.y,
        char.targetRotY,
        lambda,
        dt
      );

      // Keep floor props (stool / futon) planted cleanly on the floor underneath the character
      char.floorPropsGroup.position.set(
        char.holder.position.x,
        char.targetPos.y,
        char.holder.position.z
      );
      char.floorPropsGroup.rotation.y = char.holder.rotation.y;

      if (char.activeExpression === 'Talk_Open') {
        const pulse = 0.28 + 0.62 * Math.abs(Math.sin(elapsedSec * 7.5));
        applySyncedExpression(char.model, 'Talk_Open', pulse);
      }

      const activePropSpec = resolveClipPropSpec(char.currentClipName);
      if (activePropSpec.handMorph) {
        applyPropHandMorph(char.model, activePropSpec.handMorph, 1.0);
      }

      // Track live Hand.L palm position in character-local space so held props stay
      // 100% upright and locked inside the hand with zero glTF bone-roll drift
      if (char.handLeftSocket && (char.phoneProp.visible || char.coffeeProp.visible)) {
        char.holder.updateMatrixWorld(true);
        const palmPos = new THREE.Vector3(0.002, 0.076, -0.001);
        char.handLeftSocket.localToWorld(palmPos);
        char.holder.worldToLocal(palmPos);

        if (char.phoneProp.visible) {
          // Sit cleanly on the -X palm opening so Hand_Phone fingertips grip the right edge
          // without slicing through the back/camera or grazing the nose at deepest head nod
          char.phoneProp.position.set(
            palmPos.x - 0.038,
            palmPos.y - 0.008,
            palmPos.z + 0.026
          );
          char.phoneProp.rotation.set(-0.42, -0.18, 0.06);
        }

        if (char.coffeeProp.visible) {
          // Shift mug body clear of fingers (-X) so the +X handle sits dead-center inside curled Hand_Grip palm
          const sipLift = THREE.MathUtils.clamp((palmPos.y - 0.8) / 0.14, 0, 1);
          char.coffeeProp.position.set(
            palmPos.x - 0.046,
            palmPos.y - 0.018,
            palmPos.z + 0.016
          );
          char.coffeeProp.rotation.set(sipLift * 0.18, -0.15, 0.02);
        }
      }
    }

    // Hover spring & warm shader highlight on clickable 3D objects
    for (const [id, obj] of hotspotTargets.entries()) {
      const base = hotspotBaseScales.get(id);
      const isHovered = hoveredHotspot === id;
      if (base && !id.startsWith('Character_')) {
        const targetMult = isHovered ? 1.055 : 1.0;
        obj.scale.x = THREE.MathUtils.damp(obj.scale.x, base.x * targetMult, 12, dt);
        obj.scale.y = THREE.MathUtils.damp(obj.scale.y, base.y * targetMult, 12, dt);
        obj.scale.z = THREE.MathUtils.damp(obj.scale.z, base.z * targetMult, 12, dt);
      }
      const shaderMat = hotspotShaderMaterials.get(id);
      if (shaderMat) {
        shaderMat.uniforms.uHoverBoost.value = THREE.MathUtils.damp(
          shaderMat.uniforms.uHoverBoost.value,
          isHovered ? 1.0 : 0.0,
          10,
          dt
        );
      }
    }

    // Coffee steam wisps
    steamBurstBoost = THREE.MathUtils.damp(steamBurstBoost, 0, 2.2, dt);
    for (const puff of steamPuffs) {
      const t = (puff.phase + elapsedSec * (puff.speed + steamBurstBoost * 0.35)) % 1;
      puff.mesh.position.set(
        coffeeOrigin.x + Math.cos(puff.angle + elapsedSec * 1.4) * puff.radius * (0.5 + t),
        coffeeOrigin.y + t * (0.36 + steamBurstBoost * 0.22),
        coffeeOrigin.z + Math.sin(puff.angle + elapsedSec * 1.1) * puff.radius * (0.5 + t)
      );
      puff.mesh.scale.setScalar((0.55 + t * 1.15) * (1 + steamBurstBoost * 0.35));
      const mat = puff.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.sin(t * Math.PI) * (0.34 + steamBurstBoost * 0.26);
    }

    // Soft floating pastel/golden motes
    const nightWeight = stageUniforms.nightMix.value;
    for (const mote of ambientMotes) {
      mote.mesh.position.set(
        mote.base.x + Math.sin(elapsedSec * mote.speed + mote.phase) * 0.12,
        mote.base.y + Math.cos(elapsedSec * mote.speed * 0.8 + mote.phase) * 0.09,
        mote.base.z + Math.sin(elapsedSec * mote.speed * 0.65 + mote.phase * 1.3) * 0.1
      );
      const mat = mote.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = (0.32 + nightWeight * 0.35) * (0.65 + 0.35 * Math.sin(elapsedSec * 1.8 + mote.phase));
    }

    controls.update();
    renderer.render(scene, camera);

    if (!isSoftwareGl) {
      frameId = requestAnimationFrame(animate);
    }
  }

  // Async load pipeline with real progress reporting
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const totalSteps = 9;
  let completedSteps = 0;
  const reportStep = (label: string) => {
    completedSteps += 1;
    callbacks.onProgress?.(completedSteps / totalSteps, label);
  };

  callbacks.onProgress?.(0.05, 'Warming up cozy studio...');

  Promise.all([
    loadGltf(gltfLoader, STAGE_GLB_URL).then((g) => {
      reportStep('Loading Blender V3 room & cyclorama...');
      return g;
    }),
    loadTexture(texLoader, ROOM_DAY_TEX_URL).then((t) => {
      reportStep('Loading Cycles Day room lightmap...');
      return t;
    }),
    loadTexture(texLoader, ROOM_NIGHT_TEX_URL).then((t) => {
      reportStep('Loading Cycles Night room lightmap...');
      return t;
    }),
    loadTexture(texLoader, PROPS_DAY_TEX_URL).then((t) => {
      reportStep('Loading Cycles Day prop atlas...');
      return t;
    }),
    loadTexture(texLoader, PROPS_NIGHT_TEX_URL).then((t) => {
      reportStep('Loading Cycles Night prop atlas...');
      return t;
    }),
    loadTexture(texLoader, BACKDROP_DAY_TEX_URL).then((t) => {
      reportStep('Loading studio cyclorama (Day)...');
      return t;
    }),
    loadTexture(texLoader, BACKDROP_NIGHT_TEX_URL).then((t) => {
      reportStep('Loading studio cyclorama (Night)...');
      return t;
    }),
    loadGltf(gltfLoader, SHOWCASE_CHARACTERS.raka.modelUrl).then((g) => {
      reportStep('Rigging Raka (26 clips)...');
      return g;
    }),
    loadGltf(gltfLoader, SHOWCASE_CHARACTERS.lila.modelUrl).then((g) => {
      reportStep('Rigging Lila (26 clips)...');
      return g;
    }),
  ])
    .then(([
      stageGltf,
      roomDayTex,
      roomNightTex,
      propsDayTex,
      propsNightTex,
      backdropDayTex,
      backdropNightTex,
      rakaGltf,
      lilaGltf,
    ]) => {
      if (disposed) {
        roomDayTex.dispose();
        roomNightTex.dispose();
        propsDayTex.dispose();
        propsNightTex.dispose();
        backdropDayTex.dispose();
        backdropNightTex.dispose();
        return;
      }

      ownedTextures.add(roomDayTex);
      ownedTextures.add(roomNightTex);
      ownedTextures.add(propsDayTex);
      ownedTextures.add(propsNightTex);
      ownedTextures.add(backdropDayTex);
      ownedTextures.add(backdropNightTex);

      const stageRoot = stageGltf.scene;
      scene.add(stageRoot);

      const interactiveStageNames = new Set<HotspotId>([
        'Sign_Packs',
        'Sign_Cast',
        'Sign_Free',
        'Sign_Studio',
        'Prop_PetCorner',
        'Prop_DeskLamp',
        'Prop_CoffeeMug',
      ]);

      const makeBakedMat = (dayMap: THREE.Texture, nightMap: THREE.Texture) => {
        const mat = new THREE.ShaderMaterial({
          uniforms: {
            uDayMap: { value: dayMap },
            uNightMap: { value: nightMap },
            uNightMix: stageUniforms.nightMix,
            uHoverBoost: { value: 0 },
          },
          vertexShader: BAKED_STAGE_VERTEX,
          fragmentShader: BAKED_STAGE_FRAGMENT,
          toneMapped: false,
        });
        ownedMaterials.add(mat);
        return mat;
      };

      const sharedRoomMat = makeBakedMat(roomDayTex, roomNightTex);
      const sharedPropsMat = makeBakedMat(propsDayTex, propsNightTex);
      const sharedBackdropMat = makeBakedMat(backdropDayTex, backdropNightTex);

      const resolveStaticAtlasMat = (node: THREE.Object3D): THREE.ShaderMaterial => {
        if (node.name === 'Stage_Backdrop') return sharedBackdropMat;
        if (node.name === 'Stage_Room') return sharedRoomMat;
        if (node instanceof THREE.Mesh) {
          const mat = Array.isArray(node.material) ? node.material[0] : node.material;
          if (mat?.name === 'MAT_BackdropBaked') return sharedBackdropMat;
          if (mat?.name === 'MAT_RoomBaked') return sharedRoomMat;
        }
        return sharedPropsMat;
      };

      let spotLila = new THREE.Vector3(-0.58, 0, -0.44);
      let spotRaka = new THREE.Vector3(0.45, 0.032, 0.35);

      stageRoot.traverse((node) => {
        if (node.name === 'Spot_Lila') {
          spotLila = node.position.clone();
          return;
        }
        if (node.name === 'Spot_Raka') {
          spotRaka = node.position.clone();
          return;
        }
        if (node.name === 'Spot_LabCenter') {
          labCenterPos = node.position.clone();
          return;
        }

        if (node.name === 'Prop_StringLights' && node instanceof THREE.Mesh) {
          stringLightMat = new THREE.MeshBasicMaterial({
            color: '#FFF2CC',
            toneMapped: false,
          });
          node.material = stringLightMat;
          ownedMaterials.add(stringLightMat);
          return;
        }
        if (node.name === 'Prop_WindowGlow' && node instanceof THREE.Mesh) {
          windowGlowMat = new THREE.MeshBasicMaterial({
            color: '#EBE5DC',
            toneMapped: false,
          });
          node.material = windowGlowMat;
          ownedMaterials.add(windowGlowMat);
          return;
        }

        const isInteractive = interactiveStageNames.has(node.name as HotspotId);
        if (isInteractive) {
          const hotspotId = node.name as HotspotId;
          node.userData.hotspotId = hotspotId;
          hotspotTargets.set(hotspotId, node);
          hotspotBaseScales.set(hotspotId, node.scale.clone());
          raycastMeshes.push(node);

          const interactiveMat = makeBakedMat(propsDayTex, propsNightTex);
          hotspotShaderMaterials.set(hotspotId, interactiveMat);

          node.traverse((child) => {
            if (child instanceof THREE.Mesh) {
              child.userData.hotspotId = hotspotId;
              child.material = interactiveMat;
            }
          });

          if (hotspotId === 'Prop_CoffeeMug') {
            node.updateMatrixWorld(true);
            const mugBox = new THREE.Box3().setFromObject(node);
            coffeeOrigin = new THREE.Vector3(
              (mugBox.min.x + mugBox.max.x) / 2,
              mugBox.max.y + 0.02,
              (mugBox.min.z + mugBox.max.z) / 2
            );
          }
          return;
        }

        if (node instanceof THREE.Mesh && !node.userData.hotspotId) {
          node.material = resolveStaticAtlasMat(node);
        }
      });

      // Setup Characters (Raka & Lila) with sanitized clips & contact shadows
      const setupCharacter = (
        id: CharacterId,
        gltf: GLTF,
        homePos: THREE.Vector3,
        homeRotY: number,
        hotspotId: HotspotId
      ): ManagedCharacter => {
        const holder = new THREE.Group();
        holder.name = hotspotId;
        holder.position.copy(homePos);
        holder.rotation.y = homeRotY;
        holder.userData.hotspotId = hotspotId;

        const model = gltf.scene;
        adaptCharacterMaterials(model, ownedMaterials, characterMaterials);
        model.traverse((child) => {
          child.userData.hotspotId = hotspotId;
        });

        // Subtle grounded contact shadow disc underneath character
        const shadowGeo = new THREE.CircleGeometry(0.42, 28);
        const shadowMat = new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          depthWrite: false,
        });
        ownedGeometries.add(shadowGeo);
        ownedMaterials.add(shadowMat);
        const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
        shadowDisc.rotation.x = -Math.PI / 2;
        shadowDisc.position.y = 0.008;
        holder.add(shadowDisc);

        holder.add(model);
        scene.add(holder);

        // Floor-anchored interactive Rig Lab props (stool for Sit_Idle/Sit_Talk, futon for Sleep_LieDown)
        const floorPropsGroup = new THREE.Group();
        floorPropsGroup.name = `${hotspotId}_FloorProps`;
        floorPropsGroup.position.copy(homePos);
        floorPropsGroup.rotation.y = homeRotY;
        const stoolProp = createStoolProp(
          shadowTex,
          ownedGeometries,
          ownedMaterials,
          characterMaterials
        );
        const futonProp = createFutonProp(
          shadowTex,
          ownedGeometries,
          ownedMaterials,
          characterMaterials
        );
        floorPropsGroup.add(stoolProp, futonProp);
        scene.add(floorPropsGroup);

        // Hand-socket interactive props driven by Hand.L palm world position in character space
        let handLeftSocket: THREE.Object3D | null = null;
        model.traverse((obj) => {
          if (!handLeftSocket && /^hand[._]?l$/i.test(obj.name)) {
            handLeftSocket = obj;
          }
        });
        const phoneProp = createPhoneProp(
          ownedGeometries,
          ownedMaterials,
          characterMaterials
        );
        const coffeeProp = createCoffeeMugProp(
          ownedGeometries,
          ownedMaterials,
          characterMaterials
        );
        holder.add(phoneProp, coffeeProp);

        hotspotTargets.set(hotspotId, holder);
        hotspotBaseScales.set(hotspotId, holder.scale.clone());
        raycastMeshes.push(holder);

        const mixer = new THREE.AnimationMixer(model);
        const clips = new Map<string, THREE.AnimationClip>();
        for (const rawClip of gltf.animations) {
          const cleanClip = sanitizeRootMotionClip(rawClip);
          clips.set(cleanClip.name, cleanClip);
        }

        return {
          id,
          holder,
          model,
          handLeftSocket,
          shadowDisc,
          floorPropsGroup,
          stoolProp,
          futonProp,
          phoneProp,
          coffeeProp,
          mixer,
          clips,
          currentAction: null,
          currentClipName: 'Idle',
          activeExpression: 'Neutral',
          originalOutfit: captureOriginalOutfit(model),
          homePos: homePos.clone(),
          homeRotY,
          targetPos: homePos.clone(),
          targetRotY: homeRotY,
          targetOffsetY: 0,
        };
      };

      // Lila sits on the desk chair facing -X desk (nudged -0.055m forward so shoes clear cushion edge)
      const lilaHome = new THREE.Vector3(
        spotLila.x - 0.055,
        spotLila.y,
        spotLila.z
      );
      const lilaChar = setupCharacter(
        'lila',
        lilaGltf,
        lilaHome,
        -Math.PI / 2,
        'Character_Lila'
      );
      // Offset Raka slightly toward front-right of rug so Lila stays clearly visible beside him
      const rakaHome = new THREE.Vector3(
        spotRaka.x + 0.34,
        spotRaka.y,
        spotRaka.z + 0.22
      );
      const rakaChar = setupCharacter(
        'raka',
        rakaGltf,
        rakaHome,
        Math.PI * 0.2,
        'Character_Raka'
      );

      characters.set('lila', lilaChar);
      characters.set('raka', rakaChar);

      playClipInternal(lilaChar, 'Sit_Type', 0, false);
      // Apply initial seated offset immediately so Lila starts seated flush on frame 0
      lilaChar.holder.position.y = lilaChar.homePos.y + lilaChar.targetOffsetY;
      applySyncedExpression(lilaChar.model, 'Smile_Happy', 0.45);
      lilaChar.activeExpression = 'Smile_Happy';

      if (prefersReducedMotion) {
        playClipInternal(rakaChar, 'Idle', 0, false);
      } else {
        playClipInternal(rakaChar, 'Wave', 0, true, 'Idle');
      }
      applySyncedExpression(rakaChar.model, 'Smile_Happy', 0.65);
      rakaChar.activeExpression = 'Smile_Happy';

      // Create coffee steam puffs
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

      // Create soft floating pastel dust / firefly motes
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
          ((i * 41) % 100) / 100 * 3.4 - 1.7,
          0.6 + (((i * 67) % 100) / 100) * 1.9,
          ((i * 83) % 100) / 100 * 3.2 - 1.6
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

      // Initial render + intro sweep
      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }
      lastNow = performance.now();
      renderer.render(scene, camera);
      callbacks.onReady?.();

      if (!prefersReducedMotion) {
        const overview = getResponsivePreset('overview', camera.aspect);
        animateCameraTo(overview.pos, overview.target, 1.35);
      }

      if (!isSoftwareGl) {
        frameId = requestAnimationFrame(animate);
      }
    })
    .catch((err) => {
      if (disposed) return;
      callbacks.onError?.(
        err instanceof Error ? err.message : 'Failed to load 3D cozy room assets'
      );
    });

  return {
    setMood(mood: ThemeMood) {
      const targetNight = mood === 'night' ? 1 : 0;
      const dur = prefersReducedMotion || isSoftwareGl ? 0 : 0.65;

      gsap.to(stageUniforms.nightMix, {
        value: targetNight,
        duration: dur,
        ease: 'power2.inOut',
        onUpdate: () => {
          if (isSoftwareGl) renderer.render(scene, camera);
        },
      });

      const targetHemiSky = new THREE.Color(
        mood === 'night' ? '#4B3E78' : '#EFE6F8'
      );
      const targetHemiGround = new THREE.Color(
        mood === 'night' ? '#241B38' : '#9684A0'
      );
      const targetKeyCol = new THREE.Color(
        mood === 'night' ? '#FFB566' : '#FFEDD6'
      );
      const targetRimCol = new THREE.Color(
        mood === 'night' ? '#799BE8' : '#F4D5F6'
      );
      const targetSceneBg = new THREE.Color(
        mood === 'night' ? '#1B162E' : '#D9CAD1'
      );
      if (scene.background instanceof THREE.Color) {
        gsap.to(scene.background, {
          r: targetSceneBg.r,
          g: targetSceneBg.g,
          b: targetSceneBg.b,
          duration: dur,
        });
      }

      gsap.to(hemiLight.color, {
        r: targetHemiSky.r,
        g: targetHemiSky.g,
        b: targetHemiSky.b,
        duration: dur,
      });
      gsap.to(hemiLight.groundColor, {
        r: targetHemiGround.r,
        g: targetHemiGround.g,
        b: targetHemiGround.b,
        duration: dur,
      });
      gsap.to(hemiLight, {
        intensity: mood === 'night' ? 0.34 : 0.72,
        duration: dur,
      });
      gsap.to(keyLight.color, {
        r: targetKeyCol.r,
        g: targetKeyCol.g,
        b: targetKeyCol.b,
        duration: dur,
      });
      gsap.to(keyLight, {
        intensity: mood === 'night' ? 0.65 : 1.55,
        duration: dur,
      });
      // Shift key light toward the warm desk lamp in Night mode, back to Dawn Sun in Day mode
      gsap.to(keyLight.position, {
        x: mood === 'night' ? -1.4 : 7.2,
        y: mood === 'night' ? 1.8 : 3.7,
        z: mood === 'night' ? 0.2 : -0.2,
        duration: dur,
      });
      gsap.to(rimLight.color, {
        r: targetRimCol.r,
        g: targetRimCol.g,
        b: targetRimCol.b,
        duration: dur,
      });
      gsap.to(rimLight, {
        intensity: mood === 'night' ? 0.38 : 0.32,
        duration: dur,
      });
      const targetEnvIntensity = mood === 'night' ? 0.05 : 0.24;
      for (const mat of characterMaterials) {
        gsap.to(mat, { envMapIntensity: targetEnvIntensity, duration: dur });
      }

      if (stringLightMat) {
        stringLightMat.color.set(mood === 'night' ? '#FFE28A' : '#FFF2CC');
      }
      if (windowGlowMat) {
        windowGlowMat.color.set(mood === 'night' ? '#6F8CD4' : '#EBE5DC');
      }
    },

    focusCamera(preset: CameraFocusPreset) {
      const cfg = getResponsivePreset(preset, camera.aspect);
      animateCameraTo(cfg.pos, cfg.target, 0.95);
    },

    playCharacterClip(characterId: CharacterId, clipName: string) {
      const char = characters.get(characterId);
      if (!char) return;
      if (labActive) {
        updateStagingForCharacter(characterId, clipName);
        const nextPreset: CameraFocusPreset = resolveClipPropSpec(clipName)
          .usesDeskChair
          ? 'lila'
          : 'raka';
        const cfg = getResponsivePreset(nextPreset, camera.aspect);
        animateCameraTo(cfg.pos, cfg.target, 0.8);
      }
      playClipInternal(char, clipName, 0.24, false);
    },

    setCharacterExpression(characterId: CharacterId, expressionName: string) {
      const char = characters.get(characterId);
      if (!char) return;
      char.activeExpression = expressionName;
      applySyncedExpression(char.model, expressionName, 1.0);
    },

    recolorCharacterOutfit(
      characterId: CharacterId,
      swatch: RecolorSwatch | null
    ) {
      const char = characters.get(characterId);
      if (!char) return;
      if (!swatch) {
        restoreOriginalOutfit(char.model, char.originalOutfit);
        return;
      }
      applyOutfitSwatch(char.model, swatch);
    },

    enterCharacterLab(characterId: CharacterId) {
      labActive = true;
      // Reset the inactive character back to their resting clip & home anchor
      // (e.g., switching back to Raka returns Lila seated cleanly in Sit_Type)
      const { inactiveId, defaultClip } =
        resolveInactiveCharacterReset(characterId);
      const inactiveChar = characters.get(inactiveId);
      if (inactiveChar) {
        inactiveChar.targetPos.copy(inactiveChar.homePos);
        inactiveChar.targetRotY = inactiveChar.homeRotY;
        if (inactiveChar.currentClipName !== defaultClip) {
          playClipInternal(inactiveChar, defaultClip, 0.28, false);
        }
      }

      const char = characters.get(characterId);
      if (char) {
        updateStagingForCharacter(characterId, char.currentClipName);
      }
      const preset: CameraFocusPreset =
        char && resolveClipPropSpec(char.currentClipName).usesDeskChair
          ? 'lila'
          : 'raka';
      const cfg = getResponsivePreset(preset, camera.aspect);
      animateCameraTo(cfg.pos, cfg.target, 0.95);
    },

    exitCharacterLab() {
      labActive = false;
      const lila = characters.get('lila');
      const raka = characters.get('raka');
      if (lila) {
        lila.targetPos.copy(lila.homePos);
        lila.targetRotY = lila.homeRotY;
        playClipInternal(lila, 'Sit_Type', 0.3, false);
      }
      if (raka) {
        raka.targetPos.copy(raka.homePos);
        raka.targetRotY = raka.homeRotY;
        raka.targetOffsetY = 0;
        playClipInternal(raka, 'Idle', 0.3, false);
      }
      const overview = getResponsivePreset('overview', camera.aspect);
      animateCameraTo(overview.pos, overview.target, 1.0);
    },

    triggerCoffeeSteamBurst() {
      steamBurstBoost = 1.6;
    },

    dispose() {
      disposed = true;
      stopCameraTween();
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', stopCameraTween);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      for (const char of characters.values()) {
        char.mixer.stopAllAction();
      }
      ownedMaterials.forEach((m) => m.dispose());
      ownedGeometries.forEach((g) => g.dispose());
      ownedTextures.forEach((t) => t.dispose());
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
