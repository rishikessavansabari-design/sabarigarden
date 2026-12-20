import * as THREE from 'three';
import { PARK_POLYGON_FT } from '../data/sabariGarden';
import type { Plot, UnitSystem } from '../types/plot';
import { FT_TO_M, formatLength, getPlotBuildableRectFt } from '../utils/plotMath';
import {
  createDimensionSpriteTexture,
  createRoadLabelSpriteTexture,
  createStoneTexture,
} from './textures';

/**
 * Helper to create a horizontal extruded mesh in the X-Z plane from [xFt, zFt] points.
 * Uses shape coordinates (x, -z) rotated by -PI/2 around X so world (x, y, z) aligns identically!
 */
export function createPolygonExtrusion(
  pointsFt: ReadonlyArray<readonly [number, number]>,
  heightM: number,
  insetM = 0,
): THREE.ExtrudeGeometry {
  let pts: Array<[number, number]> = pointsFt.map(([x, z]) => [x * FT_TO_M, z * FT_TO_M]);

  if (insetM !== 0) {
    let cx = 0;
    let cz = 0;
    for (const [x, z] of pts) {
      cx += x;
      cz += z;
    }
    cx /= pts.length;
    cz /= pts.length;
    pts = pts.map(([x, z]) => {
      const dx = x - cx;
      const dz = z - cz;
      const len = Math.hypot(dx, dz) || 1;
      const scale = Math.max(0.25, (len - insetM) / len);
      return [cx + dx * scale, cz + dz * scale];
    });
  }

  const shape = new THREE.Shape();
  pts.forEach(([x, z], idx) => {
    // RotateX(-PI/2) maps shape (sx, sy) -> world (sx, 0, -sy)
    if (idx === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: heightM,
    bevelEnabled: false,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

/**
 * Builds the shade pavilion placed inside the Sabari Garden OSR Park (1257.29 sq.m).
 */
export function buildCentralParkPavilion(maxAnisotropy: number): THREE.Group {
  const group = new THREE.Group();
  group.name = 'osr_park_pavilion';

  const stoneTex = createStoneTexture(maxAnisotropy);
  const limestoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    color: 0xffffff,
    roughness: 0.85,
    metalness: 0.02,
  });
  const cedarMat = new THREE.MeshStandardMaterial({
    color: 0x9b6b43,
    roughness: 0.65,
    metalness: 0.04,
  });
  const roofDarkMat = new THREE.MeshStandardMaterial({
    color: 0x224937,
    roughness: 0.45,
    metalness: 0.28,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x3b3833,
    roughness: 0.35,
    metalness: 0.72,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.36, 6.2), limestoneMat);
  plinth.position.y = 0.18;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const colGeo = new THREE.CylinderGeometry(0.11, 0.11, 3.0, 8);
  const cols: Array<[number, number]> = [
    [-3.8, -2.1],
    [3.8, -2.1],
    [-3.8, 2.1],
    [3.8, 2.1],
    [0, -2.1],
    [0, 2.1],
  ];
  for (const [cx, cz] of cols) {
    const col = new THREE.Mesh(colGeo, bronzeMat);
    col.position.set(cx, 1.86, cz);
    col.castShadow = true;
    group.add(col);
  }

  const soffit = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.16, 7.2), cedarMat);
  soffit.position.y = 3.42;
  soffit.castShadow = true;
  group.add(soffit);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(11.3, 0.32, 7.7), roofDarkMat);
  roof.position.y = 3.66;
  roof.castShadow = true;
  group.add(roof);

  const benchGeo = new THREE.BoxGeometry(2.4, 0.42, 0.56);
  const b1 = new THREE.Mesh(benchGeo, cedarMat);
  b1.position.set(-1.6, 0.58, 0.9);
  const b2 = new THREE.Mesh(benchGeo, cedarMat);
  b2.position.set(1.6, 0.58, -0.9);
  group.add(b1, b2);

  return group;
}

