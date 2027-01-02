import * as THREE from 'three';
import gsap from 'gsap';
import type { ThemeMood } from '@/types/universe.types';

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

/**
 * Clones MeshStandardMaterials on a rigged character, pet, or prop so they
 * share consistent matte clay roughness/envMapIntensity and respond cleanly
 * to Day/Night mood lighting without mutating shared GLTF source materials.
 */
export function adaptClayMaterials(
  root: THREE.Object3D,
  ownedMaterials: Set<THREE.Material>,
  syncedMats: THREE.MeshStandardMaterial[],
  glossyNamePattern: RegExp = /eye|pupil|glint|water/i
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
      if (!glossyNamePattern.test(mat.name)) {
        mat.roughness = Math.max(mat.roughness, 0.84);
      }
      mat.needsUpdate = true;
      clonedMap.set(src, mat);
      ownedMaterials.add(mat);
      syncedMats.push(mat);
      return mat;
    };

    node.material = Array.isArray(node.material)
      ? node.material.map(adaptOne)
      : adaptOne(node.material);
  });
}

export function createBakedStageMaterial(
  dayMap: THREE.Texture,
  nightMap: THREE.Texture,
  nightMixUniform: { value: number },
  ownedMaterials: Set<THREE.Material>
): THREE.ShaderMaterial {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uDayMap: { value: dayMap },
      uNightMap: { value: nightMap },
      uNightMix: nightMixUniform,
      uHoverBoost: { value: 0 },
    },
    vertexShader: BAKED_STAGE_VERTEX,
    fragmentShader: BAKED_STAGE_FRAGMENT,
    toneMapped: false,
  });
  ownedMaterials.add(mat);
  return mat;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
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

export type MoodLightingController = {
  nightMix: { value: number };
  setEmissiveAccents: (
    stringLightMat: THREE.MeshBasicMaterial | null,
    windowGlowMat: THREE.MeshBasicMaterial | null
  ) => void;
  setMood: (mood: ThemeMood) => void;
  dispose: () => void;
};

type MoodControllerOptions = {
  scene: THREE.Scene;
  characterMaterials: readonly THREE.MeshStandardMaterial[];
  prefersReducedMotion: boolean;
  isSoftwareGl: boolean;
  onSoftwareGlRender: () => void;
};

/**
 * Owns the calibrated 3-point character lighting rig (matched 1:1 to Blender
 * Cycles AgX) and transitions Day <-> Night lighting + baked shader blend cleanly
 * without leaking or colliding GSAP tweens.
 */
export function createMoodLightingController(
  opts: MoodControllerOptions
): MoodLightingController {
  const { scene, characterMaterials, prefersReducedMotion, isSoftwareGl } = opts;

  const nightMix = { value: 0 };
  const hemiLight = new THREE.HemisphereLight('#EFE6F8', '#9684A0', 0.72);
  scene.add(hemiLight);

  // Matches Blender Sun_DawnKey (+7.2, +0.2, +3.7) -> Three.js Y-up (+7.2, +3.7, -0.2)
  const keyLight = new THREE.DirectionalLight('#FFEDD6', 1.55);
  keyLight.position.set(7.2, 3.7, -0.2);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#F4D5F6', 0.32);
  rimLight.position.set(-3.2, 2.6, -2.5);
  scene.add(rimLight);

  let stringLightMat: THREE.MeshBasicMaterial | null = null;
  let windowGlowMat: THREE.MeshBasicMaterial | null = null;

  const killMoodTweens = () => {
    gsap.killTweensOf(nightMix);
    if (scene.background instanceof THREE.Color) {
      gsap.killTweensOf(scene.background);
    }
    gsap.killTweensOf(hemiLight);
    gsap.killTweensOf(hemiLight.color);
    gsap.killTweensOf(hemiLight.groundColor);
    gsap.killTweensOf(keyLight);
    gsap.killTweensOf(keyLight.color);
    gsap.killTweensOf(keyLight.position);
    gsap.killTweensOf(rimLight);
    gsap.killTweensOf(rimLight.color);
    for (const mat of characterMaterials) {
      gsap.killTweensOf(mat);
    }
  };

  return {
    nightMix,

    setEmissiveAccents(nextStringMat, nextWindowMat) {
      stringLightMat = nextStringMat;
      windowGlowMat = nextWindowMat;
    },

    setMood(mood: ThemeMood) {
      killMoodTweens();

      const targetNight = mood === 'night' ? 1 : 0;
      const dur = prefersReducedMotion || isSoftwareGl ? 0 : 0.65;

      gsap.to(nightMix, {
        value: targetNight,
        duration: dur,
        ease: 'power2.inOut',
        onUpdate: () => {
          if (isSoftwareGl) opts.onSoftwareGlRender();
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

    dispose() {
      killMoodTweens();
    },
  };
}
