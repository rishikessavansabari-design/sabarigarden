import * as THREE from 'three';
import { FT_TO_M } from '../utils/plotMath';
import { createPolygonExtrusion } from './architecture';
import {
  createAsphaltTextures,
  createRoadLabelSpriteTexture,
  createStoneTexture,
} from './textures';

/**
 * Official arterial Main Road polygon following the user's site geometry:
 * 1. Approaches from the North (east of OSR Park)
 * 2. Runs along the angled east edge of Plot 1 and Plot 2
 * 3. Passes the Sabari Garden Main Entrance right between Plot 2 (Z=-127.5) and Plot 3 (Z=-94.5)
 * 4. Continues south past Plot 3 and along the eastern boundary (Plots 18, 19, 30)
 * 5. Runs directly opposite Plot 31 (X=166.5..191.75, Z=171.5..192.25) with a Bus Stop turnout bay
 * 6. Extends south beyond Plot 31
 */
export const MAIN_ROAD_POLYGON_FT: ReadonlyArray<readonly [number, number]> = [
  // West (estate-facing) boundary: North -> South
  [208, -325],
  [228, -260],
  [264, -206],   // clears Plot 1 NE corner (258.5, -194.75)
  [301, -162],   // clears Plot 1/2 corner (292.98, -161.75)
  [321, -130],   // clears Plot 2 SE corner (312.73, -132.5)
  [321, -93],    // layout entrance opening between Plot 2 and Plot 3 (Z in [-127.5, -94.5])
  [338, -88],    // clears Plot 3 NE corner (330, -89.5)
  [338, -48],    // clears Plot 3 SE corner (330, -48.5)
  [292, 6],      // sweeping smoothly west toward Plots 18 / 19
  [248, 62],
  [230, 114],    // clear east of Plot 30 (X=200)
  [218, 160],    // opposite 33 ft South Cross Road east end (X=203)
  [218, 210],    // directly opposite Plot 31 (X=191.75, Z=171.5..192.25)
  [218, 320],    // extending south beyond Plot 31
  // East (outer) boundary: South -> North
  [268, 320],
  [268, 222],
  [279, 206],    // bus stop bay bump starts (south)
  [279, 158],    // bus stop bay bump ends (north)
  [268, 144],
  [280, 110],
  [298, 62],
  [342, 10],
  [388, -48],
  [388, -94],
  [372, -136],
  [346, -182],
  [306, -228],
  [274, -274],
  [258, -325],
];

/** Centerline points (feet) running North -> South along the arterial Main Road */
const MAIN_ROAD_CENTER_FT: ReadonlyArray<readonly [number, number]> = [
  [233, -320],
  [251, -266],
  [285, -216],
  [323, -171],
  [347, -132],
  [363, -89],
  [363, -48],
  [317, 8],
  [273, 62],
  [254, 112],
  [243, 156],
  [243, 198],
  [243, 258],
  [243, 316],
];

/** Bus bay pull-out trajectory (feet) hugging the east turnout bay opposite Plot 31 */
const BUS_ROUTE_FT: ReadonlyArray<readonly [number, number]> = [
  [244, -320],
  [262, -266],
  [295, -216],
  [333, -171],
  [357, -132],
  [373, -89],
  [373, -48],
  [327, 8],
  [283, 62],
  [265, 112],
  [260, 150],
  [265, 182], // docked cleanly right beside the Bus Stop Shelter opposite Plot 31!
  [260, 214],
  [255, 258],
  [255, 316],
];

/** Entrance asphalt apron seamlessly joining Main Road to the 33 ft North Cross Road (between Plot 2 & Plot 3) */
const ENTRANCE_APRON_FT: ReadonlyArray<readonly [number, number]> = [
  [308, -127.5],
  [360, -127.5],
  [360, -94.5],
  [308, -94.5],
];

/** Paved connector footpath from Plot 31 / 33 ft South Cross Road east across to the zebra crosswalk */
const PLOT31_CROSSWALK_PATH_FT: ReadonlyArray<readonly [number, number]> = [
  [192, 165],
  [222, 165],
  [222, 179],
  [192, 179],
];

function createBusStopSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const width = 512;
  const height = 320;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1b4332';
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = '#f2b749';
  ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, width - 28, height - 28);

  ctx.fillStyle = '#f2b749';
  ctx.font = '800 74px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BUS STOP', width / 2, 118);

  ctx.fillStyle = '#faf9f6';
  ctx.font = '700 44px "IBM Plex Mono", monospace';
  ctx.fillText('OPP. PLOT 31', width / 2, 218);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

function createBusStopFasciaTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const width = 512;
  const height = 112;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1b4332';
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = '#f2b749';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, width - 16, height - 16);

  ctx.fillStyle = '#f2b749';
  ctx.font = '800 44px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BUS STOP · OPP. PLOT 31', width / 2, height / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

