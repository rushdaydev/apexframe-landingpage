import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { disposeObjectTree } from './disposeUtils';

test('disposeObjectTree disposes geometries, materials, and attached textures once even when shared', () => {
  const group = new THREE.Group();
  const sharedGeo = new THREE.BoxGeometry(1, 1, 1);
  const sharedTex = new THREE.DataTexture(new Uint8Array([255, 0, 0, 255]), 1, 1);
  const sharedMat = new THREE.MeshStandardMaterial({ map: sharedTex });

  let geoDisposes = 0;
  let matDisposes = 0;
  let texDisposes = 0;
  sharedGeo.dispose = () => {
    geoDisposes += 1;
  };
  sharedMat.dispose = () => {
    matDisposes += 1;
  };
  sharedTex.dispose = () => {
    texDisposes += 1;
  };

  group.add(new THREE.Mesh(sharedGeo, sharedMat));
  group.add(new THREE.Mesh(sharedGeo, sharedMat));

  const counts = disposeObjectTree(group);
  assert.deepEqual(counts, { geometries: 1, materials: 1, textures: 1 });
  assert.equal(geoDisposes, 1);
  assert.equal(matDisposes, 1);
  assert.equal(texDisposes, 1);
});

test('disposeObjectTree skips materials and textures managed externally', () => {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const tex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  const mat = new THREE.MeshStandardMaterial({ map: tex });
  const mesh = new THREE.Mesh(geo, mat);

  let matDisposed = false;
  let texDisposed = false;
  mat.dispose = () => {
    matDisposed = true;
  };
  tex.dispose = () => {
    texDisposed = true;
  };

  const counts = disposeObjectTree(mesh, new Set([mat]), new Set([tex]));
  assert.deepEqual(counts, { geometries: 1, materials: 0, textures: 0 });
  assert.equal(matDisposed, false);
  assert.equal(texDisposed, false);
});