/**
 * Builds the subtle Panchayat Overhead Water Tank landmark matching Brochure Amenity #1.
 */
function buildWaterTankTower(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'water_tank_tower';

  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0xe7e3da,
    roughness: 0.82,
    metalness: 0.04,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0x1b4332,
    roughness: 0.55,
    metalness: 0.15,
  });

  const legGeo = new THREE.CylinderGeometry(0.18, 0.24, 7.2, 8);
  const offsets: Array<[number, number]> = [
    [-1.4, -1.4],
    [1.4, -1.4],
    [-1.4, 1.4],
    [1.4, 1.4],
  ];
  for (const [lx, lz] of offsets) {
    const leg = new THREE.Mesh(legGeo, concreteMat);
    leg.position.set(lx, 3.6, lz);
    leg.castShadow = true;
    g.add(leg);
  }
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.3, 0.55, 16), concreteMat);
  deck.position.y = 7.1;
  deck.castShadow = true;
  g.add(deck);

  const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 2.9, 20), concreteMat);
  tank.position.y = 8.8;
  tank.castShadow = true;
  g.add(tank);

  const band = new THREE.Mesh(new THREE.CylinderGeometry(2.86, 2.86, 0.42, 20), accentMat);
  band.position.y = 9.0;
  g.add(band);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 3.05, 0.85, 20), accentMat);
  cap.position.y = 10.65;
  cap.castShadow = true;
  g.add(cap);

  return g;
}

function createGatehouseSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const width = 512;
  const height = 96;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1b4332';
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = '#d4a64a';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, width - 16, height - 16);

  ctx.fillStyle = '#faf8f2';
  ctx.font = '700 34px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SABARI GARDEN', width / 2, 38);

  ctx.fillStyle = '#f2c766';
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.fillText('MAIN ENTRANCE · DTCP 190/2024', width / 2, 70);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.minFilter = THREE.LinearFilter;
  return tex;
}

/**
 * Builds the entrance arch portal spanning the 33 ft North Cross Road between Plot 2 and Plot 3.
 * Piers sit strictly inside the 33 ft (10.06 m) road right-of-way so neither plot corner is clipped.
 */
export function buildEntranceGatehouse(maxAnisotropy: number): THREE.Group {
  const group = new THREE.Group();
  group.name = 'entrance_gatehouse';

  const stoneTex = createStoneTexture(maxAnisotropy);
  const signTex = createGatehouseSignTexture(maxAnisotropy);
  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    color: 0xffffff,
    roughness: 0.86,
    metalness: 0.02,
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x1b4332,
    roughness: 0.38,
    metalness: 0.32,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xb98b43,
    roughness: 0.4,
    metalness: 0.65,
  });
  const signMat = new THREE.MeshBasicMaterial({ map: signTex });

  // Fit pier outer faces strictly inside +/- 5.03 m (33 ft) right-of-way
  const pierPositions = [-4.45, 4.45];
  for (const px of pierPositions) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.52, 1.55), stoneMat);
    base.position.set(px, 0.26, 0);
    base.castShadow = true;
    group.add(base);

    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.78, 4.05, 1.24), stoneMat);
    shaft.position.set(px, 2.54, 0);
    shaft.castShadow = true;
    group.add(shaft);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.24, 1.48), metalMat);
    cap.position.set(px, 4.68, 0);
    group.add(cap);
  }

  // Dual-sided architectural fascia beam carrying Sabari Garden entrance signage
  const beam = new THREE.Mesh(
    new THREE.BoxGeometry(10.6, 1.08, 0.92),
    [metalMat, metalMat, metalMat, metalMat, signMat, signMat],
  );
  beam.position.set(0, 4.38, 0);
  beam.castShadow = true;
  group.add(beam);

  const topCap = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.16, 1.18), metalMat);
  topCap.position.set(0, 4.98, 0);
  topCap.castShadow = true;
  group.add(topCap);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.12, 0.98), brassMat);
  trim.position.set(0, 3.82, 0);
  group.add(trim);

  return group;
}

