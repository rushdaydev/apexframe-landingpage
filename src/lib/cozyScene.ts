import * as THREE from 'three';
import gsap from 'gsap';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SHOWCASE_CHARACTERS, SHOWCASE_PETS } from '@/data/cozyCatalog';
import {
  DECORATIVE_PROP_IDS,
  STAGE_HOTSPOT_IDS,
} from '@/lib/cozyHoverMotion';
import {
  resolvePcFanSpec,
  stepSpinningPcFans,
  type SpinningPcFan,
} from '@/lib/cozyPcFans';
import {
  DEFAULT_PET_INTERACTIONS,
  FOOD_BOWL_GLB_URL,
  isPetSubject,
  loadMiloExtraClips,
  loadPetInteractionsConfig,
  WATER_BOWL_GLB_URL,
} from '@/lib/petController';
import {
  FETCH_BALL_GLB_URL,
  loadThrowBallTrackConfig,
} from '@/lib/rigLabProps';
import { createAmbientEffects } from '@/lib/scene/ambientEffects';
import {
  getResponsivePreset,
  INTRO_START_POS,
  resolveMaxOrbitDistance,
  type CameraFocusPreset,
} from '@/lib/scene/cameraPresets';
import { createCharacterRigManager } from '@/lib/scene/characterRigManager';
import { disposeObjectTree } from '@/lib/scene/disposeUtils';
import {
  createHoverController,
  type HoverTooltipState,
} from '@/lib/scene/hoverController';
import { createPetRigManager } from '@/lib/scene/petRigManager';
import {
  createBakedStageMaterial,
  createContactShadowTexture,
  createMoodLightingController,
} from '@/lib/scene/stageShaders';
import type {
  CharacterId,
  HotspotId,
  HoverTargetId,
  LabSubjectId,
  PairedInteractionId,
  RecolorSwatch,
  ThemeMood,
} from '@/types/universe.types';

export { getResponsivePreset, type CameraFocusPreset, type HoverTooltipState };

export type CozySceneCallbacks = {
  skipIntroSweep?: boolean;
  deferDioramaReveal?: boolean;
  onProgress?: (progress01: number, label: string) => void;
  onHoverChange?: (hover: HoverTooltipState | null) => void;
  onHoverTargetEnter?: (targetId: HoverTargetId) => void;
  onHotspotClick?: (hotspotId: HotspotId) => void;
  onReady?: () => void;
  onError?: (message: string) => void;
};

export type CozySceneApi = {
  setMood: (mood: ThemeMood) => void;
  focusCamera: (preset: CameraFocusPreset) => void;
  playDioramaReveal: () => void;
  playCharacterClip: (subjectId: LabSubjectId, clipName: string) => void;
  setCharacterExpression: (
    subjectId: LabSubjectId,
    expressionName: string
  ) => void;
  recolorCharacterOutfit: (
    characterId: CharacterId,
    swatch: RecolorSwatch | null
  ) => void;
  enterCharacterLab: (subjectId: LabSubjectId) => void;
  playPairedInteraction: (pairId: PairedInteractionId) => void;
  exitCharacterLab: () => void;
  triggerCoffeeSteamBurst: () => void;
  dispose: () => void;
};

const SIGN_WAVE_ORDER: readonly HoverTargetId[] = [
  'Sign_Packs',
  'Sign_Cast',
  'Sign_Free',
  'Sign_Studio',
] as const;

const STAGE_ASSETS = {
  stageGlb: '/models/stage/cozy-room-stage.glb',
  roomDay: '/models/stage/stage-room-day.webp',
  roomNight: '/models/stage/stage-room-night.webp',
  propsDay: '/models/stage/stage-props-day.webp',
  propsNight: '/models/stage/stage-props-night.webp',
  backdropDay: '/models/stage/stage-backdrop-day.webp',
  backdropNight: '/models/stage/stage-backdrop-night.webp',
} as const;

function isSoftwareRendererContext(
  gl: WebGLRenderingContext | WebGL2RenderingContext | null
): boolean {
  try {
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

const yieldToMain = (): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, 0));

