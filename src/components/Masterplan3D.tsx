import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  CameraDragMode,
  CameraPreset,
  LightingMode,
  Plot,
  PlotStatus,
  RoadSegment,
  SketchReference,
  UnitSystem,
} from '../types/plot';
import {
  clampPanTarget,
  computeMasterplanPanBounds,
  getCanvasCursor,
  isClickWithinThreshold,
} from '../utils/cameraControls';
import {
  formatCents,
  FT_TO_M,
  formatCurrency,
  formatDimensions,
  formatLength,
  getPlotAreaSqFt,
  getPlotBuildableRectFt,
  getPlotPricing,
} from '../utils/plotMath';
import {
  buildLandscapeAndPark,
  buildPlotDimensionGuides,
  buildVillaMassing,
  createPolygonExtrusion,
  disposeObjectTree,
} from '../scene/architecture';
import { buildMainRoadAndLife } from '../scene/trafficAndBusStop';
import {
  createAsphaltTextures,
  createCompassTexture,
  createGrassTextures,
  createPlotLabelTexture,
  createRoadLabelSpriteTexture,
  createStoneTexture,
} from '../scene/textures';

interface Masterplan3DProps {
  plots: Plot[];
  roads: RoadSegment[];
  sketchOverlay: SketchReference | null;
  selectedPlotId: string | null;
  statusFilter: 'all' | PlotStatus;
  facingFilter?: string;
  cornerOnly?: boolean;
  maxBudget?: number | null;
  unit: UnitSystem;
  showDimensions: boolean;
  showSetbacks: boolean;
  showMassing: boolean;
  lightingMode: LightingMode;
  cameraPreset: CameraPreset;
  cameraCommandSeq: number;
  dragMode?: CameraDragMode;
  onSelectPlot: (plotId: string | null) => void;
}

interface PlotVisualNode {
  plot: Plot;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  slabMesh: THREE.Mesh;
  slabMat: THREE.MeshStandardMaterial;
  borderMat: THREE.MeshStandardMaterial;
  labelMesh: THREE.Mesh;
  labelMat: THREE.MeshBasicMaterial;
  setbackGroup: THREE.Group;
  massingGroup: THREE.Group;
  dimGroup: THREE.Group;
  currentLift: number;
  targetLift: number;
}

const STATUS_COLORS: Record<PlotStatus, { fill: number; edge: number; dim: number }> = {
  available: { fill: 0x3f835e, edge: 0x1b4332, dim: 0x9ab0a2 },
  reserved: { fill: 0xc99242, edge: 0x8a5a18, dim: 0xc7bba8 },
  sold: { fill: 0x8f969e, edge: 0x5c626a, dim: 0xb7bbc0 },
};

const COMMERCIAL_FILL = 0x6f4282;
const COMMERCIAL_EDGE = 0x452454;

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

