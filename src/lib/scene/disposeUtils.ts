import * as THREE from 'three';

const TEXTURE_SLOTS = [
  'map',
  'alphaMap',
  'aoMap',
  'bumpMap',
  'emissiveMap',
  'lightMap',
  'metalnessMap',
  'normalMap',
  'roughnessMap',
] as const;

/**
 * Recursively disposes geometries, materials, and attached textures inside any
 * Three.js subtree (such as loaded GLTF scenes) without double-disposing shared
 * resources.
 */
export function disposeObjectTree(
  root: THREE.Object3D,
  skipMaterials?: ReadonlySet<THREE.Material>,
  skipTextures?: ReadonlySet<THREE.Texture>
): { geometries: number; materials: number; textures: number } {
  const seenGeometries = new Set<THREE.BufferGeometry>();
  const seenMaterials = new Set<THREE.Material>();
  const seenTextures = new Set<THREE.Texture>();

  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;

    if (node.geometry && !seenGeometries.has(node.geometry)) {
      seenGeometries.add(node.geometry);
      node.geometry.dispose();
    }

    const mats = Array.isArray(node.material) ? node.material : [node.material];
    for (const mat of mats) {
      if (!mat || seenMaterials.has(mat) || skipMaterials?.has(mat)) continue;
      seenMaterials.add(mat);

      const matRecord = mat as unknown as Record<string, unknown>;
      for (const slot of TEXTURE_SLOTS) {
        const tex = matRecord[slot];
        if (
          tex instanceof THREE.Texture &&
          !seenTextures.has(tex) &&
          !skipTextures?.has(tex)
        ) {
          seenTextures.add(tex);
          tex.dispose();
        }
      }
      mat.dispose();
    }
  });

  return {
    geometries: seenGeometries.size,
    materials: seenMaterials.size,
    textures: seenTextures.size,
  };
}