/**
 * Builds the exact Sabari Garden OSR Park (1257.29 sq.m / 10.05%),
 * external NE diagonal approach road, overhead water tank tower,
 * entrance gate arch, instanced perimeter trees, and TNEB street lights.
 */
export function buildLandscapeAndPark(maxAnisotropy: number): {
  group: THREE.Group;
  disposables: Array<{ dispose: () => void }>;
} {
  const group = new THREE.Group();
  group.name = 'sabari_landscape_and_park';
  const disposables: Array<{ dispose: () => void }> = [];

  const stoneTex = createStoneTexture(maxAnisotropy);
  disposables.push(stoneTex);

  const stoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    color: 0xffffff,
    roughness: 0.85,
    metalness: 0.02,
  });
  const parkGrassMat = new THREE.MeshStandardMaterial({
    color: 0x5c9466,
    roughness: 0.9,
    metalness: 0.0,
  });
  const parkLawnInnerMat = new THREE.MeshStandardMaterial({
    color: 0x73a877,
    roughness: 0.92,
    metalness: 0.0,
  });
  disposables.push(stoneMat, parkGrassMat, parkLawnInnerMat);

  // 1. Exact OSR Park polygon (1257.29 sq.m / 10.05%)
  const parkCurbGeo = createPolygonExtrusion(PARK_POLYGON_FT, 0.22, 0);
  const parkCurb = new THREE.Mesh(parkCurbGeo, stoneMat);
  parkCurb.position.y = 0.01;
  parkCurb.receiveShadow = true;
  group.add(parkCurb);
  disposables.push(parkCurbGeo);

  const parkLawnGeo = createPolygonExtrusion(PARK_POLYGON_FT, 0.14, 0.55);
  const parkLawn = new THREE.Mesh(parkLawnGeo, parkGrassMat);
  parkLawn.position.y = 0.15;
  parkLawn.receiveShadow = true;
  group.add(parkLawn);
  disposables.push(parkLawnGeo);

  // Inner park walking patch accent near pavilion
  const innerPatch = new THREE.Mesh(new THREE.BoxGeometry(22, 0.04, 14), parkLawnInnerMat);
  innerPatch.position.set(110 * FT_TO_M, 0.3, -184 * FT_TO_M);
  innerPatch.receiveShadow = true;
  group.add(innerPatch);
  disposables.push(innerPatch.geometry);

  // Pavilion inside the wide northern section of OSR Park
  const pavilion = buildCentralParkPavilion(maxAnisotropy);
  pavilion.position.set(126 * FT_TO_M, 0.28, -188 * FT_TO_M);
  group.add(pavilion);

  // Panchayat Overhead Water Tank landmark in the NW corner of OSR Park
  const tank = buildWaterTankTower();
  tank.position.set(44 * FT_TO_M, 0.28, -158 * FT_TO_M);
  group.add(tank);

  // Park signage sprite floating subtly above the OSR Park lawn
  const parkLabelTex = createRoadLabelSpriteTexture('OSR PARK', '1257.29 sq.m · 10.05%');
  const parkSpriteMat = new THREE.SpriteMaterial({ map: parkLabelTex, depthTest: false });
  const parkSprite = new THREE.Sprite(parkSpriteMat);
  parkSprite.scale.set(14, 14 * (104 / 512), 1);
  parkSprite.position.set(126 * FT_TO_M, 6.2, -206 * FT_TO_M);
  parkSprite.renderOrder = 14;
  group.add(parkSprite);
  disposables.push(parkLabelTex, parkSpriteMat);

  // 2. Entrance gate portal spanning the 33 ft North Cross Road between Plot 2 and Plot 3
  const gatehouse = buildEntranceGatehouse(maxAnisotropy);
  gatehouse.position.set(316 * FT_TO_M, 0, -111 * FT_TO_M);
  gatehouse.rotation.y = Math.PI / 2;
  group.add(gatehouse);

  // 3. Instanced trees inside OSR Park + framing the site perimeter (clear of Main Road & Bus Stop!)
  const f = FT_TO_M;
  const treeCoordsFt: Array<[number, number, number]> = [
    // Inside OSR Park
    [40, -182, 0.95], [68, -196, 1.05], [84, -148, 0.88],
    [164, -206, 1.08], [186, -184, 0.95], [202, -178, 0.86],
    [76, -178, 0.92], [150, -214, 1.02],
    // Outer greenbelt framing Sabari Garden cleanly outside all plot polygons & eastern Main Road
    [-310, -175, 1.35], [-290, -210, 1.25], [-220, -215, 1.3], [-145, -215, 1.28],
    [-65, -220, 1.35], [10, -238, 1.36], [120, -268, 1.38], [185, -280, 1.3],
    [292, -310, 1.35], [375, -210, 1.38], [412, -118, 1.4], [412, -32, 1.35],
    [358, 38, 1.34], [322, 108, 1.3], [312, 232, 1.36], [132, 248, 1.18],
    [76, 236, 1.22], [-40, 235, 1.3], [-120, 240, 1.35], [-200, 245, 1.32],
    [-285, 230, 1.38], [-315, 145, 1.35], [-312, 45, 1.28], [-315, -55, 1.32],
    [-305, -135, 1.22],
  ];

  const count = treeCoordsFt.length;
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 2.5, 7);
  trunkGeo.translate(0, 1.25, 0);
  const crownLowerGeo = new THREE.IcosahedronGeometry(2.2, 1);
  crownLowerGeo.translate(0, 3.5, 0);
  const crownUpperGeo = new THREE.IcosahedronGeometry(1.55, 1);
  crownUpperGeo.translate(0.18, 5.1, -0.12);

  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x6b5643,
    roughness: 0.92,
    metalness: 0.0,
  });
  const crownMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.0,
  });
  disposables.push(trunkGeo, crownLowerGeo, crownUpperGeo, trunkMat, crownMat);

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  const crownsLower = new THREE.InstancedMesh(crownLowerGeo, crownMat, count);
  const crownsUpper = new THREE.InstancedMesh(crownUpperGeo, crownMat, count);
  trunks.castShadow = true;
  crownsLower.castShadow = true;
  crownsUpper.castShadow = true;

  const dummy = new THREE.Object3D();
  const palette = [0x4c6e46, 0x5d7f51, 0x3f613f, 0x698856, 0x53754a];
  const color = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const [txFt, tzFt, baseScale] = treeCoordsFt[i];
    const jitter = 0.92 + ((i * 37) % 17) * 0.01;
    const s = baseScale * jitter;
    const isParkTree = i < 8;

    dummy.position.set(txFt * f, isParkTree ? 0.28 : 0, tzFt * f);
    dummy.rotation.set(0, (i * 1.618) % (Math.PI * 2), 0);
    dummy.scale.set(s, s * (0.95 + ((i * 13) % 10) * 0.02), s);
    dummy.updateMatrix();

    trunks.setMatrixAt(i, dummy.matrix);
    crownsLower.setMatrixAt(i, dummy.matrix);
    crownsUpper.setMatrixAt(i, dummy.matrix);

    color.setHex(palette[i % palette.length]);
    crownsLower.setColorAt(i, color);
    color.offsetHSL(0.01, 0.02, 0.05);
    crownsUpper.setColorAt(i, color);
  }

  trunks.instanceMatrix.needsUpdate = true;
  crownsLower.instanceMatrix.needsUpdate = true;
  crownsUpper.instanceMatrix.needsUpdate = true;
  if (crownsLower.instanceColor) crownsLower.instanceColor.needsUpdate = true;
  if (crownsUpper.instanceColor) crownsUpper.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  crownsLower.computeBoundingSphere();
  crownsUpper.computeBoundingSphere();

  group.add(trunks, crownsLower, crownsUpper);

  // 5. TNEB Street Light Poles lining the 33 ft tar roads (matching Brochure Amenity #4)
  const lampPositionsFt: Array<[number, number]> = [
    [-19, -125], [19, -125], [-19, 3], [19, 3], [-19, 136], [19, 136],
    [-190, -125], [-100, -125], [115, -125], [220, -125], [285, -125],
    [-190, 4], [-100, 4], [100, 4], [195, 4],
    [-190, 136], [-100, 136], [100, 136], [185, 136],
  ];
  const poleGeo = new THREE.CylinderGeometry(0.08, 0.11, 4.1, 7);
  poleGeo.translate(0, 2.05, 0);
  const headGeo = new THREE.BoxGeometry(0.45, 0.16, 0.45);
  headGeo.translate(0, 4.15, 0);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2a2e33, roughness: 0.4, metalness: 0.72 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xf7e7c1,
    emissive: 0xf2c979,
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });
  disposables.push(poleGeo, headGeo, poleMat, bulbMat);

  const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampPositionsFt.length);
  const heads = new THREE.InstancedMesh(headGeo, bulbMat, lampPositionsFt.length);
  for (let i = 0; i < lampPositionsFt.length; i++) {
    const [lx, lz] = lampPositionsFt[i];
    dummy.position.set(lx * f, 0, lz * f);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poles.setMatrixAt(i, dummy.matrix);
    heads.setMatrixAt(i, dummy.matrix);
  }
  poles.instanceMatrix.needsUpdate = true;
  heads.instanceMatrix.needsUpdate = true;
  poles.computeBoundingSphere();
  heads.computeBoundingSphere();
  group.add(poles, heads);

  return { group, disposables };
}

