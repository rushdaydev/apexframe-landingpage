import * as THREE from 'three';

export type DioramaCameraPreset = 'isometric' | 'counter' | 'overhead';
export type DioramaLightMood = 'studio' | 'sunlit';

export interface CameraPresetConfig {
  id: DioramaCameraPreset;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export const DIORAMA_CAMERA_PRESETS: Record<
  DioramaCameraPreset,
  CameraPresetConfig
> = {
  isometric: {
    id: 'isometric',
    label: 'Isometric',
    position: [6.4, 5.1, 6.6],
    target: [0.1, 1.15, 0.1],
  },
  counter: {
    id: 'counter',
    label: 'Counter Close-Up',
    position: [2.75, 2.55, 3.65],
    target: [0.25, 1.35, -0.55],
  },
  overhead: {
    id: 'overhead',
    label: 'Overhead',
    position: [2.2, 8.6, 3.1],
    target: [0.0, 0.8, 0.0],
  },
};

export interface DioramaRigHandles {
  root: THREE.Group;
  steamGroup: THREE.Group;
  keyLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  rimLight: THREE.DirectionalLight;
  pendantLight: THREE.PointLight;
  bulbMaterials: THREE.MeshStandardMaterial[];
  windowGlassMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function createWoodTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 512;
  colorCanvas.height = 512;
  const ctx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bCtx = bumpCanvas.getContext('2d');

  if (ctx && bCtx) {
    ctx.fillStyle = '#8b5e3c';
    ctx.fillRect(0, 0, 512, 512);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 512, 512);

    const plankRows = 8;
    const rowHeight = 512 / plankRows;
    const tones = ['#966742', '#825534', '#9e6f49', '#7b4f30', '#8d5f3c'];

    for (let r = 0; r < plankRows; r++) {
      const y = r * rowHeight;
      const offset = (r % 2) * 128;
      for (let c = -1; c < 3; c++) {
        const x = c * 256 + offset;
        ctx.fillStyle = tones[(r * 3 + c + 5) % tones.length];
        ctx.fillRect(x + 2, y + 2, 252, rowHeight - 4);

        ctx.strokeStyle = 'rgba(42, 24, 14, 0.22)';
        ctx.lineWidth = 1.5;
        for (let g = 0; g < 6; g++) {
          const gy = y + 8 + g * 9;
          ctx.beginPath();
          ctx.moveTo(x + 4, gy);
          ctx.bezierCurveTo(
            x + 80,
            gy + ((g % 2) * 3 - 1.5),
            x + 170,
            gy - ((g % 2) * 3 - 1.5),
            x + 250,
            gy
          );
          ctx.stroke();
        }

        bCtx.fillStyle = '#a6a6a6';
        bCtx.fillRect(x + 2, y + 2, 252, rowHeight - 4);
        bCtx.strokeStyle = '#303030';
        bCtx.lineWidth = 3;
        bCtx.strokeRect(x + 1, y + 1, 254, rowHeight - 2);
      }
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

function createMenuBoardTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#181a1c';
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 5;
    ctx.strokeRect(14, 14, 484, 228);

    ctx.fillStyle = '#f59e0b';
    ctx.font = '700 32px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOUSE ROAST MENU', 256, 64);

    ctx.strokeStyle = 'rgba(250, 250, 250, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(46, 84);
    ctx.lineTo(466, 84);
    ctx.stroke();

    const rows = [
      { label: 'SMALL  8oz', price: '$3.00', highlight: false },
      { label: 'MEDIUM 12oz', price: '$5.00', highlight: false },
      { label: 'LARGE  16oz', price: '$5.50', highlight: true },
    ];

