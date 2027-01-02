import * as THREE from 'three';
import gsap from 'gsap';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import {
  applyOutfitSwatch,
  applyPropHandMorph,
  applySyncedExpression,
  captureOriginalOutfit,
  computeClipGroundOffsetY,
  computePairedHumanPose,
  createRakaAmbientDirector,
  needsLabCenterStaging,
  resolveInactiveCharacterReset,
  restoreOriginalOutfit,
  sanitizeRootMotionClip,
  V11_RAKA_CUKING_PAIRS,
  V11_RAKA_MILO_PAIRS,
  type PetStoryReaction,
  type RakaAmbientDirector,
  type RakaAmbientPose,
  type SavedOutfitColors,
} from '@/lib/characterController';
import {
  applyLookPhoneClearance,
  buildSocketPropInstance,
  createFutonProp,
  createStoolProp,
  findHandLeftBone,
  hasExistingHandProp,
  resolveClearanceCharacterKey,
  resolveClipPropSpec,
  sampleFetchBallFrame,
  type PhoneClearanceConfig,
  type PropBindingsConfig,
  type ThrowBallTrackConfig,
} from '@/lib/rigLabProps';
import type { CameraFocusPreset } from '@/lib/scene/cameraPresets';
import type {
  CharacterId,
  HotspotId,
  PairedInteractionId,
  RecolorSwatch,
} from '@/types/universe.types';