function createDestinationBoardTexture(): THREE.CanvasTexture {
  const width = 256;
  const height = 64;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1a2024';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#f7c85c';
  ctx.font = '700 26px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('14 · TOWN SHUTTLE', width / 2, height / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

/** Architectural Bus Stop Shelter oriented with local +Z facing the road (rotated -PI/2 so it faces West toward Plot 31!) */
function buildBusStopShelter(maxAnisotropy: number): {
  group: THREE.Group;
  disposables: Array<{ dispose: () => void }>;
} {
  const group = new THREE.Group();
  group.name = 'main_road_bus_stop';
  const disposables: Array<{ dispose: () => void }> = [];

  const stoneTex = createStoneTexture(maxAnisotropy);
  const signTex = createBusStopSignTexture(maxAnisotropy);
  const fasciaTex = createBusStopFasciaTexture(maxAnisotropy);
  disposables.push(stoneTex, signTex, fasciaTex);

  const platformMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    color: 0xf4f0e6,
    roughness: 0.84,
    metalness: 0.02,
  });
  const curbEdgeMat = new THREE.MeshStandardMaterial({
    color: 0xf2b749,
    roughness: 0.65,
    metalness: 0.05,
  });
  const postMat = new THREE.MeshStandardMaterial({
    color: 0x262b30,
    roughness: 0.38,
    metalness: 0.72,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x1b4332,
    roughness: 0.42,
    metalness: 0.22,
  });
  const soffitMat = new THREE.MeshStandardMaterial({
    color: 0xa47148,
    roughness: 0.68,
    metalness: 0.02,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xa8c8d8,
    roughness: 0.12,
    metalness: 0.15,
    transparent: true,
    opacity: 0.46,
  });
  const benchMat = new THREE.MeshStandardMaterial({
    color: 0x9b6b43,
    roughness: 0.65,
  });
  const signMat = new THREE.MeshBasicMaterial({ map: signTex });
  const fasciaMat = new THREE.MeshBasicMaterial({ map: fasciaTex });
  const lightMat = new THREE.MeshStandardMaterial({
    color: 0xfff0c8,
    emissive: 0xffd078,
    emissiveIntensity: 0.8,
  });
  disposables.push(platformMat, curbEdgeMat, postMat, roofMat, soffitMat, glassMat, benchMat, signMat, fasciaMat, lightMat);

  // Raised passenger boarding platform (12.5m × 3.8m)
  const platGeo = new THREE.BoxGeometry(12.5, 0.28, 3.8);
  const plat = new THREE.Mesh(platGeo, platformMat);
  plat.position.y = 0.14;
  plat.receiveShadow = true;
  plat.castShadow = true;
  group.add(plat);
  disposables.push(platGeo);

  // Yellow safety curb strip along the road-facing (+Z) edge
  const edgeGeo = new THREE.BoxGeometry(12.5, 0.08, 0.24);
  const edge = new THREE.Mesh(edgeGeo, curbEdgeMat);
  edge.position.set(0, 0.29, 1.78);
  group.add(edge);
  disposables.push(edgeGeo);

  // Shelter steel columns
  const colGeo = new THREE.CylinderGeometry(0.11, 0.12, 3.2, 8);
  const colPositions: Array<[number, number]> = [
    [-4.2, -1.2],
    [0, -1.2],
    [4.2, -1.2],
    [-4.2, 0.9],
    [4.2, 0.9],
  ];
  for (const [cx, cz] of colPositions) {
    const col = new THREE.Mesh(colGeo, postMat);
    col.position.set(cx, 1.85, cz);
    col.castShadow = true;
    group.add(col);
  }
  disposables.push(colGeo);

  // Cedar wood soffit underside + cantilevered forest-green roof
  const soffitGeo = new THREE.BoxGeometry(9.6, 0.14, 3.2);
  const soffit = new THREE.Mesh(soffitGeo, soffitMat);
  soffit.position.set(0, 3.45, -0.1);
  soffit.castShadow = true;
  group.add(soffit);
  disposables.push(soffitGeo);

  const roofGeo = new THREE.BoxGeometry(10.2, 0.28, 3.65);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.set(0, 3.66, -0.05);
  roof.rotation.x = 0.06;
  roof.castShadow = true;
  group.add(roof);
  disposables.push(roofGeo);

  // Warm canopy ceiling strip lamp
  const stripGeo = new THREE.BoxGeometry(6.8, 0.06, 0.24);
  const strip = new THREE.Mesh(stripGeo, lightMat);
  strip.position.set(0, 3.36, 0.1);
  group.add(strip);
  disposables.push(stripGeo);

  // Rear & side glass windscreens
  const backGlassGeo = new THREE.BoxGeometry(8.2, 2.2, 0.08);
  const backGlass = new THREE.Mesh(backGlassGeo, glassMat);
  backGlass.position.set(0, 1.55, -1.16);
  group.add(backGlass);
  disposables.push(backGlassGeo);

  const sideGlassGeo = new THREE.BoxGeometry(0.08, 2.2, 1.9);
  const leftGlass = new THREE.Mesh(sideGlassGeo, glassMat);
  leftGlass.position.set(-4.16, 1.55, -0.15);
  const rightGlass = new THREE.Mesh(sideGlassGeo, glassMat);
  rightGlass.position.set(4.16, 1.55, -0.15);
  group.add(leftGlass, rightGlass);
  disposables.push(sideGlassGeo);

  // Wooden slatted waiting bench
  const seatGeo = new THREE.BoxGeometry(5.6, 0.12, 0.62);
  const seat = new THREE.Mesh(seatGeo, benchMat);
  seat.position.set(0, 0.78, -0.72);
  seat.castShadow = true;
  group.add(seat);
  const backGeo = new THREE.BoxGeometry(5.6, 0.45, 0.1);
  const back = new THREE.Mesh(backGeo, benchMat);
  back.position.set(0, 1.15, -1.0);
  group.add(back);
  const legGeo = new THREE.BoxGeometry(0.14, 0.5, 0.52);
  for (const lx of [-2.3, 0, 2.3]) {
    const leg = new THREE.Mesh(legGeo, postMat);
    leg.position.set(lx, 0.5, -0.72);
    group.add(leg);
  }
  disposables.push(seatGeo, backGeo, legGeo);

  // Prominent pole-mounted BUS STOP sign clear of roof overhang
  const poleGeo = new THREE.CylinderGeometry(0.08, 0.09, 3.85, 8);
  const signPole = new THREE.Mesh(poleGeo, postMat);
  signPole.position.set(5.9, 2.1, 1.25);
  signPole.castShadow = true;
  group.add(signPole);
  const boardGeo = new THREE.BoxGeometry(2.15, 1.32, 0.12);
  const signBoard = new THREE.Mesh(boardGeo, [
    postMat,
    postMat,
    postMat,
    postMat,
    signMat,
    signMat,
  ]);
  signBoard.position.set(5.9, 3.55, 1.25);
  signBoard.castShadow = true;
  group.add(signBoard);
  disposables.push(poleGeo, boardGeo);

  // Roof fascia BUS STOP bar with aspect-matched crisp wide texture
  const fasciaGeo = new THREE.BoxGeometry(5.6, 1.15, 0.14);
  const fascia = new THREE.Mesh(fasciaGeo, [
    roofMat,
    roofMat,
    roofMat,
    roofMat,
    fasciaMat,
    fasciaMat,
  ]);
  fascia.position.set(0, 4.38, 1.62);
  group.add(fascia);
  disposables.push(fasciaGeo);

  return { group, disposables };
}

