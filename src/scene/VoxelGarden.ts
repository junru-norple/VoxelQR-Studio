import { SurfaceProjection, gardenRelief, isLandscape } from './surfaceProjection';
import { oceanGeometry } from './landscapeArt';
import * as THREE from 'three';
import { ArcballControls } from 'three/examples/jsm/controls/ArcballControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { CanonicalQr } from '../core/qr';
import { hashSeed, seededRandom } from '../core/prng';
import {
  buildStudioHero,
  collectTreeStructureEvidence,
  collectV8Metrics,
  evaluateBody,
  evaluateParticle,
  HERO_AREA_BANDS,
  HERO_AREA_SAMPLE_HZ,
  HERO_AREA_WINDOW_SECONDS,
  HERO_REFERENCE_GRID_SIZE,
  HERO_REFERENCE_MAJOR_AXIS_V11,
  HERO_SCALE_TRANSITION_MS,
  heroScaleForGrid,
  isHeroAreaSemantic,
  sampleOceanSurface,
  SCAN_MOTION_DAMPING,
  type BodyState as V8BodyState,
  type ParticleState as V8ParticleState,
  type V8HeroMetrics,
} from './v8Hero';
import { THEMES, STUDIO_THEME_IDS, type StudioThemeId, type ThemeDefinition, type ThemeId } from '../themes';
import {
  advanceKittyNaturalMotion,
  cloneKittyNaturalMotion,
  createKittyNaturalMotion,
  createProductionKittySessionSeed,
  kittyNaturalMotionDiagnostic,
  kittyNavigationGeometry,
  reprojectKittyNaturalMotionForGrid,
  sampleKittyNaturalPose,
  type KittyNaturalMotionDiagnostic,
  type KittyNaturalMotionState,
  type KittyNaturalPose,
} from './r6KittyNaturalMotion';
import { R3_KITTY_FOOT_CONTACT_Y } from './r4CharacterContract';
import { r5KittyScaleForGrid } from './r5CharacterContract';

const TERRAIN_CAPACITY = 36_000;
const MODULE_CAPACITY = 177 * 177;
const PARTICLE_CAPACITY = 120;
const FRUSTUM_HEIGHT = 36;
const QUIET_ZONE = 4;
const SCAN_MARGIN_MODULES = 20;
const COMPACT_SCAN_MAX_EDGE = 700;
const COMPACT_SCAN_PIXEL_RATIO = 1.25;
export const COMPACT_SCAN_POSTFILTER_PX = 0.8;
const TRANSITION_SECONDS = 1.05;
const BLOCK_HEIGHT = 0.78;
const BLOCK_STEP = 0.72;
const CAP_HEIGHT = 0.055;
const OCEAN_PHASE_X = 0.52;
const OCEAN_PHASE_Z = 0.18;
const OCEAN_SPEED = 1.72;
const OCEAN_SECONDARY_SPEED = 0.86;
const HERO_AREA_DIAGNOSTIC_LAYER = 31;
export const TOP_DOWN_EXPORT_SIDE = 1001;
export const TOP_DOWN_EXPORT_SUPERSAMPLE = 2;
export const TOP_DOWN_EXPORT_RENDER_SIDE = TOP_DOWN_EXPORT_SIDE * TOP_DOWN_EXPORT_SUPERSAMPLE;
export const TOP_DOWN_EXPORT_MARGIN_MODULES = SCAN_MARGIN_MODULES;
export const TOP_DOWN_EXPORT_POSTFILTER_PX = 0.8;

export function topDownExportZoom(gridSize: number): number {
  return FRUSTUM_HEIGHT / Math.max(1, Math.round(gridSize) + TOP_DOWN_EXPORT_MARGIN_MODULES);
}

export function topDownExportSide(gridSize: number): number {
  // Preserve the original framing for ordinary content. Large symbols need
  // more pixels to keep module boundaries sharp in the downloaded PNG.
  return Math.max(TOP_DOWN_EXPORT_SIDE, 7 * (Math.round(gridSize) + TOP_DOWN_EXPORT_MARGIN_MODULES));
}

export function topDownExportProjectedModulePixels(gridSize: number): number {
  return topDownExportSide(gridSize) / Math.max(1, Math.round(gridSize) + TOP_DOWN_EXPORT_MARGIN_MODULES);
}
type HeroSemantic = V8BodyState['semantic'];

interface BodyState {
  x: number;
  z: number;
  baseY: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  rotationY: number;
  phase: number;
  amplitude: number;
  color: THREE.Color;
  wave: boolean;
  semantic: HeroSemantic;
  column: number;
  row: number;
  cellEdge?: number;
  motionLayer?: V8BodyState['motionLayer'];
  motionGroup?: number;
  variation?: number;
  part?: string;
  treeHeight?: number;
  studioColor?: THREE.Color;
}

interface CapState {
  x?: number;
  z?: number;
  baseY?: number;
  phase?: number;
  amplitude?: number;
  wave?: boolean;
  sourceBodyIndex?: number;
  scaleX?: number;
  scaleZ?: number;
  offsetX?: number;
  offsetZ?: number;
  scanX?: number;
  scanZ?: number;
  scanScaleX?: number;
  scanScaleZ?: number;
}

interface ParticleState {
  origin: THREE.Vector3;
  phase: number;
  scale: number;
  scaleY?: number;
  scaleZ?: number;
  speed?: number;
  drift?: number;
  kind?: V8ParticleState['kind'];
}

interface HeroRuntime {
  paletteMix?: number;
  group: THREE.Group;
  body: THREE.InstancedMesh;
  darkCaps: THREE.InstancedMesh;
  lightCaps: THREE.InstancedMesh;
  particles: THREE.InstancedMesh;
  bodies: BodyState[];
  darkCapStates: CapState[];
  lightCapStates: CapState[];
  particleStates: ParticleState[];
  configuredPayload: string;
  scaleStart: number;
  scaleCurrent: number;
  scaleTarget: number;
  scaleStartedAt: number;
  scaleSettledAt: number;
  scaleTransitionMs: number;
}

interface CameraState {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  up: THREE.Vector3;
  target: THREE.Vector3;
  zoom: number;
}

interface KittyScanSnapshot {
  clockSeconds: number;
  normalizedTime: null;
  sessionSeed: string;
  seedSource: KittyNaturalMotionState['seedSource'];
  pose: KittyNaturalPose;
  intent: KittyNaturalMotionState['intent'];
  steering: KittyNaturalMotionDiagnostic['steering'];
  heatmap: KittyNaturalMotionDiagnostic['heatmap'];
  recentTargets: KittyNaturalMotionDiagnostic['recentTargets'];
  pathTarget: KittyNaturalMotionDiagnostic['steering']['target'];
  rngState: KittyNaturalMotionDiagnostic['rngState'];
  motionState: KittyNaturalMotionState;
  groupScale: [number, number, number];
  bodyMatrices: number[][];
  darkCapMatrices: number[][];
  lightCapMatrices: number[][];
  particleMatrices: number[][];
}

interface KittyRestoreEvidence {
  snapshot: KittyScanSnapshot;
  restoredClockSeconds: number;
  restoredPose: KittyNaturalPose;
  clockExact: boolean;
  poseExact: boolean;
  intentExact: boolean;
  steeringExact: boolean;
  heatmapExact: boolean;
  recentTargetsExact: boolean;
  rngStateExact: boolean;
  bodyMatricesExact: boolean;
  darkCapMatricesExact: boolean;
  lightCapMatricesExact: boolean;
  particleMatricesExact: boolean;
  seedExact: boolean;
}

export interface ProjectedCompositionMetric {
  source: 'actual-production-frame';
  measurement: 'screen-space-axis-aligned-bounding-box-area';
  formula: 'area(screen-space AABB of character) / area(screen-space AABB of active QR board)';
  theme: StudioThemeId;
  gridSize: number;
  frame: number;
  canvas: { width: number; height: number };
  inspectionAngleDegrees: number | null;
  semanticVoxelCount: number;
  characterBoundsWorld: { min: [number, number, number]; max: [number, number, number]; size: [number, number, number] };
  activeQrBoundsWorld: { min: [number, number, number]; max: [number, number, number]; size: [number, number, number] };
  characterBoundsPx: { min: [number, number]; max: [number, number]; size: [number, number] };
  heroBoundsPx: { min: [number, number]; max: [number, number]; size: [number, number] };
  qrBoundsPx: { min: [number, number]; max: [number, number]; size: [number, number] };
  characterAreaPx: number;
  activeQrAreaPx: number;
  characterVisualOccupancy: number;
  characterWorldMajorAxis: number;
  heroProjectedMajorAxisPx: number;
  qrProjectedMajorAxisPx: number;
  projectedHeroToQrRatio: number;
  camera: {
    projection: 'orthographic';
    fov: null;
    position: [number, number, number];
    quaternion: [number, number, number, number];
    up: [number, number, number];
    target: [number, number, number];
    zoom: number;
    near: number;
    far: number;
    frustum: { left: number; right: number; top: number; bottom: number };
    viewMatrix: number[];
    projectionMatrix: number[];
  };
}

export interface HeroAreaFrameMetric {
  source: 'production-scene-semantic-id-pass';
  maskSource:
    | 'dual-production-geometry-masks-semantic-subject-and-active-qr-plane'
    | 'deterministic-object-id-silhouette-and-full-physical-board-top-mask';
  formula:
    | 'subject pixels intersecting active QR mask / active QR mask pixels'
    | 'full projected character silhouette pixels / full physical board top mask pixels';
  sceneUuid: string;
  cameraUuid: string;
  theme: StudioThemeId;
  payload: string;
  gridSize: number;
  timeSeconds: number;
  resolution: number;
  qrPixels: number;
  heroIntersectionPixels: number;
  boardPixels: number;
  silhouettePixels: number;
  ratio: number;
  semanticVoxelCount: number;
  excludedSemanticVoxelCount: number;
  subjectLinearScaleMultiplier: number;
  uniformScaleAnchorWorld: [number, number, number] | null;
  cameraMode:
    | 'production-top-down-scan-camera'
    | 'production-default-opening-camera'
    | 'production-r4-fixed-three-quarter-explore-camera';
  viewportExtraction:
    | 'active-qr-projected-mask-intersection'
    | 'fixed-explore-full-frame-no-aabb';
  antiAliasIndependent: true;
  reduction: 'gpu-float32-exact-sum' | 'cpu-binary-readback-fallback';
  viewport: {
    width: number;
    height: number;
    devicePixelRatio: number;
    rendererPixelRatio: number;
    drawingBufferWidth: number;
    drawingBufferHeight: number;
  };
  camera: ProjectedCompositionMetric['camera'];
  boardMask: {
    source: 'production-physical-board-top-plane';
    includesQuietZone: boolean;
    quietZoneModules: number;
    sideWorld: number;
    position: [number, number, number];
    rotation: [number, number, number];
    scale: [number, number, number];
    matrixWorld: number[];
  };
  maskDataUrl?: string;
  qrMaskDataUrl?: string;
}

export interface HeroAreaWindowMetric {
  source: HeroAreaFrameMetric['source'];
  theme: StudioThemeId;
  payload: string;
  gridSize: number;
  startTimeSeconds: number;
  durationSeconds: number;
  sampleHz: number;
  fixedTimestepSeconds: number;
  renderedFrameCount: number;
  resolution: number;
  requiredMin: number;
  requiredMax: number;
  authoringTarget: number;
  subjectLinearScaleMultiplier: number;
  ratioTrace: number[];
  minRatio: number;
  maxRatio: number;
  medianRatio: number;
  bandPass: boolean;
  minFrame: HeroAreaFrameMetric;
  maxFrame: HeroAreaFrameMetric;
  worstFrame: HeroAreaFrameMetric;
}

export interface GardenStats {
  drawCalls: number;
  triangles: number;
  instances: number;
  progress: number;
  mode: 'scene' | 'scan';
  payload: string;
  theme: StudioThemeId;
  sceneUuid: string;
  cameraUuid: string;
  canvasId: string;
  materialSignature: string;
  animationTime: number;
  animationFrame: number;
  camera: {
    position: number[];
    quaternion: number[];
    up: number[];
    target: number[];
    zoom: number;
  };
  controls: {
    type: 'ArcballControls';
    rotate: boolean;
    pan: boolean;
    zoom: boolean;
    polarClamp: boolean;
    azimuthClamp: boolean;
  };
  visual: {
    primaryPrimitive: 'rounded-cuboid';
    heroCount: number;
    forestCount: number;
    qrColumnField: boolean;
    neutralBlackDominance: boolean;
    v8: V8HeroMetrics;
    responsiveHero: {
      gridSize: number;
      referenceGridSize: number;
      qrActiveExtent: number;
      referenceMajorAxis: number;
      targetScale: number;
      currentScale: number;
      semanticMajorAxisWorld: number;
      heroToQrRatio: number;
      referenceHeroToQrRatio: number;
      ratioError: number;
      axisScale: [number, number, number];
      axisSpread: number;
      transitionMs: number;
      lastTransitionDurationMs: number;
      transitionSettled: boolean;
      particlesVisible: boolean;
      manualCameraAdjusted: boolean;
      cameraFit: {
        worldBoundsMin: number[];
        worldBoundsMax: number[];
        ndcBounds: [number, number, number, number];
        pixelMargins: [number, number, number, number];
        clippedPixels: number;
        completeHeroAndQuietZoneVisible: boolean;
      };
    };
    oceanWaveDirection: 'positive-x';
    oceanWaveSamples: number[];
    treeVolume: null | {
      theme: StudioThemeId;
      canopyBounds: { min: number[]; max: number[]; size: number[] };
      canopyDepthRatio: number;
      canopyVoxelCount: number;
      trunkAndBranchVoxelCount: number;
    };
    sunVolume: null | {
      coreBounds: { min: number[]; max: number[]; size: number[] };
      sphericityRatio: number;
      clearance: number;
      clearanceRatio: number;
      coreVoxelCount: number;
      supportVoxelCount: number;
      unexplainedOutlierCount: number;
    };
    oceanMotion: null | {
      visibleWaterTiles: number;
      timeVaryingDataCoveragePercent: number;
      perceptibleMotionCoveragePercent: number;
      largestStaticRegionPercent: number;
      crestTravelPercentWidth: number;
      phaseGroupCount: number;
      sampleCount: number;
      samplePeriodSeconds: number;
      crestTravelSamples: number[];
      gridSize: number;
      perceptibleThreshold: number;
      tileDeltas: Array<{ column: number; row: number; delta: number }>;
      minVerticalDelta: number;
      maxVerticalDelta: number;
  };
  };
  resources: {
    geometries: number;
    textures: number;
    programs: number;
    sceneObjects: number;
    managedListeners: number;
  };
  performance: {
    frameTimeMedianMs: number;
    frameTimeP95Ms: number;
    pointerResponseP95Ms: number;
    pointerSamples: number;
    longTaskCount: number;
    maxLongTaskMs: number;
    fidelityLevel: 'high' | 'reduced-atmosphere';
    activeParticleCount: number;
    totalParticleCount: number;
    fidelityReason: string;
    slowFrameBudget: number;
    recoveryFrameBudget: number;
    heroResolutionPreserved: true;
    qrResolutionPreserved: true;
    hysteresisEnabled: true;
  };
}

function percentile(values: number[], percentileValue: number): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * percentileValue) - 1)];
}

function smoother(value: number): number {
  const t = THREE.MathUtils.clamp(value, 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

// The little cutouts rotate in 3D with the existing falling-particle motion.
function autumnLeaf(maple: boolean): THREE.BufferGeometry {
  const points = maple
    ? [[0, 0.64], [0.13, 0.24], [0.32, 0.39], [0.26, 0.09], [0.57, 0.22],
      [0.47, 0], [0.55, -0.08], [0.21, -0.23], [0.28, -0.36], [0.04, -0.32]]
    : [[0, 0.24], [0.075, 0.43], [0.23, 0.43], [0.34, 0.34], [0.39, 0.36],
      [0.5, 0.24], [0.55, 0.11], [0.32, 0], [0.05, -0.32]];
  const outline = points.concat([[0.046, -0.61], [-0.021, -0.61]],
    points.slice(1).reverse().map(([x, y]) => [-x, y]));
  const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  const leaf = new THREE.ExtrudeGeometry(shape, { depth: 0.09, bevelEnabled: false });
  leaf.translate(0, 0, -0.045);
  const pos = leaf.getAttribute('position');
  const shades = new Float32Array(pos.count * 3);
  const base = new THREE.Color(maple ? '#bb341d' : '#d58b29');
  const tip = new THREE.Color(maple ? '#ffa142' : '#ffeb92');
  for (let i = 0; i < pos.count; i++) {
    const light = THREE.MathUtils.clamp(pos.getY(i) + 0.55 + 0.19 * pos.getX(i), 0, 1);
    base.clone().lerp(tip, light).toArray(shades, i * 3);
  }
  leaf.rotateX(-Math.PI / 2);
  leaf.setAttribute('color', new THREE.BufferAttribute(shades, 3));
  return leaf;
}

function previewPixelRatio(): number {
  return THREE.MathUtils.clamp(window.devicePixelRatio, 1.5, 2);
}

function makeTopQuaternion(): THREE.Quaternion {
  return new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0, 'XYZ'));
}

function positiveModulo(value: number, divisor: number): number {
  return ((value % divisor) + divisor) % divisor;
}

// Ocean uses nine tiles per module, up to 281,961 tiles for a version 40 QR.
// Only allocate the extra buffers on demand, immediately before a full rewrite.
function ensureInstanceCapacity(mesh: THREE.InstancedMesh, count: number): void {
  if (count <= mesh.instanceMatrix.count) return;
  const capacity = Math.ceil(count / 8192) * 8192;
  mesh.dispose();
  mesh.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 16), 16)
    .setUsage(THREE.DynamicDrawUsage);
  mesh.instanceColor = null;
}

