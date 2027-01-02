import * as THREE from 'three';
import gsap from 'gsap';
import { HOTSPOT_CONFIG } from '@/data/cozyCatalog';
import {
  HOVER_MOTION_PROFILES,
  isClickableHotspot,
  resolveHoverCursor,
  shouldShowHoverTooltip,
} from '@/lib/cozyHoverMotion';
import type { HotspotId, HoverTargetId } from '@/types/universe.types';

export type HoverTooltipState = {
  hotspotId: HotspotId;
  label: string;
  x: number;
  y: number;
};

type RestTransform = {
  pos: THREE.Vector3;
  rot: THREE.Euler;
  scale: THREE.Vector3;
};

type HoverControllerOptions = {
  scene: THREE.Scene;
  camera: THREE.Camera;
  domElement: HTMLCanvasElement;
  ownedGeometries: Set<THREE.BufferGeometry>;
  ownedMaterials: Set<THREE.Material>;
  prefersReducedMotion: boolean;
  isSoftwareGl: boolean;
  onHoverChange?: (hover: HoverTooltipState | null) => void;
  onHoverTargetEnter?: (targetId: HoverTargetId) => void;
  onHotspotClick?: (hotspotId: HotspotId) => void;
  onSoftwareGlRender: () => void;
};

export type HoverController = {
  registerStageNode: (
    hoverId: HoverTargetId,
    node: THREE.Object3D,
    shaderMat: THREE.ShaderMaterial
  ) => void;
  registerCharacter: (hotspotId: HotspotId, holder: THREE.Object3D) => void;
  setLabActive: (active: boolean) => void;
  dispose: () => void;
};

/**
 * Owns Sooah-style GSAP spring hover physics, static anti-jitter invisible
 * bounding-box hitboxes, pointer raycasting, cursor state, and hybrid tooltips.
 */
