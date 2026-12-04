import * as THREE from 'three';
import { createContactShadowTexture } from './textures';

export interface CardModelParts {
  root: THREE.Group;
  frontPlate: THREE.Mesh;
  frontGraphic: THREE.Mesh;
  chassisFrame: THREE.Mesh;
  copperCoil: THREE.Mesh;
  siliconChipGroup: THREE.Group;
  rearPlate: THREE.Mesh;
  rearGraphic: THREE.Mesh;
}

export interface StandModelParts {
  root: THREE.Group;
  plinthBase: THREE.Mesh;
  cradleInsert: THREE.Mesh;
  rubberFeet: THREE.Mesh[];
  plaqueGroup: THREE.Group;
  plaqueFrame: THREE.Mesh;
  plaqueFrontGraphic: THREE.Mesh;
  plaqueCoil: THREE.Mesh;
  plaqueRearGraphic: THREE.Mesh;
}

export interface CardStackParts {
  root: THREE.Group;
  heroCard: THREE.Mesh;
  heroGraphic: THREE.Mesh;
  stackMeshes: THREE.Mesh[];
}

export interface PuckModelParts {
  root: THREE.Group;
  steelRing: THREE.Mesh;
  topCap: THREE.Mesh;
  topGraphic: THREE.Mesh;
  basePad: THREE.Mesh;
}

export interface PhoneModelParts {
  root: THREE.Group;
  chassis: THREE.Mesh;
  screenMesh: THREE.Mesh;
  cameraBump: THREE.Group;
}

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  s.moveTo(-hw + radius, -hh);
  s.lineTo(hw - radius, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + radius);
  s.lineTo(hw, hh - radius);
  s.quadraticCurveTo(hw, hh, hw - radius, hh);
  s.lineTo(-hw + radius, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - radius);
  s.lineTo(-hw, -hh + radius);
  s.quadraticCurveTo(-hw, -hh, -hw + radius, -hh);
  return s;
}

/**
 * 7-part composite CR80 NFC Card assembly (1 unit = ~25mm, card ~3.42 x 2.16 units).
 */