/** Small town shuttle / mini-bus (+Z forward) */
function buildMiniBus(): {
  group: THREE.Group;
  wheels: THREE.Mesh[];
  disposables: Array<{ dispose: () => void }>;
} {
  const group = new THREE.Group();
  group.name = 'small_town_bus';
  const disposables: Array<{ dispose: () => void }> = [];

  const lowerMat = new THREE.MeshStandardMaterial({
    color: 0x1b4332,
    roughness: 0.36,
    metalness: 0.25,
  });
  const upperMat = new THREE.MeshStandardMaterial({
    color: 0xf7f2e6,
    roughness: 0.4,
    metalness: 0.12,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xf2b749,
    roughness: 0.4,
    metalness: 0.15,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1f313a,
    roughness: 0.12,
    metalness: 0.28,
    clearcoat: 0.9,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x1d2024,
    roughness: 0.88,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xcbd1d6,
    roughness: 0.35,
    metalness: 0.78,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff6d6,
    emissive: 0xffdf94,
    emissiveIntensity: 0.85,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xd93829,
    emissive: 0xb82416,
    emissiveIntensity: 0.75,
  });
  const boardTex = createDestinationBoardTexture();
  const boardMat = new THREE.MeshBasicMaterial({ map: boardTex });
  disposables.push(
    lowerMat,
    upperMat,
    stripeMat,
    glassMat,
    tireMat,
    rimMat,
    headlightMat,
    taillightMat,
    boardTex,
    boardMat,
  );

  const lowerGeo = new THREE.BoxGeometry(2.45, 1.15, 7.6);
  const lower = new THREE.Mesh(lowerGeo, lowerMat);
  lower.position.y = 0.98;
  lower.castShadow = true;
  lower.receiveShadow = true;
  group.add(lower);

  const stripeGeo = new THREE.BoxGeometry(2.49, 0.18, 7.64);
  const stripe = new THREE.Mesh(stripeGeo, stripeMat);
  stripe.position.y = 1.48;
  group.add(stripe);

  const upperGeo = new THREE.BoxGeometry(2.38, 1.25, 7.45);
  const upper = new THREE.Mesh(upperGeo, upperMat);
  upper.position.y = 2.18;
  upper.castShadow = true;
  group.add(upper);

  const frontGlassGeo = new THREE.BoxGeometry(2.1, 0.86, 0.1);
  const frontGlass = new THREE.Mesh(frontGlassGeo, glassMat);
  frontGlass.position.set(0, 2.16, 3.72);
  group.add(frontGlass);

  const rearGlassGeo = new THREE.BoxGeometry(1.9, 0.68, 0.08);
  const rearGlass = new THREE.Mesh(rearGlassGeo, glassMat);
  rearGlass.position.set(0, 2.18, -3.72);
  group.add(rearGlass);

  const sideWinGeo = new THREE.BoxGeometry(0.08, 0.66, 1.35);
  for (const side of [-1.2, 1.2]) {
    for (const wz of [-2.2, -0.65, 0.9, 2.4]) {
      const win = new THREE.Mesh(sideWinGeo, glassMat);
      win.position.set(side, 2.18, wz);
      group.add(win);
    }
  }

  const boardGeo = new THREE.BoxGeometry(1.75, 0.34, 0.08);
  const board = new THREE.Mesh(boardGeo, boardMat);
  board.position.set(0, 2.74, 3.74);
  group.add(board);

  const acGeo = new THREE.BoxGeometry(1.35, 0.28, 2.4);
  const ac = new THREE.Mesh(acGeo, upperMat);
  ac.position.set(0, 2.94, 0.2);
  ac.castShadow = true;
  group.add(ac);

  const lampGeo = new THREE.BoxGeometry(0.42, 0.22, 0.08);
  for (const lx of [-0.82, 0.82]) {
    const hl = new THREE.Mesh(lampGeo, headlightMat);
    hl.position.set(lx, 0.78, 3.81);
    const tl = new THREE.Mesh(lampGeo, taillightMat);
    tl.position.set(lx, 0.86, -3.81);
    group.add(hl, tl);
  }

  const wheelGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.32, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.34, 10);
  hubGeo.rotateZ(Math.PI / 2);
  const wheels: THREE.Mesh[] = [];
  for (const [wx, wz] of [
    [-1.18, 2.25],
    [1.18, 2.25],
    [-1.18, -2.15],
    [1.18, -2.15],
  ]) {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.position.set(wx, 0.48, wz);
    w.castShadow = true;
    const h = new THREE.Mesh(hubGeo, rimMat);
    w.add(h);
    group.add(w);
    wheels.push(w);
  }

  disposables.push(
    lowerGeo,
    stripeGeo,
    upperGeo,
    frontGlassGeo,
    rearGlassGeo,
    sideWinGeo,
    boardGeo,
    acGeo,
    lampGeo,
    wheelGeo,
    hubGeo,
  );

  return { group, wheels, disposables };
}