/**
 * Builds a minimalist contemporary villa massing preview fitted inside the plot's buildable envelope.
 */
export function buildVillaMassing(plot: Plot): THREE.Group {
  const group = new THREE.Group();
  const buildable = getPlotBuildableRectFt(plot);

  const maxW = Math.max(1.8, buildable.widthFt * FT_TO_M * 0.84);
  const maxD = Math.max(1.8, buildable.depthFt * FT_TO_M * 0.84);
  const offsetX = buildable.offsetXFt * FT_TO_M;
  const offsetZ = buildable.offsetZFt * FT_TO_M;

  const plasterMat = new THREE.MeshStandardMaterial({
    color: plot.isCommercial ? 0xeee4d2 : 0xf3f0ea,
    roughness: 0.78,
    metalness: 0.02,
  });
  const stonePlinthMat = new THREE.MeshStandardMaterial({
    color: 0xc8c2b7,
    roughness: 0.88,
    metalness: 0.0,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b5663,
    roughness: 0.14,
    metalness: 0.2,
    transparent: true,
    opacity: 0.82,
    clearcoat: 0.9,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: plot.isCommercial ? 0x56396b : 0x3b4047,
    roughness: 0.48,
    metalness: 0.3,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(maxW, 0.3, maxD), stonePlinthMat);
  plinth.position.set(offsetX, 0.15, offsetZ);
  group.add(plinth);

  const gW = maxW * 0.9;
  const gD = maxD * 0.84;
  const ground = new THREE.Mesh(new THREE.BoxGeometry(gW, 2.5, gD), plasterMat);
  ground.position.set(offsetX, 1.55, offsetZ);
  ground.castShadow = true;
  group.add(ground);

  const glassBand = new THREE.Mesh(
    new THREE.BoxGeometry(gW + 0.06, 1.25, gD * 0.65),
    glassMat,
  );
  glassBand.position.set(offsetX, 1.48, offsetZ);
  group.add(glassBand);

  const uW = gW * 0.78;
  const uD = gD * 0.7;
  const upper = new THREE.Mesh(new THREE.BoxGeometry(uW, 2.15, uD), plasterMat);
  upper.position.set(offsetX, 3.88, offsetZ);
  upper.castShadow = true;
  group.add(upper);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(uW + 0.28, 0.22, uD + 0.28), roofMat);
  roof.position.set(offsetX, 5.05, offsetZ);
  group.add(roof);

  return group;
}