export function buildNfcCardAssembly(
  bodyMaterial: THREE.MeshPhysicalMaterial,
  frontGraphicMaterial: THREE.MeshStandardMaterial,
  rearGraphicMaterial: THREE.MeshStandardMaterial
): CardModelParts {
  const root = new THREE.Group();
  const cardW = 3.42;
  const cardH = 2.16;
  const cornerR = 0.16;

  // 1. Beveled outer frame
  const outerShape = createRoundedRectShape(cardW, cardH, cornerR);
  const innerHole = createRoundedRectShape(cardW - 0.12, cardH - 0.12, cornerR * 0.72);
  outerShape.holes.push(innerHole);

  const frameGeo = new THREE.ExtrudeGeometry(outerShape, {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.011,
    bevelSize: 0.011,
    bevelSegments: 3,
    curveSegments: 20,
  });
  frameGeo.center();
  const chassisFrame = new THREE.Mesh(frameGeo, bodyMaterial);
  chassisFrame.castShadow = true;
  chassisFrame.receiveShadow = false;
  root.add(chassisFrame);

  // 2. Front laminated substrate
  const plateShape = createRoundedRectShape(cardW - 0.05, cardH - 0.05, cornerR * 0.85);
  const plateGeo = new THREE.ExtrudeGeometry(plateShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 16,
  });
  plateGeo.center();

  const frontPlate = new THREE.Mesh(plateGeo, bodyMaterial);
  frontPlate.position.z = 0.022;
  frontPlate.castShadow = false;
  frontPlate.receiveShadow = false;
  root.add(frontPlate);

  // 3. Front UV-mapped artwork plane (never receives harsh self-shadow)
  const graphicPlaneGeo = new THREE.PlaneGeometry(cardW - 0.11, cardH - 0.11);
  const frontGraphic = new THREE.Mesh(graphicPlaneGeo, frontGraphicMaterial);
  frontGraphic.position.z = 0.036;
  frontGraphic.castShadow = false;
  frontGraphic.receiveShadow = false;
  root.add(frontGraphic);

  // 4. Internal NTAG215 Copper Spiral Antenna Coil
  const coilPoints: THREE.Vector3[] = [];
  const turns = 4;
  for (let t = 0; t < turns; t++) {
    const shrink = t * 0.085;
    const hw = cardW * 0.42 - shrink;
    const hh = cardH * 0.39 - shrink;
    coilPoints.push(new THREE.Vector3(-hw, -hh, 0));
    coilPoints.push(new THREE.Vector3(hw, -hh, 0));
    coilPoints.push(new THREE.Vector3(hw, hh, 0));
    coilPoints.push(new THREE.Vector3(-hw + 0.05, hh, 0));
  }
  const coilCurve = new THREE.CatmullRomCurve3(coilPoints, false, 'catmullrom', 0.15);
  const coilGeo = new THREE.TubeGeometry(coilCurve, 180, 0.013, 8, false);
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xd97736,
    metalness: 0.94,
    roughness: 0.18,
  });
  const copperCoil = new THREE.Mesh(coilGeo, copperMat);
  root.add(copperCoil);

  // 5. Silicon NTAG215 Die + Gold Bonding Pads
  const siliconChipGroup = new THREE.Group();
  const carrierGeo = new THREE.BoxGeometry(0.46, 0.34, 0.016);
  const carrierMat = new THREE.MeshStandardMaterial({
    color: 0x0f291e,
    roughness: 0.55,
    metalness: 0.15,
  });
  siliconChipGroup.add(new THREE.Mesh(carrierGeo, carrierMat));

  const dieGeo = new THREE.BoxGeometry(0.18, 0.18, 0.022);
  const dieMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e293b,
    metalness: 0.65,
    roughness: 0.12,
    clearcoat: 0.85,
  });
  const dieMesh = new THREE.Mesh(dieGeo, dieMat);
  dieMesh.position.z = 0.006;
  siliconChipGroup.add(dieMesh);

  const padGeo = new THREE.BoxGeometry(0.12, 0.24, 0.018);
  const goldPadMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    metalness: 0.95,
    roughness: 0.16,
  });
  const padLeft = new THREE.Mesh(padGeo, goldPadMat);
  padLeft.position.set(-0.15, 0, 0.003);
  const padRight = new THREE.Mesh(padGeo, goldPadMat);
  padRight.position.set(0.15, 0, 0.003);
  siliconChipGroup.add(padLeft, padRight);

  siliconChipGroup.position.set(-0.82, 0.12, 0);
  root.add(siliconChipGroup);

  // 6. Rear substrate
  const rearPlate = new THREE.Mesh(plateGeo, bodyMaterial);
  rearPlate.position.z = -0.022;
  rearPlate.castShadow = false;
  rearPlate.receiveShadow = false;
  root.add(rearPlate);

  // 7. Rear UV-mapped QR graphic plane
  const rearGraphic = new THREE.Mesh(graphicPlaneGeo, rearGraphicMaterial);
  rearGraphic.position.z = -0.036;
  rearGraphic.rotation.y = Math.PI;
  rearGraphic.castShadow = false;
  rearGraphic.receiveShadow = false;
  root.add(rearGraphic);

  return {
    root,
    frontPlate,
    frontGraphic,
    chassisFrame,
    copperCoil,
    siliconChipGroup,
    rearPlate,
    rearGraphic,
  };
}

/**
 * Sleek Portrait Architectural Countertop Standee (zero front collar obstruction).
 */