    rows.forEach((row, index) => {
      const y = 128 + index * 42;
      ctx.font = row.highlight ? '700 28px sans-serif' : '600 26px sans-serif';
      ctx.fillStyle = row.highlight ? '#fbbf24' : '#e4e4e7';
      ctx.textAlign = 'left';
      ctx.fillText(row.label, 58, y);
      ctx.textAlign = 'right';
      ctx.fillText(row.price, 454, y);
    });
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 22, 128, 128, 124);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.25)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createCoffeeCup(
  scale: number,
  sleeveColor: number,
  cupMat: THREE.Material,
  lidMat: THREE.Material
): THREE.Group {
  const cupGroup = new THREE.Group();
  const profile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.095, 0.0),
    new THREE.Vector2(0.135, 0.34),
    new THREE.Vector2(0.145, 0.36),
    new THREE.Vector2(0.125, 0.36),
    new THREE.Vector2(0.088, 0.02),
  ];
  const bodyGeo = new THREE.LatheGeometry(profile, 22);
  const body = new THREE.Mesh(bodyGeo, cupMat);
  body.castShadow = true;
  body.receiveShadow = true;
  cupGroup.add(body);

  const sleeveGeo = new THREE.CylinderGeometry(0.126, 0.11, 0.13, 22, 1, true);
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: sleeveColor,
    roughness: 0.82,
    metalness: 0.04,
  });
  const sleeve = new THREE.Mesh(sleeveGeo, sleeveMat);
  sleeve.position.y = 0.18;
  sleeve.castShadow = true;
  cupGroup.add(sleeve);

  const lidRimGeo = new THREE.CylinderGeometry(0.148, 0.142, 0.035, 22);
  const lidRim = new THREE.Mesh(lidRimGeo, lidMat);
  lidRim.position.y = 0.375;
  lidRim.castShadow = true;
  cupGroup.add(lidRim);

  const lidTopGeo = new THREE.CylinderGeometry(0.126, 0.142, 0.025, 22);
  const lidTop = new THREE.Mesh(lidTopGeo, lidMat);
  lidTop.position.y = 0.402;
  cupGroup.add(lidTop);

  cupGroup.scale.setScalar(scale);
  return cupGroup;
}

function createPendantLamp(
  shadeMat: THREE.Material,
  cordMat: THREE.Material,
  bulbMat: THREE.MeshStandardMaterial
): THREE.Group {
  const lamp = new THREE.Group();

  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 1.05, 10),
    cordMat
  );
  cord.position.y = 0.525;
  lamp.add(cord);

  const socket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.065, 0.1, 14),
    cordMat
  );
  socket.position.y = 0.02;
  lamp.add(socket);

  const shadeProfile = [
    new THREE.Vector2(0.05, 0.02),
    new THREE.Vector2(0.18, -0.04),
    new THREE.Vector2(0.28, -0.18),
    new THREE.Vector2(0.26, -0.19),
    new THREE.Vector2(0.16, -0.06),
    new THREE.Vector2(0.04, -0.01),
  ];
  const shade = new THREE.Mesh(
    new THREE.LatheGeometry(shadeProfile, 24),
    shadeMat
  );
  shade.castShadow = true;
  lamp.add(shade);

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), bulbMat);
  bulb.position.y = -0.11;
  lamp.add(bulb);

  return lamp;
}