function loadGltf(loader: GLTFLoader, url: string): Promise<GLTF> {
  return new Promise((resolve, reject) => {
    loader.load(url, resolve, undefined, reject);
  });
}

function loadTexture(
  loader: THREE.TextureLoader,
  url: string,
  anisotropy = 1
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
        tex.anisotropy = anisotropy;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      reject
    );
  });
}

export function mountCozyRoomScene(
  container: HTMLElement,
  callbacks: CozySceneCallbacks = {}
): CozySceneApi {
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const initialWidth = Math.max(container.clientWidth, 320);
  const initialHeight = Math.max(container.clientHeight, 320);
  const initialAspect = initialWidth / initialHeight;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#D9CAD1');

  const camera = new THREE.PerspectiveCamera(32, initialAspect, 0.1, 180);
  const initialOverview = getResponsivePreset('overview', initialAspect);
  const skipIntro = Boolean(callbacks.skipIntroSweep) || prefersReducedMotion;
  camera.position.set(
    ...(skipIntro ? initialOverview.pos : INTRO_START_POS)
  );

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });
  const isSoftwareGl = isSoftwareRendererContext(renderer.getContext());
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setPixelRatio(
    isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
  );
  renderer.setSize(initialWidth, initialHeight);
  renderer.shadowMap.enabled = false;
  renderer.domElement.className =
    'block h-full w-full touch-none select-none cursor-grab active:cursor-grabbing';
  renderer.domElement.dataset.cozyCursor = 'grab';
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.setAttribute(
    'aria-label',
    'Interactive 3D Cozy Universe studio room diorama featuring Lila and Raka. Drag to orbit, scroll to zoom, and click wooden signs or characters to explore.'
  );
  container.appendChild(renderer.domElement);

  let envTarget: THREE.WebGLRenderTarget | null = null;

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...initialOverview.target);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.065;
  controls.enablePan = false;
  controls.minDistance = 2.6;
  controls.maxDistance = resolveMaxOrbitDistance(initialAspect);
  controls.minPolarAngle = 0.25;
  controls.maxPolarAngle = Math.PI / 2 - 0.04;
  controls.minAzimuthAngle = 0.02;
  controls.maxAzimuthAngle = Math.PI / 2 - 0.02;
  controls.update();

  const ownedMaterials = new Set<THREE.Material>();
  const characterMaterials: THREE.MeshStandardMaterial[] = [];
  const ownedGeometries = new Set<THREE.BufferGeometry>();
  const ownedTextures = new Set<THREE.Texture>();
  const loadedGltfRoots: THREE.Object3D[] = [];
  const pcSpinningFans: SpinningPcFan[] = [];

  const shadowTex = createContactShadowTexture();
  ownedTextures.add(shadowTex);

  const renderOnce = () => renderer.render(scene, camera);

  const moodController = createMoodLightingController({
    scene,
    characterMaterials,
    prefersReducedMotion,
    isSoftwareGl,
    onSoftwareGlRender: renderOnce,
  });

  const hoverController = createHoverController({
    scene,
    camera,
    domElement: renderer.domElement,
    ownedGeometries,
    ownedMaterials,
    prefersReducedMotion,
    isSoftwareGl,
    onHoverChange: callbacks.onHoverChange,
    onHoverTargetEnter: callbacks.onHoverTargetEnter,
    onHotspotClick: callbacks.onHotspotClick,
    onSoftwareGlRender: renderOnce,
  });

  const characterManager = createCharacterRigManager({
    scene,
    shadowTex,
    ownedGeometries,
    ownedMaterials,
    characterMaterials,
    prefersReducedMotion,
    isSoftwareGl,
    onRegisterCharacterHover: (hotspotId, holder) =>
      hoverController.registerCharacter(hotspotId, holder),
  });

  const petManager = createPetRigManager({
    scene,
    shadowTex,
    ownedGeometries,
    ownedMaterials,
    characterMaterials,
    prefersReducedMotion,
    isSoftwareGl,
    onRegisterPetHover: (hotspotId, holder) =>
      hoverController.registerCharacter(hotspotId, holder),
  });

  const ambientEffects = createAmbientEffects(
    scene,
    ownedGeometries,
    ownedMaterials
  );

  let disposed = false;
  let frameId = 0;
  let lastNow = performance.now();
  let elapsedSec = 0;
  let activeCameraTween: gsap.core.Timeline | null = null;
  let activeRevealTimeline: gsap.core.Timeline | null = null;
  let revealPlayed = false;
  const revealTargets = new Map<
    HoverTargetId,
    { node: THREE.Object3D; restScale: THREE.Vector3 }
  >();
  const shouldDeferReveal =
    Boolean(callbacks.deferDioramaReveal) &&
    !prefersReducedMotion &&
    !isSoftwareGl;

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
      renderOnce();
      return;
    }
    activeCameraTween = gsap
      .timeline({ defaults: { duration, ease: 'power3.out' } })
      .to(camera.position, { x: pos[0], y: pos[1], z: pos[2] }, 0)
      .to(controls.target, { x: target[0], y: target[1], z: target[2] }, 0);
  }

  const resizeObserver = new ResizeObserver((entries) => {
    const entry = entries[0];
    if (!entry) return;
    const w = Math.max(Math.round(entry.contentRect.width), 280);
    const h = Math.max(Math.round(entry.contentRect.height), 280);
    const aspect = w / h;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    controls.maxDistance = resolveMaxOrbitDistance(aspect);
    renderer.setSize(w, h);
    if (isSoftwareGl) renderOnce();
  });
  resizeObserver.observe(container);

  function animate(now: number) {
    if (disposed) return;
    const dt = Math.min((now - lastNow) / 1000, 0.05);
    lastNow = now;
    elapsedSec += dt;

    characterManager.update(dt, elapsedSec);
    petManager.update(dt, characterManager.getPetStoryReaction());
    stepSpinningPcFans(pcSpinningFans, dt, prefersReducedMotion);
    ambientEffects.update(dt, elapsedSec, moodController.nightMix.value);

    controls.update();
    renderer.render(scene, camera);

    if (!isSoftwareGl) {
      frameId = requestAnimationFrame(animate);
    }
  }

  const gltfLoader = new GLTFLoader();
  gltfLoader.setMeshoptDecoder(MeshoptDecoder);
  const texLoader = new THREE.TextureLoader();
  const stageAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

  const roomNightMaterials: THREE.ShaderMaterial[] = [];
  const propsNightMaterials: THREE.ShaderMaterial[] = [];
  const backdropNightMaterials: THREE.ShaderMaterial[] = [];
  let nightTexturesLoaded = false;
  let nightTexturesPromise: Promise<void> | null = null;
  let desiredMood: ThemeMood = 'day';

  const ensureNightTexturesLoaded = (): Promise<void> => {
    if (nightTexturesLoaded) return Promise.resolve();
    if (nightTexturesPromise) return nightTexturesPromise;
    nightTexturesPromise = Promise.all([
      loadTexture(texLoader, STAGE_ASSETS.roomNight, stageAnisotropy),
      loadTexture(texLoader, STAGE_ASSETS.propsNight, stageAnisotropy),
      loadTexture(texLoader, STAGE_ASSETS.backdropNight, stageAnisotropy),
    ])
      .then(([roomNightTex, propsNightTex, backdropNightTex]) => {
        if (disposed) {
          roomNightTex.dispose();
          propsNightTex.dispose();
          backdropNightTex.dispose();
          return;
        }
        ownedTextures.add(roomNightTex);
        ownedTextures.add(propsNightTex);
        ownedTextures.add(backdropNightTex);
        for (const mat of roomNightMaterials) {
          mat.uniforms.uNightMap.value = roomNightTex;
        }
        for (const mat of propsNightMaterials) {
          mat.uniforms.uNightMap.value = propsNightTex;
        }
        for (const mat of backdropNightMaterials) {
          mat.uniforms.uNightMap.value = backdropNightTex;
        }
        nightTexturesLoaded = true;
      })
      .catch(() => {
        nightTexturesPromise = null;
      });
    return nightTexturesPromise;
  };

  const totalSteps = 13;
  let completedSteps = 0;
  const reportStep = (label: string) => {
    completedSteps += 1;
    callbacks.onProgress?.(completedSteps / totalSteps, label);
  };

  callbacks.onProgress?.(0.05, 'Opening studio room...');

  Promise.all([
    loadGltf(gltfLoader, STAGE_ASSETS.stageGlb).then((g) => {
      reportStep('Loading 3D studio room...');
      return g;
    }),
    loadTexture(texLoader, STAGE_ASSETS.roomDay, stageAnisotropy).then((t) => {
      reportStep('Loading daytime room lighting...');
      return t;
    }),
    loadTexture(texLoader, STAGE_ASSETS.propsDay, stageAnisotropy).then((t) => {
      reportStep('Loading daytime room props...');
      return t;
    }),
    loadTexture(texLoader, STAGE_ASSETS.backdropDay, stageAnisotropy).then(
      (t) => {
        reportStep('Loading daytime backdrop...');
        return t;
      }
    ),
    loadGltf(gltfLoader, SHOWCASE_CHARACTERS.raka.modelUrl).then((g) => {
      reportStep('Loading Raka (30 clips)...');
      return g;
    }),
    loadGltf(gltfLoader, SHOWCASE_CHARACTERS.lila.modelUrl).then((g) => {
      reportStep('Loading Lila (30 clips)...');
      return g;
    }),
    loadGltf(gltfLoader, SHOWCASE_PETS.milo.modelUrl).then((g) => {
      reportStep('Loading Milo (30 clips)...');
      return g;
    }),
    loadGltf(gltfLoader, SHOWCASE_PETS.cuking.modelUrl).then((g) => {
      reportStep('Loading Cuking (30 clips)...');
      return g;
    }),
    loadGltf(gltfLoader, FOOD_BOWL_GLB_URL).then((g) => {
      reportStep('Loading pet food bowl...');
      return g;
    }),
    loadGltf(gltfLoader, WATER_BOWL_GLB_URL).then((g) => {
      reportStep('Loading pet water bowl...');
      return g;
    }),
    loadPetInteractionsConfig().then((res) => {
      reportStep('Loading pet feeding profiles...');
      return res.data ?? DEFAULT_PET_INTERACTIONS;
    }),
    loadGltf(gltfLoader, FETCH_BALL_GLB_URL).then((g) => {
      reportStep('Loading fetch ball prop...');
      return g;
    }),
    loadThrowBallTrackConfig().then((res) => {
      reportStep('Finishing studio setup...');
      return res.data;
    }),
  ])
    .then(
      async ([
        stageGltf,
        roomDayTex,
        propsDayTex,
        backdropDayTex,
        rakaGltf,
        lilaGltf,
        miloGltf,
        cukingGltf,
        foodBowlGltf,
        waterBowlGltf,
        petInteractions,
        fetchBallGltf,
        throwBallTrack,
      ]) => {
        if (disposed) {
          roomDayTex.dispose();
          propsDayTex.dispose();
          backdropDayTex.dispose();
          disposeObjectTree(stageGltf.scene);
          disposeObjectTree(rakaGltf.scene);
          disposeObjectTree(lilaGltf.scene);
          disposeObjectTree(miloGltf.scene);
          disposeObjectTree(cukingGltf.scene);
          disposeObjectTree(foodBowlGltf.scene);
          disposeObjectTree(waterBowlGltf.scene);
          disposeObjectTree(fetchBallGltf.scene);
          return;
        }

        ownedTextures.add(roomDayTex);
        ownedTextures.add(propsDayTex);
        ownedTextures.add(backdropDayTex);
        loadedGltfRoots.push(
          stageGltf.scene,
          rakaGltf.scene,
          lilaGltf.scene,
          miloGltf.scene,
          cukingGltf.scene,
          foodBowlGltf.scene,
          waterBowlGltf.scene,
          fetchBallGltf.scene
        );

        const stageRoot = stageGltf.scene;
        scene.add(stageRoot);
        stageRoot.updateMatrixWorld(true);

        const sharedRoomMat = createBakedStageMaterial(
          roomDayTex,
          roomDayTex,
          moodController.nightMix,
          ownedMaterials
        );
        const sharedPropsMat = createBakedStageMaterial(
          propsDayTex,
          propsDayTex,
          moodController.nightMix,
          ownedMaterials
        );
        const sharedBackdropMat = createBakedStageMaterial(
          backdropDayTex,
          backdropDayTex,
          moodController.nightMix,
          ownedMaterials
        );
        roomNightMaterials.push(sharedRoomMat);
        propsNightMaterials.push(sharedPropsMat);
        backdropNightMaterials.push(sharedBackdropMat);

        const resolveStaticAtlasMat = (
          node: THREE.Object3D
        ): THREE.ShaderMaterial => {
          if (node.name === 'Stage_Backdrop') return sharedBackdropMat;
          if (node.name === 'Stage_Room') return sharedRoomMat;
          if (node instanceof THREE.Mesh) {
            const mat = Array.isArray(node.material)
              ? node.material[0]
              : node.material;
            if (mat?.name === 'MAT_BackdropBaked') return sharedBackdropMat;
            if (mat?.name === 'MAT_RoomBaked') return sharedRoomMat;
          }
          return sharedPropsMat;
        };

        const hoverableStageNames = new Set<HoverTargetId>([
          ...STAGE_HOTSPOT_IDS,
          ...DECORATIVE_PROP_IDS,
        ]);

        let spotLila = new THREE.Vector3(-0.58, 0, -0.44);
        let spotRaka = new THREE.Vector3(0.45, 0.032, 0.35);
        let labCenterPos = new THREE.Vector3(0.35, 0.028, 0.42);
        let petCornerAnchor = new THREE.Vector3(0.78, 0, -0.92);
        let stringLightMat: THREE.MeshBasicMaterial | null = null;
        let windowGlowMat: THREE.MeshBasicMaterial | null = null;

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
          if (node.name === 'Spot_PetCorner') {
            petCornerAnchor = node.position.clone();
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

          if (hoverableStageNames.has(node.name as HoverTargetId)) {
            const hoverId = node.name as HoverTargetId;
            const interactiveMat = createBakedStageMaterial(
              propsDayTex,
              propsDayTex,
              moodController.nightMix,
              ownedMaterials
            );
            propsNightMaterials.push(interactiveMat);
            hoverController.registerStageNode(hoverId, node, interactiveMat);

            if (hoverId === 'Prop_CoffeeMug') {
              const mugBox = new THREE.Box3().setFromObject(node);
              ambientEffects.setCoffeeOrigin(
                new THREE.Vector3(
                  (mugBox.min.x + mugBox.max.x) / 2,
                  mugBox.max.y + 0.02,
                  (mugBox.min.z + mugBox.max.z) / 2
                )
              );
            }

            // Keep all baked-shadow props at full rest scale (never scale 0 -> zero dark AO holes!)
            if (shouldDeferReveal && SIGN_WAVE_ORDER.includes(hoverId)) {
              revealTargets.set(hoverId, {
                node,
                restScale: node.scale.clone(),
              });
            }
            return;
          }

          const pcFanSpec = resolvePcFanSpec(node.name);
          if (pcFanSpec) {
            pcSpinningFans.push({
              node,
              axis: pcFanSpec.axis,
              speedRadPerSec: pcFanSpec.speedRadPerSec,
            });
          }

          if (node instanceof THREE.Mesh && !node.userData.hoverId) {
            node.material = resolveStaticAtlasMat(node);
          }
        });

        moodController.setEmissiveAccents(stringLightMat, windowGlowMat);

        await yieldToMain();
        if (disposed) return;

        const pmrem = new THREE.PMREMGenerator(renderer);
        const roomEnv = new RoomEnvironment();
        envTarget = pmrem.fromScene(roomEnv, 0.04);
        scene.environment = envTarget.texture;
        roomEnv.dispose();
        pmrem.dispose();

        await yieldToMain();
        if (disposed) return;

        const miloHomePos = new THREE.Vector3(
          petCornerAnchor.x - 0.16,
          petCornerAnchor.y,
          petCornerAnchor.z + 0.08
        );
        const cukingHomePos = new THREE.Vector3(
          petCornerAnchor.x + 0.36,
          petCornerAnchor.y,
          petCornerAnchor.z + 0.04
        );

        characterManager.mountCharacters({
          rakaGltf,
          lilaGltf,
          fetchBallScene: fetchBallGltf.scene,
          throwBallTrack,
          spotLila,
          spotRaka,
          labCenterPos,
          miloHomePos,
          cukingHomePos,
        });

        await yieldToMain();
        if (disposed) return;

        petManager.mountPets({
          miloGltf,
          cukingGltf,
          miloExtraClips: [],
          foodBowlScene: foodBowlGltf.scene,
          waterBowlScene: waterBowlGltf.scene,
          interactions: petInteractions,
          petCornerAnchor,
        });

        await yieldToMain();
        if (disposed) return;

        if (shouldDeferReveal) {
          const ov = getResponsivePreset('overview', camera.aspect);
          const targetVec = new THREE.Vector3(...ov.target);
          const posVec = new THREE.Vector3(...ov.pos);
          const offset = posVec.clone().sub(targetVec).multiplyScalar(1.09);
          camera.position.copy(targetVec.clone().add(offset));
          camera.position.y += 0.25;
          controls.update();
        }

        if (!isSoftwareGl) {
          if (typeof renderer.compileAsync === 'function') {
            await renderer.compileAsync(scene, camera);
            if (disposed) return;
          } else {
            renderer.compile(scene, camera);
          }
        }
        lastNow = performance.now();
        renderOnce();
        callbacks.onReady?.();

        if (desiredMood === 'night') {
          void ensureNightTexturesLoaded().then(() => {
            if (!disposed && desiredMood === 'night') {
              moodController.setMood('night');
            }
          });
        }

        // Defer 912 KB paired Milo clips until after initial room render
        void loadMiloExtraClips().then((res) => {
          if (!disposed && res.data && res.data.length > 0) {
            petManager.registerExtraClips(res.data);
          }
        });

        if (!skipIntro) {
          const overview = getResponsivePreset('overview', camera.aspect);
          animateCameraTo(overview.pos, overview.target, 1.35);
        }

        if (shouldDeferReveal) {
          const ov = getResponsivePreset('overview', camera.aspect);
          const targetVec = new THREE.Vector3(...ov.target);
          const posVec = new THREE.Vector3(...ov.pos);
          const offset = posVec.clone().sub(targetVec).multiplyScalar(1.09);
          camera.position.copy(targetVec.clone().add(offset));
          camera.position.y += 0.25;
          controls.update();
        }

        if (!isSoftwareGl) {
          frameId = requestAnimationFrame(animate);
        }
      }
    )
    .catch((err) => {
      if (disposed) return;
      callbacks.onError?.(
        err instanceof Error ? err.message : 'Failed to load 3D cozy room assets'
      );
    });

  return {
    setMood(mood: ThemeMood) {
      desiredMood = mood;
      if (mood === 'night' && !nightTexturesLoaded) {
        void ensureNightTexturesLoaded().then(() => {
          if (!disposed && desiredMood === 'night') {
            moodController.setMood('night');
          }
        });
        return;
      }
      moodController.setMood(mood);
    },

    focusCamera(preset: CameraFocusPreset) {
      const cfg = getResponsivePreset(preset, camera.aspect);
      animateCameraTo(cfg.pos, cfg.target, 0.95);
    },

    playDioramaReveal() {
      if (disposed || revealPlayed) return;
      revealPlayed = true;
      activeRevealTimeline?.kill();
      const tl = gsap.timeline();

      // Snappy diorama spring-in (keeps room + characters + pets 100% grounded, zero black AO holes)
      const ov = getResponsivePreset('overview', camera.aspect);
      tl.to(
        camera.position,
        {
          x: ov.pos[0],
          y: ov.pos[1],
          z: ov.pos[2],
          duration: 0.65,
          ease: 'back.out(1.25)',
        },
        0
      );

      // Celebratory top-to-bottom wave bounce on the 4 wooden signposts (1 -> 1.16 -> 1)
      SIGN_WAVE_ORDER.forEach((id, idx) => {
        const entry = revealTargets.get(id);
        if (!entry) return;
        const startAt = 0.22 + idx * 0.065;
        tl.to(
          entry.node.scale,
          {
            x: entry.restScale.x * 1.16,
            y: entry.restScale.y * 1.16,
            z: entry.restScale.z * 1.16,
            duration: 0.18,
            ease: 'power2.out',
          },
          startAt
        ).to(
          entry.node.scale,
          {
            x: entry.restScale.x,
            y: entry.restScale.y,
            z: entry.restScale.z,
            duration: 0.28,
            ease: 'back.out(2.0)',
          },
          startAt + 0.18
        );
      });

      activeRevealTimeline = tl;
    },

    playCharacterClip(subjectId: LabSubjectId, clipName: string) {
      if (subjectId === 'paired') return;
      if (isPetSubject(subjectId)) {
        petManager.playClip(subjectId, clipName);
        return;
      }
      const nextPreset = characterManager.playClip(subjectId, clipName);
      if (nextPreset) {
        const cfg = getResponsivePreset(nextPreset, camera.aspect);
        animateCameraTo(cfg.pos, cfg.target, 0.8);
      }
    },

    setCharacterExpression(subjectId: LabSubjectId, expressionName: string) {
      if (subjectId === 'paired') return;
      if (isPetSubject(subjectId)) {
        petManager.setExpression(subjectId, expressionName);
        return;
      }
      characterManager.setExpression(subjectId, expressionName);
    },

    recolorCharacterOutfit(
      characterId: CharacterId,
      swatch: RecolorSwatch | null
    ) {
      characterManager.recolorOutfit(characterId, swatch);
    },

    playPairedInteraction(pairId: PairedInteractionId) {
      hoverController.setLabActive(true);
      characterManager.stagePairedLab(pairId);
      petManager.stagePairedLab(pairId);
      const preset =
        pairId === 'throw-ball'
          ? 'pairedThrow'
          : pairId === 'chat-cuking' ||
              pairId === 'feed-cuking' ||
              pairId === 'play-cuking'
            ? 'pairedCuking'
            : 'paired';
      const cfg = getResponsivePreset(preset, camera.aspect);
      animateCameraTo(cfg.pos, cfg.target, 0.95);
    },

    enterCharacterLab(subjectId: LabSubjectId) {
      hoverController.setLabActive(true);
      if (subjectId === 'paired') {
        characterManager.stagePairedLab('pet-head');
        petManager.stagePairedLab('pet-head');
        const cfg = getResponsivePreset('paired', camera.aspect);
        animateCameraTo(cfg.pos, cfg.target, 0.95);
        return;
      }
      if (isPetSubject(subjectId)) {
        characterManager.pauseForPetLab();
        const preset = petManager.enterLab(subjectId);
        const cfg = getResponsivePreset(preset, camera.aspect);
        animateCameraTo(cfg.pos, cfg.target, 0.95);
        return;
      }
      petManager.resetToResting();
      const preset = characterManager.enterLab(subjectId);
      const cfg = getResponsivePreset(preset, camera.aspect);
      animateCameraTo(cfg.pos, cfg.target, 0.95);
    },

    exitCharacterLab() {
      hoverController.setLabActive(false);
      characterManager.exitLab();
      petManager.resetToResting();
      const overview = getResponsivePreset('overview', camera.aspect);
      animateCameraTo(overview.pos, overview.target, 1.0);
    },

    triggerCoffeeSteamBurst() {
      ambientEffects.triggerCoffeeSteamBurst();
    },

    dispose() {
      disposed = true;
      stopCameraTween();
      activeRevealTimeline?.kill();
      activeRevealTimeline = null;
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', stopCameraTween);
      hoverController.dispose();
      moodController.dispose();
      characterManager.dispose();
      petManager.dispose();
      controls.dispose();
      for (const root of loadedGltfRoots) {
        disposeObjectTree(root, ownedMaterials, ownedTextures);
      }
      ownedMaterials.forEach((m) => m.dispose());
      ownedGeometries.forEach((g) => g.dispose());
      ownedTextures.forEach((t) => t.dispose());
      envTarget?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