export function buildCounterStandAssembly(
  bodyMaterial: THREE.MeshPhysicalMaterial,
  standeeFrontMaterial: THREE.MeshStandardMaterial,
  standeeRearMaterial: THREE.MeshStandardMaterial
): StandModelParts {
  const root = new THREE.Group();

  // 1. Sleek machined trapezoid base pedestal sitting flush above rubber feet
  const sideProfile = new THREE.Shape();
  sideProfile.moveTo(-0.72, 0);
  sideProfile.lineTo(0.72, 0);
  sideProfile.lineTo(0.62, 0.22);
  sideProfile.lineTo(0.24, 0.3);
  sideProfile.lineTo(-0.36, 0.3);
  sideProfile.lineTo(-0.66, 0.16);
  sideProfile.closePath();

  const baseGeo = new THREE.ExtrudeGeometry(sideProfile, {
    depth: 2.38,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 3,
  });
  baseGeo.center();
  baseGeo.rotateY(Math.PI / 2);
  baseGeo.computeBoundingBox();
  const minY = baseGeo.boundingBox!.min.y;
  baseGeo.translate(0, -minY + 0.02, 0);

  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x1b1d22,
    metalness: 0.78,
    roughness: 0.34,
  });
  const plinthBase = new THREE.Mesh(baseGeo, baseMat);
  plinthBase.castShadow = true;
  plinthBase.receiveShadow = false;
  root.add(plinthBase);

  // 2. Machined metallic slot trim
  const cradleGeo = new THREE.BoxGeometry(2.26, 0.09, 0.22);
  const cradleMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.9,
    roughness: 0.22,
  });
  const cradleInsert = new THREE.Mesh(cradleGeo, cradleMat);
  cradleInsert.position.set(0, 0.31, -0.02);
  root.add(cradleInsert);

  // 3. Four anti-slip feet flush on ground y=0
  const footGeo = new THREE.CylinderGeometry(0.09, 0.1, 0.025, 16);
  const footMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.9,
    metalness: 0.0,
  });
  const footOffsets: [number, number][] = [
    [-0.95, -0.48],
    [0.95, -0.48],
    [-0.95, 0.48],
    [0.95, 0.48],
  ];
  const rubberFeet = footOffsets.map(([fx, fz]) => {
    const foot = new THREE.Mesh(footGeo, footMat);
    foot.position.set(fx, 0.0125, fz);
    root.add(foot);
    return foot;
  });

  // 4. Portrait Display Plaque tilted ergonomically at 14 degrees
  const plaqueGroup = new THREE.Group();
  plaqueGroup.position.set(0, 1.88, -0.15);
  plaqueGroup.rotation.x = -0.22;
  root.add(plaqueGroup);

  const plaqueW = 2.18;
  const plaqueH = 3.24;
  const plaqueShape = createRoundedRectShape(plaqueW, plaqueH, 0.16);
  const plaqueGeo = new THREE.ExtrudeGeometry(plaqueShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 3,
    curveSegments: 18,
  });
  plaqueGeo.center();
  const plaqueFrame = new THREE.Mesh(plaqueGeo, bodyMaterial);
  plaqueFrame.castShadow = true;
  plaqueFrame.receiveShadow = false;
  plaqueGroup.add(plaqueFrame);

  // Front crisp full-bleed portrait graphic
  const frontPlaneGeo = new THREE.PlaneGeometry(plaqueW - 0.08, plaqueH - 0.08);
  const plaqueFrontGraphic = new THREE.Mesh(frontPlaneGeo, standeeFrontMaterial);
  plaqueFrontGraphic.position.z = 0.046;
  plaqueFrontGraphic.castShadow = false;
  plaqueFrontGraphic.receiveShadow = false;
  plaqueGroup.add(plaqueFrontGraphic);

  // Internal High-Gain Portrait NFC Coil (visible in Exploded Core mode)
  const coilPoints: THREE.Vector3[] = [];
  for (let t = 0; t < 4; t++) {
    const s = t * 0.08;
    const hw = plaqueW * 0.38 - s;
    const hh = plaqueH * 0.38 - s;
    coilPoints.push(new THREE.Vector3(-hw, -hh, 0));
    coilPoints.push(new THREE.Vector3(hw, -hh, 0));
    coilPoints.push(new THREE.Vector3(hw, hh, 0));
    coilPoints.push(new THREE.Vector3(-hw + 0.04, hh, 0));
  }
  const coilCurve = new THREE.CatmullRomCurve3(coilPoints, false, 'catmullrom', 0.15);
  const coilGeo = new THREE.TubeGeometry(coilCurve, 160, 0.014, 8, false);
  const coilMat = new THREE.MeshStandardMaterial({
    color: 0xd97736,
    metalness: 0.94,
    roughness: 0.18,
  });
  const plaqueCoil = new THREE.Mesh(coilGeo, coilMat);
  plaqueGroup.add(plaqueCoil);

  // Rear QR plane
  const rearPlaneGeo = new THREE.PlaneGeometry(plaqueW - 0.12, (plaqueW - 0.12) * 0.62);
  const plaqueRearGraphic = new THREE.Mesh(rearPlaneGeo, standeeRearMaterial);
  plaqueRearGraphic.position.z = -0.046;
  plaqueRearGraphic.rotation.y = Math.PI;
  plaqueRearGraphic.castShadow = false;
  plaqueRearGraphic.receiveShadow = false;
  plaqueGroup.add(plaqueRearGraphic);

  return {
    root,
    plinthBase,
    cradleInsert,
    rubberFeet,
    plaqueGroup,
    plaqueFrame,
    plaqueFrontGraphic,
    plaqueCoil,
    plaqueRearGraphic,
  };
}