function buildCarMesh(
  paintHex: number,
  isSuv: boolean,
  shared: {
    bodyGeo: THREE.BufferGeometry;
    cabinGeo: THREE.BufferGeometry;
    suvCabinGeo: THREE.BufferGeometry;
    glassGeo: THREE.BufferGeometry;
    wheelGeo: THREE.BufferGeometry;
    lampGeo: THREE.BufferGeometry;
    glassMat: THREE.Material;
    tireMat: THREE.Material;
    headlightMat: THREE.Material;
    taillightMat: THREE.Material;
  },
  extraDisposables: Array<{ dispose: () => void }>,
): THREE.Group {
  const car = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: paintHex,
    roughness: 0.32,
    metalness: 0.45,
  });
  extraDisposables.push(bodyMat);

  const body = new THREE.Mesh(shared.bodyGeo, bodyMat);
  body.position.y = isSuv ? 0.7 : 0.62;
  body.scale.set(1, isSuv ? 1.15 : 1, isSuv ? 1.06 : 1);
  body.castShadow = true;
  car.add(body);

  const cabin = new THREE.Mesh(isSuv ? shared.suvCabinGeo : shared.cabinGeo, bodyMat);
  cabin.position.set(0, isSuv ? 1.38 : 1.18, isSuv ? -0.22 : -0.15);
  cabin.castShadow = true;
  car.add(cabin);

  const glass = new THREE.Mesh(shared.glassGeo, shared.glassMat);
  glass.position.set(0, isSuv ? 1.35 : 1.16, isSuv ? -0.2 : -0.15);
  glass.scale.set(0.99, isSuv ? 1.1 : 1, isSuv ? 1.18 : 1);
  car.add(glass);

  for (const [wx, wz] of [
    [-0.92, 1.38],
    [0.92, 1.38],
    [-0.92, -1.32],
    [0.92, -1.32],
  ]) {
    const wheel = new THREE.Mesh(shared.wheelGeo, shared.tireMat);
    wheel.position.set(wx, 0.34, wz);
    car.add(wheel);
  }

  for (const lx of [-0.62, 0.62]) {
    const hl = new THREE.Mesh(shared.lampGeo, shared.headlightMat);
    hl.position.set(lx, 0.64, 2.26);
    const tl = new THREE.Mesh(shared.lampGeo, shared.taillightMat);
    tl.position.set(lx, 0.68, -2.26);
    car.add(hl, tl);
  }

  return car;
}

interface PedestrianActor {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  curve?: THREE.CatmullRomCurve3;
  baseT: number;
  speed: number;
  dir: 1 | -1;
  phase: number;
  isStanding?: boolean;
}

function buildPedestrian(
  shirtHex: number,
  pantsHex: number,
  skinHex: number,
  shared: {
    headGeo: THREE.BufferGeometry;
    torsoGeo: THREE.BufferGeometry;
    limbGeo: THREE.BufferGeometry;
  },
  extraDisposables: Array<{ dispose: () => void }>,
  scale = 1.25,
) {
  const g = new THREE.Group();
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.8 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.72 });
  extraDisposables.push(shirtMat, pantsMat, skinMat);

  const leftLeg = new THREE.Mesh(shared.limbGeo, pantsMat);
  leftLeg.position.set(-0.12, 0.65, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(shared.limbGeo, pantsMat);
  rightLeg.position.set(0.12, 0.65, 0);
  rightLeg.castShadow = true;

  const torso = new THREE.Mesh(shared.torsoGeo, shirtMat);
  torso.position.y = 1.06;
  torso.castShadow = true;

  const leftArm = new THREE.Mesh(shared.limbGeo, shirtMat);
  leftArm.scale.set(0.75, 0.82, 0.75);
  leftArm.position.set(-0.28, 1.24, 0);
  const rightArm = new THREE.Mesh(shared.limbGeo, shirtMat);
  rightArm.scale.set(0.75, 0.82, 0.75);
  rightArm.position.set(0.28, 1.24, 0);

  const head = new THREE.Mesh(shared.headGeo, skinMat);
  head.position.y = 1.54;
  head.castShadow = true;

  g.add(leftLeg, rightLeg, torso, leftArm, rightArm, head);
  g.scale.setScalar(scale);
  return { group: g, leftLeg, rightLeg, leftArm, rightArm };
}

