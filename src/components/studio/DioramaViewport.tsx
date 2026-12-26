import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Loader2,
  Moon,
  RotateCcw,
  Sun,
} from 'lucide-react';
import {
  DIORAMA_CAMERA_PRESETS,
  applyLightingMood,
  buildCafeDioramaScene,
  type DioramaCameraPreset,
  type DioramaLightMood,
  type DioramaRigHandles,
} from '@/lib/dioramaScene';

const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();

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

export function DioramaViewport() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [cameraPreset, setCameraPreset] =
    useState<DioramaCameraPreset>('isometric');
  const [lightMood, setLightMood] = useState<DioramaLightMood>('studio');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [loadProgress, setLoadProgress] = useState({ loaded: 0, total: 9 });
  const [loadError, setLoadError] = useState<string | null>(null);

  const controlsApiRef = useRef<{
    moveToPreset: (preset: DioramaCameraPreset) => void;
    setMood: (mood: DioramaLightMood) => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const initialWidth = Math.max(container.clientWidth, 320);
    const initialHeight = Math.max(container.clientHeight, 220);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      34,
      initialWidth / initialHeight,
      0.1,
      60
    );
    const initialPreset = DIORAMA_CAMERA_PRESETS.isometric;
    camera.position.set(...initialPreset.position);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.86;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    renderer.setSize(initialWidth, initialHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = 'block h-full w-full cursor-grab active:cursor-grabbing';
    renderer.domElement.setAttribute(
      'aria-label',
      'Interactive 3D cozy cafe diorama viewport rendered with Under The Layer assets. Drag to orbit and scroll to zoom.'
    );
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initialPreset.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 2.6;
    controls.maxDistance = 11.5;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.update();

    let rig: DioramaRigHandles | null = null;
    let frameId = 0;
    let transitioning = false;
    let lastTimestamp = performance.now();
    let elapsedSec = 0;
    let disposed = false;

    const onControlStart = () => {
      transitioning = false;
    };
    controls.addEventListener('start', onControlStart);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(Math.round(entry.contentRect.width), 280);
      const h = Math.max(Math.round(entry.contentRect.height), 200);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (rig && isSoftwareGl) {
        renderer.render(scene, camera);
      }
    });
    resizeObserver.observe(container);

    function animate(now: number) {
      if (disposed || !rig) return;
      const dt = Math.min((now - lastTimestamp) / 1000, 0.05);
      lastTimestamp = now;
      elapsedSec += dt;

      if (transitioning) {
        if (isSoftwareGl) {
          camera.position.copy(_targetCamPos);
          controls.target.copy(_targetLookAt);
          transitioning = false;
        } else {
          const lambda = 7.5;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, lambda, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, lambda, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, lambda, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLookAt.x, lambda, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLookAt.y, lambda, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLookAt.z, lambda, dt);

          if (
            camera.position.distanceToSquared(_targetCamPos) < 0.0005 &&
            controls.target.distanceToSquared(_targetLookAt) < 0.0005
          ) {
            camera.position.copy(_targetCamPos);
            controls.target.copy(_targetLookAt);
            transitioning = false;
          }
        }
      }

      rig.update(dt, elapsedSec);
      controls.update();
      renderer.render(scene, camera);

      if (!isSoftwareGl) {
        frameId = requestAnimationFrame(animate);
      }
    }

    buildCafeDioramaScene(scene, renderer, isSoftwareGl, (loaded, total) => {
      if (!disposed) {
        setLoadProgress({ loaded, total });
      }
    })
      .then((handles) => {
        if (disposed) {
          handles.dispose();
          return;
        }
        rig = handles;
        applyLightingMood(scene, rig, 'studio');
        if (!isSoftwareGl) {
          renderer.compile(scene, camera);
        }

        controlsApiRef.current = {
          moveToPreset: (preset) => {
            const cfg = DIORAMA_CAMERA_PRESETS[preset];
            _targetCamPos.set(...cfg.position);
            _targetLookAt.set(...cfg.target);
            transitioning = true;
            lastTimestamp = performance.now();
            if (isSoftwareGl && rig) {
              camera.position.copy(_targetCamPos);
              controls.target.copy(_targetLookAt);
              controls.update();
              renderer.render(scene, camera);
            }
          },
          setMood: (mood) => {
            if (!rig) return;
            applyLightingMood(scene, rig, mood);
            if (isSoftwareGl) {
              renderer.render(scene, camera);
            }
          },
        };

        lastTimestamp = performance.now();
        rig.update(0, 0);
        controls.update();
        renderer.render(scene, camera);
        setSceneReady(true);

        if (!isSoftwareGl) {
          frameId = requestAnimationFrame(animate);
        }
      })
      .catch((cause) => {
        if (disposed) return;
        setLoadError(cause instanceof Error ? cause.message : 'Failed to load 3D diorama assets');
      });

    return () => {
      disposed = true;
      controlsApiRef.current = null;
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      rig?.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  function handlePresetSelect(preset: DioramaCameraPreset) {
    setCameraPreset(preset);
    controlsApiRef.current?.moveToPreset(preset);
  }

  function handleMoodSelect(mood: DioramaLightMood) {
    setLightMood(mood);
    controlsApiRef.current?.setMood(mood);
  }

  return (
    <div
      data-diorama-state={loadError ? 'error' : sceneReady ? 'ready' : 'loading'}
      data-camera-preset={cameraPreset}
      data-light-mood={lightMood}
      className="relative aspect-video w-full overflow-hidden bg-[#EDE2D3]"
    >
      <div ref={mountRef} className="h-full w-full" />

      {!sceneReady && !loadError ? (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-[#EDE2D3]/95 text-[#3F3124]">
          <Loader2 className="size-6 animate-spin text-[#D97706]" aria-hidden="true" />
          <span className="text-xs font-semibold tracking-wide">
            Loading Cozy Cafe Diorama ({loadProgress.loaded}/{loadProgress.total})
          </span>
        </div>
      ) : null}

      {loadError ? (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-1.5 bg-[#111114] px-6 text-center text-sm text-rose-300">
          <span className="font-semibold">Unable to load 3D diorama assets</span>
          <span className="text-xs text-muted-foreground">{loadError}</span>
        </div>
      ) : null}

      <div className="pointer-events-none absolute left-3 top-3 z-10 sm:left-4 sm:top-4">
        <div className="inline-flex items-center gap-2 rounded-lg border border-black/10 bg-[#18181B]/90 px-3 py-1.5 text-xs font-medium text-[#FAFAFA] backdrop-blur-sm">
          <Camera className="size-3.5 text-primary" aria-hidden="true" />
          <span>Interactive Three.js Set</span>
          <span className="hidden text-zinc-400 sm:inline">
            / Drag to orbit
          </span>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex flex-col items-center px-3 sm:bottom-4">
        <button
          type="button"
          onClick={() => setDockCollapsed((prev) => !prev)}
          aria-expanded={!dockCollapsed}
          aria-label={dockCollapsed ? 'Show 3D controls' : 'Hide 3D controls'}
          className="pointer-events-auto mb-1.5 inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-black/10 bg-[#18181B]/90 px-3 py-1 text-xs font-semibold text-zinc-300 backdrop-blur-sm transition-colors duration-200 hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="size-3.5 text-primary" aria-hidden="true" />
              <span>Show Controls</span>
            </>
          ) : (
            <>
              <ChevronDown
                className="size-3.5 text-primary"
                aria-hidden="true"
              />
              <span>Hide Controls</span>
            </>
          )}
        </button>

        {!dockCollapsed ? (
          <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-2 rounded-xl border border-black/10 bg-[#18181B]/92 px-2.5 py-2 shadow-lg backdrop-blur-sm sm:gap-3 sm:px-3.5">
            <div
              role="group"
              aria-label="Camera angle presets"
              className="flex items-center gap-1"
            >
              {Object.values(DIORAMA_CAMERA_PRESETS).map((preset) => {
                const active = cameraPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handlePresetSelect(preset.id)}
                    className={`min-h-9 cursor-pointer whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      active
                        ? 'bg-primary text-primary-foreground'
                        : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <span
              aria-hidden="true"
              className="hidden h-5 w-px bg-white/15 sm:inline-block"
            />

            <div
              role="group"
              aria-label="Lighting mood"
              className="flex items-center gap-1"
            >
              <button
                type="button"
                aria-pressed={lightMood === 'studio'}
                onClick={() => handleMoodSelect('studio')}
                className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  lightMood === 'studio'
                    ? 'bg-white/15 text-primary'
                    : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Moon className="size-3.5" aria-hidden="true" />
                <span>Pastel Studio</span>
              </button>
              <button
                type="button"
                aria-pressed={lightMood === 'sunlit'}
                onClick={() => handleMoodSelect('sunlit')}
                className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  lightMood === 'sunlit'
                    ? 'bg-white/15 text-primary'
                    : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Sun className="size-3.5" aria-hidden="true" />
                <span>Golden Hour</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => handlePresetSelect('isometric')}
              aria-label="Reset camera view"
              className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors duration-200 hover:border-white/30 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