/**
 * Stack of NFC Review Cards + tilted front card for the Bundle showcase.
 */
export function buildCardStackProp(
  bodyMaterial: THREE.MeshPhysicalMaterial,
  frontGraphicMaterial: THREE.MeshStandardMaterial
): CardStackParts {
  const root = new THREE.Group();
  const cardW = 2.05;
  const cardH = 1.3;
  const shape = createRoundedRectShape(cardW, cardH, 0.11);
  const cardGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 14,
  });
  cardGeo.center();

  const stackMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(cardGeo, bodyMaterial);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.018 * i;
    m.position.set(0, 0.026 + i * 0.052, 0);
    m.castShadow = i === 0;
    root.add(m);
    stackMeshes.push(m);
  }

  // Top card graphic on stack
  const topGraphicGeo = new THREE.PlaneGeometry(cardW - 0.08, cardH - 0.08);
  const topGraphic = new THREE.Mesh(topGraphicGeo, frontGraphicMaterial);
  topGraphic.rotation.x = -Math.PI / 2;
  topGraphic.rotation.z = -0.018 * 5;
  topGraphic.position.set(0, 0.026 + 5 * 0.052 + 0.028, 0);
  root.add(topGraphic);

  // Leaning hero card in front of stack
  const heroCard = new THREE.Mesh(cardGeo, bodyMaterial);
  heroCard.position.set(-0.15, 0.64, 0.78);
  heroCard.rotation.set(-0.28, 0.14, 0);
  heroCard.castShadow = true;
  root.add(heroCard);

  const heroGraphic = new THREE.Mesh(topGraphicGeo, frontGraphicMaterial);
  heroGraphic.position.set(-0.15, 0.64, 0.78);
  heroGraphic.rotation.set(-0.28, 0.14, 0);
  heroGraphic.translateZ(0.028);
  root.add(heroGraphic);

  return { root, heroCard, heroGraphic, stackMeshes };
}

/**
 * Adhesive brushed-steel & printed ceramic NFC Table Disc (LatheGeometry).
 */
export function buildNfcPuckAssembly(
  topGraphicMaterial: THREE.MeshStandardMaterial
): PuckModelParts {
  const root = new THREE.Group();

  const ringProfile = [
    new THREE.Vector2(0.46, 0.015),
    new THREE.Vector2(0.68, 0.015),
    new THREE.Vector2(0.7, 0.05),
    new THREE.Vector2(0.66, 0.14),
    new THREE.Vector2(0.54, 0.155),
    new THREE.Vector2(0.52, 0.08),
    new THREE.Vector2(0.46, 0.08),
  ];
  const ringGeo = new THREE.LatheGeometry(ringProfile, 48);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.9,
    roughness: 0.22,
  });
  const steelRing = new THREE.Mesh(ringGeo, ringMat);
  steelRing.castShadow = true;
  root.add(steelRing);

  const capProfile = [
    new THREE.Vector2(0.0, 0.158),
    new THREE.Vector2(0.32, 0.156),
    new THREE.Vector2(0.52, 0.145),
    new THREE.Vector2(0.54, 0.07),
    new THREE.Vector2(0.0, 0.07),
  ];
  const capGeo = new THREE.LatheGeometry(capProfile, 48);
  const capMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.35,
    metalness: 0.04,
  });
  const topCap = new THREE.Mesh(capGeo, capMat);
  root.add(topCap);

  // Printed circular Google Review disc graphic
  const discGeo = new THREE.CircleGeometry(0.52, 48);
  discGeo.rotateX(-Math.PI / 2);
  const topGraphic = new THREE.Mesh(discGeo, topGraphicMaterial);
  topGraphic.position.y = 0.161;
  topGraphic.receiveShadow = false;
  root.add(topGraphic);

  const padGeo = new THREE.CylinderGeometry(0.64, 0.64, 0.015, 32);
  const padMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.88,
    metalness: 0.0,
  });
  const basePad = new THREE.Mesh(padGeo, padMat);
  basePad.position.y = 0.0075;
  root.add(basePad);

  return { root, steelRing, topCap, topGraphic, basePad };
}