type ManagedCharacter = {
  id: CharacterId;
  holder: THREE.Group;
  model: THREE.Object3D;
  shadowDisc: THREE.Mesh;
  floorPropsGroup: THREE.Group;
  stoolProp: THREE.Group;
  futonProp: THREE.Group;
  phoneProp: THREE.Group | null;
  coffeeProp: THREE.Group | null;
  fetchBallProp: THREE.Group | null;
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

type CharacterRigManagerOptions = {
  scene: THREE.Scene;
  shadowTex: THREE.Texture;
  ownedGeometries: Set<THREE.BufferGeometry>;
  ownedMaterials: Set<THREE.Material>;
  characterMaterials: THREE.MeshStandardMaterial[];
  prefersReducedMotion: boolean;
  isSoftwareGl: boolean;
  onRegisterCharacterHover: (hotspotId: HotspotId, holder: THREE.Object3D) => void;
};

export type CharacterMountPayload = {
  rakaGltf: GLTF;
  lilaGltf: GLTF;
  phoneScene: THREE.Object3D;
  mugScene: THREE.Object3D;
  fetchBallScene: THREE.Object3D;
  propBindings: PropBindingsConfig;
  phoneClearance: PhoneClearanceConfig | null;
  throwBallTrack: ThrowBallTrackConfig | null;
  spotLila: THREE.Vector3;
  spotRaka: THREE.Vector3;
  labCenterPos: THREE.Vector3;
  miloHomePos?: THREE.Vector3;
  cukingHomePos?: THREE.Vector3;
};

export type CharacterRigManager = {
  mountCharacters: (payload: CharacterMountPayload) => void;
  playClip: (characterId: CharacterId, clipName: string) => CameraFocusPreset | null;
  setExpression: (characterId: CharacterId, expressionName: string) => void;
  recolorOutfit: (characterId: CharacterId, swatch: RecolorSwatch | null) => void;
  enterLab: (characterId: CharacterId) => CameraFocusPreset;
  stagePairedLab: (pairId: PairedInteractionId) => void;
  pauseForPetLab: () => void;
  exitLab: () => void;
  getPetStoryReaction: () => PetStoryReaction;
  update: (dt: number, elapsedSec: number) => void;
  dispose: () => void;
};

function dampAngle(
  current: number,
  target: number,
  lambda: number,
  dt: number
): number {
  const delta = Math.atan2(
    Math.sin(target - current),
    Math.cos(target - current)
  );
  return current + delta * (1 - Math.exp(-lambda * dt));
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

/**
 * Owns Raka & Lila rigging, AnimationMixers, Hand.L custom socket props,
 * Lila's Look_Phone arm clearance track, stool/futon Rig Lab props, and
 * smooth staging transitions between desk and rug.
 */
export function createCharacterRigManager(
  opts: CharacterRigManagerOptions
): CharacterRigManager {
  const {
    scene,
    shadowTex,
    ownedGeometries,
    ownedMaterials,
    characterMaterials,
    prefersReducedMotion,
    isSoftwareGl,
  } = opts;

  const characters = new Map<CharacterId, ManagedCharacter>();
  let labCenterPos = new THREE.Vector3(0.35, 0.028, 0.42);
  let labActive = false;
  let rakaAmbientActive = true;
  let rakaDirector: RakaAmbientDirector | null = null;
  let lastAmbientClip = '';
  let currentPetStoryReaction: PetStoryReaction = 'duet';
  let throwBallTrack: ThrowBallTrackConfig | null = null;
  let miloHomeAnchor = new THREE.Vector3(0.62, 0, -0.84);
  let cukingHomeAnchor = new THREE.Vector3(1.14, 0, -0.88);
  let pairedLabMode = false;

  function setLabPropVisible(
    prop: THREE.Group | null,
    visible: boolean,
    instant = false
  ) {
    if (!prop) return;
    const targetScale = (prop.userData.targetScale as
      | [number, number, number]
      | undefined) ?? [1, 1, 1];
    gsap.killTweensOf(prop.scale);
    if (visible) {
      prop.visible = true;
      if (instant || prefersReducedMotion || isSoftwareGl) {
        prop.scale.set(targetScale[0], targetScale[1], targetScale[2]);
        return;
      }
      prop.scale.setScalar(0.001);
      gsap.to(prop.scale, {
        x: targetScale[0],
        y: targetScale[1],
        z: targetScale[2],
        duration: 0.36,
        ease: 'back.out(1.85)',
      });
      return;
    }

    if (!prop.visible) {
      prop.scale.setScalar(0.001);
      return;
    }
    if (instant || prefersReducedMotion || isSoftwareGl) {
      prop.visible = false;
      prop.scale.set(targetScale[0], targetScale[1], targetScale[2]);
      return;
    }
    gsap.to(prop.scale, {
      x: 0.001,
      y: 0.001,
      z: 0.001,
      duration: 0.22,
      ease: 'back.in(1.8)',
      onComplete: () => {
        prop.visible = false;
      },
    });
  }

  function syncCharacterProps(char: ManagedCharacter, clipName: string) {
    const spec = resolveClipPropSpec(clipName);
    const keepLilaOnDeskChair =
      !labActive && char.id === 'lila' && clipName === 'Sit_Talk';
    setLabPropVisible(
      char.stoolProp,
      !keepLilaOnDeskChair && spec.floorProp === 'stool'
    );
    setLabPropVisible(
      char.futonProp,
      !keepLilaOnDeskChair && spec.floorProp === 'futon'
    );
    setLabPropVisible(char.phoneProp, spec.handProp === 'phone', true);
    setLabPropVisible(char.coffeeProp, spec.handProp === 'coffee', true);
    if (char.fetchBallProp) {
      char.fetchBallProp.visible = clipName === 'Throw_Ball';
    }
    // AGENTS.md v1.1: toggle self-contained GLB prop visibility explicitly so
    // embedded Phone_HandL / CoffeeMug_HandL never appear at partial scale during fades.
    const embeddedPhone = char.model.getObjectByName('Phone_HandL');
    if (embeddedPhone) {
      embeddedPhone.visible = clipName === 'Look_Phone';
    }
    const embeddedMug = char.model.getObjectByName('CoffeeMug_HandL');
    if (embeddedMug) {
      embeddedMug.visible = clipName === 'Sip_Coffee';
    }
    if (!spec.handMorph) {
      applyPropHandMorph(char.model, null, 0);
    }
    char.shadowDisc.visible = keepLilaOnDeskChair || spec.floorProp === 'none';
  }

  function applyAmbientPose(pose: RakaAmbientPose, fadeSec = 0.3) {
    const raka = characters.get('raka');
    if (!raka) return;
    raka.targetPos.set(pose.x, pose.y, pose.z);
    raka.targetRotY = pose.rotY;
    if (pose.clip !== lastAmbientClip) {
      lastAmbientClip = pose.clip;
      playClipInternal(raka, pose.clip, fadeSec, false);
      applySyncedExpression(raka.model, pose.expression, pose.expressionWeight);
      raka.activeExpression = pose.expression;
    }
    currentPetStoryReaction = pose.petReaction;

    const lila = characters.get('lila');
    if (lila && !labActive) {
      if (lila.currentClipName !== pose.lilaClip) {
        playClipInternal(lila, pose.lilaClip, 0.32, false);
      }
      applySyncedExpression(lila.model, 'Smile_Happy', pose.lilaExpressionWeight);
      lila.activeExpression = 'Smile_Happy';
    }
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
      const prevWasProp =
        char.currentClipName === 'Look_Phone' ||
        char.currentClipName === 'Sip_Coffee';
      const nextIsProp =
        clip.name === 'Look_Phone' || clip.name === 'Sip_Coffee';
      if (prevWasProp || nextIsProp) {
        char.currentAction.stop();
        nextAction.play();
      } else {
        nextAction.play();
        char.currentAction.crossFadeTo(nextAction, fadeSec, false);
      }
    } else {
      nextAction.play();
    }

    char.currentAction = nextAction;
    char.currentClipName = clip.name;
    const keepLilaOnDeskChair =
      !labActive && char.id === 'lila' && clip.name === 'Sit_Talk';
    char.targetOffsetY = keepLilaOnDeskChair
      ? -0.075
      : computeClipGroundOffsetY(clip.name);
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

  function updateStagingForCharacter(
    characterId: CharacterId,
    clipName: string
  ) {
    const lila = characters.get('lila');
    const raka = characters.get('raka');
    if (!lila || !raka) return;

    const spec = resolveClipPropSpec(clipName);

    if (characterId === 'raka' && spec.usesDeskChair) {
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
      const sideOffsetX = spec.floorProp === 'futon' ? 0.95 : 0.88;
      const sideOffsetZ = spec.floorProp === 'futon' ? 0.25 : 0.42;
      raka.targetPos.set(
        raka.homePos.x + sideOffsetX,
        raka.homePos.y,
        raka.homePos.z + sideOffsetZ
      );
      raka.targetRotY = Math.PI * 0.1;
      return;
    }

    lila.targetPos.copy(lila.homePos);
    lila.targetRotY = lila.homeRotY;
    raka.targetPos.copy(raka.homePos);
    raka.targetRotY = raka.homeRotY;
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

  return {
    mountCharacters(payload) {
      labCenterPos = payload.labCenterPos.clone();
      throwBallTrack = payload.throwBallTrack;
      if (payload.miloHomePos) {
        miloHomeAnchor = payload.miloHomePos.clone();
      }
      if (payload.cukingHomePos) {
        cukingHomeAnchor = payload.cukingHomePos.clone();
      }

      const setupOne = (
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
        holder.userData.hoverId = hotspotId;

        const model = gltf.scene;
        adaptCharacterMaterials(model, ownedMaterials, characterMaterials);
        model.traverse((child) => {
          child.userData.hoverId = hotspotId;
        });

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

        const handLeftSocket = findHandLeftBone(
          model,
          payload.propBindings.boneNames
        );
        const socketTarget: THREE.Object3D = handLeftSocket ?? holder;

        const phoneProp = hasExistingHandProp(model, 'phone')
          ? null
          : buildSocketPropInstance(
              payload.phoneScene,
              'phone',
              ownedMaterials,
              characterMaterials,
              payload.propBindings.transforms.phone
            );
        const coffeeProp = hasExistingHandProp(model, 'coffee')
          ? null
          : buildSocketPropInstance(
              payload.mugScene,
              'coffee',
              ownedMaterials,
              characterMaterials,
              payload.propBindings.transforms.coffee
            );
        if (phoneProp) socketTarget.add(phoneProp);
        if (coffeeProp) socketTarget.add(coffeeProp);

        const fetchBallProp = new THREE.Group();
        fetchBallProp.name = `${hotspotId}_FetchBall`;
        const ballClone = payload.fetchBallScene.clone(true);
        adaptCharacterMaterials(ballClone, ownedMaterials, characterMaterials);
        fetchBallProp.add(ballClone);
        fetchBallProp.visible = false;
        holder.add(fetchBallProp);

        opts.onRegisterCharacterHover(hotspotId, holder);

        const mixer = new THREE.AnimationMixer(model);
        const clearanceKey = resolveClearanceCharacterKey(id);
        const hasEmbeddedProps = hasExistingHandProp(model, 'phone');
        const clips = new Map<string, THREE.AnimationClip>();
        for (const rawClip of gltf.animations) {
          const rootClean = sanitizeRootMotionClip(rawClip);
          // README v1.1: phone-clearance corrections apply only to clean v1.0 rigs.
          const finalClip = hasEmbeddedProps
            ? rootClean
            : applyLookPhoneClearance(
                rootClean,
                clearanceKey,
                payload.phoneClearance
              );
          clips.set(finalClip.name, finalClip);
        }

        return {
          id,
          holder,
          model,
          shadowDisc,
          floorPropsGroup,
          stoolProp,
          futonProp,
          phoneProp,
          coffeeProp,
          fetchBallProp,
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

      const lilaHome = new THREE.Vector3(
        payload.spotLila.x - 0.055,
        payload.spotLila.y,
        payload.spotLila.z
      );
      const rakaHome = new THREE.Vector3(
        payload.spotRaka.x + 0.34,
        payload.spotRaka.y,
        payload.spotRaka.z + 0.22
      );

      const lilaChar = setupOne(
        'lila',
        payload.lilaGltf,
        lilaHome,
        -Math.PI / 2,
        'Character_Lila'
      );
      const rakaChar = setupOne(
        'raka',
        payload.rakaGltf,
        rakaHome,
        Math.PI * 0.2,
        'Character_Raka'
      );

      characters.set('lila', lilaChar);
      characters.set('raka', rakaChar);

      playClipInternal(lilaChar, 'Sit_Type', 0, false);
      lilaChar.holder.position.y = lilaChar.homePos.y + lilaChar.targetOffsetY;
      applySyncedExpression(lilaChar.model, 'Smile_Happy', 0.45);
      lilaChar.activeExpression = 'Smile_Happy';

      rakaDirector = createRakaAmbientDirector(
        rakaChar.homePos,
        rakaChar.homeRotY,
        Math.random,
        payload.miloHomePos,
        payload.cukingHomePos
      );
      rakaAmbientActive = !prefersReducedMotion;
      lastAmbientClip = '';
      if (prefersReducedMotion) {
        playClipInternal(rakaChar, 'Idle', 0, false);
        applySyncedExpression(rakaChar.model, 'Smile_Happy', 0.65);
        rakaChar.activeExpression = 'Smile_Happy';
      } else {
        applyAmbientPose(rakaDirector.reset(), 0);
      }
    },

    playClip(characterId, clipName) {
      if (characterId === 'raka') {
        rakaAmbientActive = false;
      }
      const char = characters.get(characterId);
      if (!char) return null;
      let cameraPreset: CameraFocusPreset | null = null;
      if (labActive) {
        updateStagingForCharacter(characterId, clipName);
        cameraPreset = resolveClipPropSpec(clipName).usesDeskChair
          ? 'lila'
          : 'raka';
      }
      playClipInternal(char, clipName, 0.24, false);
      return cameraPreset;
    },

    setExpression(characterId, expressionName) {
      const char = characters.get(characterId);
      if (!char) return;
      char.activeExpression = expressionName;
      applySyncedExpression(char.model, expressionName, 1.0);
    },

    recolorOutfit(characterId, swatch) {
      const char = characters.get(characterId);
      if (!char) return;
      if (!swatch) {
        restoreOriginalOutfit(char.model, char.originalOutfit);
        return;
      }
      applyOutfitSwatch(char.model, swatch);
    },

    enterLab(characterId) {
      labActive = true;
      rakaAmbientActive = false;
      pairedLabMode = false;
      currentPetStoryReaction = 'duet';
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
        if (characterId === 'raka' && char.currentClipName === 'Walk') {
          playClipInternal(char, 'Idle', 0.26, false);
        }
        updateStagingForCharacter(characterId, char.currentClipName);
      }
      return char && resolveClipPropSpec(char.currentClipName).usesDeskChair
        ? 'lila'
        : 'raka';
    },

    stagePairedLab(pairId) {
      labActive = true;
      rakaAmbientActive = false;
      pairedLabMode = true;
      currentPetStoryReaction = 'duet';

      const lila = characters.get('lila');
      if (lila) {
        lila.targetPos.copy(lila.homePos);
        lila.targetRotY = lila.homeRotY;
        if (lila.currentClipName !== 'Sit_Type') {
          playClipInternal(lila, 'Sit_Type', 0.25, false);
        }
      }

      const raka = characters.get('raka');
      if (!raka) return;

      if (pairId === 'throw-ball') {
        raka.targetPos.set(-0.08, 0, -0.45);
        raka.targetRotY = 0.62;
      } else if (
        pairId === 'pet-cuking' ||
        pairId === 'feed-cuking' ||
        pairId === 'play-cuking'
      ) {
        const pose = computePairedHumanPose(
          cukingHomeAnchor,
          V11_RAKA_CUKING_PAIRS[pairId]
        );
        raka.targetPos.set(pose.x, pose.y, pose.z);
        raka.targetRotY = pose.humanYaw;
      } else {
        const pose = computePairedHumanPose(
          miloHomeAnchor,
          V11_RAKA_MILO_PAIRS[pairId]
        );
        raka.targetPos.set(pose.x, pose.y, pose.z);
        raka.targetRotY = pose.humanYaw;
      }

      raka.holder.position.copy(raka.targetPos);
      raka.holder.rotation.y = raka.targetRotY;
      raka.targetOffsetY = 0;

      const clipMap: Record<PairedInteractionId, string> = {
        'pet-head': 'Pet_Head',
        'shake-paw': 'Shake_Paw',
        'feed-pet': 'Feed_Pet',
        'throw-ball': 'Throw_Ball',
        'pet-cuking': 'Pet_Head',
        'feed-cuking': 'Feed_Pet',
        'play-cuking': 'Wave',
      };
      if (raka.currentAction) {
        raka.currentAction.stop();
        raka.currentAction = null;
      }
      playClipInternal(raka, clipMap[pairId], 0, false);
      applySyncedExpression(raka.model, 'Smile_Happy', 0.78);
      raka.activeExpression = 'Smile_Happy';
    },

    pauseForPetLab() {
      labActive = true;
      rakaAmbientActive = false;
      pairedLabMode = false;
      currentPetStoryReaction = 'duet';
      const lila = characters.get('lila');
      const raka = characters.get('raka');
      if (lila) {
        lila.targetPos.copy(lila.homePos);
        lila.targetRotY = lila.homeRotY;
        if (lila.currentClipName !== 'Sit_Type') {
          playClipInternal(lila, 'Sit_Type', 0.3, false);
        }
      }
      if (raka) {
        raka.targetPos.copy(raka.homePos);
        raka.targetRotY = raka.homeRotY;
        raka.targetOffsetY = 0;
        if (raka.currentClipName !== 'Idle') {
          playClipInternal(raka, 'Idle', 0.3, false);
        }
      }
    },

    exitLab() {
      labActive = false;
      pairedLabMode = false;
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
        lastAmbientClip = '';
        if (prefersReducedMotion || !rakaDirector) {
          rakaAmbientActive = false;
          playClipInternal(raka, 'Idle', 0.3, false);
        } else {
          rakaAmbientActive = true;
          applyAmbientPose(rakaDirector.reset(), 0.32);
        }
      }
    },

    getPetStoryReaction() {
      return rakaAmbientActive && !labActive && !prefersReducedMotion
        ? currentPetStoryReaction
        : 'duet';
    },

    update(dt, elapsedSec) {
      if (
        rakaAmbientActive &&
        !labActive &&
        !prefersReducedMotion &&
        rakaDirector
      ) {
        applyAmbientPose(rakaDirector.step(dt), 0.3);
      }

      const lambda = 7.5;
      for (const char of characters.values()) {
        char.mixer.update(dt);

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
        char.holder.rotation.y = dampAngle(
          char.holder.rotation.y,
          char.targetRotY,
          lambda,
          dt
        );

        char.floorPropsGroup.position.set(
          char.holder.position.x,
          char.targetPos.y,
          char.holder.position.z
        );
        char.floorPropsGroup.rotation.y = char.holder.rotation.y;

        if (
          char.fetchBallProp &&
          char.fetchBallProp.visible &&
          char.currentAction &&
          throwBallTrack
        ) {
          const sampled = sampleFetchBallFrame(
            throwBallTrack,
            char.currentAction.time,
            pairedLabMode
          );
          char.fetchBallProp.position.set(...sampled.position);
          char.fetchBallProp.rotation.x = sampled.spinX;
        }

        if (char.activeExpression === 'Talk_Open') {
          const pulse = 0.28 + 0.62 * Math.abs(Math.sin(elapsedSec * 7.5));
          applySyncedExpression(char.model, 'Talk_Open', pulse);
        }
      }
    },

    dispose() {
      for (const char of characters.values()) {
        gsap.killTweensOf(char.stoolProp.scale);
        gsap.killTweensOf(char.futonProp.scale);
        if (char.phoneProp) gsap.killTweensOf(char.phoneProp.scale);
        if (char.coffeeProp) gsap.killTweensOf(char.coffeeProp.scale);
        char.mixer.stopAllAction();
      }
    },
  };
}