function createBaristaFigure(): THREE.Group {
  const figure = new THREE.Group();

  const shirtMat = new THREE.MeshStandardMaterial({
    color: 0xe7dfd2,
    roughness: 0.78,
    metalness: 0.04,
  });
  const apronMat = new THREE.MeshStandardMaterial({
    color: 0x214e3a,
    roughness: 0.85,
    metalness: 0.05,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf1c29b,
    roughness: 0.62,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x2b1d17,
    roughness: 0.74,
    metalness: 0.06,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x111114,
    roughness: 0.2,
    metalness: 0.1,
  });

  // Legs / base pants
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x262933,
    roughness: 0.82,
    metalness: 0.05,
  });
  for (const x of [-0.11, 0.11]) {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.068, 0.68, 14),
      pantsMat
    );
    leg.position.set(x, 0.34, 0);
    leg.castShadow = true;
    figure.add(leg);
  }

  // Torso
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.25, 0.62, 18),
    shirtMat
  );
  torso.position.y = 0.96;
  torso.castShadow = true;
  figure.add(torso);

  // Apron front bib + waist skirt
  const apronFront = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.54, 0.12),
    apronMat
  );
  apronFront.position.set(0, 0.92, 0.17);
  apronFront.castShadow = true;
  figure.add(apronFront);

  // Arms
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.065, 0.3, 8, 12),
      shirtMat
    );
    arm.position.set(side * 0.28, 0.98, 0.08);
    arm.rotation.set(-0.45, 0, side * 0.2);
    arm.castShadow = true;
    figure.add(arm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), skinMat);
    hand.position.set(side * 0.25, 0.85, 0.25);
    figure.add(hand);
  }

  // Neck & Head
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.08, 0.12, 12),
    skinMat
  );
  neck.position.y = 1.3;
  figure.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 22, 18), skinMat);
  head.position.y = 1.5;
  head.castShadow = true;
  figure.add(head);

  // Sculpted hair cap + fringe
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.232, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hairCap.position.set(0, 1.53, -0.02);
  hairCap.rotation.x = -0.22;
  figure.add(hairCap);

  const hairBun = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), hairMat);
  hairBun.position.set(0, 1.58, -0.22);
  figure.add(hairBun);

  // Expressive eyes
  for (const x of [-0.075, 0.075]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 10), eyeMat);
    eye.position.set(x, 1.51, 0.2);
    figure.add(eye);
  }

  return figure;
}

function createBistroChair(woodMat: THREE.Material, seatMat: THREE.Material): THREE.Group {
  const chair = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.055, 20), seatMat);
  seat.position.y = 0.52;
  seat.castShadow = true;
  seat.receiveShadow = true;
  chair.add(seat);

  const legOffsets = [
    [-0.17, -0.17],
    [0.17, -0.17],
    [-0.17, 0.17],
    [0.17, 0.17],
  ];
  for (const [lx, lz] of legOffsets) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.018, 0.52, 10), woodMat);
    leg.position.set(lx, 0.26, lz);
    leg.castShadow = true;
    chair.add(leg);
  }

  for (const bx of [-0.15, 0.15]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.44, 10), woodMat);
    post.position.set(bx, 0.74, -0.2);
    post.castShadow = true;
    chair.add(post);
  }

  const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.16, 0.04), woodMat);
  backrest.position.set(0, 0.9, -0.21);
  backrest.castShadow = true;
  chair.add(backrest);

  return chair;
}

function createPottedPlant(): THREE.Group {
  const plant = new THREE.Group();

  const potMat = new THREE.MeshStandardMaterial({
    color: 0xc26543,
    roughness: 0.78,
    metalness: 0.04,
  });
  const soilMat = new THREE.MeshStandardMaterial({
    color: 0x3b281c,
    roughness: 0.94,
    metalness: 0.0,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x3d8254,
    roughness: 0.52,
    metalness: 0.05,
  });

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.38, 18), potMat);
  pot.position.y = 0.19;
  pot.castShadow = true;
  pot.receiveShadow = true;
  plant.add(pot);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 10, 22), potMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.37;
  plant.add(rim);

  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.04, 16), soilMat);
  soil.position.y = 0.35;
  plant.add(soil);

  const leafCount = 7;
  for (let i = 0; i < leafCount; i++) {
    const angle = (i / leafCount) * Math.PI * 2;
    const stemGroup = new THREE.Group();
    stemGroup.position.set(0, 0.36, 0);
    stemGroup.rotation.y = angle;

    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.02, 0.38 + (i % 3) * 0.08, 8),
      leafMat
    );
    stem.position.set(0.08, 0.2, 0);
    stem.rotation.z = -0.35;
    stemGroup.add(stem);

    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), leafMat);
    leaf.scale.set(1.25, 0.24, 0.85);
    leaf.position.set(0.22, 0.4 + (i % 3) * 0.07, 0);
    leaf.rotation.z = -0.45;
    leaf.castShadow = true;
    stemGroup.add(leaf);

    plant.add(stemGroup);
  }

  return plant;
}