/**
 * Multi-part 3D Smartphone for live Tap-to-Review demonstrations.
 */
export function buildSmartphoneAssembly(screenMaterial: THREE.MeshBasicMaterial): PhoneModelParts {
  const root = new THREE.Group();

  const phoneW = 1.56;
  const phoneH = 3.16;
  const phoneR = 0.2;

  const bodyShape = createRoundedRectShape(phoneW, phoneH, phoneR);
  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 3,
    curveSegments: 20,
  });
  bodyGeo.center();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.86,
    roughness: 0.24,
  });
  const chassis = new THREE.Mesh(bodyGeo, bodyMat);
  chassis.castShadow = false;
  root.add(chassis);

  const screenGeo = new THREE.PlaneGeometry(phoneW - 0.14, phoneH - 0.16);
  const screenMesh = new THREE.Mesh(screenGeo, screenMaterial);
  screenMesh.position.z = 0.098;
  root.add(screenMesh);

  const cameraBump = new THREE.Group();
  const islandGeo = new THREE.BoxGeometry(0.62, 0.66, 0.045);
  const islandMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.6,
    roughness: 0.25,
  });
  cameraBump.add(new THREE.Mesh(islandGeo, islandMat));

  const lensRingGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.03, 24);
  lensRingGeo.rotateX(Math.PI / 2);
  const lensMat = new THREE.MeshPhysicalMaterial({
    color: 0x090d16,
    metalness: 0.9,
    roughness: 0.06,
    clearcoat: 1.0,
  });
  const offsets: [number, number][] = [
    [-0.14, 0.15],
    [-0.14, -0.15],
    [0.14, 0.0],
  ];
  offsets.forEach(([lx, ly]) => {
    const lens = new THREE.Mesh(lensRingGeo, lensMat);
    lens.position.set(lx, ly, -0.025);
    cameraBump.add(lens);
  });

  cameraBump.position.set(-0.36, 0.98, -0.1);
  root.add(cameraBump);

  return { root, chassis, screenMesh, cameraBump };
}

/**
 * Architectural studio turntable plinth + soft radial contact shadow at y = 0.
 */
export function buildStudioPedestal(): THREE.Group {
  const group = new THREE.Group();

  const plinthProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(3.85, 0),
    new THREE.Vector2(3.9, -0.04),
    new THREE.Vector2(3.9, -0.22),
    new THREE.Vector2(3.78, -0.28),
    new THREE.Vector2(0, -0.28),
  ];
  const plinthGeo = new THREE.LatheGeometry(plinthProfile, 64);
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0xf0efe9,
    roughness: 0.8,
    metalness: 0.03,
  });
  const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
  plinthMesh.receiveShadow = true;
  group.add(plinthMesh);

  const inlayGeo = new THREE.RingGeometry(3.66, 3.69, 64);
  inlayGeo.rotateX(-Math.PI / 2);
  const inlayMat = new THREE.MeshStandardMaterial({
    color: 0xc8a451,
    metalness: 0.85,
    roughness: 0.25,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const inlay = new THREE.Mesh(inlayGeo, inlayMat);
  inlay.position.y = 0.001;
  group.add(inlay);

  const shadowTex = createContactShadowTexture();
  const shadowGeo = new THREE.PlaneGeometry(5.6, 5.6);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.35,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.position.y = 0.002;
  group.add(contactShadow);

  return group;
}
