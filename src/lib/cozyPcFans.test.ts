import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import {
  PC_FAN_SPECS,
  resolvePcFanSpec,
  stepSpinningPcFans,
  type SpinningPcFan,
} from './cozyPcFans';

test('PC_FAN_SPECS registers all 3 GPU fans on Z axis and 3 case fans on X axis', () => {
  assert.equal(Object.keys(PC_FAN_SPECS).length, 6);

  for (const gpuName of ['PC_GPUFan_0', 'PC_GPUFan_1', 'PC_GPUFan_2']) {
    const spec = resolvePcFanSpec(gpuName);
    assert.ok(spec);
    assert.equal(spec.axis, 'z');
    assert.ok(spec.speedRadPerSec > 0);
  }

  for (const caseName of [
    'PC_CaseFan_Rear',
    'PC_CaseFan_FrontTop',
    'PC_CaseFan_FrontBot',
  ]) {
    const spec = resolvePcFanSpec(caseName);
    assert.ok(spec);
    assert.equal(spec.axis, 'x');
    assert.ok(spec.speedRadPerSec > 0);
  }

  assert.equal(resolvePcFanSpec('Stage_Furniture'), null);
});

test('stepSpinningPcFans rotates GPU fans around Z and case fans around X while honoring reduced motion', () => {
  const gpuNode = new THREE.Object3D();
  const caseNode = new THREE.Object3D();
  const fans: SpinningPcFan[] = [
    { node: gpuNode, axis: 'z', speedRadPerSec: 8.0 },
    { node: caseNode, axis: 'x', speedRadPerSec: 6.0 },
  ];

  stepSpinningPcFans(fans, 0.5, false);
  assert.ok(Math.abs(gpuNode.rotation.z - 4.0) < 1e-6);
  assert.equal(gpuNode.rotation.x, 0);
  assert.ok(Math.abs(caseNode.rotation.x - 3.0) < 1e-6);
  assert.equal(caseNode.rotation.z, 0);

  // Reduced motion halts rotation cleanly
  stepSpinningPcFans(fans, 0.5, true);
  assert.ok(Math.abs(gpuNode.rotation.z - 4.0) < 1e-6);
  assert.ok(Math.abs(caseNode.rotation.x - 3.0) < 1e-6);
});