export function buildCafeDioramaScene(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean
): DioramaRigHandles {
  const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  const root = new THREE.Group();
  scene.add(root);

  const texturesToDispose: THREE.Texture[] = [];

  // 1. Procedural textures
  const woodTex = createWoodTextures(maxAnisotropy);
  const menuTex = createMenuBoardTexture(maxAnisotropy);
  const shadowTex = createContactShadowTexture();
  texturesToDispose.push(woodTex.map, woodTex.bumpMap, menuTex, shadowTex);

  // 2. Shared PBR materials with deliberate roughness/metalness contrast
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x16161a,
    roughness: 0.72,
    metalness: 0.18,
  });
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: woodTex.map,
    bumpMap: woodTex.bumpMap,
    bumpScale: 0.025,
    roughness: 0.56,
    metalness: 0.05,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xebe0cf,
    roughness: 0.86,
    metalness: 0.02,
  });
  const wallOuterMat = new THREE.MeshStandardMaterial({
    color: 0x222228,
    roughness: 0.76,
    metalness: 0.12,
  });
  const walnutMat = new THREE.MeshStandardMaterial({
    color: 0x5b3924,
    roughness: 0.64,
    metalness: 0.06,
  });
  const marbleMat = new THREE.MeshStandardMaterial({
    color: 0xf4efe8,
    roughness: 0.22,
    metalness: 0.04,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd9dee6,
    roughness: 0.18,
    metalness: 0.88,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1e2026,
    roughness: 0.42,
    metalness: 0.65,
  });
  const accentAmberMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.34,
    metalness: 0.15,
  });
  const cupMat = new THREE.MeshStandardMaterial({
    color: 0xf7f5f0,
    roughness: 0.45,
    metalness: 0.02,
  });
  const lidMat = new THREE.MeshStandardMaterial({
    color: 0xfafaf9,
    roughness: 0.32,
    metalness: 0.04,
  });
  const glassDomeMat = new THREE.MeshPhysicalMaterial({
    color: 0xe8f4ff,
    roughness: 0.08,
    metalness: 0.0,
    clearcoat: 1.0,
    transparent: true,
    opacity: isSoftwareGl ? 0.34 : 0.28,
    depthWrite: false,
  });
  const windowGlassMat = new THREE.MeshStandardMaterial({
    color: 0xffd599,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.38,
    roughness: 0.15,
    metalness: 0.1,
  });

  // Ground contact shadow disc beneath plinth
  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(4.45, 40),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = -0.34;
  root.add(contactShadow);

  // 3. Diorama plinth & oak floor deck
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.34, 5.2), plinthMat);
  plinth.position.y = -0.17;
  plinth.receiveShadow = true;
  root.add(plinth);

  const floorSlab = new THREE.Mesh(new THREE.BoxGeometry(5.52, 0.08, 4.92), floorMat);
  floorSlab.position.y = 0.04;
  floorSlab.receiveShadow = true;
  root.add(floorSlab);

  const floorY = 0.08;

  // 4. Cutaway L-shaped Cafe Walls (back wall & left wall)
  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(5.52, 3.05, 0.22),
    [wallOuterMat, wallOuterMat, wallOuterMat, wallOuterMat, wallMat, wallOuterMat]
  );
  backWall.position.set(0, floorY + 1.525, -2.35);
  backWall.receiveShadow = true;
  backWall.castShadow = true;
  root.add(backWall);

  const leftWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 3.05, 4.92),
    [wallMat, wallOuterMat, wallOuterMat, wallOuterMat, wallOuterMat, wallOuterMat]
  );
  leftWall.position.set(-2.65, floorY + 1.525, 0);
  leftWall.receiveShadow = true;
  leftWall.castShadow = true;
  root.add(leftWall);

  // Wainscoting walnut trim along both walls
  const backTrim = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.72, 0.06), walnutMat);
  backTrim.position.set(0.11, floorY + 0.36, -2.21);
  backTrim.receiveShadow = true;
  root.add(backTrim);

  const leftTrim = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 4.7), walnutMat);
  leftTrim.position.set(-2.51, floorY + 0.36, 0.11);
  leftTrim.receiveShadow = true;
  root.add(leftTrim);

  // Framed Menu Chalkboard on Back Wall
  const menuGroup = new THREE.Group();
  menuGroup.position.set(0.35, floorY + 2.08, -2.21);
  const menuFrame = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.08, 0.07), walnutMat);
  menuFrame.castShadow = true;
  menuGroup.add(menuFrame);
  const menuFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.98, 0.94),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: menuTex,
      roughness: 0.7,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  menuFace.position.z = 0.04;
  menuGroup.add(menuFace);
  root.add(menuGroup);

  // Framed Sunlit Cafe Window on Left Wall
  const windowGroup = new THREE.Group();
  windowGroup.position.set(-2.51, floorY + 1.85, 0.45);
  windowGroup.rotation.y = Math.PI / 2;

  const winFrameOuter = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.35, 0.09), walnutMat);
  windowGroup.add(winFrameOuter);

  const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.15), windowGlassMat);
  winGlass.position.z = 0.05;
  windowGroup.add(winGlass);

  const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.18, 0.06), walnutMat);
  mullionV.position.z = 0.06;
  windowGroup.add(mullionV);
  const mullionH = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.06, 0.06), walnutMat);
  mullionH.position.z = 0.06;
  windowGroup.add(mullionH);
  root.add(windowGroup);

  // 5. Walnut Espresso Counter & Marble Slab
  const counterGroup = new THREE.Group();
  counterGroup.position.set(0.35, floorY, -0.58);

  const kickplate = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.14, 0.86), darkMetalMat);
  kickplate.position.y = 0.07;
  counterGroup.add(kickplate);

  const counterBody = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.86, 0.94), walnutMat);
  counterBody.position.y = 0.56;
  counterBody.castShadow = true;
  counterBody.receiveShadow = true;
  counterGroup.add(counterBody);

  // Vertical slatted accent bars on front of counter
  for (let i = -7; i <= 7; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.04), accentAmberMat);
    slat.position.set(i * 0.21, 0.56, 0.48);
    counterGroup.add(slat);
  }

  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(3.64, 0.09, 1.08), marbleMat);
  counterTop.position.y = 1.035;
  counterTop.castShadow = true;
  counterTop.receiveShadow = true;
  counterGroup.add(counterTop);
  root.add(counterGroup);

  const counterSurfaceY = floorY + 1.08;

  // 6. Brushed Chrome Espresso Machine (Composite 8-part model)
  const espressoGroup = new THREE.Group();
  espressoGroup.position.set(-0.78, counterSurfaceY, -0.64);

  const espBase = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 0.56), darkMetalMat);
  espBase.position.y = 0.05;
  espBase.castShadow = true;
  espressoGroup.add(espBase);

  const espChassis = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.54, 0.42), chromeMat);
  espChassis.position.set(0, 0.36, -0.05);
  espChassis.castShadow = true;
  espressoGroup.add(espChassis);

  const espCanopy = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.54), accentAmberMat);
  espCanopy.position.set(0, 0.62, 0.01);
  espCanopy.castShadow = true;
  espressoGroup.add(espCanopy);

  // Dual group heads & portafilters
  for (const gx of [-0.22, 0.22]) {
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.11, 16), chromeMat);
    head.position.set(gx, 0.47, 0.22);
    espressoGroup.add(head);

    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.028, 0.24, 10),
      walnutMat
    );
    handle.rotation.x = Math.PI / 2;
    handle.position.set(gx, 0.42, 0.37);
    espressoGroup.add(handle);
  }

  // Drip tray grate
  const dripGrate = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.025, 0.2), chromeMat);
  dripGrate.position.set(0, 0.11, 0.17);
  espressoGroup.add(dripGrate);

  // Top stacked ceramic cups on warmer shelf
  for (const cx of [-0.26, 0.0, 0.26]) {
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.11, 14), cupMat);
    mug.position.set(cx, 0.74, -0.04);
    mug.castShadow = true;
    espressoGroup.add(mug);
  }
  root.add(espressoGroup);

  // 7. Hero Decoy Pricing Coffee Cups (Small $3, Medium $5, Large $5.50)
  const cupsAnchor = new THREE.Group();
  cupsAnchor.position.set(0.32, counterSurfaceY, -0.42);

  const smallCup = createCoffeeCup(0.82, 0x9ca3af, cupMat, lidMat);
  smallCup.position.set(-0.4, 0, 0.04);
  cupsAnchor.add(smallCup);

  const mediumCup = createCoffeeCup(1.02, 0xb45309, cupMat, lidMat);
  mediumCup.position.set(0.0, 0, -0.02);
  cupsAnchor.add(mediumCup);

  const largeCup = createCoffeeCup(1.24, 0xf59e0b, cupMat, lidMat);
  largeCup.position.set(0.44, 0, 0.04);
  cupsAnchor.add(largeCup);
  root.add(cupsAnchor);

  // Subtle stylized steam wisps above the Large decoy cup
  const steamGroup = new THREE.Group();
  steamGroup.position.set(0.76, counterSurfaceY + 0.58, -0.38);
  const steamMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  for (let i = 0; i < 3; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.055 - i * 0.01, 12, 10), steamMat);
    puff.position.set(Math.sin(i * 1.4) * 0.04, i * 0.14, Math.cos(i * 1.4) * 0.03);
    steamGroup.add(puff);
  }
  root.add(steamGroup);

  // 8. Glass Pastry Display Dome with stylized croissants
  const pastryGroup = new THREE.Group();
  pastryGroup.position.set(1.48, counterSurfaceY, -0.52);

  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.05, 24), walnutMat);
  tray.position.y = 0.025;
  tray.receiveShadow = true;
  pastryGroup.add(tray);

  const pastryMat = new THREE.MeshStandardMaterial({
    color: 0xd98a3c,
    roughness: 0.62,
    metalness: 0.02,
  });
  for (const [px, pz, rot] of [
    [-0.14, -0.06, 0.4],
    [0.14, -0.04, -0.6],
    [0.0, 0.15, 1.1],
  ]) {
    const croissant = new THREE.Mesh(
      new THREE.TorusGeometry(0.085, 0.042, 10, 18, Math.PI * 1.25),
      pastryMat
    );
    croissant.position.set(px, 0.09, pz);
    croissant.rotation.set(Math.PI / 2, 0, rot);
    croissant.castShadow = true;
    pastryGroup.add(croissant);
  }

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.4, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    glassDomeMat
  );
  dome.position.y = 0.05;
  dome.renderOrder = 5;
  pastryGroup.add(dome);

  const domeKnob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), chromeMat);
  domeKnob.position.y = 0.47;
  pastryGroup.add(domeKnob);
  root.add(pastryGroup);

  // 9. Stylized Barista Character behind the counter
  const barista = createBaristaFigure();
  barista.position.set(0.35, floorY, -1.48);
  root.add(barista);

  // 10. Three Hanging Warm Amber Pendant Lamps
  const rail = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 0.08), darkMetalMat);
  rail.position.set(0.35, floorY + 3.02, -0.58);
  root.add(rail);

  const bulbMaterials: THREE.MeshStandardMaterial[] = [];
  for (const lx of [-0.75, 0.35, 1.45]) {
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xffe4b5,
      emissive: 0xf59e0b,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    });
    bulbMaterials.push(bulbMat);
    const lamp = createPendantLamp(darkMetalMat, darkMetalMat, bulbMat);
    lamp.position.set(lx, floorY + 2.02, -0.58);
    root.add(lamp);
  }

  // 11. Front Cafe Bistro Seating & Potted Plant
  const tableGroup = new THREE.Group();
  tableGroup.position.set(-0.75, floorY, 1.25);

  const tableBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.06, 20), darkMetalMat);
  tableBase.position.y = 0.03;
  tableGroup.add(tableBase);
  const tablePost = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.78, 14), darkMetalMat);
  tablePost.position.y = 0.43;
  tablePost.castShadow = true;
  tableGroup.add(tablePost);
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.06, 28), marbleMat);
  tableTop.position.y = 0.84;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  tableGroup.add(tableTop);

  const tableLatte = createCoffeeCup(0.68, 0xf59e0b, cupMat, lidMat);
  tableLatte.position.set(0.14, 0.87, -0.06);
  tableGroup.add(tableLatte);
  root.add(tableGroup);

  const chairLeft = createBistroChair(walnutMat, accentAmberMat);
  chairLeft.position.set(-1.55, floorY, 1.32);
  chairLeft.rotation.y = Math.PI / 2 - 0.18;
  root.add(chairLeft);

  const chairRight = createBistroChair(walnutMat, accentAmberMat);
  chairRight.position.set(0.06, floorY, 1.35);
  chairRight.rotation.y = -Math.PI / 2 + 0.2;
  root.add(chairRight);

  const plant = createPottedPlant();
  plant.position.set(1.95, floorY, 1.55);
  root.add(plant);

  // 12. Warm/Cool 3-Point Studio Lighting Rig
  const hemiLight = new THREE.HemisphereLight(0xbcd4ff, 0x2a1d15, 0.72);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff1d6, 1.95);
  keyLight.position.set(6.5, 9.5, 5.5);
  keyLight.castShadow = !isSoftwareGl;
  if (!isSoftwareGl) {
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 26;
    const d = 6.2;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x88b4ff, 0.55);
  rimLight.position.set(-6.0, 5.0, -5.5);
  scene.add(rimLight);

  const pendantLight = new THREE.PointLight(0xf59e0b, 3.6, 8.5, 2);
  pendantLight.position.set(0.35, floorY + 1.82, -0.52);
  scene.add(pendantLight);

  function dispose() {
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
    texturesToDispose.forEach((tex) => tex.dispose());
    scene.remove(root);
    scene.remove(hemiLight);
    scene.remove(keyLight);
    scene.remove(rimLight);
    scene.remove(pendantLight);
  }

  return {
    root,
    steamGroup,
    keyLight,
    hemiLight,
    rimLight,
    pendantLight,
    bulbMaterials,
    windowGlassMat,
    dispose,
  };
}