/**
 * Builds the arterial Main Road running along Plot 1 and Plot 2, passing the layout entrance
 * between Plot 2 and Plot 3, continuing south past Plot 3 to beyond Plot 31, with the
 * Bus Stop Shelter + docked mini-bus opposite Plot 31, plying cars, and walking pedestrians.
 */
export function buildMainRoadAndLife(maxAnisotropy: number): {
  group: THREE.Group;
  update: (elapsedSec: number) => void;
  disposables: Array<{ dispose: () => void }>;
} {
  const group = new THREE.Group();
  group.name = 'main_road_traffic_and_bus_stop';
  const disposables: Array<{ dispose: () => void }> = [];

  const f = FT_TO_M;
  const roadTopY = 0.15;

  const stoneTex = createStoneTexture(maxAnisotropy);
  const asphalt = createAsphaltTextures(maxAnisotropy);
  asphalt.map.repeat.set(16, 16);
  asphalt.bumpMap.repeat.set(16, 16);
  disposables.push(stoneTex, asphalt.map, asphalt.bumpMap);

  const curbMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    color: 0xe6e0d4,
    roughness: 0.86,
    metalness: 0.02,
  });
  const asphaltMat = new THREE.MeshStandardMaterial({
    map: asphalt.map,
    bumpMap: asphalt.bumpMap,
    bumpScale: 0.04,
    color: 0x3b4047,
    roughness: 0.84,
    metalness: 0.04,
  });
  const stripeWhiteMat = new THREE.MeshBasicMaterial({
    color: 0xf4f1e8,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const stripeAmberMat = new THREE.MeshBasicMaterial({
    color: 0xe9b64c,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  disposables.push(curbMat, asphaltMat, stripeWhiteMat, stripeAmberMat);

  // 1. Continuous curved arterial Main Road (Plot 1 -> Plot 2 -> Entrance -> Plot 3 -> opp. Plot 31 -> South)
  const curbGeo = createPolygonExtrusion(MAIN_ROAD_POLYGON_FT, 0.09, 0);
  const curbMesh = new THREE.Mesh(curbGeo, curbMat);
  curbMesh.position.y = 0.01;
  curbMesh.receiveShadow = true;
  group.add(curbMesh);
  disposables.push(curbGeo);

  const roadGeo = createPolygonExtrusion(MAIN_ROAD_POLYGON_FT, 0.09, 1.35);
  const roadMesh = new THREE.Mesh(roadGeo, asphaltMat);
  roadMesh.position.y = 0.06;
  roadMesh.receiveShadow = true;
  group.add(roadMesh);
  disposables.push(roadGeo);

  // Seamless asphalt entrance apron joining the Main Road straight into the 33 ft North Cross Road (between Plot 2 & Plot 3)
  const apronGeo = createPolygonExtrusion(ENTRANCE_APRON_FT, 0.09, 0);
  const apronMesh = new THREE.Mesh(apronGeo, asphaltMat);
  apronMesh.position.y = 0.055;
  apronMesh.receiveShadow = true;
  group.add(apronMesh);
  disposables.push(apronGeo);

  // Paved footpath linking Plot 31 / 33 ft South Cross Road east to the zebra crosswalk
  const pathGeo = createPolygonExtrusion(PLOT31_CROSSWALK_PATH_FT, 0.08, 0);
  const pathMesh = new THREE.Mesh(pathGeo, curbMat);
  pathMesh.position.y = 0.02;
  pathMesh.receiveShadow = true;
  group.add(pathMesh);
  disposables.push(pathGeo);

  // Curves for road markings & vehicles
  const centerCurve = new THREE.CatmullRomCurve3(
    MAIN_ROAD_CENTER_FT.map(([x, z]) => new THREE.Vector3(x * f, roadTopY, z * f)),
  );
  const busCurve = new THREE.CatmullRomCurve3(
    BUS_ROUTE_FT.map(([x, z]) => new THREE.Vector3(x * f, roadTopY, z * f)),
  );

  // Dashed amber centerline running along the entire Main Road
  const dashGeo = new THREE.PlaneGeometry(2.6, 0.28);
  dashGeo.rotateX(-Math.PI / 2);
  disposables.push(dashGeo);
  const dashCount = 46;
  for (let i = 1; i < dashCount; i++) {
    const t = i / dashCount;
    const p = centerCurve.getPointAt(t);
    const tan = centerCurve.getTangentAt(t);
    const dash = new THREE.Mesh(dashGeo, stripeAmberMat);
    dash.position.set(p.x, roadTopY + 0.012, p.z);
    dash.rotation.y = Math.atan2(tan.x, tan.z) + Math.PI / 2;
    group.add(dash);
  }

  // Zebra crosswalk running East-West right at the north end of Plot 31 (Z = 172 ft, clear north of docked bus? Let's place at Z = 158 ft so bus at Z = 182 ft is totally clear!)
  const zebraGeo = new THREE.PlaneGeometry(0.68, 3.2);
  zebraGeo.rotateX(-Math.PI / 2);
  disposables.push(zebraGeo);
  const crossZ = 160 * f;
  for (let xFt = 224; xFt <= 264; xFt += 4.6) {
    const stripe = new THREE.Mesh(zebraGeo, stripeWhiteMat);
    stripe.position.set(xFt * f, roadTopY + 0.015, crossZ);
    group.add(stripe);
  }

  // Compact floating label elevated cleanly above the gatehouse arch so it never blocks close-up views
  const entSignTex = createRoadLabelSpriteTexture('MAIN ENTRANCE', 'Between Plot 2 & Plot 3');
  const entSignMat = new THREE.SpriteMaterial({ map: entSignTex, depthTest: false });
  const entSign = new THREE.Sprite(entSignMat);
  entSign.scale.set(6.8, 6.8 * (104 / 512), 1);
  entSign.position.set(316 * f, 7.2, -111 * f);
  entSign.renderOrder = 14;
  group.add(entSign);
  disposables.push(entSignTex, entSignMat);

  // 2. Bus Stop Shelter directly opposite Plot 31 (east bay at X=282 ft, Z=184 ft, rotated -PI/2 to face West toward Plot 31!)
  const shelter = buildBusStopShelter(maxAnisotropy);
  shelter.group.position.set(282 * f, 0.08, 184 * f);
  shelter.group.rotation.y = -Math.PI / 2;
  group.add(shelter.group);
  disposables.push(...shelter.disposables);

  // 3. Highway street lights lining the outer edge of the eastern Main Road
  const lampPoleGeo = new THREE.CylinderGeometry(0.09, 0.13, 5.2, 7);
  lampPoleGeo.translate(0, 2.6, 0);
  const lampHeadGeo = new THREE.BoxGeometry(0.75, 0.16, 0.42);
  lampHeadGeo.translate(0, 5.25, -0.3);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x262b30, roughness: 0.4, metalness: 0.72 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff0c4,
    emissive: 0xffcd6b,
    emissiveIntensity: 0.65,
  });
  disposables.push(lampPoleGeo, lampHeadGeo, poleMat, bulbMat);

  const mainLampsFt: Array<[number, number]> = [
    [260, -295], [308, -225], [350, -172], [386, -118],
    [386, -54], [336, 18], [292, 78], [271, 132], [272, 232], [272, 294],
  ];
  const lampPoles = new THREE.InstancedMesh(lampPoleGeo, poleMat, mainLampsFt.length);
  const lampHeads = new THREE.InstancedMesh(lampHeadGeo, bulbMat, mainLampsFt.length);
  const dummy = new THREE.Object3D();
  mainLampsFt.forEach(([lx, lz], i) => {
    dummy.position.set(lx * f, 0.06, lz * f);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lampPoles.setMatrixAt(i, dummy.matrix);
    lampHeads.setMatrixAt(i, dummy.matrix);
  });
  lampPoles.instanceMatrix.needsUpdate = true;
  lampHeads.instanceMatrix.needsUpdate = true;
  group.add(lampPoles, lampHeads);

  // 4. Small Bus (docked cleanly at the Bus Stop opposite Plot 31 at t = 0!)
  const miniBus = buildMiniBus();
  group.add(miniBus.group);
  disposables.push(...miniBus.disposables);

  // Compute exact parameter t on busCurve closest to (265 ft, 182 ft)
  let busStopT = 0.78;
  let bestDist = Infinity;
  const targetBusPt = new THREE.Vector3(265 * f, roadTopY, 182 * f);
  for (let i = 0; i <= 200; i++) {
    const t = i / 200;
    const d = busCurve.getPointAt(t).distanceToSquared(targetBusPt);
    if (d < bestDist) {
      bestDist = d;
      busStopT = t;
    }
  }

  // 5. Plying Cars (6 on the Main Road in both lanes + 2 inside Sabari Garden 33 ft roads)
  const sharedCar = {
    bodyGeo: new THREE.BoxGeometry(1.92, 0.68, 4.48),
    cabinGeo: new THREE.BoxGeometry(1.68, 0.62, 2.35),
    suvCabinGeo: new THREE.BoxGeometry(1.74, 0.72, 2.95),
    glassGeo: new THREE.BoxGeometry(1.72, 0.44, 2.02),
    wheelGeo: new THREE.CylinderGeometry(0.34, 0.34, 0.24, 12).rotateZ(Math.PI / 2),
    lampGeo: new THREE.BoxGeometry(0.34, 0.16, 0.06),
    glassMat: new THREE.MeshPhysicalMaterial({
      color: 0x20323c,
      roughness: 0.12,
      metalness: 0.25,
      clearcoat: 0.9,
    }),
    tireMat: new THREE.MeshStandardMaterial({ color: 0x1d2024, roughness: 0.88 }),
    headlightMat: new THREE.MeshStandardMaterial({
      color: 0xfff5d1,
      emissive: 0xffd97d,
      emissiveIntensity: 0.8,
    }),
    taillightMat: new THREE.MeshStandardMaterial({
      color: 0xc93026,
      emissive: 0xa61f16,
      emissiveIntensity: 0.75,
    }),
  };
  disposables.push(
    sharedCar.bodyGeo,
    sharedCar.cabinGeo,
    sharedCar.suvCabinGeo,
    sharedCar.glassGeo,
    sharedCar.wheelGeo,
    sharedCar.lampGeo,
    sharedCar.glassMat,
    sharedCar.tireMat,
    sharedCar.headlightMat,
    sharedCar.taillightMat,
  );

  const makeOffsetCurve = (offsetFt: number) => {
    const pts: THREE.Vector3[] = [];
    const samples = 28;
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const p = centerCurve.getPointAt(t);
      const tan = centerCurve.getTangentAt(t);
      const nx = -tan.z;
      const nz = tan.x;
      pts.push(new THREE.Vector3(p.x + nx * offsetFt * f, roadTopY, p.z + nz * offsetFt * f));
    }
    return new THREE.CatmullRomCurve3(pts);
  };

  const southBoundLane = makeOffsetCurve(10.5); // west (estate-side) lane heading South (+Z)
  const northBoundLane = makeOffsetCurve(-10.5); // east (outer) lane heading North (-Z)

  // Internal 33 ft road curves for cars entering via Plot 2 / Plot 3 entrance
  const northEntranceDrive = new THREE.CatmullRomCurve3([
    new THREE.Vector3(336 * f, 0.105, -105 * f),
    new THREE.Vector3(240 * f, 0.105, -105 * f),
    new THREE.Vector3(90 * f, 0.105, -105 * f),
    new THREE.Vector3(-120 * f, 0.105, -105 * f),
  ]);
  const mainAvenueDrive = new THREE.CatmullRomCurve3([
    new THREE.Vector3(6 * f, 0.105, -105 * f),
    new THREE.Vector3(6 * f, 0.105, 10 * f),
    new THREE.Vector3(6 * f, 0.105, 125 * f),
    new THREE.Vector3(6 * f, 0.105, 195 * f),
  ]);

  interface VehicleActor {
    group: THREE.Group;
    curve: THREE.CatmullRomCurve3;
    baseT: number;
    speed: number;
    dir: 1 | -1;
  }

  const carSpecs: Array<{
    color: number;
    isSuv: boolean;
    curve: THREE.CatmullRomCurve3;
    baseT: number;
    speed: number;
    dir: 1 | -1;
  }> = [
    // Southbound lane (estate side — red sedan approaching opposite Plot 31!)
    { color: 0xf4f4f1, isSuv: true, curve: southBoundLane, baseT: 0.16, speed: 0.042, dir: 1 },
    { color: 0x355c7d, isSuv: false, curve: southBoundLane, baseT: 0.42, speed: 0.048, dir: 1 },
    { color: 0xb84a39, isSuv: false, curve: southBoundLane, baseT: 0.72, speed: 0.044, dir: 1 },
    // Northbound lane (outer side)
    { color: 0xcbd1d4, isSuv: false, curve: northBoundLane, baseT: 0.25, speed: 0.045, dir: -1 },
    { color: 0xd9a13b, isSuv: true, curve: northBoundLane, baseT: 0.56, speed: 0.040, dir: -1 },
    { color: 0x2e4a3d, isSuv: false, curve: northBoundLane, baseT: 0.90, speed: 0.046, dir: -1 },
    // Internal 33 ft estate roads (one right inside the Plot 2/3 entrance!)
    { color: 0xedeae2, isSuv: false, curve: northEntranceDrive, baseT: 0.18, speed: 0.028, dir: 1 },
    { color: 0x4b5c6b, isSuv: true, curve: mainAvenueDrive, baseT: 0.45, speed: 0.032, dir: 1 },
  ];

  const vehicles: VehicleActor[] = carSpecs.map((spec) => {
    const mesh = buildCarMesh(spec.color, spec.isSuv, sharedCar, disposables);
    group.add(mesh);
    return {
      group: mesh,
      curve: spec.curve,
      baseT: spec.baseT,
      speed: spec.speed,
      dir: spec.dir,
    };
  });

  // 6. Walking & Waiting Pedestrians
  const sharedPed = {
    headGeo: new THREE.SphereGeometry(0.18, 10, 8),
    torsoGeo: new THREE.BoxGeometry(0.42, 0.62, 0.24),
    limbGeo: new THREE.BoxGeometry(0.14, 0.62, 0.14),
  };
  sharedPed.limbGeo.translate(0, -0.31, 0);
  disposables.push(sharedPed.headGeo, sharedPed.torsoGeo, sharedPed.limbGeo);

  const westFootpathCurve = new THREE.CatmullRomCurve3(
    [
      [252, -206],
      [292, -162],
      [314, -128],
      [330, -86],
      [330, -48],
      [284, 8],
      [238, 66],
      [220, 122],
      [212, 168],
      [212, 232],
    ].map(([x, z]) => new THREE.Vector3(x * f, roadTopY + 0.02, z * f)),
  );
  const eastFootpathCurve = new THREE.CatmullRomCurve3(
    [
      [272, 285],
      [272, 224],
      [272, 148],
      [282, 108],
    ].map(([x, z]) => new THREE.Vector3(x * f, roadTopY + 0.02, z * f)),
  );
  const plot31WalkCurve = new THREE.CatmullRomCurve3(
    [
      [216, 171],
      [194, 171],
      [164, 166],
      [120, 166],
    ].map(([x, z]) => new THREE.Vector3(x * f, 0.12, z * f)),
  );
  const entranceWalkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(316 * f, 0.12, -124 * f),
    new THREE.Vector3(260 * f, 0.12, -124 * f),
    new THREE.Vector3(195 * f, 0.12, -124 * f),
  ]);

  const pedestrians: PedestrianActor[] = [];
  const shirtColors = [0x1b4332, 0xc2543a, 0x3b6088, 0xe6d3a3, 0x8b4a62, 0x4e7a5e, 0xd49a3a, 0x2f3b4c];
  const pantsColors = [0x26323f, 0x3d3a35, 0x1d252e, 0x4f463a];
  const skinColors = [0xc9966f, 0xb68057, 0xd6aa86, 0x9c6b48];

  const addWalker = (
    curve: THREE.CatmullRomCurve3,
    baseT: number,
    speed: number,
    dir: 1 | -1,
    idx: number,
  ) => {
    const ped = buildPedestrian(
      shirtColors[idx % shirtColors.length],
      pantsColors[idx % pantsColors.length],
      skinColors[idx % skinColors.length],
      sharedPed,
      disposables,
    );
    group.add(ped.group);
    pedestrians.push({ ...ped, curve, baseT, speed, dir, phase: idx * 1.4 });
  };

  // Walkers along the Main Road footpaths (Plot 1/2/3 -> opp. Plot 31)
  addWalker(westFootpathCurve, 0.12, 0.015, 1, 0);
  addWalker(westFootpathCurve, 0.36, 0.013, -1, 1);
  addWalker(westFootpathCurve, 0.64, 0.016, 1, 2);
  addWalker(westFootpathCurve, 0.86, 0.014, -1, 3);
  addWalker(eastFootpathCurve, 0.25, 0.024, 1, 4);
  addWalker(eastFootpathCurve, 0.72, 0.022, -1, 5);

  // Walkers heading directly between Plot 31 and the Bus Stop crosswalk
  addWalker(plot31WalkCurve, 0.22, 0.036, 1, 6);
  addWalker(plot31WalkCurve, 0.72, 0.032, -1, 7);

  // Walkers strolling through the Main Entrance between Plot 2 and Plot 3
  addWalker(entranceWalkCurve, 0.25, 0.025, 1, 8);
  addWalker(entranceWalkCurve, 0.78, 0.022, -1, 9);

  // 4 waiting/boarding passengers right at the Bus Stop shelter opposite Plot 31
  const standingSpecs: Array<[number, number, number, number]> = [
    [281, 174, -Math.PI / 2 + 0.18, 10], // under shelter north
    [280, 184, -Math.PI / 2, 11],        // near bench center
    [278, 193, -Math.PI / 2 - 0.32, 12], // near sign pole south
    [274, 184, -Math.PI / 2 + 0.12, 13], // stepping off curb toward bus door
  ];
  for (const [pxFt, pzFt, yaw, idx] of standingSpecs) {
    const ped = buildPedestrian(
      shirtColors[idx % shirtColors.length],
      pantsColors[idx % pantsColors.length],
      skinColors[idx % skinColors.length],
      sharedPed,
      disposables,
    );
    ped.group.position.set(pxFt * f, 0.36, pzFt * f);
    ped.group.rotation.y = yaw;
    group.add(ped.group);
    pedestrians.push({ ...ped, baseT: 0, speed: 0, dir: 1, phase: idx * 1.1, isStanding: true });
  }

  const _pos = new THREE.Vector3();
  const _tan = new THREE.Vector3();
  const _look = new THREE.Vector3();

  const update = (elapsedSec: number) => {
    // 1. Mini-bus dwells right at Bus Stop opposite Plot 31 for t=0..6s, then smoothly cruises & loops
    const cycleSec = 36;
    const dwellSec = 6;
    const localT = ((elapsedSec % cycleSec) + cycleSec) % cycleSec;
    let busT = busStopT;
    if (localT > dwellSec) {
      const travelFrac = (localT - dwellSec) / (cycleSec - dwellSec);
      busT = (busStopT + travelFrac) % 1;
    }
    busCurve.getPointAt(busT, _pos);
    busCurve.getTangentAt(busT, _tan);
    miniBus.group.position.copy(_pos);
    _look.copy(_pos).add(_tan);
    miniBus.group.lookAt(_look);
    if (localT > dwellSec) {
      for (const w of miniBus.wheels) w.rotation.x += 0.12;
    }

    // 2. Cars cruising smoothly along lanes
    for (const v of vehicles) {
      let t = (v.baseT + elapsedSec * v.speed * v.dir) % 1;
      if (t < 0) t += 1;
      v.curve.getPointAt(t, _pos);
      v.curve.getTangentAt(t, _tan);
      if (v.dir === -1) _tan.negate();
      v.group.position.copy(_pos);
      _look.copy(_pos).add(_tan);
      v.group.lookAt(_look);
    }

    // 3. Articulated pedestrians walking & waiting
    for (const ped of pedestrians) {
      if (ped.isStanding || !ped.curve) {
        ped.group.position.y = 0.36 + Math.sin(elapsedSec * 1.4 + ped.phase) * 0.02;
        continue;
      }
      let t = (ped.baseT + elapsedSec * ped.speed * ped.dir) % 1;
      if (t < 0) t += 1;
      ped.curve.getPointAt(t, _pos);
      ped.curve.getTangentAt(t, _tan);
      if (ped.dir === -1) _tan.negate();
      const stride = Math.sin(elapsedSec * 6.5 + ped.phase);
      ped.group.position.set(_pos.x, _pos.y + Math.abs(stride) * 0.045, _pos.z);
      _look.copy(_pos).add(_tan);
      ped.group.lookAt(_look);

      ped.leftLeg.rotation.x = stride * 0.45;
      ped.rightLeg.rotation.x = -stride * 0.45;
      ped.leftArm.rotation.x = -stride * 0.38;
      ped.rightArm.rotation.x = stride * 0.38;
    }
  };

  // Initial composition t = 0 shows mini-bus docked cleanly at the Bus Stop opposite Plot 31
  update(0);

  return { group, update, disposables };
}