function detectSoftwareGl(): boolean {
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

export function Masterplan3D({
  plots,
  roads,
  sketchOverlay,
  selectedPlotId,
  statusFilter,
  facingFilter = 'all',
  cornerOnly = false,
  maxBudget = null,
  unit,
  showDimensions,
  showSetbacks,
  showMassing,
  lightingMode,
  cameraPreset,
  cameraCommandSeq,
  dragMode = 'pan',
  onSelectPlot,
}: Masterplan3DProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [hoveredInfo, setHoveredInfo] = useState<{
    plot: Plot;
    x: number;
    y: number;
    maxLeft: number;
  } | null>(null);

  const onSelectPlotRef = useRef(onSelectPlot);
  onSelectPlotRef.current = onSelectPlot;

  const sceneApiRef = useRef<{
    syncState: (opts: {
      selectedPlotId: string | null;
      statusFilter: 'all' | PlotStatus;
      facingFilter: string;
      cornerOnly: boolean;
      maxBudget: number | null;
      unit: UnitSystem;
      showDimensions: boolean;
      showSetbacks: boolean;
      showMassing: boolean;
      lightingMode: LightingMode;
      dragMode: CameraDragMode;
    }) => void;
    flyToPreset: (preset: CameraPreset, plotId: string | null) => void;
    applySketchOverlay: (overlay: SketchReference | null) => void;
  } | null>(null);

  const latestStateRef = useRef({
    selectedPlotId,
    statusFilter,
    facingFilter,
    cornerOnly,
    maxBudget,
    unit,
    showDimensions,
    showSetbacks,
    showMassing,
    lightingMode,
    dragMode,
  });
  latestStateRef.current = {
    selectedPlotId,
    statusFilter,
    facingFilter,
    cornerOnly,
    maxBudget,
    unit,
    showDimensions,
    showSetbacks,
    showMassing,
    lightingMode,
    dragMode,
  };
  const latestSketchRef = useRef<SketchReference | null>(sketchOverlay);
  latestSketchRef.current = sketchOverlay;

  // Mount Three.js renderer and scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL is unavailable in this browser context. Use the Plot Ledger below to explore all dimensions.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.setAttribute('aria-label', 'Interactive 3D real estate masterplan showing plots and dimensions');
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    const width = container.clientWidth || 1280;
    const height = container.clientHeight || 700;
    renderer.setSize(width, height, false);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe6ecef);

    // Mandatory studio PMREM environment reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Camera framed to showcase all 96 plots + 2 shops + eastern Main Road past Plots 1,2,3 down to Plot 31 Bus Stop
    const initialAspect = width / height;
    const getPortraitScale = (asp: number) =>
      asp < 1 ? Math.min(2.15, Math.max(1.0, 1.32 / Math.max(0.55, asp))) : 1;
    const applyFog = (mode: LightingMode, asp: number) => {
      const fogScale = Math.max(1, getPortraitScale(asp));
      if (mode === 'golden') {
        scene.fog = new THREE.Fog(0xebd9c3, 390 * fogScale, 980 * fogScale);
      } else {
        scene.fog = new THREE.Fog(0xe6ecef, 420 * fogScale, 1050 * fogScale);
      }
    };
    applyFog(latestStateRef.current.lightingMode, initialAspect);
    const portraitScale = getPortraitScale(initialAspect);
    const camera = new THREE.PerspectiveCamera(40, initialAspect, 0.5, 2200);
    const overviewBaseX = 148;
    const overviewBaseY = 160;
    const overviewBaseZ = 218;
    const overviewTarget = new THREE.Vector3(22, 0, -4);
    camera.position.set(
      overviewTarget.x + (overviewBaseX - overviewTarget.x) * portraitScale,
      overviewBaseY * portraitScale,
      overviewTarget.z + (overviewBaseZ - overviewTarget.z) * portraitScale,
    );

    const panBounds = computeMasterplanPanBounds(plots, roads);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(overviewTarget);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.enablePan = true;
    controls.enableRotate = true;
    controls.enableZoom = true;
    controls.screenSpacePanning = false;
    controls.panSpeed = 1.1;
    controls.rotateSpeed = 0.78;
    controls.zoomSpeed = 1.05;
    controls.minDistance = 14;
    controls.maxDistance = 760;
    controls.maxPolarAngle = Math.PI / 2 - 0.08;
    controls.minPolarAngle = 0.05;

    const applyDragMode = (mode: CameraDragMode) => {
      if (mode === 'orbit') {
        controls.mouseButtons = {
          LEFT: THREE.MOUSE.ROTATE,
          MIDDLE: THREE.MOUSE.DOLLY,
          RIGHT: THREE.MOUSE.PAN,
        };
        controls.touches = {
          ONE: THREE.TOUCH.ROTATE,
          TWO: THREE.TOUCH.DOLLY_PAN,
        };
      } else {
        controls.mouseButtons = {
          LEFT: THREE.MOUSE.PAN,
          MIDDLE: THREE.MOUSE.DOLLY,
          RIGHT: THREE.MOUSE.ROTATE,
        };
        controls.touches = {
          ONE: THREE.TOUCH.PAN,
          TWO: THREE.TOUCH.DOLLY_ROTATE,
        };
      }
    };
    applyDragMode(latestStateRef.current.dragMode);
    controls.update();

    const syncDebugAttributes = () => {
      const el = wrapperRef.current;
      if (!el) return;
      el.dataset.targetX = controls.target.x.toFixed(1);
      el.dataset.targetZ = controls.target.z.toFixed(1);
      el.dataset.camX = camera.position.x.toFixed(1);
      el.dataset.camZ = camera.position.z.toFixed(1);
    };
    syncDebugAttributes();

    // Balanced warm/cool lighting rig (1 shadow-casting key light)
    const hemiLight = new THREE.HemisphereLight(0xdce8f2, 0x8d8974, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.55);
    keyLight.position.set(110, 145, 92);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 25;
    keyLight.shadow.camera.far = 450;
    const sBound = 165;
    keyLight.shadow.camera.left = -sBound;
    keyLight.shadow.camera.right = sBound;
    keyLight.shadow.camera.top = sBound;
    keyLight.shadow.camera.bottom = -sBound;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xc2d8ee, 0.45);
    rimLight.position.set(-100, 62, -110);
    scene.add(rimLight);

    // Track disposable textures/geometries created at root level
    const rootDisposables: Array<{ dispose: () => void }> = [];

    // Continuous surrounding outdoor terrain plane (never a floating box)
    const grass = createGrassTextures(maxAnisotropy);
    rootDisposables.push(grass.map, grass.bumpMap);
    const groundGeo = new THREE.PlaneGeometry(920, 920);
    const groundMat = new THREE.MeshStandardMaterial({
      map: grass.map,
      bumpMap: grass.bumpMap,
      bumpScale: 0.06,
      color: 0xffffff,
      roughness: 0.94,
      metalness: 0.0,
    });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.position.y = -0.02;
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);
    rootDisposables.push(groundGeo, groundMat);

    // Road network (Boulevard loop + Grand Entrance Avenue)
    const asphalt = createAsphaltTextures(maxAnisotropy);
    const stoneTex = createStoneTexture(maxAnisotropy);
    rootDisposables.push(asphalt.map, asphalt.bumpMap, stoneTex);

    const asphaltMat = new THREE.MeshStandardMaterial({
      map: asphalt.map,
      bumpMap: asphalt.bumpMap,
      bumpScale: 0.04,
      color: 0xffffff,
      roughness: 0.86,
      metalness: 0.03,
    });
    const sidewalkMat = new THREE.MeshStandardMaterial({
      map: stoneTex,
      color: 0xffffff,
      roughness: 0.85,
      metalness: 0.02,
    });
    const stripeMat = new THREE.MeshBasicMaterial({
      color: 0xe6e1d5,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    rootDisposables.push(asphaltMat, sidewalkMat, stripeMat);

    const roadDimGroup = new THREE.Group();
    roadDimGroup.name = 'road_dimensions';
    roadDimGroup.visible = false;
    scene.add(roadDimGroup);

    const addRoadSegment = (road: RoadSegment) => {
      const isEW = road.orientation === 'east-west';
      const rw = (isEW ? road.lengthFt : road.widthFt) * FT_TO_M;
      const rd = (isEW ? road.widthFt : road.lengthFt) * FT_TO_M;
      const rx = road.centerXFt * FT_TO_M;
      const rz = road.centerZFt * FT_TO_M;

      // Sidewalk bed
      const swGeo = new THREE.BoxGeometry(rw, 0.08, rd);
      const sw = new THREE.Mesh(swGeo, sidewalkMat);
      sw.position.set(rx, 0.03, rz);
      sw.receiveShadow = true;
      scene.add(sw);
      rootDisposables.push(swGeo);

      // Asphalt carriageway inset cleanly on top
      const inset = Math.min(2.4, Math.min(rw, rd) * 0.25);
      const aGeo = new THREE.BoxGeometry(
        isEW ? rw : Math.max(0.5, rw - inset),
        0.04,
        isEW ? Math.max(0.5, rd - inset) : rd,
      );
      const a = new THREE.Mesh(aGeo, asphaltMat);
      a.position.set(rx, 0.08, rz);
      a.receiveShadow = true;
      scene.add(a);
      rootDisposables.push(aGeo);

      // Subtle dashed centerline
      const lengthM = Math.max(2, (isEW ? rw : rd) - 4);
      const dashCount = Math.max(2, Math.floor(lengthM / 5));
      const dashGeo = isEW
        ? new THREE.PlaneGeometry(Math.min(2.1, lengthM / dashCount * 0.6), 0.22)
        : new THREE.PlaneGeometry(0.22, Math.min(2.1, lengthM / dashCount * 0.6));
      dashGeo.rotateX(-Math.PI / 2);
      const step = lengthM / dashCount;
      for (let i = 0; i < dashCount; i++) {
        const dash = new THREE.Mesh(dashGeo, stripeMat);
        const offset = -lengthM / 2 + step * (i + 0.5);
        dash.position.set(rx + (isEW ? offset : 0), 0.115, rz + (isEW ? 0 : offset));
        scene.add(dash);
      }
      rootDisposables.push(dashGeo);
    };

    for (const road of roads) {
      addRoadSegment(road);
    }

    const rebuildRoadDimensions = (targetUnit: UnitSystem) => {
      disposeObjectTree(roadDimGroup);
      roadDimGroup.clear();
      for (const road of roads) {
        const sizeLabel = `${formatLength(road.widthFt, targetUnit, 0)} wide × ${formatLength(road.lengthFt, targetUnit, 0)} long`;
        const tex = createRoadLabelSpriteTexture(road.name, sizeLabel);
        const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false });
        const sprite = new THREE.Sprite(mat);
        sprite.scale.set(8.4, 8.4 * (104 / 512), 1);
        sprite.position.set(road.centerXFt * FT_TO_M, 0.95, road.centerZFt * FT_TO_M);
        sprite.renderOrder = 15;
        roadDimGroup.add(sprite);
      }
      roadDimGroup.userData.unitKey = targetUnit;
    };

    // Sketch underlay ground plane (updated independently without rebuilding WebGL scene)
    const sketchGeo = new THREE.PlaneGeometry(1, 1);
    sketchGeo.rotateX(-Math.PI / 2);
    const sketchMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const sketchMesh = new THREE.Mesh(sketchGeo, sketchMat);
    sketchMesh.position.set(0, 0.015, 0);
    sketchMesh.visible = false;
    sketchMesh.renderOrder = 1;
    scene.add(sketchMesh);
    rootDisposables.push(sketchGeo, sketchMat);

    const textureLoader = new THREE.TextureLoader();
    let loadedSketchUrl: string | null = null;
    let loadedSketchTex: THREE.Texture | null = null;

    // Compass Rose medallion inlaid near entrance plaza
    const compassTex = createCompassTexture(maxAnisotropy);
    const compassGeo = new THREE.PlaneGeometry(8.5, 8.5);
    compassGeo.rotateX(-Math.PI / 2);
    const compassMat = new THREE.MeshBasicMaterial({
      map: compassTex,
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const compassMesh = new THREE.Mesh(compassGeo, compassMat);
    compassMesh.position.set(-66, 0.14, -64);
    scene.add(compassMesh);
    rootDisposables.push(compassTex, compassGeo, compassMat);

    // Sabari Garden OSR Park (1257.29 sq.m), water tank, entrance arch, NE approach road & TNEB lamps
    const landscape = buildLandscapeAndPark(maxAnisotropy);
    scene.add(landscape.group);

    // Northern sketched Main Road, Bus Stop Shelter, Mini-Bus, plying cars & walking pedestrians
    const traffic = buildMainRoadAndLife(maxAnisotropy);
    scene.add(traffic.group);

    // Build all interactive plots (exact polygons when surveyed, rectangles for custom developer plots)
    const plotNodes = new Map<string, PlotVisualNode>();
    const hitMeshes: THREE.Mesh[] = [];
    let currentUnit: UnitSystem = latestStateRef.current.unit;
    let hoveredPlotId: string | null = null;

    for (const plot of plots) {
      const group = new THREE.Group();
      group.name = `plot_${plot.id}`;
      const wx = plot.sizeXFt * FT_TO_M;
      const wz = plot.sizeZFt * FT_TO_M;
      const hasPoly = Boolean(plot.polygonFt && plot.polygonFt.length >= 3);
      group.position.set(plot.centerXFt * FT_TO_M, 0, plot.centerZFt * FT_TO_M);

      // Compute polygon points shifted relative to plot center when present
      const localPoly = hasPoly
        ? plot.polygonFt!.map(([px, pz]) => [px - plot.centerXFt, pz - plot.centerZFt] as const)
        : null;

      // Limestone curb parcel border
      const borderMat = new THREE.MeshStandardMaterial({
        color: 0xe9e4da,
        roughness: 0.85,
        metalness: 0.02,
      });
      const borderGeo = localPoly
        ? createPolygonExtrusion(localPoly, 0.22, 0)
        : new THREE.BoxGeometry(wx - 0.14, 0.22, wz - 0.14);
      const borderMesh = new THREE.Mesh(borderGeo, borderMat);
      borderMesh.position.y = localPoly ? 0 : 0.11;
      borderMesh.receiveShadow = true;
      group.add(borderMesh);

      // Status-tinted plot turf surface inset inside curb (commercial shops get distinct plum hue)
      const palette = STATUS_COLORS[plot.status];
      const baseFill = plot.isCommercial && plot.status === 'available' ? COMMERCIAL_FILL : palette.fill;
      const slabMat = new THREE.MeshStandardMaterial({
        color: baseFill,
        roughness: 0.82,
        metalness: 0.02,
      });
      const slabGeo = localPoly
        ? createPolygonExtrusion(localPoly, 0.18, 0.24)
        : new THREE.BoxGeometry(Math.max(0.5, wx - 0.52), 0.18, Math.max(0.5, wz - 0.52));
      const slabMesh = new THREE.Mesh(slabGeo, slabMat);
      slabMesh.position.y = localPoly ? 0.08 : 0.16;
      slabMesh.castShadow = !isSoftwareGl;
      slabMesh.receiveShadow = true;
      group.add(slabMesh);

      // Raycast hit proxy mesh (matches polygon accurately when present)
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      const hitGeo = localPoly
        ? createPolygonExtrusion(localPoly, 1.35, 0)
        : new THREE.BoxGeometry(wx - 0.08, 1.35, wz - 0.08);
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.y = localPoly ? 0 : 0.6;
      hitMesh.userData.plotId = plot.id;
      group.add(hitMesh);
      hitMeshes.push(hitMesh);

      // Ground plot ID badge (scaled cleanly so 14–15 ft plots stay crisp!)
      const labelTex = createPlotLabelTexture(
        plot.isCommercial ? `SHOP ${plot.id}` : plot.id,
        `${Math.round(plot.frontageFt)}×${Math.round(plot.depthFt)} ft`,
        plot.status,
        maxAnisotropy,
        false,
      );
      const labelMat = new THREE.MeshBasicMaterial({
        map: labelTex,
        transparent: true,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      const minSpan = Math.min(wx, wz);
      const labelW = Math.min(Math.max(2.9, wx * 0.8), Math.max(3.4, minSpan * 0.96), 7.4);
      const labelGeo = new THREE.PlaneGeometry(labelW, labelW * 0.5);
      labelGeo.rotateX(-Math.PI / 2);
      const labelMesh = new THREE.Mesh(labelGeo, labelMat);
      labelMesh.position.y = 0.29;
      group.add(labelMesh);

      // Setback buildable envelope overlay (hugs true polygon on slanted/splayed plots)
      const setbackGroup = new THREE.Group();
      if (localPoly) {
        const polyInsetM = Math.min(1.5, Math.max(0.7, minSpan * 0.1));
        const sbGeo = createPolygonExtrusion(localPoly, 0.04, polyInsetM);
        const sbEdges = new THREE.EdgesGeometry(sbGeo, 20);
        const sbLine = new THREE.LineSegments(
          sbEdges,
          new THREE.LineBasicMaterial({ color: 0xffffff }),
        );
        sbLine.position.y = 0.29;
        setbackGroup.add(sbLine);

        const sbFillMat = new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.22,
          depthWrite: false,
        });
        const sbFill = new THREE.Mesh(sbGeo, sbFillMat);
        sbFill.position.y = 0.285;
        setbackGroup.add(sbFill);
      } else {
        const buildable = getPlotBuildableRectFt(plot);
        const bw = buildable.widthFt * FT_TO_M;
        const bd = buildable.depthFt * FT_TO_M;
        const bx = buildable.offsetXFt * FT_TO_M;
        const bz = buildable.offsetZFt * FT_TO_M;
        const rectGeo = new THREE.BoxGeometry(bw, 0.08, bd);
        const rectEdges = new THREE.EdgesGeometry(rectGeo);
        const rectLine = new THREE.LineSegments(
          rectEdges,
          new THREE.LineBasicMaterial({ color: 0xffffff }),
        );
        rectLine.position.set(bx, 0.33, bz);
        setbackGroup.add(rectLine);
        rectGeo.dispose();

        const setbackFill = new THREE.Mesh(
          new THREE.PlaneGeometry(bw, bd).rotateX(-Math.PI / 2),
          new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.24,
            depthWrite: false,
          }),
        );
        setbackFill.position.set(bx, 0.31, bz);
        setbackGroup.add(setbackFill);
      }
      setbackGroup.visible = false;
      group.add(setbackGroup);

      // Architectural villa massing preview
      const massingGroup = buildVillaMassing(plot);
      massingGroup.position.y = 0.27;
      massingGroup.visible = false;
      group.add(massingGroup);

      // 3D dimension callouts
      const dimGroup = buildPlotDimensionGuides(plot, currentUnit, false);
      dimGroup.visible = false;
      group.add(dimGroup);

      scene.add(group);
      plotNodes.set(plot.id, {
        plot,
        group,
        hitMesh,
        slabMesh,
        slabMat,
        borderMat,
        labelMesh,
        labelMat,
        setbackGroup,
        massingGroup,
        dimGroup,
        currentLift: 0,
        targetLift: 0,
      });
    }

    // On-demand render scheduler with software-WebGL afterDraw fence polling
    let disposed = false;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();
    let simTime = 0;

    // Smooth camera preset transition state
    let camTransitionActive = false;
    const camGoalPos = new THREE.Vector3();
    const camGoalTarget = new THREE.Vector3();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        let needsMoreFrames = false;

        // Smoothly animate bus, plying cars & walking pedestrians on GPU browsers
        if (!isSoftwareGl) {
          simTime += dt;
          traffic.update(simTime);
          needsMoreFrames = true;
        }

        // Animate smooth plot lifts
        for (const node of plotNodes.values()) {
          const diff = node.targetLift - node.currentLift;
          if (Math.abs(diff) > 0.005) {
            node.currentLift = isSoftwareGl
              ? node.targetLift
              : THREE.MathUtils.damp(node.currentLift, node.targetLift, 11, dt);
            node.group.position.y = node.currentLift;
            if (!isSoftwareGl) needsMoreFrames = true;
          } else {
            node.currentLift = node.targetLift;
            node.group.position.y = node.targetLift;
          }
        }

        // Smooth camera fly-to transition
        if (camTransitionActive) {
          if (isSoftwareGl) {
            camera.position.copy(camGoalPos);
            controls.target.copy(camGoalTarget);
            camTransitionActive = false;
          } else {
            camera.position.lerp(camGoalPos, 1 - Math.exp(-6 * dt));
            controls.target.lerp(camGoalTarget, 1 - Math.exp(-6 * dt));
            if (
              camera.position.distanceTo(camGoalPos) < 0.15 &&
              controls.target.distanceTo(camGoalTarget) < 0.15
            ) {
              camera.position.copy(camGoalPos);
              controls.target.copy(camGoalTarget);
              camTransitionActive = false;
            } else {
              needsMoreFrames = true;
            }
          }
        }

        controls.update();
        const clamped = clampPanTarget(
          controls.target.x,
          controls.target.y,
          controls.target.z,
          panBounds,
        );
        if (clamped.clamped) {
          controls.target.set(clamped.x, clamped.y, clamped.z);
          camera.position.x += clamped.dx;
          camera.position.y += clamped.dy;
          camera.position.z += clamped.dz;
        }
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMoreFrames) {
            requestRender();
          }
        };
        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    }

    let isDragging = false;
    const updateCursor = () => {
      renderer.domElement.style.cursor = getCanvasCursor({
        dragMode: latestStateRef.current.dragMode,
        isDragging,
        isHoveringPlot: hoveredPlotId !== null,
      });
    };

    // Cancel camera preset transition immediately on user drag/zoom
    const handleControlsStart = () => {
      camTransitionActive = false;
      isDragging = true;
      setHoveredInfo(null);
      updateCursor();
    };
    const handleControlsEnd = () => {
      isDragging = false;
      updateCursor();
      syncDebugAttributes();
    };
    const handleWindowPointerReset = () => {
      if (isDragging) {
        isDragging = false;
        updateCursor();
      }
    };
    controls.addEventListener('start', handleControlsStart);
    controls.addEventListener('end', handleControlsEnd);
    controls.addEventListener('change', requestRender);
    window.addEventListener('pointerup', handleWindowPointerReset);
    window.addEventListener('pointercancel', handleWindowPointerReset);

    // Sync React visual state cleanly into the 3D scene without remounting
    const syncState = (opts: {
      selectedPlotId: string | null;
      statusFilter: 'all' | PlotStatus;
      facingFilter: string;
      cornerOnly: boolean;
      maxBudget: number | null;
      unit: UnitSystem;
      showDimensions: boolean;
      showSetbacks: boolean;
      showMassing: boolean;
      lightingMode: LightingMode;
      dragMode: CameraDragMode;
    }) => {
      applyDragMode(opts.dragMode);
      updateCursor();
      // Lighting mood update
      if (opts.lightingMode === 'golden') {
        scene.background = new THREE.Color(0xebd9c3);
        keyLight.color.setHex(0xffd29d);
        keyLight.intensity = 1.8;
        keyLight.position.set(-120, 74, 96);
        hemiLight.color.setHex(0xf2d9c2);
        hemiLight.groundColor.setHex(0x6e6250);
        hemiLight.intensity = 0.72;
        renderer.toneMappingExposure = 1.04;
      } else {
        scene.background = new THREE.Color(0xe6ecef);
        keyLight.color.setHex(0xfff1dc);
        keyLight.intensity = 1.55;
        keyLight.position.set(110, 145, 92);
        hemiLight.color.setHex(0xdce8f2);
        hemiLight.groundColor.setHex(0x8d8974);
        hemiLight.intensity = 0.85;
        renderer.toneMappingExposure = 1.06;
      }
      applyFog(opts.lightingMode, camera.aspect);

      const unitChanged = opts.unit !== currentUnit;
      currentUnit = opts.unit;

      if (opts.showDimensions && roadDimGroup.userData.unitKey !== opts.unit) {
        rebuildRoadDimensions(opts.unit);
      }
      roadDimGroup.visible = opts.showDimensions;

      for (const node of plotNodes.values()) {
        const isSelected = node.plot.id === opts.selectedPlotId;
        const isHovered = node.plot.id === hoveredPlotId;
        const matchesStatus =
          opts.statusFilter === 'all' || node.plot.status === opts.statusFilter;
        const matchesFacing =
          opts.facingFilter === 'all' ||
          node.plot.facing.toLowerCase().includes(opts.facingFilter.toLowerCase());
        const matchesCorner = !opts.cornerOnly || node.plot.isCorner;
        const matchesBudget =
          opts.maxBudget === null || getPlotPricing(node.plot).totalPrice <= opts.maxBudget;
        const matchesFilter = matchesStatus && matchesFacing && matchesCorner && matchesBudget;

        const pal = STATUS_COLORS[node.plot.status];
        const fillHex = node.plot.isCommercial && node.plot.status === 'available' ? COMMERCIAL_FILL : pal.fill;
        const edgeHex = node.plot.isCommercial && node.plot.status === 'available' ? COMMERCIAL_EDGE : pal.edge;
        if (!matchesFilter && !isSelected) {
          node.slabMat.color.setHex(pal.dim);
          node.borderMat.color.setHex(0xd6d4ce);
          node.slabMat.emissive.setHex(0x000000);
          node.targetLift = 0;
        } else if (isSelected) {
          node.slabMat.color.setHex(fillHex);
          node.borderMat.color.setHex(0x181a1f);
          node.slabMat.emissive.setHex(edgeHex);
          node.slabMat.emissiveIntensity = 0.25;
          node.targetLift = 0.85;
        } else if (isHovered) {
          node.slabMat.color.setHex(fillHex).offsetHSL(0, 0.04, 0.05);
          node.borderMat.color.setHex(edgeHex);
          node.slabMat.emissive.setHex(edgeHex);
          node.slabMat.emissiveIntensity = 0.1;
          node.targetLift = 0.36;
        } else {
          node.slabMat.color.setHex(fillHex);
          node.borderMat.color.setHex(0xe9e4da);
          node.slabMat.emissive.setHex(0x000000);
          node.slabMat.emissiveIntensity = 0;
          node.targetLift = 0;
        }

        // Update ground plot label texture on unit or selection change
        const sizeLabel = formatDimensions(Math.round(node.plot.frontageFt), Math.round(node.plot.depthFt), opts.unit);
        const prevKey = node.labelMesh.userData.labelKey as string | undefined;
        const nextKey = `${sizeLabel}_${isSelected ? 1 : 0}`;
        if (prevKey !== nextKey) {
          const oldMap = node.labelMat.map;
          node.labelMat.map = createPlotLabelTexture(
            node.plot.isCommercial ? `SHOP ${node.plot.id}` : node.plot.id,
            sizeLabel,
            node.plot.status,
            maxAnisotropy,
            isSelected,
          );
          node.labelMat.needsUpdate = true;
          node.labelMesh.userData.labelKey = nextKey;
          if (oldMap) oldMap.dispose();
        }
        node.labelMat.opacity = matchesFilter || isSelected ? 1 : 0.4;

        // Rebuild 3D dimension guides if unit or emphasis changed
        const shouldShowDim =
          isSelected || (opts.showDimensions && matchesFilter);
        const dimKey = `${opts.unit}_${isSelected ? 1 : 0}`;
        if (shouldShowDim && (unitChanged || node.dimGroup.userData.dimKey !== dimKey)) {
          node.group.remove(node.dimGroup);
          disposeObjectTree(node.dimGroup);
          node.dimGroup = buildPlotDimensionGuides(node.plot, opts.unit, isSelected);
          node.dimGroup.userData.dimKey = dimKey;
          node.group.add(node.dimGroup);
        }
        node.dimGroup.visible = shouldShowDim;

        // Setback envelope visibility
        node.setbackGroup.visible = isSelected || (opts.showSetbacks && matchesFilter);

        // Villa massing preview visibility
        node.massingGroup.visible = opts.showMassing && (matchesFilter || isSelected);
      }

      requestRender();
    };

    const flyToPreset = (preset: CameraPreset, plotId: string | null) => {
      const pScale = getPortraitScale(camera.aspect);
      if (preset === 'top') {
        _targetPos.set(22, 345 * pScale, 6);
        _targetLook.set(22, 0, -8);
      } else if (preset === 'street') {
        // Entrance view between Plot 2 and Plot 3 framing the Sabari Garden arch clearly
        _targetPos.set(130 + 12 * (pScale - 1), 11.2, -31.5);
        _targetLook.set(92, 2.5, -33.8);
      } else if (preset === 'mainroad') {
        // Clear view of Bus Stop, docked mini-bus, zebra crossing & unobstructed Plot 31 on the left
        _targetPos.set(48, 22 * Math.min(1.35, pScale), 92 + 16 * (pScale - 1));
        _targetLook.set(70, 1.8, 55);
      } else if (preset === 'focus' && plotId) {
        const node = plotNodes.get(plotId);
        if (node) {
          const px = node.plot.centerXFt * FT_TO_M;
          const pz = node.plot.centerZFt * FT_TO_M;
          _targetLook.set(px, 0.8, pz);
          const d = 24 * Math.min(1.35, pScale);
          const h = 21 * Math.min(1.35, pScale);
          if (node.plot.roadSide === 'south') _targetPos.set(px + 6, h, pz + d);
          else if (node.plot.roadSide === 'north') _targetPos.set(px - 6, h, pz - d);
          else if (node.plot.roadSide === 'west') _targetPos.set(px - d, h, pz + 6);
          else _targetPos.set(px + d, h, pz + 6);
        } else {
          _targetPos.set(
            overviewTarget.x + (overviewBaseX - overviewTarget.x) * pScale,
            overviewBaseY * pScale,
            overviewTarget.z + (overviewBaseZ - overviewTarget.z) * pScale,
          );
          _targetLook.copy(overviewTarget);
        }
      } else {
        _targetPos.set(
          overviewTarget.x + (overviewBaseX - overviewTarget.x) * pScale,
          overviewBaseY * pScale,
          overviewTarget.z + (overviewBaseZ - overviewTarget.z) * pScale,
        );
        _targetLook.copy(overviewTarget);
      }

      camGoalPos.copy(_targetPos);
      camGoalTarget.copy(_targetLook);
      camTransitionActive = true;
      requestRender();
    };

    const applySketchOverlay = (overlay: SketchReference | null) => {
      if (!overlay || !overlay.dataUrl || !overlay.visible) {
        sketchMesh.visible = false;
        requestRender();
        return;
      }

      const applyTransform = () => {
        sketchMesh.scale.set(
          Math.max(10, overlay.widthFt) * FT_TO_M,
          1,
          Math.max(10, overlay.lengthFt) * FT_TO_M,
        );
        sketchMesh.position.set(
          overlay.offsetXFt * FT_TO_M,
          0.025,
          overlay.offsetZFt * FT_TO_M,
        );
        sketchMesh.rotation.y = (-overlay.rotationDeg * Math.PI) / 180;
        sketchMat.opacity = THREE.MathUtils.clamp(overlay.opacity, 0.05, 1);
        sketchMesh.visible = true;
        requestRender();
      };

      if (loadedSketchUrl !== overlay.dataUrl) {
        loadedSketchUrl = overlay.dataUrl;
        textureLoader.load(overlay.dataUrl, (tex) => {
          if (disposed || loadedSketchUrl !== overlay.dataUrl) {
            tex.dispose();
            return;
          }
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = maxAnisotropy;
          if (loadedSketchTex) loadedSketchTex.dispose();
          loadedSketchTex = tex;
          sketchMat.map = tex;
          sketchMat.needsUpdate = true;
          applyTransform();
        });
      } else {
        applyTransform();
      }
    };

    sceneApiRef.current = { syncState, flyToPreset, applySketchOverlay };
    syncState(latestStateRef.current);
    applySketchOverlay(latestSketchRef.current);

    // Raycasting for pointer hover and click selection
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let lastMoveTime = 0;

    const getHitPlot = (clientX: number, clientY: number): Plot | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length === 0) return null;
      const plotId = hits[0].object.userData.plotId as string;
      return plotNodes.get(plotId)?.plot ?? null;
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!isClickWithinThreshold(pointerDownPos.x, pointerDownPos.y, e.clientX, e.clientY, 6)) {
        return; // User dragged across the masterplan, ignore click selection
      }
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const hitPlot = getHitPlot(e.clientX, e.clientY);
      if (hitPlot) {
        onSelectPlotRef.current(hitPlot.id);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        setHoveredInfo(null);
        return;
      }
      if (e.buttons > 0 || isDragging) {
        setHoveredInfo(null);
        return;
      }
      const now = performance.now();
      if (now - lastMoveTime < 40) return;
      lastMoveTime = now;

      const hitPlot = getHitPlot(e.clientX, e.clientY);
      const nextHoverId = hitPlot?.id ?? null;
      if (nextHoverId !== hoveredPlotId) {
        hoveredPlotId = nextHoverId;
        updateCursor();
        syncState(latestStateRef.current);
      }

      if (hitPlot) {
        const rect = container.getBoundingClientRect();
        setHoveredInfo({
          plot: hitPlot,
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          maxLeft: Math.max(12, rect.width - 220),
        });
      } else {
        setHoveredInfo(null);
      }
    };

    const handlePointerLeave = () => {
      if (hoveredPlotId !== null) {
        hoveredPlotId = null;
        updateCursor();
        syncState(latestStateRef.current);
      }
      setHoveredInfo(null);
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('3D graphics context was paused. Refresh or use the Plot Ledger below.');
    };
    const handleContextRestored = () => {
      setWebglError(null);
      requestRender();
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    let lastIsPortrait = initialAspect < 1;
    const resizeObserver = new ResizeObserver(() => {
      if (disposed) return;
      const w = container.clientWidth || 1280;
      const h = container.clientHeight || 700;
      const nextAspect = w / h;
      camera.aspect = nextAspect;
      camera.updateProjectionMatrix();
      applyFog(latestStateRef.current.lightingMode, nextAspect);
      renderer.setSize(w, h, false);
      const nextIsPortrait = nextAspect < 1;
      if (nextIsPortrait !== lastIsPortrait && !latestStateRef.current.selectedPlotId) {
        lastIsPortrait = nextIsPortrait;
        const ps = getPortraitScale(nextAspect);
        camera.position.set(
          overviewTarget.x + (overviewBaseX - overviewTarget.x) * ps,
          overviewBaseY * ps,
          overviewTarget.z + (overviewBaseZ - overviewTarget.z) * ps,
        );
        controls.target.copy(overviewTarget);
        controls.update();
      }
      requestRender();
    });
    resizeObserver.observe(container);

    // Pre-warm shaders on GPU devices
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', handleControlsStart);
      controls.removeEventListener('end', handleControlsEnd);
      controls.removeEventListener('change', requestRender);
      window.removeEventListener('pointerup', handleWindowPointerReset);
      window.removeEventListener('pointercancel', handleWindowPointerReset);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      for (const node of plotNodes.values()) {
        disposeObjectTree(node.group);
      }
      disposeObjectTree(roadDimGroup);
      disposeObjectTree(landscape.group);
      disposeObjectTree(traffic.group);
      if (loadedSketchTex) loadedSketchTex.dispose();
      for (const d of landscape.disposables) d.dispose();
      for (const d of traffic.disposables) d.dispose();
      for (const d of rootDisposables) d.dispose();
      envTarget.dispose();
      renderer.dispose();
      sceneApiRef.current = null;
    };
  }, [plots, roads]);

  // Propagate UI state changes cleanly into existing scene
  useEffect(() => {
    sceneApiRef.current?.syncState({
      selectedPlotId,
      statusFilter,
      facingFilter,
      cornerOnly,
      maxBudget,
      unit,
      showDimensions,
      showSetbacks,
      showMassing,
      lightingMode,
      dragMode,
    });
  }, [
    selectedPlotId,
    statusFilter,
    facingFilter,
    cornerOnly,
    maxBudget,
    unit,
    showDimensions,
    showSetbacks,
    showMassing,
    lightingMode,
    dragMode,
  ]);

  // Lightweight sketch underlay updates (no WebGL teardown)
  useEffect(() => {
    sceneApiRef.current?.applySketchOverlay(sketchOverlay);
  }, [sketchOverlay]);

  // Trigger smooth camera preset / plot focus fly-to
  useEffect(() => {
    if (cameraCommandSeq === 0) return;
    sceneApiRef.current?.flyToPreset(cameraPreset, selectedPlotId);
  }, [cameraPreset, cameraCommandSeq, selectedPlotId]);

  if (webglError) {
    return (
      <div
        className="w-full h-full flex items-center justify-center bg-[#E6ECEF] p-8 text-center"
        data-testid="masterplan-canvas"
      >
        <div className="max-w-md bg-[#FAF9F6] border border-[#D8D4CA] rounded-lg p-6">
          <h3 className="text-lg font-semibold text-[#181A1F]">3D View Unavailable</h3>
          <p className="mt-2 text-sm text-[#575A62]">{webglError}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={wrapperRef}
      className="relative w-full h-full overflow-hidden select-none bg-[#E6ECEF]"
      data-testid="masterplan-canvas"
      data-selected-plot={selectedPlotId ?? ''}
      data-unit={unit}
      data-drag-mode={dragMode}
    >
      {/* Isolated empty mount node for WebGL canvas */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Solid rgba hover tooltip (no backdrop-blur over WebGL) */}
      {hoveredInfo && (
        <div
          className="pointer-events-none absolute z-20 rounded-md border border-[#D5D1C7] bg-[rgba(252,251,248,0.97)] px-3 py-2 shadow-sm"
          style={{
            left: Math.min(hoveredInfo.x + 14, hoveredInfo.maxLeft),
            top: Math.max(hoveredInfo.y - 68, 12),
          }}
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#181A1F]">
            <span>{hoveredInfo.plot.isCommercial ? `Shop ${hoveredInfo.plot.id}` : `Plot ${hoveredInfo.plot.id}`}</span>
            <span aria-hidden="true" className="text-[#9E9B92]">·</span>
            <span className="capitalize font-medium text-[#4F545E]">
              {hoveredInfo.plot.status}
            </span>
          </div>
          <div className="mt-0.5 font-mono text-[11px] tabular-nums text-[#36403B]">
            {formatCents(getPlotAreaSqFt(hoveredInfo.plot))}
            <span aria-hidden="true" className="mx-1.5 text-[#9E9B92]">·</span>
            {formatCurrency(getPlotPricing(hoveredInfo.plot).totalPrice)}
          </div>
        </div>
      )}
    </div>
  );
}