export function createHoverController(
  opts: HoverControllerOptions
): HoverController {
  const {
    scene,
    camera,
    domElement,
    ownedGeometries,
    ownedMaterials,
    prefersReducedMotion,
    isSoftwareGl,
  } = opts;

  const hoverShaderMaterials = new Map<HoverTargetId, THREE.ShaderMaterial>();
  const hoverVisualTargets = new Map<HoverTargetId, THREE.Object3D>();
  const hoverRestTransforms = new Map<HoverTargetId, RestTransform>();
  const raycastMeshes: THREE.Object3D[] = [];

  const hitboxGroup = new THREE.Group();
  hitboxGroup.name = 'Cozy_HoverHitboxes';
  scene.add(hitboxGroup);

  const hitboxMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    colorWrite: false,
  });
  ownedMaterials.add(hitboxMat);

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2(-10, -10);
  let pointerDownXY: { x: number; y: number } | null = null;
  let hoveredTarget: HoverTargetId | null = null;
  let labActive = false;

  function findHoverTargetId(obj: THREE.Object3D | null): HoverTargetId | null {
    let cur = obj;
    while (cur) {
      if (cur.userData?.hoverId) {
        return cur.userData.hoverId as HoverTargetId;
      }
      cur = cur.parent;
    }
    return null;
  }

  function animateHoverTarget(id: HoverTargetId, isHovered: boolean) {
    const obj = hoverVisualTargets.get(id);
    const rest = hoverRestTransforms.get(id);
    const profile = HOVER_MOTION_PROFILES[id];
    const shaderMat = hoverShaderMaterials.get(id);

    if (shaderMat) {
      gsap.killTweensOf(shaderMat.uniforms.uHoverBoost);
      if (prefersReducedMotion || isSoftwareGl) {
        shaderMat.uniforms.uHoverBoost.value = isHovered
          ? profile.shaderBoost
          : 0;
      } else {
        gsap.to(shaderMat.uniforms.uHoverBoost, {
          value: isHovered ? profile.shaderBoost : 0,
          duration: isHovered ? 0.24 : 0.26,
          ease: 'power2.out',
        });
      }
    }

    if (!obj || !rest || prefersReducedMotion || isSoftwareGl) return;

    const isCharacter =
      id.startsWith('Character_') || id.startsWith('Pet_');
    const duration = isHovered ? profile.inDuration : profile.outDuration;
    const ease = isHovered ? profile.inEase : profile.outEase;

    gsap.killTweensOf(obj.scale);
    const targetScale = isHovered ? profile.scale : 1;
    gsap.to(obj.scale, {
      x: rest.scale.x * targetScale,
      y: rest.scale.y * targetScale,
      z: rest.scale.z * targetScale,
      duration,
      ease,
    });

    if (isCharacter) return;

    gsap.killTweensOf(obj.position);
    gsap.killTweensOf(obj.rotation);
    gsap.to(obj.position, {
      x: rest.pos.x,
      y: rest.pos.y + (isHovered ? profile.liftY : 0),
      z: rest.pos.z,
      duration,
      ease,
    });
    gsap.to(obj.rotation, {
      x: rest.rot.x + (isHovered ? profile.rotX : 0),
      y: rest.rot.y + (isHovered ? profile.rotY : 0),
      z: rest.rot.z + (isHovered ? profile.rotZ : 0),
      duration,
      ease,
    });
  }

  function setHoveredTarget(nextId: HoverTargetId | null) {
    if (nextId === hoveredTarget) return;
    const prevId = hoveredTarget;
    hoveredTarget = nextId;
    if (prevId) {
      animateHoverTarget(prevId, false);
    }
    if (nextId) {
      animateHoverTarget(nextId, true);
      opts.onHoverTargetEnter?.(nextId);
    }
    if (isSoftwareGl) {
      opts.onSoftwareGlRender();
    }
  }

  function performRaycast(clientX: number, clientY: number) {
    const rect = domElement.getBoundingClientRect();
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    if (raycastMeshes.length === 0) return null;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(raycastMeshes, true);
    const hitId = hits.length > 0 ? findHoverTargetId(hits[0].object) : null;
    return { hitId, x: clientX - rect.left, y: clientY - rect.top };
  }

  const onPointerMove = (e: PointerEvent) => {
    const result = performRaycast(e.clientX, e.clientY);
    const nextId = result?.hitId ?? null;
    domElement.dataset.cozyCursor = resolveHoverCursor(nextId);
    setHoveredTarget(nextId);

    if (
      nextId &&
      result &&
      isClickableHotspot(nextId) &&
      shouldShowHoverTooltip(nextId, labActive)
    ) {
      opts.onHoverChange?.({
        hotspotId: nextId,
        label: HOTSPOT_CONFIG[nextId].tooltip,
        x: result.x,
        y: result.y,
      });
    } else {
      opts.onHoverChange?.(null);
    }
  };

  const onPointerLeave = () => {
    setHoveredTarget(null);
    domElement.dataset.cozyCursor = 'grab';
    opts.onHoverChange?.(null);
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
    if (result?.hitId && isClickableHotspot(result.hitId)) {
      opts.onHotspotClick?.(result.hitId);
    }
  };

  domElement.addEventListener('pointermove', onPointerMove);
  domElement.addEventListener('pointerleave', onPointerLeave);
  domElement.addEventListener('pointerdown', onPointerDown);
  domElement.addEventListener('pointerup', onPointerUp);

  return {
    registerStageNode(hoverId, node, shaderMat) {
      const profile = HOVER_MOTION_PROFILES[hoverId];
      node.userData.hoverId = hoverId;
      hoverVisualTargets.set(hoverId, node);
      hoverRestTransforms.set(hoverId, {
        pos: node.position.clone(),
        rot: node.rotation.clone(),
        scale: node.scale.clone(),
      });
      hoverShaderMaterials.set(hoverId, shaderMat);

      node.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.userData.hoverId = hoverId;
          child.material = shaderMat;
        }
      });

      node.updateMatrixWorld(true);
      const restBox = new THREE.Box3().setFromObject(node);
      if (!restBox.isEmpty()) {
        restBox.expandByScalar(profile.hitboxPad);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        restBox.getSize(size);
        restBox.getCenter(center);

        const hitGeo = new THREE.BoxGeometry(
          Math.max(size.x, 0.08),
          Math.max(size.y, 0.08),
          Math.max(size.z, 0.08)
        );
        ownedGeometries.add(hitGeo);
        const hitbox = new THREE.Mesh(hitGeo, hitboxMat);
        hitbox.name = `Hitbox_${hoverId}`;
        hitbox.position.copy(center);
        hitbox.userData.hoverId = hoverId;
        hitboxGroup.add(hitbox);
        raycastMeshes.push(hitbox);
      } else {
        raycastMeshes.push(node);
      }
    },

    registerCharacter(hotspotId, holder) {
      hoverVisualTargets.set(hotspotId, holder);
      hoverRestTransforms.set(hotspotId, {
        pos: holder.position.clone(),
        rot: holder.rotation.clone(),
        scale: holder.scale.clone(),
      });
      raycastMeshes.push(holder);
    },

    setLabActive(active) {
      labActive = active;
    },

    dispose() {
      domElement.removeEventListener('pointermove', onPointerMove);
      domElement.removeEventListener('pointerleave', onPointerLeave);
      domElement.removeEventListener('pointerdown', onPointerDown);
      domElement.removeEventListener('pointerup', onPointerUp);
      for (const obj of hoverVisualTargets.values()) {
        gsap.killTweensOf(obj.scale);
        gsap.killTweensOf(obj.position);
        gsap.killTweensOf(obj.rotation);
      }
      for (const mat of hoverShaderMaterials.values()) {
        gsap.killTweensOf(mat.uniforms.uHoverBoost);
      }
    },
  };
}