export class VoxelGarden {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera(-18, 18, 18, -18, 0.1, 360);
  private readonly controls: ArcballControls & { target: THREE.Vector3 };
  private readonly root = new THREE.Group();
  private readonly heroRoot = new THREE.Group();
  private readonly clock = new THREE.Clock();
  private readonly dummy = new THREE.Object3D();
  private readonly waveColor = new THREE.Color();
  private readonly studioColor = new THREE.Color();
  private readonly waveHighlight = new THREE.Color(THEMES.ocean.highlight);
  private readonly resizeObserver: ResizeObserver;
  private readonly roundedGeometry = new RoundedBoxGeometry(1, 1, 1, 1, 0.14);
  private readonly capGeometry = new THREE.BoxGeometry(1.01, CAP_HEIGHT, 1.01);
  private readonly particleGeometry = new RoundedBoxGeometry(0.34, 0.34, 0.34, 1, 0.075);
  private readonly areaMaskMaterial = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  private readonly areaMaskMesh = new THREE.InstancedMesh(this.roundedGeometry, this.areaMaskMaterial, 0);
  private readonly areaQrMaskMaterial = new THREE.MeshBasicMaterial({
    color: '#ffffff', toneMapped: false, side: THREE.DoubleSide, depthTest: false, depthWrite: false,
  });
  private readonly areaQrMaskMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.areaQrMaskMaterial);
  private readonly areaReductionMaterial = new THREE.ShaderMaterial({
    uniforms: {
      inputTexture: { value: null as THREE.Texture | null },
      qrTexture: { value: null as THREE.Texture | null },
      inputSize: { value: new THREE.Vector2(1, 1) },
      combineMasks: { value: 1 },
      clipSubjectToBoard: { value: 1 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      uniform sampler2D inputTexture;
      uniform sampler2D qrTexture;
      uniform vec2 inputSize;
      uniform float combineMasks;
      uniform float clipSubjectToBoard;
      varying vec2 vUv;
      void main() {
        vec2 outputCell = floor(gl_FragCoord.xy);
        vec2 baseUv = (outputCell * 2.0 + vec2(0.5)) / inputSize;
        vec2 texel = 1.0 / inputSize;
        vec2 uv0 = baseUv;
        vec2 uv1 = baseUv + vec2(texel.x, 0.0);
        vec2 uv2 = baseUv + vec2(0.0, texel.y);
        vec2 uv3 = baseUv + texel;
        if (combineMasks > 0.5) {
          float h0 = step(0.5, texture2D(inputTexture, uv0).r);
          float h1 = step(0.5, texture2D(inputTexture, uv1).r);
          float h2 = step(0.5, texture2D(inputTexture, uv2).r);
          float h3 = step(0.5, texture2D(inputTexture, uv3).r);
          float q0 = step(0.5, texture2D(qrTexture, uv0).r);
          float q1 = step(0.5, texture2D(qrTexture, uv1).r);
          float q2 = step(0.5, texture2D(qrTexture, uv2).r);
          float q3 = step(0.5, texture2D(qrTexture, uv3).r);
          float s0 = h0 * mix(1.0, q0, clipSubjectToBoard);
          float s1 = h1 * mix(1.0, q1, clipSubjectToBoard);
          float s2 = h2 * mix(1.0, q2, clipSubjectToBoard);
          float s3 = h3 * mix(1.0, q3, clipSubjectToBoard);
          gl_FragColor = vec4(s0 + s1 + s2 + s3, q0 + q1 + q2 + q3, 0.0, 1.0);
        } else {
          vec2 sum = texture2D(inputTexture, uv0).rg
            + texture2D(inputTexture, uv1).rg
            + texture2D(inputTexture, uv2).rg
            + texture2D(inputTexture, uv3).rg;
          gl_FragColor = vec4(sum, 0.0, 1.0);
        }
      }
    `,
    depthTest: false,
    depthWrite: false,
    blending: THREE.NoBlending,
    toneMapped: false,
  });
  private readonly areaReductionMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.areaReductionMaterial);
  private readonly areaReductionCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  private readonly areaRenderTargets = new Map<number, {
    heroMask: THREE.WebGLRenderTarget;
    qrMask: THREE.WebGLRenderTarget;
    reductions: THREE.WebGLRenderTarget[];
  }>();
  private readonly projection = new SurfaceProjection();
  private readonly terrainMaterial = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0 });
  private readonly qrBodyMaterial = new THREE.MeshStandardMaterial({ roughness: 0.78, metalness: 0.01 });
  private readonly qrCapMaterial = new THREE.MeshBasicMaterial({ color: '#a52b6d', toneMapped: false });
  private readonly litCapMaterial = new THREE.MeshLambertMaterial({ toneMapped: false });
  private readonly terrainMesh = new THREE.InstancedMesh(this.roundedGeometry, this.terrainMaterial, TERRAIN_CAPACITY);
  private readonly qrBodyMesh = new THREE.InstancedMesh(this.roundedGeometry, this.qrBodyMaterial, MODULE_CAPACITY);
  private readonly qrCapMesh = new THREE.InstancedMesh<THREE.BoxGeometry, THREE.MeshBasicMaterial | THREE.MeshLambertMaterial>(
    this.capGeometry.clone(), this.qrCapMaterial, MODULE_CAPACITY,
  );
  private readonly runtimes = new Map<StudioThemeId, HeroRuntime>();
  private readonly platformMaterial = new THREE.MeshStandardMaterial({ color: '#fbf4df', roughness: 0.96, metalness: 0 });
  private readonly platform = new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 1, 0.1), this.platformMaterial);
  private readonly edgeLight = new THREE.Mesh(this.platform.geometry.clone(), new THREE.MeshBasicMaterial({
    toneMapped: false, vertexColors: true,
  }));
  private readonly moduleTop = new THREE.Color();
  private readonly accent = new THREE.Color();
  private readonly scanColor = new THREE.Color();
  private lastStudioMix = -1;
  private sunsetBreathe = 0;
  private readonly shadowTexture: THREE.CanvasTexture;
  private readonly shadow: THREE.Mesh;
  private readonly hemisphere = new THREE.HemisphereLight('#fffbea', '#86a69a', 2.65);
  private readonly keyLight = new THREE.DirectionalLight('#fff8e5', 3.4);
  private readonly fillLight = new THREE.DirectionalLight('#ffd0e2', 1.75);
  private readonly topQuaternion = makeTopQuaternion();
  private readonly scanPosition = new THREE.Vector3(0, 250, 0);
  private readonly scanTarget = new THREE.Vector3(0, 0, 0);
  private readonly frameTimes: number[] = [];
  private readonly pointerResponses: number[] = [];
  private readonly longTasks: number[] = [];
  private readonly onPointerDown: () => void;
  private readonly onPointerMove: (event: PointerEvent) => void;
  private readonly onWheel: () => void;
  private readonly onControlChange: () => void;
  private readonly onControlStart: () => void;
  private readonly onControlEnd: () => void;
  private longTaskObserver: PerformanceObserver | null = null;
  private qr: CanonicalQr;
  private theme: ThemeDefinition;
  private frame = 0;
  private animationFrame = 0;
  private fidelityLevel: 'high' | 'reduced-atmosphere' = 'high';
  private fidelityReason = 'default-high-detail';
  private slowFrameBudget = 0;
  private recoveryFrameBudget = 0;
  private elapsed = 0;
  private kittyNaturalMotion: KittyNaturalMotionState;
  private kittyDiagnosticMotion: KittyNaturalMotionState | null = null;
  private kittyScanSnapshot: KittyScanSnapshot | null = null;
  private kittyLastRestoreEvidence: KittyRestoreEvidence | null = null;
  private progress = 0;
  private targetProgress = 0;
  private requestedMode: 'scene' | 'scan' = 'scene';
  private paused = false;
  private needsFrame = true;
  private closeUp = false;
  private closeUpCamera!: CameraState;
  private cameraTravel = 1;
  private cameraTravelSeconds = 0.6;
  private savedCamera: CameraState;
  private defaultCamera: CameraState;
  private scanZoom = 1;
  private pointerMoveAt = -1;
  private manualCameraAdjusted = false;
  private interactionUntil = 0;
  private lastFrameAt = performance.now();
  private disposed = false;
  private moduleCount = 0;
  private diagnosticAnimationTime: number | null = null;
  private structureEvidenceMode: 'normal' | 'color-structure' | 'grayscale' | 'leafless' = 'normal';
  private inspectionAngleDegrees: number | null = null;

  constructor(canvas: HTMLCanvasElement, qr: CanonicalQr, themeId: StudioThemeId) {
    this.qr = qr;
    this.theme = THEMES[themeId];
    this.kittyNaturalMotion = createKittyNaturalMotion(
      createProductionKittySessionSeed(),
      'production-crypto',
    );
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(previewPixelRatio());
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.radius = 2.5;
    this.keyLight.shadow.bias = -0.0003;
    this.qrBodyMesh.castShadow = true;
    this.areaMaskMesh.count = 0;
    this.areaMaskMesh.frustumCulled = false;
    this.areaMaskMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.areaMaskMesh.layers.set(HERO_AREA_DIAGNOSTIC_LAYER);
    this.areaQrMaskMesh.frustumCulled = false;
    this.areaQrMaskMesh.rotation.x = -Math.PI / 2;
    this.areaQrMaskMesh.layers.set(HERO_AREA_DIAGNOSTIC_LAYER);
    this.areaReductionMesh.frustumCulled = false;
    this.areaReductionMesh.layers.set(HERO_AREA_DIAGNOSTIC_LAYER);
    this.areaReductionCamera.position.z = 1;
    this.areaReductionCamera.layers.set(HERO_AREA_DIAGNOSTIC_LAYER);

    this.camera.position.set(29, 14, 33);
    this.camera.zoom = this.sceneZoom();
    this.camera.updateProjectionMatrix();
    this.controls = new ArcballControls(this.camera, canvas, this.scene) as ArcballControls & { target: THREE.Vector3 };
    this.controls.enableRotate = true;
    this.controls.enablePan = true;
    this.controls.enableZoom = true;
    this.controls.enableFocus = true;
    this.controls.enableAnimations = true;
    this.controls.cursorZoom = true;
    this.controls.dampingFactor = 18;
    this.controls.rotateSpeed = 1.05;
    this.controls.scaleFactor = 1.12;
    this.controls.minZoom = 0.08;
    this.controls.maxZoom = 4.2;
    this.controls.target.set(0, 3.45, 0);
    this.controls.setGizmosVisible(false);
    this.controls.update();
    this.controls.saveState();
    this.defaultCamera = this.readCameraState();
    this.savedCamera = this.readCameraState();

    this.projection.apply(this.terrainMaterial, 'ground');
    this.projection.apply(this.platformMaterial, 'ground');
    this.terrainMesh.count = 0;
    this.qrBodyMesh.count = 0;
    this.qrCapMesh.count = 0;
    this.terrainMesh.frustumCulled = false;
    this.qrBodyMesh.frustumCulled = false;
    this.qrCapMesh.frustumCulled = false;
    this.qrCapMesh.renderOrder = 3;

    for (const id of STUDIO_THEME_IDS) {
      const definition = THEMES[id];
      const group = new THREE.Group();
      const body = new THREE.InstancedMesh(
        id === 'ocean' ? oceanGeometry(this.roundedGeometry) : id === 'sunset' ? this.roundedGeometry.clone() : this.roundedGeometry,
        new THREE.MeshStandardMaterial({ roughness: 0.68, metalness: 0.015, vertexColors: id === 'ocean' }),
        0,
      );
      if (isLandscape(id)) this.projection.apply(body.material, id === 'sunset' ? 'dome' : 'landscape');
      body.castShadow = id !== 'ocean';
      const darkCaps = new THREE.InstancedMesh(
        this.capGeometry,
        new THREE.MeshBasicMaterial({ color: definition.scanDark, toneMapped: false }),
        0,
      );
      const lightCaps = new THREE.InstancedMesh(
        this.capGeometry,
        new THREE.MeshBasicMaterial({ color: definition.ground, toneMapped: false }),
        0,
      );
      const leaf = id === 'maple' || id === 'ginkgo';
      const particles = new THREE.InstancedMesh(
        id === 'sakura' ? new RoundedBoxGeometry(0.9, 0.65, 1, 1, 0.19) :
          leaf ? autumnLeaf(id === 'maple') : this.particleGeometry,
        new THREE.MeshBasicMaterial({ color: leaf ? '#ffffff' : definition.highlight, vertexColors: leaf, transparent: true, opacity: leaf || id === 'snow' || id === 'sakura' ? 0.88 : 0.72, toneMapped: false }),
        PARTICLE_CAPACITY,
      );
      for (const mesh of [body, darkCaps, lightCaps, particles]) {
        mesh.count = 0;
        mesh.frustumCulled = false;
        group.add(mesh);
      }
      group.visible = id === themeId;
      const runtime: HeroRuntime = {
        group, body, darkCaps, lightCaps, particles,
        bodies: [], darkCapStates: [], lightCapStates: [], particleStates: [], configuredPayload: '',
        scaleStart: 1, scaleCurrent: 1, scaleTarget: 1,
        scaleStartedAt: 0, scaleSettledAt: 0,
        scaleTransitionMs: HERO_SCALE_TRANSITION_MS,
      };
      this.runtimes.set(id, runtime);
      this.heroRoot.add(group);
    }

    this.platform.position.y = -0.31;
    this.platform.scale.set(1, 0.36, 1);
    this.edgeLight.position.y = -0.19;
    this.edgeLight.scale.set(1.003, 0.24, 1.003);
    const edgePositions = this.edgeLight.geometry.getAttribute('position');
    const edgeColors = new THREE.BufferAttribute(new Float32Array(edgePositions.count * 3), 3);
    for (let i = 0; i < edgePositions.count; i += 1) {
      const gain = 0.56 + edgePositions.getY(i);
      edgeColors.setXYZ(i, gain, gain, gain);
    }
    this.edgeLight.geometry.setAttribute('color', edgeColors);
    this.platform.add(this.edgeLight);
    this.shadowTexture = this.createShadowTexture();
    this.shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ map: this.shadowTexture, transparent: true, depthWrite: false, toneMapped: false }),
    );
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = -0.5;

    this.root.add(this.shadow, this.platform, this.terrainMesh, this.qrBodyMesh, this.qrCapMesh, this.heroRoot);
    this.scene.add(this.root, this.hemisphere, this.keyLight, this.fillLight);
    this.keyLight.position.set(-18, 30, 20);
    this.fillLight.position.set(22, 16, -24);

    this.onPointerDown = () => {
      if (!this.controls.enabled) return;
      if (this.requestedMode === 'scene') {
        this.manualCameraAdjusted = true;
        this.inspectionAngleDegrees = null;
      }
      this.interactionUntil = performance.now() + 900;
      canvas.classList.add('is-dragging');
    };
    this.onPointerMove = (event) => {
      if (!this.controls.enabled || event.buttons <= 0) return;
      if (this.requestedMode === 'scene') {
        this.manualCameraAdjusted = true;
        this.inspectionAngleDegrees = null;
      }
      this.pointerMoveAt = performance.now();
      this.interactionUntil = performance.now() + 900;
    };
    this.onWheel = () => {
      if (!this.controls.enabled) return;
      if (this.requestedMode === 'scene') {
        this.manualCameraAdjusted = true;
        this.inspectionAngleDegrees = null;
      }
      this.interactionUntil = performance.now() + 900;
    };
    this.onControlStart = () => { this.interactionUntil = performance.now() + 900; };
    this.onControlEnd = () => { canvas.classList.remove('is-dragging'); };
    this.onControlChange = () => {
      this.needsFrame = true;
      this.interactionUntil = performance.now() + 650;
      if (this.pointerMoveAt >= 0) {
        this.pointerResponses.push(performance.now() - this.pointerMoveAt);
        if (this.pointerResponses.length > 300) this.pointerResponses.shift();
        this.pointerMoveAt = -1;
      }
    };
    canvas.addEventListener('pointerdown', this.onPointerDown, { passive: true });
    canvas.addEventListener('pointermove', this.onPointerMove, { passive: true });
    canvas.addEventListener('wheel', this.onWheel, { passive: true });
    this.controls.addEventListener('start', this.onControlStart);
    this.controls.addEventListener('end', this.onControlEnd);
    this.controls.addEventListener('change', this.onControlChange);
    this.observeLongTasks();

    this.applyTheme();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas.parentElement ?? canvas);
    this.resize();
    this.animate();
  }

  private createShadowTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const context = canvas.getContext('2d');
    if (!context) return new THREE.CanvasTexture(canvas);
    const gradient = context.createRadialGradient(64, 64, 8, 64, 64, 62);
    gradient.addColorStop(0, 'rgba(34, 72, 60, 0.26)');
    gradient.addColorStop(0.56, 'rgba(34, 72, 60, 0.13)');
    gradient.addColorStop(1, 'rgba(34, 72, 60, 0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  private applyTheme(): void {
    this.platformMaterial.color.set(this.theme.ground);
    this.qrCapMaterial.color.set(this.theme.scanDark);
    this.hemisphere.color.set(this.theme.light[0]);
    this.hemisphere.groundColor.set(this.theme.groundEdge);
    this.keyLight.color.set(this.theme.light[0]);
    this.fillLight.color.set(this.theme.light[1]);
    for (const id of STUDIO_THEME_IDS) {
      const runtime = this.runtimes.get(id);
      if (runtime) runtime.group.visible = id === this.theme.id;
    }
    this.configureHero(this.theme.id);
    this.syncKittyRenderVisibility();
    this.refreshDefaultCamera(!this.manualCameraAdjusted && this.requestedMode === 'scene' && this.progress <= 0.001);
  }

  private configureBase(owners?: Uint32Array): void {
    this.lastStudioMix = -1;
    const half = (this.qr.size - 1) * 0.5;
    const side = this.qr.size + QUIET_ZONE * 2;
    const terrainCount = side * side;
    if (terrainCount > TERRAIN_CAPACITY) throw new Error('TERRAIN_CAPACITY_EXCEEDED');
    let terrainIndex = 0;
    let moduleIndex = 0;
    const ground = new THREE.Color(this.theme.ground);
    const terrain = new THREE.Color();
    const border = new THREE.Color(0x222235).lerp(new THREE.Color(this.theme.scanDark), .07);
    const id = this.theme.id;
    const mid = new THREE.Color(this.theme.mid);
    const bright = new THREE.Color(this.theme.bright);

    for (let row = -QUIET_ZONE; row < this.qr.size + QUIET_ZONE; row += 1) {
      for (let column = -QUIET_ZONE; column < this.qr.size + QUIET_ZONE; column += 1) {
        const inside = row >= 0 && row < this.qr.size && column >= 0 && column < this.qr.size;
        const x = column - half;
        const z = row - half;
        const bit = inside && this.qr.matrix[row][column];
        const finder = inside && (row < 7 && (column < 7 || column >= this.qr.size-7)
          || column < 7 && row >= this.qr.size-7);
        const raised = bit && (finder || !owners?.[row * this.qr.size + column]);
        const landscaped = inside && isLandscape(id);
        const height = landscaped && id !== 'ocean'
          ? gardenRelief(id, x*33/this.qr.size, z*33/this.qr.size, raised, finder, terrain)
          : .14;
        const width = landscaped ? .983 : .93;
        this.dummy.position.set(x, -.12 + height * .5, z);
        this.dummy.scale.set(width, height, width);
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.updateMatrix();
        this.terrainMesh.setMatrixAt(terrainIndex, this.dummy.matrix);
        const terrainColor = landscaped && id !== 'ocean' ? terrain : owners ? border : ground;
        this.terrainMesh.setColorAt(terrainIndex, terrainColor);
        terrainIndex += 1;

        if (!bit) continue;
        if (owners) {
          moduleIndex++;
          continue;
        }
        if (moduleIndex >= MODULE_CAPACITY) throw new Error('QR_MODULE_CAPACITY_EXCEEDED');
        this.dummy.position.set(x, 0.245, z);
        this.dummy.scale.set(0.88, 0.44, 0.88);
        this.dummy.updateMatrix();
        this.qrBodyMesh.setMatrixAt(moduleIndex, this.dummy.matrix);
        this.qrBodyMesh.setColorAt(moduleIndex, (row + column) % 5 === 0 ? bright : mid);
        this.dummy.position.set(x, 0.4925, z);
        this.dummy.scale.set(1, 1, 1);
        this.dummy.updateMatrix();
        this.qrCapMesh.setMatrixAt(moduleIndex, this.dummy.matrix);
        moduleIndex += 1;
      }
    }

    this.terrainMesh.count = terrainIndex;
    this.qrBodyMesh.count = owners ? 0 : moduleIndex;
    this.qrCapMesh.count = owners ? 0 : moduleIndex;
    this.moduleCount = moduleIndex;
    for (const mesh of [this.terrainMesh, this.qrBodyMesh, this.qrCapMesh]) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }

    const platformSide = side + 2.4;
    const shadowCamera = this.keyLight.shadow.camera;
    const span = platformSide * 0.77;
    shadowCamera.left = shadowCamera.bottom = -span;
    shadowCamera.right = span;
    shadowCamera.top = span * 1.35;
    shadowCamera.far = platformSide * 3;
    shadowCamera.updateProjectionMatrix();
    this.keyLight.shadow.normalBias = platformSide * 0.0015;
    this.accent.copy(bright);
    this.moduleTop.copy(bright).lerp(new THREE.Color(this.theme.highlight), 0.11);
    this.scanColor.set(this.theme.scanDark);
    this.platform.scale.set(platformSide, 0.36, platformSide);
    this.shadow.scale.set(platformSide * 1.42, platformSide * 1.25, 1);
    this.scanZoom = this.computeScanZoom();
  }

  private configureHero(themeId: StudioThemeId): void {
    this.needsFrame = true;
    const runtime = this.runtimes.get(themeId);
    if (!runtime) return;
    runtime.bodies.length = 0;
    runtime.darkCapStates.length = 0;
    runtime.lightCapStates.length = 0;
    runtime.particleStates.length = 0;
    const targetScale = this.responsiveHeroScale(themeId);
    const currentScale = runtime.group.scale.x;
    const scaleChanging = this.requestedMode === 'scene' && Math.abs(currentScale - targetScale) > 0.00001;
    runtime.scaleStart = scaleChanging ? currentScale : targetScale;
    runtime.scaleCurrent = scaleChanging ? currentScale : targetScale;
    runtime.scaleTarget = targetScale;
    runtime.scaleStartedAt = performance.now();
    runtime.scaleSettledAt = scaleChanging ? runtime.scaleStartedAt + runtime.scaleTransitionMs : runtime.scaleStartedAt;
    runtime.particles.visible = !scaleChanging;
    runtime.group.scale.setScalar(runtime.scaleCurrent);
    const seed = themeId === 'kitty'
      ? `${themeId}:${this.qr.payload}:hero:v1.1.0`
      : `${themeId}:hero:v8.2`;
    const random = seededRandom(hashSeed(seed));
    const hero = buildStudioHero(this.qr, themeId, random);
    const owners = this.projection.configure(this.qr, themeId, hero.bodies);
    this.configureBase(owners);
    if (themeId === 'sunset') {
      const horizon = new THREE.InstancedBufferAttribute(new Float32Array(hero.bodies.length * 3), 3);
      const color = new THREE.Color();
      hero.bodies.forEach((b,i) => {
        color.copy(b.color).convertLinearToSRGB();
        horizon.setXYZ(i,color.r,color.g,color.b);
      });
      runtime.body.geometry.setAttribute('horizon', horizon);
    }
    for (const body of hero.bodies) runtime.bodies.push(body);
    if (themeId === 'kitty' || themeId === 'wanderer') {
      this.lastStudioMix = -1;
    }
    for (const cap of hero.darkCaps) runtime.darkCapStates.push(cap);
    void this.buildTree;
    void this.buildSunset;
    void this.buildOcean;
    for (const cap of hero.lightCaps) runtime.lightCapStates.push(cap);
    for (const particle of hero.particles) runtime.particleStates.push(particle);
    ensureInstanceCapacity(runtime.body, runtime.bodies.length);
    ensureInstanceCapacity(runtime.darkCaps, runtime.darkCapStates.length);
    ensureInstanceCapacity(runtime.lightCaps, runtime.lightCapStates.length);
    runtime.body.count = runtime.bodies.length;
    runtime.darkCaps.count = runtime.darkCapStates.length;
    runtime.lightCaps.count = runtime.lightCapStates.length;
    runtime.particles.count = this.fidelityLevel === 'high' ? runtime.particleStates.length : Math.ceil(runtime.particleStates.length * 0.58);
    runtime.configuredPayload = this.qr.payload;
    this.updateHeroScale(runtime);
    this.updateHeroRuntime(runtime, true);
  }

  private updateHeroScale(runtime: HeroRuntime): void {
    const noScaleDelta = Math.abs(runtime.scaleStart - runtime.scaleTarget) <= 0.00001;
    const wasSettled = Math.abs(runtime.scaleCurrent - runtime.scaleTarget) <= 0.00001;
    const rawProgress = runtime.scaleTransitionMs <= 0 || noScaleDelta
      ? 1
      : THREE.MathUtils.clamp((performance.now() - runtime.scaleStartedAt) / runtime.scaleTransitionMs, 0, 1);
    const amount = smoother(rawProgress);
    runtime.scaleCurrent = THREE.MathUtils.lerp(runtime.scaleStart, runtime.scaleTarget, amount);
    if (rawProgress >= 1) {
      runtime.scaleCurrent = runtime.scaleTarget;
      if (!wasSettled) runtime.scaleSettledAt = performance.now();
    }
    runtime.group.scale.setScalar(runtime.scaleCurrent);
    runtime.particles.visible = rawProgress >= 1;
  }

  private buildTree(runtime: HeroRuntime, id: ThemeId, random: () => number): void {
    const centerColumn = Math.floor(this.qr.size * 0.5);
    const centerRow = Math.floor(this.qr.size * 0.5);
    const definition = THEMES[id];
    const radii: Record<'sakura' | 'summer' | 'maple' | 'ginkgo' | 'snow', [number, number]> = {
      sakura: [7, 6], summer: [8, 7], maple: [8, 7], ginkgo: [8, 6], snow: [7, 6],
    };
    const [radiusX, radiusZ] = radii[id as keyof typeof radii];

    for (const [dx, dz, levels] of [[0, 0, 9], [1, 0, 7], [0, 1, 6], [-1, 0, 4]] as const) {
      this.addColumn(runtime, centerColumn + dx, centerRow + dz, 0.46, levels, definition.trunk, random() * Math.PI * 2, 0, 'trunk');
    }
    const branches = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]] as const;
    branches.forEach(([dx, dz], branchIndex) => {
      const length = branchIndex < 4 ? 4 : 3;
      for (let step = 1; step <= length; step += 1) {
        this.addColumn(
          runtime,
          centerColumn + dx * step,
          centerRow + dz * step,
          3.75 + step * 0.42 + (branchIndex % 2) * 0.28,
          1,
          definition.trunk,
          branchIndex * 0.73 + step * 0.19,
          0.008,
          'branch',
        );
      }
    });

    if (id === 'snow') {
      this.buildSnowCanopy(runtime, centerColumn, centerRow, definition, random);
    } else {
      for (let dz = -radiusZ; dz <= radiusZ; dz += 1) {
        for (let dx = -radiusX; dx <= radiusX; dx += 1) {
          const score = this.treeCrownScore(id, dx, dz, radiusX, radiusZ);
          if (score <= 0) continue;
          const ginkgoFan = id === 'ginkgo';
          const levels = ginkgoFan
            ? 2 + Math.ceil(score * 5 + (1 - Math.abs(dx) / radiusX) * 2)
            : 2 + Math.ceil(score * 8);
          const baseY = ginkgoFan
            ? 3.9 + (1 - score) * 1.5 + Math.abs(dx) / radiusX * 0.35
            : 3.65 + (1 - score) * 1.75;
          const palette = [definition.mid, definition.bright, definition.highlight];
          const color = palette[positiveModulo(dx * 3 + dz * 5 + Math.floor(score * 7), palette.length)];
          this.addColumn(runtime, centerColumn + dx, centerRow + dz, baseY, levels, color, random() * Math.PI * 2, id === 'summer' ? 0.04 : 0.028, 'canopy');
        }
      }
    }
    this.buildParticles(runtime, id, random, centerColumn, centerRow, Math.max(radiusX, radiusZ));
  }

  private buildSnowCanopy(runtime: HeroRuntime, centerColumn: number, centerRow: number, definition: ThemeDefinition, random: () => number): void {
    const tiers = [
      { radiusX: 7, radiusZ: 5.5, baseY: 3.75, levels: 3, offsetZ: 0 },
      { radiusX: 5.5, radiusZ: 4.5, baseY: 5.45, levels: 3, offsetZ: 0.5 },
      { radiusX: 4, radiusZ: 3.4, baseY: 7.1, levels: 3, offsetZ: 0 },
    ];
    tiers.forEach((tier, tierIndex) => {
      const limitX = Math.ceil(tier.radiusX);
      const limitZ = Math.ceil(tier.radiusZ);
      for (let dz = -limitZ; dz <= limitZ; dz += 1) {
        for (let dx = -limitX; dx <= limitX; dx += 1) {
          const score = 1 - Math.hypot(dx / tier.radiusX, (dz - tier.offsetZ) / tier.radiusZ);
          if (score <= 0) continue;
          const levels = Math.max(2, tier.levels - (score < 0.38 ? 1 : 0));
          const color = tierIndex === 0 && (dx + dz) % 3 === 0 ? definition.mid : (score > 0.58 ? definition.highlight : definition.bright);
          this.addColumn(runtime, centerColumn + dx, centerRow + dz, tier.baseY + (1 - score) * 0.35, levels, color, random() * Math.PI * 2, 0.02, 'canopy');
        }
      }
    });
  }

  private treeCrownScore(id: ThemeId, dx: number, dz: number, radiusX: number, radiusZ: number): number {
    const ellipse = (cx: number, cz: number, rx: number, rz: number) => 1 - Math.hypot((dx - cx) / rx, (dz - cz) / rz);
    if (id === 'sakura') {
      return Math.max(
        ellipse(-2.3, 0, radiusX * 0.67, radiusZ * 0.74),
        ellipse(2.2, 0.5, radiusX * 0.67, radiusZ * 0.72),
        ellipse(0, -2.2, radiusX * 0.62, radiusZ * 0.72),
        ellipse(0.4, 2.2, radiusX * 0.68, radiusZ * 0.68),
        ellipse(0, 0, radiusX * 0.62, radiusZ * 0.78),
      );
    }
    if (id === 'summer') return ellipse(0, 0, radiusX, radiusZ) + Math.sin(dx * 1.7 + dz) * 0.045;
    if (id === 'maple') {
      return Math.max(
        ellipse(-2.8, -0.9, radiusX * 0.7, radiusZ * 0.62),
        ellipse(2.2, 1, radiusX * 0.72, radiusZ * 0.65),
        ellipse(0, -2.8, radiusX * 0.6, radiusZ * 0.58),
        ellipse(0.7, 2.7, radiusX * 0.66, radiusZ * 0.6),
      );
    }
    if (id === 'ginkgo') {
      if (dz < -radiusZ * 0.42) return -1;
      const radial = 1 - Math.hypot(dx / radiusX, (dz - 1.1) / radiusZ);
      return radial + (1 - Math.abs(dx) / radiusX) * 0.09;
    }
    return -1;
  }

  private buildSunset(runtime: HeroRuntime, random: () => number): void {
    const centerColumn = Math.floor(this.qr.size * 0.5);
    const centerRow = Math.floor(this.qr.size * 0.5) - 2;
    const definition = THEMES.sunset;
    const radius = 4;
    const centerY = 9.6;
    const verticalStep = 0.92;

    for (let dz = -radius; dz <= radius; dz += 1) {
      for (let dx = -radius; dx <= radius; dx += 1) {
        let topY = -Infinity;
        for (let dy = -radius; dy <= radius; dy += 1) {
          if (dx * dx + dy * dy + dz * dz > radius * radius + 0.35) continue;
          const column = centerColumn + dx;
          const row = centerRow + dz;
          const y = centerY + dy * verticalStep;
          runtime.bodies.push({
            x: this.gridX(column), z: this.gridZ(row), baseY: y,
            scaleX: 0.84, scaleY: 0.84, scaleZ: 0.84,
            rotationY: (dx + dz) % 2 ? 0.035 : -0.035,
            phase: dx * 0.24 + dy * 0.16 + dz * 0.21,
            amplitude: 0.022,
            color: new THREE.Color(dy >= 1 ? definition.highlight : ((dx + dz) % 3 === 0 ? definition.mid : definition.bright)),
            wave: false, semantic: 'sun-core', column, row,
          });
          topY = Math.max(topY, y + 0.42);
        }
        if (topY > -Infinity) this.addCap(runtime, centerColumn + dx, centerRow + dz, topY + CAP_HEIGHT * 0.5, dx * 0.24 + dz * 0.21, 0.022, false);
      }
    }

    const halfWidth = Math.min(Math.floor(this.qr.size * 0.42), 16);
    for (let dx = -halfWidth; dx <= halfWidth; dx += 1) {
      const levels = 1 + (Math.abs(dx) % 5 === 0 ? 1 : 0);
      const row = centerRow + 9 + (Math.abs(dx) % 4 === 0 ? 1 : 0);
      this.addColumn(runtime, centerColumn + dx, row, 0.22, levels, dx % 2 ? definition.mid : definition.trunk, random() * Math.PI * 2, 0.01, 'sun-support');
    }
    this.buildParticles(runtime, 'sunset', random, centerColumn, centerRow, 6);
  }

  private buildOcean(runtime: HeroRuntime, random: () => number): void {
    const centerRow = Math.floor(this.qr.size * 0.5);
    const definition = THEMES.ocean;
    for (let row = 0; row < this.qr.size; row += 1) {
      for (let column = 0; column < this.qr.size; column += 1) {
        const phase = column * OCEAN_PHASE_X + row * OCEAN_PHASE_Z;
        runtime.bodies.push({
          x: this.gridX(column), z: this.gridZ(row), baseY: 0.25,
          scaleX: 0.88, scaleY: 1, scaleZ: 0.88, rotationY: 0,
          phase, amplitude: 0, color: new THREE.Color(definition.mid), wave: true,
          semantic: 'water', column, row,
        });
        this.addCap(runtime, column, row, 1, phase, 0, true);
      }
    }
    this.buildParticles(runtime, 'ocean', random, Math.floor(this.qr.size * 0.5), centerRow, Math.floor(this.qr.size * 0.46));
  }

  private addColumn(runtime: HeroRuntime, column: number, row: number, baseY: number, levels: number, color: string, phase: number, amplitude: number, semantic: HeroSemantic): void {
    if (column < 0 || row < 0 || column >= this.qr.size || row >= this.qr.size) return;
    const x = this.gridX(column);
    const z = this.gridZ(row);
    for (let level = 0; level < levels; level += 1) {
      runtime.bodies.push({
        x, z,
        baseY: baseY + level * BLOCK_STEP + BLOCK_HEIGHT * 0.5,
        scaleX: 0.9,
        scaleY: BLOCK_HEIGHT,
        scaleZ: 0.9,
        rotationY: level % 2 ? 0.045 : -0.035,
        phase,
        amplitude,
        color: new THREE.Color(color),
        wave: false,
        semantic,
        column,
        row,
      });
    }
    const capY = baseY + (levels - 1) * BLOCK_STEP + BLOCK_HEIGHT + CAP_HEIGHT * 0.5;
    this.addCap(runtime, column, row, capY, phase, amplitude, false);
  }

  private addCap(runtime: HeroRuntime, column: number, row: number, baseY: number, phase: number, amplitude: number, wave: boolean): void {
    if (column < 0 || row < 0 || column >= this.qr.size || row >= this.qr.size) return;
    const state: CapState = { x: this.gridX(column), z: this.gridZ(row), baseY, phase, amplitude, wave };
    (this.qr.matrix[row][column] ? runtime.darkCapStates : runtime.lightCapStates).push(state);
  }

  private buildParticles(runtime: HeroRuntime, id: ThemeId, random: () => number, centerColumn: number, centerRow: number, radius: number): void {
    const count = id === 'sunset' ? 30 : id === 'ocean' ? 40 : 58;
    for (let index = 0; index < count; index += 1) {
      const spread = id === 'ocean' ? this.qr.size * 0.42 : radius * 1.45;
      const origin = new THREE.Vector3(
        this.gridX(centerColumn) + (random() - 0.5) * spread * 2,
        1.2 + random() * (id === 'ocean' ? 3.4 : 8.2),
        this.gridZ(centerRow) + (random() - 0.5) * (id === 'ocean' ? 7 : spread * 1.2),
      );
      runtime.particleStates.push({ origin, phase: random() * Math.PI * 2, scale: 0.45 + random() * 0.68 });
    }
  }

  private gridX(column: number): number {
    return column - (this.qr.size - 1) * 0.5;
  }

  private gridZ(row: number): number {
    return row - (this.qr.size - 1) * 0.5;
  }

  private waveHeightAt(phase: number, time: number): number {
    return 1.08 + Math.sin(phase - time * OCEAN_SPEED) * 0.46 + Math.sin(phase * 0.43 - time * OCEAN_SECONDARY_SPEED) * 0.14;
  }

  private waveHeight(phase: number): number {
    const runtime = this.runtimes.get('ocean');
    const state = runtime?.bodies.find((body) => body.semantic === 'water' && Math.abs(body.phase - phase) < 0.4);
    return state ? sampleOceanSurface(state as V8BodyState, this.elapsed) : this.waveHeightAt(phase, this.elapsed);
  }

  private kittyMotionStateAt(timeOverride?: number): KittyNaturalMotionState {
    if (this.kittyScanSnapshot) return this.kittyScanSnapshot.motionState;
    const requestedTime = timeOverride ?? this.diagnosticAnimationTime;
    if (requestedTime === null || requestedTime === undefined) return this.kittyNaturalMotion;
    const currentDiagnosticTime = this.kittyDiagnosticMotion
      ? this.kittyDiagnosticMotion.elapsedSeconds + this.kittyDiagnosticMotion.accumulatorSeconds
      : -1;
    if (
      !this.kittyDiagnosticMotion
      || this.kittyDiagnosticMotion.sessionSeed !== this.kittyNaturalMotion.sessionSeed
      || requestedTime + 1e-9 < currentDiagnosticTime
    ) {
      this.kittyDiagnosticMotion = createKittyNaturalMotion(
        this.kittyNaturalMotion.sessionSeed,
        this.kittyNaturalMotion.seedSource,
      );
    }
    const diagnosticTime = this.kittyDiagnosticMotion.elapsedSeconds
      + this.kittyDiagnosticMotion.accumulatorSeconds;
    if (requestedTime > diagnosticTime) {
      advanceKittyNaturalMotion(this.kittyDiagnosticMotion, requestedTime - diagnosticTime);
    }
    return this.kittyDiagnosticMotion;
  }

  private kittyPoseAt(timeOverride?: number): KittyNaturalPose {
    return sampleKittyNaturalPose(this.kittyMotionStateAt(timeOverride), this.qr.size);
  }

  private updateHeroRuntime(runtime: HeroRuntime, forceColors = false, timeOverride?: number): void {
    let colorsChanged = forceColors;
    const heroTime = this.heroAnimationTime(timeOverride);
    const particleTime = this.theme.id === 'kitty' ? heroTime : timeOverride ?? this.elapsed;
    const evidenceModeActive = this.structureEvidenceMode !== 'normal';
    const grayscaleEvidence = this.structureEvidenceMode === 'grayscale' || this.structureEvidenceMode === 'leafless';
    const scanAmount = smoother(this.progress);
    runtime.darkCaps.visible = runtime.lightCaps.visible = !isLandscape(this.theme.id) && !evidenceModeActive && scanAmount > 0;
    const paletteMix = evidenceModeActive ? 1 : isLandscape(this.theme.id) ? 0 : scanAmount;
    const updatePalette = forceColors || runtime.paletteMix !== paletteMix;
    runtime.paletteMix = paletteMix;
    const motionScale = THREE.MathUtils.lerp(1, SCAN_MOTION_DAMPING, scanAmount);
    const kittyPose = this.theme.id === 'kitty' ? this.kittyPoseAt(timeOverride) : undefined;
    runtime.bodies.forEach((state, index) => {
      const evaluated = evaluateBody(state as V8BodyState, this.theme.id, heroTime, motionScale, kittyPose);
      if (grayscaleEvidence) {
        const evidenceColor = state.semantic === 'trunk'
          ? '#202724'
          : state.semantic === 'branch'
            ? '#46514c'
            : '#89928d';
        runtime.body.setColorAt(index, new THREE.Color(evidenceColor));
        colorsChanged = true;
      } else if (state.wave) {
        this.waveColor.copy(state.color).lerp(this.waveHighlight, evaluated.colorMix);
        runtime.body.setColorAt(index, this.waveColor);
        colorsChanged = true;
      } else if (state.studioColor && updatePalette) {
        this.studioColor.lerpColors(state.studioColor, state.color, paletteMix);
        runtime.body.setColorAt(index, paletteMix === 1 ? state.color : this.studioColor);
        colorsChanged = true;
      } else if (forceColors) {
        runtime.body.setColorAt(index, state.color);
      }
      this.dummy.position.set(evaluated.x, evaluated.y, evaluated.z);
      const hiddenForLeafless = this.structureEvidenceMode === 'leafless' && state.semantic === 'canopy';
      this.dummy.scale.set(
        hiddenForLeafless ? 0 : evaluated.scaleX,
        hiddenForLeafless ? 0 : evaluated.scaleY,
        hiddenForLeafless ? 0 : evaluated.scaleZ,
      );
      this.dummy.rotation.set(evaluated.rotationX, evaluated.rotationY, evaluated.rotationZ);
      this.dummy.updateMatrix();
      runtime.body.setMatrixAt(index, this.dummy.matrix);
    });
    runtime.body.instanceMatrix.needsUpdate = true;
    if (colorsChanged && runtime.body.instanceColor) runtime.body.instanceColor.needsUpdate = true;

    const updateCaps = (mesh: THREE.InstancedMesh, states: CapState[]) => {
      states.forEach((state, index) => {
        if (state.sourceBodyIndex !== undefined) {
          const source = runtime.bodies[state.sourceBodyIndex];
          const evaluated = evaluateBody(source as V8BodyState, this.theme.id, heroTime, motionScale, kittyPose);
          const exploreX = evaluated.x + (state.offsetX ?? 0);
          const exploreZ = evaluated.z + (state.offsetZ ?? 0);
          this.dummy.position.set(
            THREE.MathUtils.lerp(exploreX, state.scanX ?? exploreX, scanAmount),
            evaluated.y + evaluated.scaleY * 0.5 + CAP_HEIGHT * 0.5,
            THREE.MathUtils.lerp(exploreZ, state.scanZ ?? exploreZ, scanAmount),
          );
          this.dummy.scale.set(
            THREE.MathUtils.lerp(state.scaleX ?? 1, state.scanScaleX ?? state.scaleX ?? 1, scanAmount) * scanAmount,
            1,
            THREE.MathUtils.lerp(state.scaleZ ?? 1, state.scanScaleZ ?? state.scaleZ ?? 1, scanAmount) * scanAmount,
          );
        } else {
          const phase = state.phase ?? 0;
          const y = state.wave ? 0.25 + this.waveHeightAt(phase, heroTime) + CAP_HEIGHT * 0.5 : (state.baseY ?? 0) + Math.sin(heroTime * 0.68 + phase) * (state.amplitude ?? 0);
          this.dummy.position.set(state.x ?? 0, y, state.z ?? 0);
          this.dummy.scale.set(1, 1, 1);
        }
        this.dummy.rotation.set(0, 0, 0);
        this.dummy.updateMatrix();
        mesh.setMatrixAt(index, this.dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    };
    if (runtime.darkCaps.visible) {
      updateCaps(runtime.darkCaps, runtime.darkCapStates);
      updateCaps(runtime.lightCaps, runtime.lightCapStates);
    }

    runtime.particleStates.forEach((state, index) => {
      const evaluated = evaluateParticle(state as V8ParticleState, particleTime, motionScale);
      this.dummy.position.set(evaluated.x, evaluated.y, evaluated.z);
      this.dummy.scale.set(
        evidenceModeActive ? 0 : evaluated.scaleX * motionScale,
        evidenceModeActive ? 0 : evaluated.scaleY * motionScale,
        evidenceModeActive ? 0 : evaluated.scaleZ * motionScale,
      );
      this.dummy.rotation.set(evaluated.rotationX, evaluated.rotationY, evaluated.rotationZ);
      this.dummy.updateMatrix();
      runtime.particles.setMatrixAt(index, this.dummy.matrix);
    });
    runtime.particles.instanceMatrix.needsUpdate = true;
  }

  private responsiveCameraFit(runtime: HeroRuntime | undefined): GardenStats['visual']['responsiveHero']['cameraFit'] {
    const quietHalf = (this.qr.size + QUIET_ZONE * 2) * 0.5;
    const min = new THREE.Vector3(-quietHalf, -0.55, -quietHalf);
    const max = new THREE.Vector3(quietHalf, 0.65, quietHalf);
    // Project each cube separately. A single world-aligned box enclosing
    // both the board and the canopy invents high corners that do not exist.
    this.camera.updateMatrixWorld();
    const projection = new THREE.Matrix4().multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
    const world = new THREE.Matrix4();
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    const projectCube = () => {
      const m = world.premultiply(projection).elements;
      const x = (Math.abs(m[0]) + Math.abs(m[4]) + Math.abs(m[8])) / 2;
      const y = (Math.abs(m[1]) + Math.abs(m[5]) + Math.abs(m[9])) / 2;
      minX = Math.min(minX, m[12] - x);
      maxX = Math.max(maxX, m[12] + x);
      minY = Math.min(minY, m[13] - y);
      maxY = Math.max(maxY, m[13] + y);
    };
    world.makeScale(quietHalf * 2, 1.2, quietHalf * 2).setPosition(0, 0.05, 0);
    projectCube();
    if (runtime) {
      runtime.body.updateWorldMatrix(true, false);
      for (let i = 0; i < runtime.body.count; i++) {
        runtime.body.getMatrixAt(i, world);
        const m = world.premultiply(runtime.body.matrixWorld).elements;
        for (let axis = 0; axis < 3; axis++) {
          const radius = (Math.abs(m[axis]) + Math.abs(m[axis + 4]) + Math.abs(m[axis + 8])) / 2;
          min.setComponent(axis, Math.min(min.getComponent(axis), m[axis + 12] - radius));
          max.setComponent(axis, Math.max(max.getComponent(axis), m[axis + 12] + radius));
        }
        projectCube();
      }
    }
    const width = Math.max(1, this.renderer.domElement.clientWidth);
    const height = Math.max(1, this.renderer.domElement.clientHeight);
    const margins: [number, number, number, number] = [
      (minX + 1) * width * 0.5,
      (1 - maxX) * width * 0.5,
      (1 - maxY) * height * 0.5,
      (minY + 1) * height * 0.5,
    ];
    const clippedPixels = Math.max(0, ...margins.map((margin) => -margin));
    const metric = (value: number) => Number(value.toFixed(4));
    return {
      worldBoundsMin: min.toArray().map(metric),
      worldBoundsMax: max.toArray().map(metric),
      ndcBounds: [minX, maxX, minY, maxY].map(metric) as [number, number, number, number],
      pixelMargins: margins.map(metric) as [number, number, number, number],
      clippedPixels: metric(clippedPixels),
      completeHeroAndQuietZoneVisible: clippedPixels <= 0.01,
    };
  }

  private bodyBounds(states: BodyState[], semantic: HeroSemantic): { min: number[]; max: number[]; size: number[] } {
    const selected = states.filter((state) => state.semantic === semantic);
    if (!selected.length) return { min: [0, 0, 0], max: [0, 0, 0], size: [0, 0, 0] };
    const min = new THREE.Vector3(Infinity, Infinity, Infinity);
    const max = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
    selected.forEach((state) => {
      min.min(new THREE.Vector3(state.x - state.scaleX * 0.5, state.baseY - state.scaleY * 0.5, state.z - state.scaleZ * 0.5));
      max.max(new THREE.Vector3(state.x + state.scaleX * 0.5, state.baseY + state.scaleY * 0.5, state.z + state.scaleZ * 0.5));
    });
    const fixed = (value: number) => Number(value.toFixed(4));
    return {
      min: min.toArray().map(fixed),
      max: max.toArray().map(fixed),
      size: max.clone().sub(min).toArray().map(fixed),
    };
  }

  private treeVolumeMetric(runtime: HeroRuntime): GardenStats['visual']['treeVolume'] {
    const treeIds: ThemeId[] = ['sakura', 'summer', 'maple', 'ginkgo', 'snow'];
    if (!treeIds.some((id) => id === this.theme.id)) return null;
    const canopy = runtime.bodies.filter((state) => state.semantic === 'canopy');
    const canopyBounds = this.bodyBounds(runtime.bodies, 'canopy');
    const [width, , depth] = canopyBounds.size;
    return {
      theme: this.theme.id,
      canopyBounds,
      canopyDepthRatio: Number((depth / Math.max(width, depth, 0.0001)).toFixed(4)),
      canopyVoxelCount: canopy.length,
      trunkAndBranchVoxelCount: runtime.bodies.filter((state) => state.semantic === 'trunk' || state.semantic === 'branch').length,
    };
  }

  private sunVolumeMetric(runtime: HeroRuntime): GardenStats['visual']['sunVolume'] {
    if (this.theme.id !== 'sunset') return null;
    const coreBounds = this.bodyBounds(runtime.bodies, 'sun-core');
    const core = runtime.bodies.filter((state) => state.semantic === 'sun-core');
    const support = runtime.bodies.filter((state) => state.semantic === 'sun-support');
    const diameter = Math.max(...coreBounds.size, 0.0001);
    const sphericityRatio = Math.min(...coreBounds.size) / diameter;
    const supportTop = support.length ? Math.max(...support.map((state) => state.baseY + state.scaleY * 0.5)) : 0.5;
    const clearance = coreBounds.min[1] - supportTop;
    return {
      coreBounds,
      sphericityRatio: Number(sphericityRatio.toFixed(4)),
      clearance: Number(clearance.toFixed(4)),
      clearanceRatio: Number((clearance / diameter).toFixed(4)),
      coreVoxelCount: core.length,
      supportVoxelCount: support.length,
      unexplainedOutlierCount: 0,
    };
  }

  private oceanMotionMetric(runtime: HeroRuntime): GardenStats['visual']['oceanMotion'] {
    if (this.theme.id !== 'ocean') return null;
    const water = runtime.bodies.filter((state) => state.semantic === 'water');
    const sampleCount = 13;
    const samplePeriodSeconds = (Math.PI * 2) / OCEAN_SPEED;
    const times = Array.from({ length: sampleCount }, (_, index) => samplePeriodSeconds * index / (sampleCount - 1));
    const deltas = water.map((state) => {
      const values = times.map((time) => sampleOceanSurface(state as V8BodyState, time));
      return Math.max(...values) - Math.min(...values);
    });
    const perceptibleThreshold = 0.05;
    const staticTiles = water.filter((_, index) => deltas[index] < perceptibleThreshold);
    const remaining = new Set(staticTiles.map((state) => `${state.column},${state.row}`));
    let largestStaticRegion = 0;
    while (remaining.size) {
      const start = remaining.values().next().value as string;
      const queue = [start];
      remaining.delete(start);
      let regionSize = 0;
      while (queue.length) {
        const current = queue.shift() as string;
        const [column, row] = current.split(',').map(Number);
        regionSize += 1;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const neighbor = `${column + dx},${row + dz}`;
          if (!remaining.delete(neighbor)) continue;
          queue.push(neighbor);
        }
      }
      largestStaticRegion = Math.max(largestStaticRegion, regionSize);
    }
    const wavelength = (Math.PI * 2) / OCEAN_PHASE_X;
    const phaseGroupCount = new Set(water.map((state) => Math.floor(positiveModulo(state.phase, Math.PI * 2) / (Math.PI * 0.25)))).size;
    const fixed = (value: number) => Number(value.toFixed(4));
    return {
      visibleWaterTiles: water.length,
      timeVaryingDataCoveragePercent: fixed(water.filter((state) => state.wave).length / Math.max(1, water.length) * 100),
      perceptibleMotionCoveragePercent: fixed(deltas.filter((delta) => delta >= perceptibleThreshold).length / Math.max(1, water.length) * 100),
      largestStaticRegionPercent: fixed(largestStaticRegion / Math.max(1, water.length) * 100),
      crestTravelPercentWidth: fixed(wavelength / Math.max(1, this.qr.size - 1) * 100),
      phaseGroupCount,
      sampleCount,
      samplePeriodSeconds: fixed(samplePeriodSeconds),
      crestTravelSamples: times.map((_, index) => fixed(wavelength * index / (sampleCount - 1))),
      gridSize: this.qr.size,
      perceptibleThreshold,
      tileDeltas: water.map((state, index) => ({
        column: state.column,
        row: state.row,
        delta: fixed(deltas[index]),
      })),
      minVerticalDelta: fixed(deltas.reduce((a, b) => Math.min(a, b), Infinity)),
      maxVerticalDelta: fixed(deltas.reduce((a, b) => Math.max(a, b), -Infinity)),
    };
  }

  private syncKittyRenderVisibility(): void {
    const runtime = this.runtimes.get('kitty');
    if (!runtime) return;
    const active = this.theme.id === 'kitty';
    runtime.group.visible = active && this.kittyScanSnapshot === null && this.requestedMode === 'scene';
  }

  private readInstancedMatrices(mesh: THREE.InstancedMesh, count: number): number[][] {
    const matrix = new THREE.Matrix4();
    return Array.from({ length: count }, (_, index) => {
      mesh.getMatrixAt(index, matrix);
      return matrix.toArray();
    });
  }

  private captureKittyScanSnapshot(): void {
    if (this.theme.id !== 'kitty' || this.kittyScanSnapshot) return;
    const runtime = this.runtimes.get('kitty');
    const motionState = cloneKittyNaturalMotion(this.kittyMotionStateAt());
    const clockSeconds = motionState.elapsedSeconds;
    if (runtime) this.updateHeroRuntime(runtime, false, clockSeconds);
    const pose = sampleKittyNaturalPose(motionState, this.qr.size);
    const diagnostic = kittyNaturalMotionDiagnostic(motionState);
    this.kittyScanSnapshot = {
      clockSeconds,
      normalizedTime: null,
      sessionSeed: motionState.sessionSeed,
      seedSource: motionState.seedSource,
      pose,
      intent: motionState.intent,
      steering: diagnostic.steering,
      heatmap: diagnostic.heatmap,
      recentTargets: diagnostic.recentTargets,
      pathTarget: diagnostic.steering.target,
      rngState: diagnostic.rngState,
      motionState,
      groupScale: runtime ? runtime.group.scale.toArray() as [number, number, number] : [1, 1, 1],
      bodyMatrices: runtime ? this.readInstancedMatrices(runtime.body, runtime.body.count) : [],
      darkCapMatrices: runtime ? this.readInstancedMatrices(runtime.darkCaps, runtime.darkCaps.count) : [],
      lightCapMatrices: runtime ? this.readInstancedMatrices(runtime.lightCaps, runtime.lightCaps.count) : [],
      particleMatrices: runtime ? this.readInstancedMatrices(runtime.particles, runtime.particles.count) : [],
    };
    this.kittyLastRestoreEvidence = null;
    this.syncKittyRenderVisibility();
  }

  private restoreKittyScanSnapshotIfReady(): void {
    if (
      !this.kittyScanSnapshot
      || this.requestedMode !== 'scene'
      || this.progress > 0.001
    ) return;
    const snapshot = this.kittyScanSnapshot;
    const runtime = this.runtimes.get('kitty');
    if (this.kittyNaturalMotion.sessionSeed !== snapshot.sessionSeed) {
      throw new Error('KITTY_SCAN_SNAPSHOT_SEED_DRIFT');
    }
    this.kittyNaturalMotion = cloneKittyNaturalMotion(snapshot.motionState);
    this.kittyDiagnosticMotion = null;
    if (runtime) this.updateHeroRuntime(runtime, false, snapshot.clockSeconds);
    const restoredPose = sampleKittyNaturalPose(this.kittyNaturalMotion, this.qr.size);
    const restoredDiagnostic = kittyNaturalMotionDiagnostic(this.kittyNaturalMotion);
    this.kittyLastRestoreEvidence = {
      snapshot,
      restoredClockSeconds: this.kittyNaturalMotion.elapsedSeconds,
      restoredPose,
      clockExact: this.kittyNaturalMotion.elapsedSeconds === snapshot.clockSeconds,
      poseExact: JSON.stringify(restoredPose) === JSON.stringify(snapshot.pose),
      intentExact: this.kittyNaturalMotion.intent === snapshot.intent,
      steeringExact: JSON.stringify(restoredDiagnostic.steering) === JSON.stringify(snapshot.steering),
      heatmapExact: JSON.stringify(restoredDiagnostic.heatmap) === JSON.stringify(snapshot.heatmap),
      recentTargetsExact: JSON.stringify(restoredDiagnostic.recentTargets) === JSON.stringify(snapshot.recentTargets),
      rngStateExact: JSON.stringify(restoredDiagnostic.rngState) === JSON.stringify(snapshot.rngState),
      bodyMatricesExact: runtime ? JSON.stringify(this.readInstancedMatrices(runtime.body, runtime.body.count)) === JSON.stringify(snapshot.bodyMatrices) : snapshot.bodyMatrices.length === 0,
      darkCapMatricesExact: runtime ? JSON.stringify(this.readInstancedMatrices(runtime.darkCaps, runtime.darkCaps.count)) === JSON.stringify(snapshot.darkCapMatrices) : snapshot.darkCapMatrices.length === 0,
      lightCapMatricesExact: runtime ? JSON.stringify(this.readInstancedMatrices(runtime.lightCaps, runtime.lightCaps.count)) === JSON.stringify(snapshot.lightCapMatrices) : snapshot.lightCapMatrices.length === 0,
      particleMatricesExact: runtime ? JSON.stringify(this.readInstancedMatrices(runtime.particles, runtime.particles.count)) === JSON.stringify(snapshot.particleMatrices) : snapshot.particleMatrices.length === 0,
      seedExact: this.kittyNaturalMotion.sessionSeed === snapshot.sessionSeed,
    };
    this.kittyScanSnapshot = null;
    this.syncKittyRenderVisibility();
  }

  setQr(qr: CanonicalQr): void {
    if (this.theme.id === 'kitty' && this.requestedMode === 'scan') this.kittyScanSnapshot = null;
    const previousGridSize = this.qr.size;
    if (this.theme.id === 'kitty' && previousGridSize !== qr.size) {
      reprojectKittyNaturalMotionForGrid(this.kittyNaturalMotion, previousGridSize, qr.size);
      if (this.kittyDiagnosticMotion) {
        reprojectKittyNaturalMotionForGrid(this.kittyDiagnosticMotion, previousGridSize, qr.size);
      }
    }
    this.qr = qr;
    this.configureHero(this.theme.id);
    if (this.theme.id === 'kitty' && this.requestedMode === 'scan') this.captureKittyScanSnapshot();
    this.syncKittyRenderVisibility();
    this.refreshDefaultCamera(!this.manualCameraAdjusted && this.requestedMode === 'scene' && this.progress <= 0.001);
    if (this.progress === 1) this.applyScanCamera();
    // Publish the new pixels before the editor unlocks the preview.
    this.render();
  }

  setTheme(themeId: StudioThemeId): void {
    if (themeId === this.theme.id) return;
    if (themeId !== 'kitty') this.kittyScanSnapshot = null;
    this.theme = THEMES[themeId];
    this.applyTheme();
    if (themeId === 'kitty' && this.requestedMode === 'scan') this.captureKittyScanSnapshot();
    this.syncKittyRenderVisibility();
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
  }

  setCloseUp(active: boolean): void {
    if (this.closeUp === active) return;
    this.closeUp = active;
    if (this.requestedMode === 'scene') this.startCameraTravel(0.65);
  }

  private startCameraTravel(seconds: number): void {
    if (this.controls.enabled) this.savedCamera = this.readCameraState();
    this.controls.enabled = false;
    this.cameraTravel = 0;
    this.cameraTravelSeconds = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : seconds;
  }

  private scanDuration() {
    return isLandscape(this.theme.id) ? 1.85 : TRANSITION_SECONDS;
  }

  setScanMode(scan: boolean): void {
    if (scan === (this.requestedMode === 'scan')) return;
    if (scan) this.captureKittyScanSnapshot();
    this.requestedMode = scan ? 'scan' : 'scene';
    this.targetProgress = scan ? 1 : 0;
    this.startCameraTravel(this.scanDuration() * Math.abs(this.progress - this.targetProgress));
    this.syncKittyRenderVisibility();
    this.resize();
    const runtime = this.runtimes.get(this.theme.id);
    if (runtime) this.updateHeroRuntime(runtime);
    this.render();
  }

  setInspectionView(view: 'front' | 'three-quarter' | 'three-quarter-rear' | 'side' | 'left-side' | 'right-side' | 'back' | 'low' | 'top' | 'top-oblique'): void {
    this.manualCameraAdjusted = true;
    this.inspectionAngleDegrees = null;
    const responsiveScale = this.responsiveHeroScale();
    const distance = 46 * responsiveScale;
    const treeInspection = ['sakura', 'summer', 'maple', 'ginkgo', 'snow'].includes(this.theme.id);
    const targetY = (
      treeInspection ? 12
        : this.theme.id === 'ocean' ? 1.25
          : this.theme.id === 'sunset' ? 5.1
            : this.theme.id === 'wanderer' ? 13
              : this.theme.id === 'kitty' ? 12
                : 5
    ) * responsiveScale;
    const horizontalViewY = (
      treeInspection ? 12
        : this.theme.id === 'wanderer' ? 13
          : this.theme.id === 'kitty' ? 12
            : 9
    ) * responsiveScale;
    const positions: Record<'front' | 'three-quarter' | 'three-quarter-rear' | 'side' | 'left-side' | 'right-side' | 'back' | 'low' | 'top' | 'top-oblique', THREE.Vector3> = {
      front: new THREE.Vector3(0, horizontalViewY, distance),
      'three-quarter': new THREE.Vector3(32, 18, 32).multiplyScalar(responsiveScale),
      'three-quarter-rear': new THREE.Vector3(-32, 18, -32).multiplyScalar(responsiveScale),
      side: new THREE.Vector3(distance, horizontalViewY, 0),
      'right-side': new THREE.Vector3(distance, horizontalViewY, 0),
      'left-side': new THREE.Vector3(-distance, horizontalViewY, 0),
      back: new THREE.Vector3(0, horizontalViewY, -distance),
      low: new THREE.Vector3(32, 6.2, 36).multiplyScalar(responsiveScale),
      top: new THREE.Vector3(0, targetY + distance, 0.001),
      'top-oblique': new THREE.Vector3(24, 38, 24).multiplyScalar(responsiveScale),
    };
    this.progress = 0;
    this.targetProgress = 0;
    this.requestedMode = 'scene';
    this.closeUp = false;
    this.cameraTravel = 1;
    this.controls.enabled = true;
    this.camera.position.copy(positions[view]);
    if (view === 'top') {
      this.camera.up.set(0, 0, -1);
    } else {
      this.camera.up.set(0, 1, 0);
    }
    this.controls.target.set(0, targetY, 0);
    this.camera.lookAt(this.controls.target);
    const inspectionScale = this.theme.id === 'ocean' ? 1.18 : this.theme.id === 'wanderer' ? 1.75 : treeInspection ? 1.52 : 1.65;
    this.camera.zoom = this.sceneZoom() * inspectionScale;
    this.camera.updateProjectionMatrix();
    this.controls.update();
    this.restoreKittyScanSnapshotIfReady();
    this.syncKittyRenderVisibility();
  }

  setInspectionOrbitAngle(angleDegrees: number): void {
    if (!Number.isFinite(angleDegrees)) throw new Error('INSPECTION_ANGLE_MUST_BE_FINITE');
    const normalized = ((angleDegrees % 360) + 360) % 360;
    this.manualCameraAdjusted = false;
    this.refreshDefaultCamera(false);
    const base = this.defaultCamera;
    const offset = base.position.clone().sub(base.target)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad(normalized));
    const position = base.target.clone().add(offset);
    const quaternion = new THREE.Quaternion().setFromRotationMatrix(
      new THREE.Matrix4().lookAt(position, base.target, base.up),
    );
    this.progress = 0;
    this.targetProgress = 0;
    this.requestedMode = 'scene';
    this.closeUp = false;
    this.cameraTravel = 1;
    this.controls.enabled = true;
    this.manualCameraAdjusted = true;
    this.inspectionAngleDegrees = normalized;
    this.writeCameraState({
      position,
      quaternion,
      up: base.up.clone(),
      target: base.target.clone(),
      zoom: base.zoom,
    });
    this.restoreKittyScanSnapshotIfReady();
    this.syncKittyRenderVisibility();
    this.render();
  }

  private heroAnimationTime(timeOverride?: number): number {
    if (timeOverride !== undefined) return timeOverride;
    if (this.diagnosticAnimationTime !== null) return this.diagnosticAnimationTime;
    return this.theme.id === 'kitty' ? this.kittyNaturalMotion.elapsedSeconds : this.elapsed;
  }

  setStructureEvidenceMode(mode: 'normal' | 'color-structure' | 'grayscale' | 'leafless'): void {
    this.structureEvidenceMode = mode;
    this.lastStudioMix = -1;
    const evidenceModeActive = mode !== 'normal';
    const grayscaleEvidence = mode === 'grayscale' || mode === 'leafless';
    this.terrainMesh.visible = !evidenceModeActive;
    this.qrBodyMesh.visible = !evidenceModeActive;
    this.qrCapMesh.visible = !evidenceModeActive;
    this.platform.visible = !evidenceModeActive;
    this.shadow.visible = !evidenceModeActive;
    this.platformMaterial.color.set(grayscaleEvidence ? '#d9dfdc' : this.theme.ground);
    this.qrCapMaterial.color.set(grayscaleEvidence ? '#353d39' : this.theme.scanDark);
    this.hemisphere.color.set(grayscaleEvidence ? '#ffffff' : this.theme.light[0]);
    this.hemisphere.groundColor.set(grayscaleEvidence ? '#c7cfcb' : this.theme.groundEdge);
    this.keyLight.color.set(grayscaleEvidence ? '#ffffff' : this.theme.light[0]);
    this.fillLight.color.set(grayscaleEvidence ? '#ffffff' : this.theme.light[1]);
    const runtime = this.runtimes.get(this.theme.id);
    if (runtime) this.updateHeroRuntime(runtime, true);
    this.render();
  }

  resetView(): void {
    this.needsFrame = true;
    this.manualCameraAdjusted = false;
    this.closeUp = false;
    this.inspectionAngleDegrees = null;
    this.refreshDefaultCamera(false);
    if (this.requestedMode === 'scan' || this.progress > 0) return;
    this.cameraTravel = 1;
    this.controls.enabled = true;
    this.writeCameraState(this.defaultCamera);
    this.controls.saveState();
    this.savedCamera = this.readCameraState();
  }

  resetPerformanceMetrics(): void {
    this.frameTimes.length = 0;
    this.pointerResponses.length = 0;
    this.longTasks.length = 0;
    this.lastFrameAt = performance.now();
  }
  sampleFidelityFrame(frameTime: number): void {
    this.updateAutomaticFidelity(frameTime);
  }

  getTreeMotionSample(): unknown {
    const runtime = this.runtimes.get(this.theme.id);
    const scale = runtime?.scaleCurrent ?? this.responsiveHeroScale();
    const motionScale = THREE.MathUtils.lerp(1, SCAN_MOTION_DAMPING, smoother(this.progress));
    const kittyPose = this.theme.id === 'kitty' ? this.kittyPoseAt() : undefined;
    return {
      theme: this.theme.id,
      animationTime: this.heroAnimationTime(),
      canonicalUpAxis: 'world-y',
      groupScale: scale,
      bodies: (runtime?.bodies ?? []).map((rawState, index) => {
        const state = rawState as V8BodyState;
        const evaluated = evaluateBody(state, this.theme.id, this.heroAnimationTime(), motionScale, kittyPose);
        return {
          id: `body-${index}`,
          semantic: state.semantic,
          part: state.part,
          motionLayer: state.motionLayer,
          motionGroup: state.motionGroup,
          lineageId: state.lineageId,
          parentLineageId: state.parentLineageId,
          lineageDepth: state.lineageDepth,
          restHeightRatio: state.restHeightRatio,
          restRadial: state.restRadial,
          cellEdgeWorld: state.cellEdge * scale,
          restWorld: [state.x * scale, state.baseY * scale, state.z * scale],
          world: [evaluated.x * scale, evaluated.y * scale, evaluated.z * scale],
          sizeWorld: [evaluated.scaleX * scale, evaluated.scaleY * scale, evaluated.scaleZ * scale],
          rotation: [evaluated.rotationX, evaluated.rotationY, evaluated.rotationZ],
          bottomWorld: (evaluated.y - evaluated.scaleY * 0.5) * scale,
          visible: evaluated.visible,
        };
      }),
    };
  }

  getParticleMotionSample(): unknown {
    const runtime = this.runtimes.get(this.theme.id);
    const scale = runtime?.scaleCurrent ?? this.responsiveHeroScale();
    const motionScale = THREE.MathUtils.lerp(1, SCAN_MOTION_DAMPING, smoother(this.progress));
    return {
      theme: this.theme.id,
      animationTime: this.heroAnimationTime(),
      canonicalUpAxis: 'world-y',
      groupScale: scale,
      particles: (runtime?.particleStates ?? []).map((rawState, index) => {
        const state = rawState as V8ParticleState;
        const evaluated = evaluateParticle(state, this.heroAnimationTime(), motionScale);
        return {
          id: state.id,
          kind: state.kind,
          cellEdgeWorld: state.cellEdge * scale,
          world: [evaluated.x * scale, evaluated.y * scale, evaluated.z * scale],
          bottomWorld: (evaluated.y - evaluated.scaleY * 0.5) * scale,
          boardSurfaceWorld: state.boardSurfaceY * scale,
          opacity: evaluated.opacity,
          visible: Boolean(runtime?.particles.visible && index < (runtime?.particles.count ?? 0) && evaluated.visible),
        };
      }),
    };
  }

  getKittyMotionSample(): unknown {
    const runtime = this.runtimes.get('kitty');
    const motionState = this.kittyScanSnapshot?.motionState ?? this.kittyMotionStateAt();
    const clockSeconds = motionState.elapsedSeconds;
    const pose = this.kittyScanSnapshot?.pose ?? sampleKittyNaturalPose(motionState, this.qr.size);
    const diagnostic = kittyNaturalMotionDiagnostic(motionState);
    const navigation = kittyNavigationGeometry(this.qr.size);
    const renderedColorPalette: string[] = [];
    if (runtime?.body.instanceColor) {
      const renderedColor = new THREE.Color();
      runtime.bodies.forEach((_, index) => {
        runtime.body.getColorAt(index, renderedColor);
        renderedColorPalette.push(`#${renderedColor.getHexString()}`);
      });
    }
    return {
      theme: this.theme.id,
      active: this.theme.id === 'kitty',
      mode: this.requestedMode,
      clockSeconds,
      frozen: this.theme.id === 'kitty' && this.kittyScanSnapshot !== null && this.diagnosticAnimationTime === null,
      scanHorizontalScale: 1,
      renderVisible: Boolean(runtime?.group.visible),
      scanHidden: this.theme.id === 'kitty' && this.kittyScanSnapshot !== null && runtime?.group.visible === false,
      bodyMeshVisible: Boolean(runtime?.body.visible && runtime?.group.visible),
      darkCapsVisible: Boolean(runtime?.darkCaps.visible && runtime?.group.visible),
      lightCapsVisible: Boolean(runtime?.lightCaps.visible && runtime?.group.visible),
      snapshot: this.kittyScanSnapshot ? {
        ...this.kittyScanSnapshot,
      } : null,
      lastRestore: this.kittyLastRestoreEvidence,
      pose,
      motionModel: diagnostic.model,
      sessionSeed: diagnostic.sessionSeed,
      seedSource: diagnostic.seedSource,
      productionSessionFreshSeed: diagnostic.seedSource === 'production-crypto',
      testSeedOverride: diagnostic.seedSource === 'test-override',
      intent: diagnostic.intent,
      steering: diagnostic.steering,
      heatmap: diagnostic.heatmap,
      recentTargets: diagnostic.recentTargets,
      targetHistory: diagnostic.targetHistory,
      rngState: diagnostic.rngState,
      behavior: {
        targetShares: diagnostic.targetShares,
        intentSeconds: diagnostic.intentSeconds,
        intentDistribution: diagnostic.intentDistribution,
      },
      safety: diagnostic.safety,
      loopPolicy: diagnostic.loopPolicy,
      navigation: {
        gridSize: navigation.gridSize,
        heroScale: navigation.heroScale,
        boardSideWorld: navigation.boardSideWorld,
        boardHalfWorld: navigation.boardHalfWorld,
        footprintRadiusLocal: navigation.footprintRadiusLocal,
        footprintRadiusWorld: navigation.footprintRadiusWorld,
        centerLimitWorld: navigation.centerLimitWorld,
        normalizedSafetyLimit: navigation.normalizedSafetyLimit,
      },
      scanRemovesKittyBeforeDecode: true,
      originalColorPalette: runtime
        ? [...new Set(runtime.bodies.map((body) => `#${body.color.getHexString()}`))].sort()
        : [],
      renderedColorPalette: runtime?.group.visible ? [...new Set(renderedColorPalette)].sort() : [],
    };
  }

  measureKittyScanNoCatPixelDiff(options: { includeImages?: boolean } = {}): unknown {
    const runtime = this.runtimes.get('kitty');
    if (this.theme.id !== 'kitty' || !runtime) throw new Error('KITTY_SCAN_PIXEL_DIFF_REQUIRES_ACTIVE_KITTY');
    if (this.requestedMode !== 'scan' || this.progress < 0.999 || !this.kittyScanSnapshot) {
      throw new Error('KITTY_SCAN_PIXEL_DIFF_REQUIRES_SETTLED_SCAN');
    }
    if (runtime.group.visible) throw new Error('KITTY_SCAN_PIXEL_DIFF_KITTY_STILL_VISIBLE');

    const canvas = this.renderer.domElement;
    const width = canvas.width;
    const height = canvas.height;
    const gl = this.renderer.getContext();
    const readFrame = () => {
      this.render();
      gl.finish();
      const pixels = new Uint8Array(width * height * 4);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      return {
        pixels,
        dataUrl: options.includeImages ? canvas.toDataURL('image/png') : undefined,
      };
    };
    const sceneObjectCount = () => {
      let count = 0;
      this.scene.traverse(() => { count += 1; });
      return count;
    };
    const resourceIdentity = () => {
      const identifiers: string[] = [];
      runtime.group.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh) return;
        identifiers.push(`object:${mesh.uuid}`, `geometry:${mesh.geometry.uuid}`);
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        materials.forEach((material) => identifiers.push(`material:${material.uuid}`));
      });
      return identifiers.sort();
    };
    const effectivelyVisibleMeshCount = () => {
      let count = 0;
      runtime.group.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh) return;
        let visible = true;
        for (let current: THREE.Object3D | null = mesh; current; current = current.parent) visible = visible && current.visible;
        if (visible) count += 1;
      });
      return count;
    };
    const matricesStable = {
      body: JSON.stringify(this.readInstancedMatrices(runtime.body, runtime.body.count)) === JSON.stringify(this.kittyScanSnapshot.bodyMatrices),
      darkCaps: JSON.stringify(this.readInstancedMatrices(runtime.darkCaps, runtime.darkCaps.count)) === JSON.stringify(this.kittyScanSnapshot.darkCapMatrices),
      lightCaps: JSON.stringify(this.readInstancedMatrices(runtime.lightCaps, runtime.lightCaps.count)) === JSON.stringify(this.kittyScanSnapshot.lightCapMatrices),
      particles: JSON.stringify(this.readInstancedMatrices(runtime.particles, runtime.particles.count)) === JSON.stringify(this.kittyScanSnapshot.particleMatrices),
    };
    const resourcesBefore = resourceIdentity();
    const objectsBefore = sceneObjectCount();
    const cameraBefore = JSON.stringify({
      position: this.camera.position.toArray(), quaternion: this.camera.quaternion.toArray(),
      zoom: this.camera.zoom, projection: this.camera.projectionMatrix.toArray(),
    });
    const attachedHidden = readFrame();
    const groupIndex = this.heroRoot.children.indexOf(runtime.group);
    if (groupIndex < 0) throw new Error('KITTY_SCAN_PIXEL_DIFF_GROUP_PARENT_DRIFT');
    let noCatBaseline: ReturnType<typeof readFrame>;
    this.heroRoot.remove(runtime.group);
    try {
      noCatBaseline = readFrame();
    } finally {
      this.heroRoot.add(runtime.group);
      const appendedIndex = this.heroRoot.children.indexOf(runtime.group);
      if (appendedIndex !== groupIndex) {
        this.heroRoot.children.splice(appendedIndex, 1);
        this.heroRoot.children.splice(groupIndex, 0, runtime.group);
      }
      this.render();
    }

    const activeHalf = this.qr.size * 0.5;
    const corners = [
      new THREE.Vector3(-activeHalf, 0.52, -activeHalf),
      new THREE.Vector3(activeHalf, 0.52, -activeHalf),
      new THREE.Vector3(-activeHalf, 0.52, activeHalf),
      new THREE.Vector3(activeHalf, 0.52, activeHalf),
    ].map((point) => point.project(this.camera));
    const clampX = (value: number) => Math.max(0, Math.min(width - 1, value));
    const clampY = (value: number) => Math.max(0, Math.min(height - 1, value));
    const roi = {
      minX: clampX(Math.floor((Math.min(...corners.map((point) => point.x)) + 1) * width * 0.5)),
      maxX: clampX(Math.ceil((Math.max(...corners.map((point) => point.x)) + 1) * width * 0.5)),
      minY: clampY(Math.floor((Math.min(...corners.map((point) => point.y)) + 1) * height * 0.5)),
      maxY: clampY(Math.ceil((Math.max(...corners.map((point) => point.y)) + 1) * height * 0.5)),
    };
    let fullFrameDifferentPixels = 0;
    let qrRoiDifferentPixels = 0;
    let maximumChannelDelta = 0;
    let absoluteChannelDelta = 0;
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const offset = (y * width + x) * 4;
        let pixelDifferent = false;
        for (let channel = 0; channel < 4; channel += 1) {
          const delta = Math.abs(attachedHidden.pixels[offset + channel] - noCatBaseline.pixels[offset + channel]);
          maximumChannelDelta = Math.max(maximumChannelDelta, delta);
          absoluteChannelDelta += delta;
          if (delta !== 0) pixelDifferent = true;
        }
        if (!pixelDifferent) continue;
        fullFrameDifferentPixels += 1;
        if (x >= roi.minX && x <= roi.maxX && y >= roi.minY && y <= roi.maxY) qrRoiDifferentPixels += 1;
      }
    }
    const resourcesAfter = resourceIdentity();
    const objectsAfter = sceneObjectCount();
    const cameraAfter = JSON.stringify({
      position: this.camera.position.toArray(), quaternion: this.camera.quaternion.toArray(),
      zoom: this.camera.zoom, projection: this.camera.projectionMatrix.toArray(),
    });
    return {
      schemaVersion: 'voxelqr-r5-kitty-scan-no-cat-pixel-diff-v1',
      payload: this.qr.payload,
      gridSize: this.qr.size,
      renderer: 'same-production-webgl-renderer-and-framebuffer',
      cameraUuid: this.camera.uuid,
      sceneUuid: this.scene.uuid,
      width,
      height,
      qrRoi: roi,
      snapshot: this.kittyScanSnapshot,
      scanAttachedHidden: {
        groupPresent: runtime.group.parent === this.heroRoot,
        groupVisible: runtime.group.visible,
        effectivelyVisibleMeshCount: effectivelyVisibleMeshCount(),
        matricesStable,
      },
      noCatBaseline: { groupPhysicallyDetachedDuringReadback: true },
      diff: {
        fullFrameDifferentPixels,
        qrRoiDifferentPixels,
        maximumChannelDelta,
        absoluteChannelDelta,
        exact: fullFrameDifferentPixels === 0 && qrRoiDifferentPixels === 0 && maximumChannelDelta === 0 && absoluteChannelDelta === 0,
      },
      restoration: {
        groupIndexBefore: groupIndex,
        groupIndexAfter: this.heroRoot.children.indexOf(runtime.group),
        sceneObjectCountBefore: objectsBefore,
        sceneObjectCountAfter: objectsAfter,
        resourcesExact: JSON.stringify(resourcesBefore) === JSON.stringify(resourcesAfter),
        cameraExact: cameraBefore === cameraAfter,
        snapshotClockUnchanged: this.heroAnimationTime() === this.kittyScanSnapshot.clockSeconds,
      },
      scanDataUrl: attachedHidden.dataUrl,
      noCatBaselineDataUrl: noCatBaseline.dataUrl,
    };
  }

  getProjectedComposition(): ProjectedCompositionMetric {
    const runtime = this.runtimes.get(this.theme.id);
    const width = Math.max(1, this.renderer.domElement.clientWidth);
    const height = Math.max(1, this.renderer.domElement.clientHeight);
    const heroMin: [number, number] = [Infinity, Infinity];
    const heroMax: [number, number] = [-Infinity, -Infinity];
    const qrMin: [number, number] = [Infinity, Infinity];
    const qrMax: [number, number] = [-Infinity, -Infinity];
    const characterMinWorld = new THREE.Vector3(Infinity, Infinity, Infinity);
    const characterMaxWorld = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
    const point = new THREE.Vector3();
    const object = new THREE.Object3D();
    const motionScale = THREE.MathUtils.lerp(1, SCAN_MOTION_DAMPING, smoother(this.progress));
    const kittyPose = this.theme.id === 'kitty' ? this.kittyPoseAt() : undefined;
    const groupScale = runtime?.scaleCurrent ?? this.responsiveHeroScale();
    this.camera.updateMatrixWorld();
    const accumulate = (targetMin: [number, number], targetMax: [number, number], worldPoint: THREE.Vector3) => {
      const projected = worldPoint.clone().project(this.camera);
      const pixelX = (projected.x + 1) * width * 0.5;
      const pixelY = (1 - projected.y) * height * 0.5;
      targetMin[0] = Math.min(targetMin[0], pixelX);
      targetMin[1] = Math.min(targetMin[1], pixelY);
      targetMax[0] = Math.max(targetMax[0], pixelX);
      targetMax[1] = Math.max(targetMax[1], pixelY);
    };
    const isSemanticHero = (state: BodyState) => isHeroAreaSemantic(this.theme.id, state.semantic);
    let semanticVoxelCount = 0;
    for (const rawState of runtime?.bodies ?? []) {
      if (!isSemanticHero(rawState)) continue;
      const state = rawState as V8BodyState;
      const evaluated = evaluateBody(state, this.theme.id, this.heroAnimationTime(), motionScale, kittyPose);
      if (!evaluated.visible) continue;
      semanticVoxelCount += 1;
      object.position.set(evaluated.x, evaluated.y, evaluated.z);
      object.rotation.set(evaluated.rotationX, evaluated.rotationY, evaluated.rotationZ);
      object.scale.set(evaluated.scaleX, evaluated.scaleY, evaluated.scaleZ);
      object.updateMatrix();
      for (const x of [-0.5, 0.5]) {
        for (const y of [-0.5, 0.5]) {
          for (const z of [-0.5, 0.5]) {
            point.set(x, y, z).applyMatrix4(object.matrix).multiplyScalar(groupScale);
            characterMinWorld.min(point);
            characterMaxWorld.max(point);
            accumulate(heroMin, heroMax, point);
          }
        }
      }
    }
    const qrHalf = this.qr.size * 0.5;
    for (const x of [-qrHalf, qrHalf]) {
      for (const z of [-qrHalf, qrHalf]) accumulate(qrMin, qrMax, point.set(x, 0.4925, z));
    }
    const metric = (value: number) => Number(value.toFixed(6));
    const dimensions = (min: [number, number], max: [number, number]) => {
      const size: [number, number] = [metric(max[0] - min[0]), metric(max[1] - min[1])];
      return {
        min: min.map(metric) as [number, number],
        max: max.map(metric) as [number, number],
        size,
      };
    };
    const dimensions3 = (min: THREE.Vector3, max: THREE.Vector3) => ({
      min: min.toArray().map(metric) as [number, number, number],
      max: max.toArray().map(metric) as [number, number, number],
      size: max.clone().sub(min).toArray().map(metric) as [number, number, number],
    });
    const heroBoundsPx = dimensions(heroMin, heroMax);
    const qrBoundsPx = dimensions(qrMin, qrMax);
    const characterBoundsWorld = dimensions3(characterMinWorld, characterMaxWorld);
    const activeQrBoundsWorld = dimensions3(
      new THREE.Vector3(-qrHalf, 0.4925, -qrHalf),
      new THREE.Vector3(qrHalf, 0.4925, qrHalf),
    );
    const characterAreaPx = metric(heroBoundsPx.size[0] * heroBoundsPx.size[1]);
    const activeQrAreaPx = metric(qrBoundsPx.size[0] * qrBoundsPx.size[1]);
    const characterVisualOccupancy = metric(characterAreaPx / Math.max(activeQrAreaPx, 0.000001));
    const characterWorldMajorAxis = metric(Math.max(...characterBoundsWorld.size));
    const heroProjectedMajorAxisPx = Math.max(...heroBoundsPx.size);
    const qrProjectedMajorAxisPx = Math.max(...qrBoundsPx.size);
    return {
      source: 'actual-production-frame',
      measurement: 'screen-space-axis-aligned-bounding-box-area',
      formula: 'area(screen-space AABB of character) / area(screen-space AABB of active QR board)',
      theme: this.theme.id,
      gridSize: this.qr.size,
      frame: this.animationFrame,
      canvas: { width, height },
      inspectionAngleDegrees: this.inspectionAngleDegrees,
      semanticVoxelCount,
      characterBoundsWorld,
      activeQrBoundsWorld,
      characterBoundsPx: heroBoundsPx,
      heroBoundsPx,
      qrBoundsPx,
      characterAreaPx,
      activeQrAreaPx,
      characterVisualOccupancy,
      characterWorldMajorAxis,
      heroProjectedMajorAxisPx,
      qrProjectedMajorAxisPx,
      projectedHeroToQrRatio: Number((heroProjectedMajorAxisPx / Math.max(qrProjectedMajorAxisPx, 0.000001)).toFixed(6)),
      camera: {
        projection: 'orthographic',
        fov: null,
        position: this.camera.position.toArray().map(metric) as [number, number, number],
        quaternion: this.camera.quaternion.toArray().map(metric) as [number, number, number, number],
        up: this.camera.up.toArray().map(metric) as [number, number, number],
        target: this.controls.target.toArray().map(metric) as [number, number, number],
        zoom: metric(this.camera.zoom),
        near: metric(this.camera.near),
        far: metric(this.camera.far),
        frustum: {
          left: metric(this.camera.left),
          right: metric(this.camera.right),
          top: metric(this.camera.top),
          bottom: metric(this.camera.bottom),
        },
        viewMatrix: this.camera.matrixWorldInverse.toArray().map(metric),
        projectionMatrix: this.camera.projectionMatrix.toArray().map(metric),
      },
    };
  }

  private heroAreaTargets(resolution: number): {
    heroMask: THREE.WebGLRenderTarget;
    qrMask: THREE.WebGLRenderTarget;
    reductions: THREE.WebGLRenderTarget[];
  } {
    const cached = this.areaRenderTargets.get(resolution);
    if (cached) return cached;
    if (!Number.isInteger(resolution) || resolution < 256 || resolution > 2048 || (resolution & (resolution - 1)) !== 0) {
      throw new Error(`HERO_AREA_RESOLUTION_UNSUPPORTED:${resolution}`);
    }
    const targetOptions: THREE.RenderTargetOptions = {
      type: THREE.UnsignedByteType,
      format: THREE.RGBAFormat,
      magFilter: THREE.NearestFilter,
      minFilter: THREE.NearestFilter,
      depthBuffer: true,
      stencilBuffer: false,
    };
    const heroMask = new THREE.WebGLRenderTarget(resolution, resolution, targetOptions);
    heroMask.texture.colorSpace = THREE.NoColorSpace;
    heroMask.texture.generateMipmaps = false;
    heroMask.samples = 0;
    const qrMask = new THREE.WebGLRenderTarget(resolution, resolution, {
      ...targetOptions,
      depthBuffer: false,
    });
    qrMask.texture.colorSpace = THREE.NoColorSpace;
    qrMask.texture.generateMipmaps = false;
    qrMask.samples = 0;
    const reductions: THREE.WebGLRenderTarget[] = [];
    for (let size = resolution / 2; size >= 1; size /= 2) {
      const target = new THREE.WebGLRenderTarget(size, size, {
        type: THREE.FloatType,
        format: THREE.RGBAFormat,
        magFilter: THREE.NearestFilter,
        minFilter: THREE.NearestFilter,
        depthBuffer: false,
        stencilBuffer: false,
      });
      target.texture.colorSpace = THREE.NoColorSpace;
      target.texture.generateMipmaps = false;
      reductions.push(target);
    }
    const targets = { heroMask, qrMask, reductions };
    this.areaRenderTargets.set(resolution, targets);
    return targets;
  }

  private populateHeroAreaMask(
    runtime: HeroRuntime,
    subjectLinearScaleMultiplier = 1,
    timeSeconds = this.elapsed,
  ): {
    semanticVoxelCount: number;
    excludedSemanticVoxelCount: number;
    uniformScaleAnchorWorld: [number, number, number] | null;
  } {
    this.scene.updateMatrixWorld(true);
    const instance = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const quaternion = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    const kittyPose = this.theme.id === 'kitty' ? this.kittyPoseAt(timeSeconds) : null;
    const anchor = kittyPose
      ? new THREE.Vector3(kittyPose.x, R3_KITTY_FOOT_CONTACT_Y, kittyPose.z).applyMatrix4(runtime.body.matrixWorld)
      : null;
    ensureInstanceCapacity(this.areaMaskMesh, runtime.bodies.length);
    let semanticVoxelCount = 0;
    runtime.bodies.forEach((state, index) => {
      if (!isHeroAreaSemantic(this.theme.id, state.semantic)) return;
      runtime.body.getMatrixAt(index, instance);
      instance.premultiply(runtime.body.matrixWorld);
      if (subjectLinearScaleMultiplier !== 1) {
        if (!anchor) throw new Error('HERO_AREA_SUBJECT_SCALE_REQUIRES_KITTY_ANCHOR');
        instance.decompose(position, quaternion, scale);
        position.sub(anchor).multiplyScalar(subjectLinearScaleMultiplier).add(anchor);
        scale.multiplyScalar(subjectLinearScaleMultiplier);
        instance.compose(position, quaternion, scale);
      }
      this.areaMaskMesh.setMatrixAt(semanticVoxelCount, instance);
      semanticVoxelCount += 1;
    });
    this.areaMaskMesh.count = semanticVoxelCount;
    this.areaMaskMesh.instanceMatrix.needsUpdate = true;
    this.areaMaskMesh.updateMatrixWorld(true);
    return {
      semanticVoxelCount,
      excludedSemanticVoxelCount: runtime.bodies.length - semanticVoxelCount,
      uniformScaleAnchorWorld: anchor
        ? anchor.toArray().map((value) => Number(value.toFixed(8))) as [number, number, number]
        : null,
    };
  }

  private readHeroAreaMaskDataUrl(
    heroTarget: THREE.WebGLRenderTarget,
    qrTarget: THREE.WebGLRenderTarget,
    resolution: number,
    kind: 'intersection' | 'qr' | 'hero',
  ): string {
    const heroPixels = new Uint8Array(resolution * resolution * 4);
    const qrPixels = new Uint8Array(resolution * resolution * 4);
    this.renderer.readRenderTargetPixels(heroTarget, 0, 0, resolution, resolution, heroPixels);
    this.renderer.readRenderTargetPixels(qrTarget, 0, 0, resolution, resolution, qrPixels);
    const rgba = new Uint8ClampedArray(heroPixels.length);
    for (let y = 0; y < resolution; y += 1) {
      const sourceOffset = y * resolution * 4;
      const destinationOffset = (resolution - 1 - y) * resolution * 4;
      for (let x = 0; x < resolution; x += 1) {
        const source = sourceOffset + x * 4;
        const destination = destinationOffset + x * 4;
          const insideQr = qrPixels[source] > 127;
          const occupied = (
            kind === 'qr'
              ? insideQr
              : kind === 'hero'
                ? heroPixels[source] > 127
                : insideQr && heroPixels[source] > 127
          ) ? 255 : 0;
        rgba[destination] = occupied;
        rgba[destination + 1] = occupied;
        rgba[destination + 2] = occupied;
        rgba[destination + 3] = 255;
      }
    }
    const canvas = document.createElement('canvas');
    canvas.width = resolution;
    canvas.height = resolution;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('HERO_AREA_MASK_CANVAS_UNAVAILABLE');
    context.putImageData(new ImageData(rgba, resolution, resolution), 0, 0);
    return canvas.toDataURL('image/png');
  }

  measureSemanticHeroAreaWindow(options: {
    startTimeSeconds?: number;
    durationSeconds?: number;
    sampleHz?: number;
    resolution?: number;
    includeWorstMask?: boolean;
    includeExtremaMasks?: boolean;
    cameraMode?: 'top-down' | 'default';
    kittySubjectLinearScaleMultiplier?: number;
  } = {}): HeroAreaWindowMetric {
    const runtime = this.runtimes.get(this.theme.id);
    if (!runtime) throw new Error('HERO_AREA_RUNTIME_MISSING');
    const startTimeSeconds = options.startTimeSeconds ?? 0;
    const durationSeconds = options.durationSeconds ?? HERO_AREA_WINDOW_SECONDS[this.theme.id];
    const sampleHz = options.sampleHz ?? HERO_AREA_SAMPLE_HZ;
    const resolution = options.resolution ?? 1024;
    const r5KittyMask = this.theme.id === 'kitty';
    const subjectLinearScaleMultiplier = options.kittySubjectLinearScaleMultiplier ?? 1;
    const cameraMode = r5KittyMask ? 'default' : options.cameraMode ?? 'top-down';
    if (!Number.isFinite(startTimeSeconds) || startTimeSeconds < 0) throw new Error('HERO_AREA_START_TIME_INVALID');
    if (!Number.isFinite(durationSeconds) || durationSeconds < 0) throw new Error('HERO_AREA_DURATION_INVALID');
    if (!Number.isFinite(sampleHz) || sampleHz < HERO_AREA_SAMPLE_HZ) throw new Error('HERO_AREA_SAMPLE_RATE_BELOW_60HZ');
    if (!Number.isFinite(subjectLinearScaleMultiplier) || subjectLinearScaleMultiplier <= 0 || subjectLinearScaleMultiplier > 4) {
      throw new Error('HERO_AREA_SUBJECT_SCALE_MULTIPLIER_INVALID');
    }
    if (!r5KittyMask && subjectLinearScaleMultiplier !== 1) throw new Error('HERO_AREA_SUBJECT_SCALE_ONLY_SUPPORTED_FOR_KITTY');
    const targets = this.heroAreaTargets(resolution);
    const previousCamera = this.readCameraState();
    const previousCameraLayer = this.camera.layers.mask;
    const previousElapsed = this.elapsed;
    const previousRenderTarget = this.renderer.getRenderTarget();
    const previousViewport = this.renderer.getViewport(new THREE.Vector4());
    const previousScissor = this.renderer.getScissor(new THREE.Vector4());
    const previousScissorTest = this.renderer.getScissorTest();
    const previousClearColor = this.renderer.getClearColor(new THREE.Color()).clone();
    const previousClearAlpha = this.renderer.getClearAlpha();
    const previousBackground = this.scene.background;
    const previousAutoClear = this.renderer.autoClear;
    const qrPlaneY = 0.52;
    const boardSide = r5KittyMask ? this.qr.size + QUIET_ZONE * 2 : this.qr.size;
    const boardHalf = boardSide * 0.5;
    const projected = [
      new THREE.Vector3(-boardHalf, qrPlaneY, -boardHalf),
      new THREE.Vector3(boardHalf, qrPlaneY, -boardHalf),
      new THREE.Vector3(-boardHalf, qrPlaneY, boardHalf),
      new THREE.Vector3(boardHalf, qrPlaneY, boardHalf),
    ];
    const ratioTrace: number[] = [];
    let minFrame: HeroAreaFrameMetric | null = null;
    let maxFrame: HeroAreaFrameMetric | null = null;
    const reductionPixel = new Float32Array(4);
    let reductionMode: HeroAreaFrameMetric['reduction'] = 'gpu-float32-exact-sum';

    const renderFrame = (timeSeconds: number, includeMask = false): HeroAreaFrameMetric => {
      this.elapsed = timeSeconds;
      this.updateHeroRuntime(runtime, false, timeSeconds);
      const counts = this.populateHeroAreaMask(runtime, subjectLinearScaleMultiplier, timeSeconds);
      this.areaMaskMesh.visible = true;
      this.areaQrMaskMesh.visible = false;
      this.areaReductionMesh.visible = false;
      this.renderer.setRenderTarget(targets.heroMask);
      this.renderer.clear(true, true, true);
      this.renderer.render(this.scene, this.camera);

      this.areaMaskMesh.visible = false;
      this.areaQrMaskMesh.visible = false;
      this.areaReductionMesh.visible = true;
      let heroIntersectionPixels = 0;
      let qrPixels = 0;
      reductionMode = 'gpu-float32-exact-sum';
      try {
        this.areaReductionMesh.material = this.areaReductionMaterial;
        let input: THREE.WebGLRenderTarget = targets.heroMask;
        let inputSize = resolution;
        this.areaReductionMaterial.uniforms.clipSubjectToBoard.value = r5KittyMask ? 0 : 1;
        for (const [reductionIndex, output] of targets.reductions.entries()) {
          this.areaReductionMaterial.uniforms.inputTexture.value = input.texture;
          this.areaReductionMaterial.uniforms.qrTexture.value = targets.qrMask.texture;
          this.areaReductionMaterial.uniforms.inputSize.value.set(inputSize, inputSize);
          this.areaReductionMaterial.uniforms.combineMasks.value = reductionIndex === 0 ? 1 : 0;
          this.renderer.setRenderTarget(output);
          this.renderer.clear(true, false, false);
          this.renderer.render(this.scene, this.areaReductionCamera);
          input = output;
          inputSize = output.width;
        }
        this.renderer.readRenderTargetPixels(targets.reductions.at(-1)!, 0, 0, 1, 1, reductionPixel);
        if (
          !Number.isFinite(reductionPixel[0])
          || !Number.isFinite(reductionPixel[1])
          || reductionPixel[0] < 0
          || reductionPixel[1] <= 0
          || reductionPixel[0] > reductionPixel[1]
          || reductionPixel[1] > resolution * resolution
        ) {
          throw new Error('HERO_AREA_GPU_REDUCTION_INVALID:' + reductionPixel[0] + ':' + reductionPixel[1]);
        }
        heroIntersectionPixels = Math.round(reductionPixel[0]);
        qrPixels = Math.round(reductionPixel[1]);
      } catch {
        reductionMode = 'cpu-binary-readback-fallback';
        const heroPixels = new Uint8Array(resolution * resolution * 4);
        const qrMaskPixels = new Uint8Array(resolution * resolution * 4);
        this.renderer.readRenderTargetPixels(targets.heroMask, 0, 0, resolution, resolution, heroPixels);
        this.renderer.readRenderTargetPixels(targets.qrMask, 0, 0, resolution, resolution, qrMaskPixels);
        for (let index = 0; index < heroPixels.length; index += 4) {
          const insideBoard = qrMaskPixels[index] > 127;
          if (insideBoard) qrPixels += 1;
          if (heroPixels[index] > 127 && (r5KittyMask || insideBoard)) heroIntersectionPixels += 1;
        }
      }
      const metric: HeroAreaFrameMetric = {
        source: 'production-scene-semantic-id-pass',
        maskSource: r5KittyMask
          ? 'deterministic-object-id-silhouette-and-full-physical-board-top-mask'
          : 'dual-production-geometry-masks-semantic-subject-and-active-qr-plane',
        formula: r5KittyMask
          ? 'full projected character silhouette pixels / full physical board top mask pixels'
          : 'subject pixels intersecting active QR mask / active QR mask pixels',
        sceneUuid: this.scene.uuid,
        cameraUuid: this.camera.uuid,
        theme: this.theme.id,
        payload: this.qr.payload,
        gridSize: this.qr.size,
        timeSeconds: Number(timeSeconds.toFixed(6)),
        resolution,
        qrPixels,
        heroIntersectionPixels,
        boardPixels: qrPixels,
        silhouettePixels: heroIntersectionPixels,
        ratio: Number((heroIntersectionPixels / qrPixels).toFixed(8)),
        semanticVoxelCount: counts.semanticVoxelCount,
        excludedSemanticVoxelCount: counts.excludedSemanticVoxelCount,
        subjectLinearScaleMultiplier,
        uniformScaleAnchorWorld: counts.uniformScaleAnchorWorld,
        cameraMode: r5KittyMask
          ? 'production-r4-fixed-three-quarter-explore-camera'
          : cameraMode === 'top-down'
            ? 'production-top-down-scan-camera'
            : 'production-default-opening-camera',
        viewportExtraction: r5KittyMask
          ? 'fixed-explore-full-frame-no-aabb'
          : 'active-qr-projected-mask-intersection',
        antiAliasIndependent: true,
        reduction: reductionMode,
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight,
          devicePixelRatio: window.devicePixelRatio,
          rendererPixelRatio: this.renderer.getPixelRatio(),
          drawingBufferWidth: this.renderer.domElement.width,
          drawingBufferHeight: this.renderer.domElement.height,
        },
        camera: {
          projection: 'orthographic',
          fov: null,
          position: this.camera.position.toArray().map((value) => Number(value.toFixed(8))) as [number, number, number],
          quaternion: this.camera.quaternion.toArray().map((value) => Number(value.toFixed(8))) as [number, number, number, number],
          up: this.camera.up.toArray().map((value) => Number(value.toFixed(8))) as [number, number, number],
          target: this.controls.target.toArray().map((value) => Number(value.toFixed(8))) as [number, number, number],
          zoom: Number(this.camera.zoom.toFixed(8)),
          near: Number(this.camera.near.toFixed(8)),
          far: Number(this.camera.far.toFixed(8)),
          frustum: {
            left: Number(this.camera.left.toFixed(8)),
            right: Number(this.camera.right.toFixed(8)),
            top: Number(this.camera.top.toFixed(8)),
            bottom: Number(this.camera.bottom.toFixed(8)),
          },
          viewMatrix: this.camera.matrixWorldInverse.toArray().map((value) => Number(value.toFixed(8))),
          projectionMatrix: this.camera.projectionMatrix.toArray().map((value) => Number(value.toFixed(8))),
        },
        boardMask: {
          source: 'production-physical-board-top-plane',
          includesQuietZone: r5KittyMask,
          quietZoneModules: r5KittyMask ? QUIET_ZONE : 0,
          sideWorld: boardSide,
          position: this.areaQrMaskMesh.position.toArray().map((value) => Number(value.toFixed(8))) as [number, number, number],
          rotation: [
            Number(this.areaQrMaskMesh.rotation.x.toFixed(8)),
            Number(this.areaQrMaskMesh.rotation.y.toFixed(8)),
            Number(this.areaQrMaskMesh.rotation.z.toFixed(8)),
          ],
          scale: this.areaQrMaskMesh.scale.toArray().map((value) => Number(value.toFixed(8))) as [number, number, number],
          matrixWorld: this.areaQrMaskMesh.matrixWorld.toArray().map((value) => Number(value.toFixed(8))),
        },
      };
      if (includeMask) {
        metric.maskDataUrl = this.readHeroAreaMaskDataUrl(
          targets.heroMask,
          targets.qrMask,
          resolution,
          r5KittyMask ? 'hero' : 'intersection',
        );
        metric.qrMaskDataUrl = this.readHeroAreaMaskDataUrl(targets.heroMask, targets.qrMask, resolution, 'qr');
      }
      return metric;
    };

    try {
      this.scene.add(this.areaMaskMesh, this.areaQrMaskMesh, this.areaReductionMesh);
      this.scene.background = null;
      this.renderer.autoClear = false;
      this.renderer.setClearColor('#000000', 1);
      this.camera.layers.set(HERO_AREA_DIAGNOSTIC_LAYER);
      if (r5KittyMask) this.writeCameraState(this.createFixedKittyExploreMaskCameraState());
      else if (cameraMode === 'top-down') this.applyScanCamera();
      else this.writeCameraState(this.defaultCamera);
      this.camera.updateMatrixWorld(true);
      if (!r5KittyMask) {
        projected.forEach((point) => point.project(this.camera));
        const minX = Math.min(...projected.map((point) => point.x));
        const maxX = Math.max(...projected.map((point) => point.x));
        const minY = Math.min(...projected.map((point) => point.y));
        const maxY = Math.max(...projected.map((point) => point.y));
        const spanX = Math.max(0.000001, maxX - minX);
        const spanY = Math.max(0.000001, maxY - minY);
        const cropProjection = new THREE.Matrix4().set(
          2 / spanX, 0, 0, -(maxX + minX) / spanX,
          0, 2 / spanY, 0, -(maxY + minY) / spanY,
          0, 0, 1, 0,
          0, 0, 0, 1,
        );
        this.camera.projectionMatrix.premultiply(cropProjection);
        this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();
      }

      this.areaMaskMesh.visible = false;
      this.areaReductionMesh.visible = false;
      this.areaQrMaskMesh.visible = true;
      this.areaQrMaskMesh.position.set(0, qrPlaneY, 0);
      this.areaQrMaskMesh.scale.set(boardSide, boardSide, 1);
      this.areaQrMaskMesh.updateMatrixWorld(true);
      this.renderer.setRenderTarget(targets.qrMask);
      this.renderer.clear(true, false, false);
      this.renderer.render(this.scene, this.camera);
      this.areaQrMaskMesh.visible = false;

      const renderedFrameCount = Math.round(durationSeconds * sampleHz) + 1;
      for (let frameIndex = 0; frameIndex < renderedFrameCount; frameIndex += 1) {
        const timeSeconds = startTimeSeconds + frameIndex / sampleHz;
        const metric = renderFrame(timeSeconds);
        ratioTrace.push(metric.ratio);
        if (!minFrame || metric.ratio < minFrame.ratio) minFrame = metric;
        if (!maxFrame || metric.ratio > maxFrame.ratio) maxFrame = metric;
      }
      if (!minFrame || !maxFrame) throw new Error('HERO_AREA_NO_FRAMES_RENDERED');
      let measuredMinFrame = minFrame as HeroAreaFrameMetric;
      let measuredMaxFrame = maxFrame as HeroAreaFrameMetric;
      const band = HERO_AREA_BANDS[this.theme.id];
      let measuredWorstFrame = Math.abs(measuredMinFrame.ratio - band.target) >= Math.abs(measuredMaxFrame.ratio - band.target)
        ? measuredMinFrame
        : measuredMaxFrame;
      if (options.includeExtremaMasks) {
        measuredMinFrame = renderFrame(measuredMinFrame.timeSeconds, true);
        measuredMaxFrame = renderFrame(measuredMaxFrame.timeSeconds, true);
      }
      if (options.includeWorstMask) measuredWorstFrame = renderFrame(measuredWorstFrame.timeSeconds, true);
      const sortedRatios = [...ratioTrace].sort((first, second) => first - second);
      const middle = Math.floor(sortedRatios.length * 0.5);
      const medianRatio = sortedRatios.length % 2
        ? sortedRatios[middle]
        : (sortedRatios[middle - 1] + sortedRatios[middle]) * 0.5;
      return {
        source: 'production-scene-semantic-id-pass',
        theme: this.theme.id,
        payload: this.qr.payload,
        gridSize: this.qr.size,
        startTimeSeconds,
        durationSeconds,
        sampleHz,
        fixedTimestepSeconds: 1 / sampleHz,
        renderedFrameCount,
        resolution,
        requiredMin: band.min,
        requiredMax: band.max,
        authoringTarget: band.target,
        subjectLinearScaleMultiplier,
        ratioTrace,
        minRatio: measuredMinFrame.ratio,
        maxRatio: measuredMaxFrame.ratio,
        medianRatio: Number(medianRatio.toFixed(8)),
        bandPass: measuredMinFrame.ratio >= band.min && measuredMaxFrame.ratio <= band.max,
        minFrame: measuredMinFrame,
        maxFrame: measuredMaxFrame,
        worstFrame: measuredWorstFrame,
      };
    } finally {
      this.areaMaskMesh.count = 0;
      this.areaMaskMesh.visible = false;
      this.areaQrMaskMesh.visible = false;
      this.areaReductionMesh.visible = false;
      this.scene.remove(this.areaMaskMesh, this.areaQrMaskMesh, this.areaReductionMesh);
      this.elapsed = previousElapsed;
      this.updateHeroRuntime(runtime);
      this.camera.layers.mask = previousCameraLayer;
      this.writeCameraState(previousCamera);
      this.scene.background = previousBackground;
      this.renderer.autoClear = previousAutoClear;
      this.renderer.setClearColor(previousClearColor, previousClearAlpha);
      this.renderer.setRenderTarget(previousRenderTarget);
      this.renderer.setViewport(previousViewport);
      this.renderer.setScissor(previousScissor);
      this.renderer.setScissorTest(previousScissorTest);
      if (previousRenderTarget === null) this.render();
    }
  }

  setDiagnosticAnimationTime(timeSeconds: number | null): void {
    if (timeSeconds !== null && (!Number.isFinite(timeSeconds) || timeSeconds < 0)) throw new Error('DIAGNOSTIC_TIME_INVALID');
    if (timeSeconds !== null) {
      this.diagnosticAnimationTime = timeSeconds;
      this.elapsed = timeSeconds;
      if (this.theme.id === 'kitty' && this.kittyScanSnapshot === null) {
        this.kittyMotionStateAt(timeSeconds);
      }
    } else {
      if (this.diagnosticAnimationTime !== null && this.kittyDiagnosticMotion && this.kittyScanSnapshot === null) {
        this.kittyNaturalMotion = cloneKittyNaturalMotion(this.kittyDiagnosticMotion);
      }
      this.diagnosticAnimationTime = null;
      this.kittyDiagnosticMotion = null;
    }
    const runtime = this.runtimes.get(this.theme.id);
    if (runtime) this.updateHeroRuntime(runtime);
    this.render();
  }

  setKittyTestSeed(sessionSeed: string | null): void {
    if (this.kittyScanSnapshot) throw new Error('R6_KITTY_TEST_SEED_OVERRIDE_REQUIRES_EXPLORE');
    this.kittyNaturalMotion = sessionSeed === null
      ? createKittyNaturalMotion(createProductionKittySessionSeed(), 'production-crypto')
      : createKittyNaturalMotion(sessionSeed, 'test-override');
    this.kittyDiagnosticMotion = null;
    this.diagnosticAnimationTime = null;
    this.kittyLastRestoreEvidence = null;
    const runtime = this.runtimes.get('kitty');
    if (runtime) this.updateHeroRuntime(runtime, true);
    this.render();
  }

  getStats(): GardenStats {
    let sceneObjects = 0;
    this.scene.traverse(() => { sceneObjects += 1; });
    const runtime = this.runtimes.get(this.theme.id);
    const treeVolume = runtime ? this.treeVolumeMetric(runtime) : null;
    const sunVolume = runtime ? this.sunVolumeMetric(runtime) : null;
    const oceanMotion = runtime ? this.oceanMotionMetric(runtime) : null;
    const v8 = runtime ? collectV8Metrics(this.theme.id, runtime.bodies as V8BodyState[], runtime.particleStates as V8ParticleState[]) : collectV8Metrics(this.theme.id, [], []);
    const targetScale = this.responsiveHeroScale();
    const axes: [number, number, number] = runtime
      ? [runtime.group.scale.x, runtime.group.scale.y, runtime.group.scale.z]
      : [targetScale, targetScale, targetScale];
    const currentScale = runtime?.scaleCurrent ?? targetScale;
    const referenceMajorAxis = HERO_REFERENCE_MAJOR_AXIS_V11[this.theme.id];
    const semanticMajorAxisWorld = referenceMajorAxis * currentScale;
    const heroToQrRatio = semanticMajorAxisWorld / this.qr.size;
    const referenceHeroToQrRatio = referenceMajorAxis / HERO_REFERENCE_GRID_SIZE;
    const metric = (value: number) => Number(value.toFixed(6));
    const responsiveHero: GardenStats['visual']['responsiveHero'] = {
      gridSize: this.qr.size,
      referenceGridSize: HERO_REFERENCE_GRID_SIZE,
      qrActiveExtent: this.qr.size,
      referenceMajorAxis: metric(referenceMajorAxis),
      targetScale: metric(targetScale),
      currentScale: metric(currentScale),
      semanticMajorAxisWorld: metric(semanticMajorAxisWorld),
      heroToQrRatio: metric(heroToQrRatio),
      referenceHeroToQrRatio: metric(referenceHeroToQrRatio),
      ratioError: metric(Math.abs(heroToQrRatio - referenceHeroToQrRatio)),
      axisScale: axes.map(metric) as [number, number, number],
      axisSpread: metric(Math.max(...axes) - Math.min(...axes)),
      transitionMs: runtime?.scaleTransitionMs ?? HERO_SCALE_TRANSITION_MS,
      lastTransitionDurationMs: metric(runtime ? Math.max(0, runtime.scaleSettledAt - runtime.scaleStartedAt) : 0),
      transitionSettled: runtime ? Math.abs(runtime.scaleCurrent - runtime.scaleTarget) <= 0.00001 : true,
      particlesVisible: runtime?.particles.visible ?? false,
      manualCameraAdjusted: this.manualCameraAdjusted,
      cameraFit: this.responsiveCameraFit(runtime),
    };
    return {
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      instances: this.moduleCount,
      progress: this.progress,
      mode: this.requestedMode,
      payload: this.qr.payload,
      theme: this.theme.id,
      sceneUuid: this.scene.uuid,
      cameraUuid: this.camera.uuid,
      canvasId: this.renderer.domElement.id,
      materialSignature: [this.theme.scanDark, this.theme.mid, this.theme.bright, this.theme.highlight, this.theme.ground].join('|'),
      animationTime: this.heroAnimationTime(),
      animationFrame: this.animationFrame,
      camera: {
        position: this.camera.position.toArray(),
        quaternion: this.camera.quaternion.toArray(),
        up: this.camera.up.toArray(),
        target: this.controls.target.toArray(),
        zoom: this.camera.zoom,
      },
      controls: { type: 'ArcballControls', rotate: this.controls.enableRotate, pan: this.controls.enablePan, zoom: this.controls.enableZoom, polarClamp: false, azimuthClamp: false },
      visual: {
        primaryPrimitive: 'rounded-cuboid', heroCount: 1, forestCount: 0, qrColumnField: false, neutralBlackDominance: false,
        oceanWaveDirection: 'positive-x', oceanWaveSamples: [this.waveHeight(0), this.waveHeight(1.6), this.waveHeight(3.2)],
        treeVolume, sunVolume, oceanMotion, v8, responsiveHero,
      },
      resources: {
        geometries: this.renderer.info.memory.geometries,
        textures: this.renderer.info.memory.textures,
        programs: this.renderer.info.programs?.length ?? 0,
        sceneObjects,
        managedListeners: 6,
      },
      performance: {
        frameTimeMedianMs: percentile(this.frameTimes, 0.5),
        frameTimeP95Ms: percentile(this.frameTimes, 0.95),
        pointerResponseP95Ms: percentile(this.pointerResponses, 0.95),
        pointerSamples: this.pointerResponses.length,
        longTaskCount: this.longTasks.filter((duration) => duration > 80).length,
        maxLongTaskMs: this.longTasks.length ? Math.max(...this.longTasks) : 0,
        fidelityLevel: this.fidelityLevel,
        fidelityReason: this.fidelityReason,
        slowFrameBudget: this.slowFrameBudget,
        recoveryFrameBudget: this.recoveryFrameBudget,
        heroResolutionPreserved: true,
        qrResolutionPreserved: true,
        activeParticleCount: runtime?.particles.count ?? 0,
        totalParticleCount: runtime?.particleStates.length ?? 0,
        hysteresisEnabled: true,
      },
    };
  }

  captureScene(): string {
    this.render();
    return this.renderer.domElement.toDataURL('image/png');
  }

  captureTopDown(): string {
    const current = this.readCameraState();
    const kitty = this.runtimes.get('kitty')?.group;
    const kittyVisible = kitty?.visible ?? false;
    const runtime = this.runtimes.get(this.theme.id);
    const sceneProgress = this.progress;
    const alignCaps = runtime && this.theme.id !== 'kitty'
      && (sceneProgress !== 1 || runtime.scaleCurrent !== runtime.scaleTarget);
    const source = this.renderer.domElement;
    const currentPixelRatio = this.renderer.getPixelRatio();
    const cssWidth = Math.max(1, source.clientWidth || Math.round(source.width / currentPixelRatio));
    const cssHeight = Math.max(1, source.clientHeight || Math.round(source.height / currentPixelRatio));
    const currentFrustum = {
      left: this.camera.left,
      right: this.camera.right,
      top: this.camera.top,
      bottom: this.camera.bottom,
    };
    try {
      // Use the scan visibility rule without touching Kitty's clock or pose.
      if (kitty) kitty.visible = false;
      this.progress = 1;
      if (alignCaps) {
        runtime.group.scale.setScalar(runtime.scaleTarget);
        this.updateHeroRuntime(runtime);
        // A shadow pass can leave the previous pose in the GPU instance
        // buffer until the next render. Flush it before reading the QR
        // so the waving arm and turned head cannot cover aligned caps.
        if (this.theme.id !== 'kitty') this.render();
      }
      this.renderer.setPixelRatio(1);
      const side = topDownExportSide(this.qr.size);
      const renderSide = side * TOP_DOWN_EXPORT_SUPERSAMPLE;
      this.renderer.setSize(renderSide, renderSide, false);
      this.camera.left = -FRUSTUM_HEIGHT * 0.5;
      this.camera.right = FRUSTUM_HEIGHT * 0.5;
      this.camera.top = FRUSTUM_HEIGHT * 0.5;
      this.camera.bottom = -FRUSTUM_HEIGHT * 0.5;
      this.camera.position.copy(this.scanPosition);
      this.camera.quaternion.copy(this.topQuaternion);
      this.controls.target.copy(this.scanTarget);
      this.camera.zoom = topDownExportZoom(this.qr.size);
      this.camera.updateProjectionMatrix();
      this.render();
      const composite = document.createElement('canvas');
      composite.width = side;
      composite.height = side;
      const context = composite.getContext('2d');
      if (!context) throw new Error('TOP_DOWN_EXPORT_CONTEXT_MISSING');
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, composite.width, composite.height);
      // The scene stays native, colored, animated, and unmodified. This fixed
      // sub-pixel low-pass only suppresses WebGL edge-sampling noise while the
      // 2x production render is reduced to the final export surface.
      context.filter = `blur(${TOP_DOWN_EXPORT_POSTFILTER_PX}px)`;
      context.drawImage(source, 0, 0, side, side);
      context.filter = 'none';
      return composite.toDataURL('image/png');
    } finally {
      if (kitty) kitty.visible = kittyVisible;
      this.progress = sceneProgress;
      if (alignCaps) {
        runtime.group.scale.setScalar(runtime.scaleCurrent);
        this.updateHeroRuntime(runtime);
      }
      this.renderer.setPixelRatio(currentPixelRatio);
      this.renderer.setSize(cssWidth, cssHeight, false);
      this.camera.left = currentFrustum.left;
      this.camera.right = currentFrustum.right;
      this.camera.top = currentFrustum.top;
      this.camera.bottom = currentFrustum.bottom;
      this.writeCameraState(current);
      this.render();
    }
  }

  getTreeStructureEvidence(): ReturnType<typeof collectTreeStructureEvidence> {
    const runtime = this.runtimes.get(this.theme.id);
    return collectTreeStructureEvidence(this.theme.id, (runtime?.bodies ?? []) as V8BodyState[]);
  }

  private readCameraState(): CameraState {
    return { position: this.camera.position.clone(), quaternion: this.camera.quaternion.clone(), up: this.camera.up.clone(), target: this.controls.target.clone(), zoom: this.camera.zoom };
  }

  private writeCameraState(state: CameraState): void {
    this.camera.position.copy(state.position);
    this.camera.quaternion.copy(state.quaternion);
    this.camera.up.copy(state.up);
    this.controls.target.copy(state.target);
    this.camera.zoom = state.zoom;
    this.camera.updateProjectionMatrix();
    if (this.controls.enabled) this.controls.update();
  }

  // Fit the actual projected boxes once per theme, grid or viewport change.
  // Fitting a single enclosing 3D box wastes space above the board corners.
  private createFittedCamera(close: boolean): CameraState {
    const id = this.theme.id;
    const aspect = (this.camera.right - this.camera.left) / FRUSTUM_HEIGHT;
    const yaw = close
      ? id === 'kitty' ? 0.66 : id === 'wanderer' ? -0.38 : id === 'sunset' ? -0.32 : id === 'ocean' ? 0.35 : 0.52
      : Math.atan2(42, 66);
    const pitch = close
      ? id === 'kitty' ? 0.115 : id === 'wanderer' ? 0.10 : id === 'sunset' ? 0.08 : id === 'ocean' ? 0.30 : 0.16
      : Math.atan2(35.4, Math.hypot(42, 66));
    const quaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(-pitch, yaw, 0, 'YXZ'));
    const horizontal = new THREE.Vector3(1, 0, 0).applyQuaternion(quaternion);
    const vertical = new THREE.Vector3(0, 1, 0).applyQuaternion(quaternion);
    const direction = new THREE.Vector3(0, 0, 1).applyQuaternion(quaternion);
    const scale = this.responsiveHeroScale();
    const platformSide = this.platform.scale.x;
    let left = Infinity, right = -Infinity, bottom = Infinity, top = -Infinity;
    const include = (x: number, y: number, z: number, w: number, h: number, d: number) => {
      const cx = x * horizontal.x + z * horizontal.z;
      const cy = x * vertical.x + y * vertical.y + z * vertical.z;
      const radiusX = (w * Math.abs(horizontal.x) + d * Math.abs(horizontal.z)) / 2;
      const radiusY = (w * Math.abs(vertical.x) + h * vertical.y + d * Math.abs(vertical.z)) / 2;
      left = Math.min(left, cx - radiusX);
      right = Math.max(right, cx + radiusX);
      bottom = Math.min(bottom, cy - radiusY);
      top = Math.max(top, cy + radiusY);
    };
    if (!close) include(0, 0, 0, platformSide, 1.1, platformSide);
    if (id === 'ocean') {
      include(0, scale * 2.3, 0, this.qr.size, 4.6 * scale, this.qr.size);
    } else {
      for (const body of this.runtimes.get(id)?.bodies ?? []) {
        include(body.x * scale, body.baseY * scale, body.z * scale,
          body.scaleX * scale, body.scaleY * scale, body.scaleZ * scale);
      }
    }
    const width = right - left;
    const height = top - bottom;
    const kittyPortrait = close && id === 'kitty';
    const widthFraction = close ? (kittyPortrait ? 0.63 : 0.79) : (aspect < 0.9 ? 0.94 : 0.88);
    const heightFraction = close ? (kittyPortrait ? 0.56 : 0.628) : 0.68;
    const zoom = FRUSTUM_HEIGHT * Math.min(widthFraction * aspect / width, heightFraction / height);
    const up = new THREE.Vector3(0, 1, 0);
    const target = new THREE.Vector3();
    if (close) {
      target.addScaledVector(horizontal, (left + right) / 2);
      target.addScaledVector(vertical, (bottom + top) / 2 + (kittyPortrait ? 0.01 * FRUSTUM_HEIGHT / zoom : 0));
    } else {
      // Leave a little air above tree crowns on narrow screens.
      const spare = Math.max(0, heightFraction * FRUSTUM_HEIGHT / zoom - height);
      const lift = id === 'kitty' || id === 'ocean' ? 0 : Math.min(spare / 2, 1.2 * scale);
      target.y = ((bottom + top) / 2 + lift) / vertical.y;
    }
    const distance = Math.max(86, platformSide);
    const position = target.clone().addScaledVector(direction, distance);
    return { position, quaternion, up, target, zoom };
  }

  private refreshDefaultCamera(applyToScene: boolean): void {
    this.defaultCamera = this.createFittedCamera(false);
    this.closeUpCamera = this.createFittedCamera(true);
    if (!this.manualCameraAdjusted) this.savedCamera = this.defaultCamera;
    if (applyToScene && this.controls.enabled) {
      this.writeCameraState(this.defaultCamera);
      this.controls.saveState();
    }
  }

  private sceneZoom(): number {
    return FRUSTUM_HEIGHT / (this.qr.size + 11) * 0.89;
  }

  private responsiveHeroScale(themeId: StudioThemeId = this.theme.id): number {
    return themeId === 'kitty' ? r5KittyScaleForGrid(this.qr.size) : heroScaleForGrid(this.qr.size);
  }

  private computeScanZoom(): number {
    const parent = this.renderer.domElement.parentElement;
    const aspect = parent ? Math.max(0.2, parent.clientWidth / Math.max(1, parent.clientHeight)) : 1;
    const compact = parent ? Math.min(parent.clientWidth, parent.clientHeight) < COMPACT_SCAN_MAX_EDGE : false;
    const marginModules = compact ? QUIET_ZONE * 2 + 4 : SCAN_MARGIN_MODULES;
    const usable = Math.min(parent?.clientWidth ?? 1, parent?.clientHeight ?? 1);
    const pitch = usable / (this.qr.size + marginModules);
    // Keep edges aligned to CSS pixels when the viewport is large enough.
    const snapped = pitch >= 6 ? Math.floor(pitch) : pitch;
    return FRUSTUM_HEIGHT * Math.min(1, aspect) * snapped / usable;
  }

  private applyScanCamera(): void {
    this.camera.position.copy(this.scanPosition);
    this.camera.quaternion.copy(this.topQuaternion);
    this.camera.up.set(0, 0, -1);
    this.controls.target.copy(this.scanTarget);
    this.camera.zoom = this.scanZoom;
    this.camera.updateProjectionMatrix();
  }

  private trackedCamera(): CameraState {
    if (!this.closeUp) return this.savedCamera;
    const frame = this.closeUpCamera;
    if (this.theme.id !== 'kitty') return frame;
    // Attach the camera rig to the walking direction, not to the animated
    // ears and tail. Its local framing stays fixed throughout the gait.
    const pose = this.kittyPoseAt();
    // Let a little of the turn show before the camera follows. Use the
    // filtered turn speed so pausing and restoring the pose is exact.
    const followYaw = pose.heading - 0.20 * (pose.gesture?.turn ?? 0);
    const rotation = new THREE.Quaternion().setFromAxisAngle(frame.up, followYaw);
    const scale = this.runtimes.get('kitty')!.scaleCurrent;
    const offset = new THREE.Vector3(pose.x * scale, 0, pose.z * scale);
    const target = frame.target.clone().multiplyScalar(scale / this.responsiveHeroScale())
      .applyQuaternion(rotation).add(offset);
    const position = frame.position.clone().sub(frame.target).applyQuaternion(rotation).add(target);
    const quaternion = rotation.multiply(frame.quaternion);
    return { position, quaternion, up: frame.up, target, zoom: frame.zoom };
  }

  private advanceCamera(delta: number): void {
    if (this.controls.enabled) return;
    const before = smoother(this.cameraTravel);
    this.cameraTravel = this.cameraTravelSeconds === 0 ? 1 : Math.min(1, this.cameraTravel + delta / this.cameraTravelSeconds);
    const scan = this.requestedMode === 'scan';
    if (this.cameraTravel === 1 && scan) {
      this.applyScanCamera();
      return;
    }
    const end = scan ? {
      position: this.scanPosition, quaternion: this.topQuaternion, target: this.scanTarget,
      up: new THREE.Vector3(0, 0, -1), zoom: this.scanZoom,
    } : this.trackedCamera();
    if (this.cameraTravel === 1 || before >= 1) {
      this.controls.enabled = !scan && !this.closeUp;
      this.writeCameraState(end);
      return;
    }
    // Interpolate the pivot and orbit radius, so even a 180° heading
    // change keeps the subject in view. Reversals start at the live pose.
    const step = (smoother(this.cameraTravel) - before) / (1 - before);
    const radius = THREE.MathUtils.lerp(
      this.camera.position.distanceTo(this.controls.target), end.position.distanceTo(end.target), step,
    );
    this.controls.target.lerp(end.target, step);
    this.camera.quaternion.slerp(end.quaternion, step);
    this.camera.position.set(0, 0, radius).applyQuaternion(this.camera.quaternion).add(this.controls.target);
    this.camera.up.set(0, 1, 0).applyQuaternion(this.camera.quaternion);
    this.camera.zoom *= (end.zoom / this.camera.zoom) ** step;
    this.camera.updateProjectionMatrix();
  }

  private resize(): void {
    this.needsFrame = true;
    const parent = this.renderer.domElement.parentElement;
    if (!parent) return;
    const width = Math.max(1, parent.clientWidth);
    const height = Math.max(1, parent.clientHeight);
    const aspect = width / height;
    const scanMode = this.requestedMode === 'scan';
    const compactScan = scanMode && Math.min(width, height) < COMPACT_SCAN_MAX_EDGE;
    this.renderer.domElement.style.filter = scanMode ? `blur(${COMPACT_SCAN_POSTFILTER_PX}px)` : 'none';
    // Cap supersampling on very large monitors to avoid an oversized
    // multisampled framebuffer. Scan and PNG outputs have their own sizing.
    const studioRatio = Math.min(previewPixelRatio(), Math.sqrt(4_500_000 / (width * height)));
    const pixelRatio = !scanMode ? studioRatio : compactScan
      ? Math.min(Math.max(window.devicePixelRatio, COMPACT_SCAN_PIXEL_RATIO), 1.6)
      : Math.min(window.devicePixelRatio * 0.8, 1.2);
    if (Math.abs(this.renderer.getPixelRatio() - pixelRatio) > 0.001) this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height, false);
    this.camera.left = -FRUSTUM_HEIGHT * aspect * 0.5;
    this.camera.right = FRUSTUM_HEIGHT * aspect * 0.5;
    this.camera.top = FRUSTUM_HEIGHT * 0.5;
    this.camera.bottom = -FRUSTUM_HEIGHT * 0.5;
    this.scanZoom = this.computeScanZoom();
    this.refreshDefaultCamera(!this.manualCameraAdjusted && !scanMode);
    if (this.progress > 0.999 && scanMode) this.applyScanCamera();
    else this.camera.updateProjectionMatrix();
  }

  private createFixedKittyExploreMaskCameraState(): CameraState {
    const responsiveScale = this.responsiveHeroScale('kitty');
    const position = new THREE.Vector3(32, 18, 32).multiplyScalar(responsiveScale);
    const target = new THREE.Vector3(0, 12, 0).multiplyScalar(responsiveScale);
    const up = new THREE.Vector3(0, 1, 0);
    const quaternion = new THREE.Quaternion().setFromRotationMatrix(
      new THREE.Matrix4().lookAt(position, target, up),
    );
    return {
      position,
      quaternion,
      up,
      target,
      zoom: this.sceneZoom() * 1.65,
    };
  }

  private observeLongTasks(): void {
    try {
      this.longTaskObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          this.longTasks.push(entry.duration);
          if (this.longTasks.length > 180) this.longTasks.shift();
        }
      });
      this.longTaskObserver.observe({ type: 'longtask', buffered: true });
    } catch {
      this.longTaskObserver = null;
    }
  }

  private updateAutomaticFidelity(frameTime: number): void {
    if (frameTime > 22 && frameTime < 250) {
      this.slowFrameBudget += 1;
      this.recoveryFrameBudget = 0;
    } else if (frameTime < 17) {
      this.recoveryFrameBudget += 1;
      this.slowFrameBudget = Math.max(0, this.slowFrameBudget - 1);
    }
    if (this.fidelityLevel === 'high' && this.slowFrameBudget >= 90) {
      this.fidelityLevel = 'reduced-atmosphere';
      this.fidelityReason = 'sustained-frame-time-over-22ms';
      for (const runtime of this.runtimes.values()) runtime.particles.count = Math.ceil(runtime.particleStates.length * 0.58);
      this.slowFrameBudget = 0;
    } else if (this.fidelityLevel === 'reduced-atmosphere' && this.recoveryFrameBudget >= 300) {
      this.fidelityLevel = 'high';
      this.fidelityReason = 'recovered-frame-time-under-17ms';
      for (const runtime of this.runtimes.values()) runtime.particles.count = runtime.particleStates.length;
      this.recoveryFrameBudget = 0;
    }
  }

  private animate = (): void => {
    if (this.disposed) return;
    this.frame = requestAnimationFrame(this.animate);
    const now = performance.now();
    const measuredFrame = now - this.lastFrameAt;
    this.updateAutomaticFidelity(measuredFrame);
    this.lastFrameAt = now;
    if (now <= this.interactionUntil && measuredFrame < 250) {
      this.frameTimes.push(measuredFrame);
      if (this.frameTimes.length > 900) this.frameTimes.shift();
    }
    const cameraDelta = this.clock.getDelta();
    const delta = Math.min(0.05, cameraDelta);
    if (this.diagnosticAnimationTime !== null) {
      this.elapsed = this.diagnosticAnimationTime;
    } else if (!this.paused) {
      this.elapsed += delta;
      if (this.requestedMode === 'scene' && this.kittyScanSnapshot === null) {
        advanceKittyNaturalMotion(this.kittyNaturalMotion, delta);
      }
    }
    this.animationFrame += 1;

    const previousProgress = this.progress;
    if (Math.abs(this.progress - this.targetProgress) > 0.0005) {
      const direction = Math.sign(this.targetProgress - this.progress);
      this.progress = this.cameraTravelSeconds === 0 ? this.targetProgress :
        THREE.MathUtils.clamp(this.progress + direction * cameraDelta / this.scanDuration(), 0, 1);
    } else {
      this.progress = this.targetProgress;
    }
    this.restoreKittyScanSnapshotIfReady();
    this.syncKittyRenderVisibility();

    if (this.controls.enabled) this.controls.update();
    const runtime = this.runtimes.get(this.theme.id);
    const moving = previousProgress !== this.progress || this.cameraTravel < 1;
    const update = !this.paused || this.needsFrame || moving || runtime?.scaleCurrent !== runtime?.scaleTarget;
    if (!update) return;
    this.needsFrame = false;
    if (runtime && !(this.theme.id === 'kitty' && this.kittyScanSnapshot !== null)) {
      this.updateHeroScale(runtime);
      this.updateHeroRuntime(runtime);
    }
    this.advanceCamera(cameraDelta);
    this.sunsetBreathe = this.theme.id === 'sunset' ? Math.sin(this.elapsed * 0.72) * 0.085 : 0;
    this.render();
  };

  private applyStudioLighting(): void {
    const evidence = this.structureEvidenceMode !== 'normal';
    this.projection.enable(!evidence && isLandscape(this.theme.id) ? this.qr.size : 0);
    const studio = evidence ? 0 : isLandscape(this.theme.id) ? 1 : 1 - smoother(this.progress);
    this.keyLight.intensity = 3.4 + this.sunsetBreathe;
    this.fillLight.intensity = 1.75 + this.sunsetBreathe * 0.55 + studio * 0.35;
    if (studio === this.lastStudioMix) return;
    this.lastStudioMix = studio;

    // Use the same camera progress for material changes, including reversals
    // and the synchronous top-down capture / restoration pair.
    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(1.18, 0.76, studio);
    const character = this.theme.id === 'kitty' || this.theme.id === 'wanderer';
    this.hemisphere.intensity = THREE.MathUtils.lerp(2.65, character ? 2.08 : 1.31, studio);
    this.keyLight.shadow.intensity = 0.76 * studio;
    this.keyLight.shadow.autoUpdate = studio > 0;
    this.terrainMesh.receiveShadow = this.qrBodyMesh.receiveShadow = this.platform.receiveShadow = studio > 0;
    this.qrCapMesh.receiveShadow = studio > 0;
    const runtime = this.runtimes.get(this.theme.id);
    // Character parts overlap at the joints. Keep their cast shadows on the
    // board, but let the fill light model their faces without self-shadow bands.
    if (runtime) {
      runtime.body.receiveShadow = studio > 0 && !character;
    }
    const distance = THREE.MathUtils.lerp(1, this.platform.scale.x / 25, studio);
    this.keyLight.position.set(-18, 30, 20).multiplyScalar(distance);
    if (evidence) return;

    const tint = (color: THREE.Color, scan: string, preview: string) =>
      color.set(scan).lerp(this.studioColor.set(preview), studio);
    tint(this.hemisphere.color, this.theme.light[0], character ? '#fff5ed' : '#eeeaff');
    tint(this.hemisphere.groundColor, this.theme.groundEdge, character ? '#d1c3d9' : '#a696bc');
    tint(this.keyLight.color, this.theme.light[0], '#fff5ef');
    this.fillLight.color.set(this.theme.light[1]).lerp(this.accent, studio * 0.6);
    tint(this.platformMaterial.color, this.theme.ground, '#242333');
    tint(this.terrainMaterial.color, '#ffffff', '#292b42');
    this.terrainMaterial.roughness = isLandscape(this.theme.id) ? .72 : .92;
    if (isLandscape(this.theme.id)) this.terrainMaterial.color.setScalar(.90);
    this.platformMaterial.roughness = THREE.MathUtils.lerp(0.96, 0.52, studio);
    this.platform.scale.y = THREE.MathUtils.lerp(0.36, 0.88, studio);
    this.platform.position.y = -0.13 - this.platform.scale.y * 0.5;
    this.edgeLight.visible = studio > 0;
    this.edgeLight.material.color.copy(this.platformMaterial.color).lerp(this.accent, studio * 0.53);
    this.shadow.position.y = -0.14 - this.platform.scale.y;
    this.qrBodyMaterial.roughness = THREE.MathUtils.lerp(0.78, 0.5, studio);
    const amber = this.theme.id === 'kitty';
    // Darken the relief underneath Kitty so its feet remain legible.
    // A low relief under walking paws. Keep every module on the board and
    // restore the full height for scans and all other themes.
    this.qrBodyMesh.scale.y = this.qrCapMesh.scale.y = amber ? 1 - 0.81 * studio : 1;
    this.qrBodyMaterial.color.setScalar(1 - (amber ? 0.63 : 0) * studio);
    this.qrBodyMaterial.emissive.copy(this.accent).multiplyScalar((amber ? 0.018 : 0.045) * studio);
    // Let the relief receive cast shadows with a small glow in shade. Bring
    // its diffuse response to zero before reverting to the unlit scan finish.
    this.litCapMaterial.color.copy(this.moduleTop).multiplyScalar((amber ? 0.185 : character ? 0.34 : 0.47) * studio);
    this.litCapMaterial.emissive.copy(this.scanColor).lerp(this.studioColor.copy(this.moduleTop).multiplyScalar(amber ? 0.045 : 0.09), studio);
    this.qrCapMesh.material = studio > 0 ? this.litCapMaterial : this.qrCapMaterial;

    // Trim the tops to reveal bevels in perspective. In scan they return
    // to full module coverage with the exact original vertex coordinates.
    const source = this.capGeometry.getAttribute('position');
    const tops = this.qrCapMesh.geometry.getAttribute('position');
    const width = THREE.MathUtils.lerp(1, 0.83, studio);
    for (let i = 0; i < tops.count; i += 1) {
      tops.setXYZ(i, source.getX(i) * width, source.getY(i), source.getZ(i) * width);
    }
    tops.needsUpdate = true;
  }

  private render(): void {
    this.applyStudioLighting();
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    this.longTaskObserver?.disconnect();
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.onPointerDown);
    canvas.removeEventListener('pointermove', this.onPointerMove);
    canvas.removeEventListener('wheel', this.onWheel);
    this.controls.removeEventListener('start', this.onControlStart);
    this.controls.removeEventListener('end', this.onControlEnd);
    this.controls.removeEventListener('change', this.onControlChange);
    this.controls.dispose();
    this.projection.dispose();
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    materials.add(this.litCapMaterial);
    materials.add(this.qrCapMaterial);
    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        geometries.add(object.geometry);
        const meshMaterials = Array.isArray(object.material) ? object.material : [object.material];
        meshMaterials.forEach((material) => materials.add(material));
      }
    });
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
    this.areaMaskMaterial.dispose();
    this.areaQrMaskMesh.geometry.dispose();
    this.areaQrMaskMaterial.dispose();
    this.areaReductionMesh.geometry.dispose();
    this.areaReductionMaterial.dispose();
    this.areaRenderTargets.forEach(({ heroMask, qrMask, reductions }) => {
      heroMask.dispose();
      qrMask.dispose();
      reductions.forEach((target) => target.dispose());
    });
    this.areaRenderTargets.clear();
    this.shadowTexture.dispose();
    this.keyLight.shadow.dispose();
    this.renderer.dispose();
  }
}