export function applyLightingMood(
  scene: THREE.Scene,
  handles: DioramaRigHandles,
  mood: DioramaLightMood
): void {
  if (mood === 'sunlit') {
    scene.background = new THREE.Color(0x141820);
    scene.fog = new THREE.Fog(0x141820, 14, 30);
    handles.keyLight.color.setHex(0xfff6e5);
    handles.keyLight.intensity = 2.45;
    handles.keyLight.position.set(-5.5, 9.2, 6.2);
    handles.hemiLight.color.setHex(0xcbe5ff);
    handles.hemiLight.groundColor.setHex(0x3a2c20);
    handles.hemiLight.intensity = 0.95;
    handles.pendantLight.intensity = 1.6;
    handles.bulbMaterials.forEach((m) => {
      m.emissiveIntensity = 1.1;
    });
    handles.windowGlassMat.emissiveIntensity = 0.85;
  } else {
    scene.background = new THREE.Color(0x0a0a0d);
    scene.fog = new THREE.Fog(0x0a0a0d, 13, 28);
    handles.keyLight.color.setHex(0xffe7c2);
    handles.keyLight.intensity = 1.85;
    handles.keyLight.position.set(6.5, 9.5, 5.5);
    handles.hemiLight.color.setHex(0x9ec0f5);
    handles.hemiLight.groundColor.setHex(0x281c14);
    handles.hemiLight.intensity = 0.68;
    handles.pendantLight.intensity = 4.0;
    handles.bulbMaterials.forEach((m) => {
      m.emissiveIntensity = 2.4;
    });
    handles.windowGlassMat.emissiveIntensity = 0.35;
  }
}