/**
 * Builds crisp 3D dimension lines with perpendicular end ticks and measurement sprites.
 */
export function buildPlotDimensionGuides(
  plot: Plot,
  unit: UnitSystem,
  emphasized: boolean,
): THREE.Group {
  const group = new THREE.Group();
  const halfX = (plot.sizeXFt * FT_TO_M) / 2;
  const halfZ = (plot.sizeZFt * FT_TO_M) / 2;
  const y = 0.42;
  const offset = emphasized ? 1.2 : 0.55;
  const tickLen = emphasized ? 0.45 : 0.24;

  const lineColor = emphasized ? 0x181a1f : 0x2c3b33;
  const lineMat = new THREE.LineBasicMaterial({ color: lineColor });

  const makeLine = (pts: THREE.Vector3[]) => {
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    return new THREE.Line(geo, lineMat);
  };

  const zSign = plot.roadSide === 'north' ? -1 : 1;
  const zEdge = zSign * (halfZ + offset);
  group.add(makeLine([new THREE.Vector3(-halfX, y, zEdge), new THREE.Vector3(halfX, y, zEdge)]));
  group.add(makeLine([new THREE.Vector3(-halfX, y, zEdge - tickLen), new THREE.Vector3(-halfX, y, zEdge + tickLen)]));
  group.add(makeLine([new THREE.Vector3(halfX, y, zEdge - tickLen), new THREE.Vector3(halfX, y, zEdge + tickLen)]));

  const xSign = plot.roadSide === 'west' ? -1 : 1;
  const xEdge = xSign * (halfX + offset);
  group.add(makeLine([new THREE.Vector3(xEdge, y, -halfZ), new THREE.Vector3(xEdge, y, halfZ)]));
  group.add(makeLine([new THREE.Vector3(xEdge - tickLen, y, -halfZ), new THREE.Vector3(xEdge + tickLen, y, -halfZ)]));
  group.add(makeLine([new THREE.Vector3(xEdge - tickLen, y, halfZ), new THREE.Vector3(xEdge + tickLen, y, halfZ)]));

  const texX = createDimensionSpriteTexture(formatLength(plot.frontageFt, unit), emphasized);
  const spriteMatX = new THREE.SpriteMaterial({ map: texX, depthTest: !emphasized });
  const spriteX = new THREE.Sprite(spriteMatX);
  const scaleX = emphasized ? 4.2 : 2.1;
  spriteX.scale.set(scaleX, scaleX * (80 / 256), 1);
  spriteX.position.set(0, y + (emphasized ? 0.9 : 0.35), zEdge);
  spriteX.renderOrder = emphasized ? 20 : 10;
  group.add(spriteX);

  const texZ = createDimensionSpriteTexture(formatLength(plot.depthFt, unit), emphasized);
  const spriteMatZ = new THREE.SpriteMaterial({ map: texZ, depthTest: !emphasized });
  const spriteZ = new THREE.Sprite(spriteMatZ);
  spriteZ.scale.set(scaleX, scaleX * (80 / 256), 1);
  spriteZ.position.set(xEdge, y + (emphasized ? 0.9 : 0.35), 0);
  spriteZ.renderOrder = emphasized ? 20 : 10;
  group.add(spriteZ);

  return group;
}

export function disposeObjectTree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        const std = m as THREE.MeshStandardMaterial & { map?: THREE.Texture | null };
        if (std.map) std.map.dispose();
        m.dispose();
      }
    }
  });
}
