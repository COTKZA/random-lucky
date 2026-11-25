import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ANIMATION_SPEED_OPTIONS, BRAND_COLORS } from "@/constants/brand";
import {
  createEditionSideTexture,
  createKnobFaceTexture,
  createLedScreenController,
  createMarqueeTexture,
  createNewYearStickerTexture,
  createPushFlapTexture,
  type LedScreenController,
  type RedrawableTexture,
} from "@/engines/machineTextures";
import type { SoundEngine } from "@/engines/soundEngine";
import type {
  DrawSequenceOptions,
  MachineHudSnapshot,
} from "@/types/luckyDraw";

interface CapsuleBody {
  colorGroupIdx: number;
  colorInstanceIdx: number;
  globalIdx: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Euler;
  rotVel: THREE.Vector3;
}

interface GachaSceneOptions {
  initialSnapshot: MachineHudSnapshot;
  onKnobClick: () => void;
}

const CAPSULE_RADIUS = 0.158;
const CAPSULE_COUNT = 60;
const SPARKLE_COUNT = 180;
const RAYCAST_THROTTLE_MS = 40;
const SLEEP_SPEED_THRESHOLD = 0.45;
const SLEEP_IDLE_SECONDS = 0.6;

const DEFAULT_CAM_POS = new THREE.Vector3(1.15, 2.75, 7.85);
const DEFAULT_CAM_TARGET = new THREE.Vector3(0, 2.38, 0);
const FRONT_CAM_POS = new THREE.Vector3(0, 2.48, 7.35);
const FRONT_CAM_TARGET = new THREE.Vector3(0, 2.32, 0);

const CHAMBER_MIN = new THREE.Vector3(-1.02, 2.54, -0.82);
const CHAMBER_MAX = new THREE.Vector3(1.02, 3.92, 0.82);

const CAPSULE_COLORS: readonly number[] = [
  BRAND_COLORS.hex.white,
  BRAND_COLORS.hex.pearl,
  BRAND_COLORS.hex.goldPrimary,
  BRAND_COLORS.hex.navyPrimary,
  BRAND_COLORS.hex.goldLight,
];

function createSparkleSpriteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255, 255, 255, 1)");
  grad.addColorStop(0.28, "rgba(239, 230, 206, 0.85)");
  grad.addColorStop(0.65, "rgba(179, 159, 113, 0.25)");
  grad.addColorStop(1, "rgba(179, 159, 113, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Interactive 3D Gacha Lucky Draw Studio Scene powered by Three.js.
 * Uses InstancedMesh batching (7 draw calls for 60 capsules), physics sleep mode,
 * throttled raycasting, and visibility-aware render loop scheduling.
 */
export class GachaScene3D {
  private container: HTMLElement;
  private onKnobClick: () => void;

  private renderer: THREE.WebGLRenderer;
  private anisotropy: number;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private pmremGenerator: THREE.PMREMGenerator;
  private envRenderTarget: THREE.WebGLRenderTarget;
  private roomEnv: RoomEnvironment;

  private machineGroup: THREE.Group;
  private knobPivot: THREE.Group;
  private knobHitMesh: THREE.Mesh;
  private knobRingMaterial: THREE.MeshStandardMaterial;
  private flapPivot: THREE.Group;
  private statusLedMaterial: THREE.MeshStandardMaterial;
  private chamberLight: THREE.PointLight;
  private heroCapsule: THREE.Group;
  private heroShakePivot: THREE.Group;
  private heroTopGroup: THREE.Group;
  private heroBottomGroup: THREE.Group;
  private heroCoreFlash: THREE.Mesh;
  private heroCoreFlashMat: THREE.MeshBasicMaterial;
  private heroGlow: THREE.PointLight;

  private capsules: CapsuleBody[];
  private topCapsuleMeshes: THREE.InstancedMesh[];
  private bottomCapsuleMesh: THREE.InstancedMesh | null;
  private seamCapsuleMesh: THREE.InstancedMesh | null;

  // Pre-allocated math scratch objects to avoid per-frame GC pressure
  private tempMatrix: THREE.Matrix4;
  private tempQuat: THREE.Quaternion;
  private tempScale: THREE.Vector3;
  private tempCamDir: THREE.Vector3;

  private sparklePoints: THREE.Points;
  private sparklePositions: Float32Array;
  private sparkleSpeeds: Float32Array;

  private ledController: LedScreenController;
  private redrawables: RedrawableTexture[];
  private disposables: Array<{ dispose: () => void }>;

  private raycaster: THREE.Raycaster;
  private pointerNdc: THREE.Vector2;
  private pointerDownPos: { x: number; y: number } | null;
  private lastRaycastAt: number;
  private isKnobHovered: boolean;
  private isOrbitDragging: boolean;

  private isDrawingSequence: boolean;
  private vortexIntensity: number;
  private shakeIntensity: number;
  private knobAngle: number;
  private flapAngle: number;
  private physicsSleeping: boolean;
  private sleepIdleTime: number;

  private cameraTween: {
    startPos: THREE.Vector3;
    endPos: THREE.Vector3;
    startTarget: THREE.Vector3;
    endTarget: THREE.Vector3;
    elapsed: number;
    duration: number;
  } | null;

  private activeHeroTween: {
    active: boolean;
    elapsed: number;
    duration: number;
    p0: THREE.Vector3;
    p1: THREE.Vector3;
    p2: THREE.Vector3;
  };

  private clock: THREE.Clock;
  private rafId: number | null;
  private resizeObserver: ResizeObserver | null;
  private disposed: boolean;

  constructor(container: HTMLElement, options: GachaSceneOptions) {
    this.container = container;
    this.onKnobClick = options.onKnobClick;
    this.capsules = [];
    this.topCapsuleMeshes = [];
    this.bottomCapsuleMesh = null;
    this.seamCapsuleMesh = null;
    this.tempMatrix = new THREE.Matrix4();
    this.tempQuat = new THREE.Quaternion();
    this.tempScale = new THREE.Vector3(1, 1, 1);
    this.tempCamDir = new THREE.Vector3();
    this.redrawables = [];
    this.disposables = [];
    this.raycaster = new THREE.Raycaster();
    this.pointerNdc = new THREE.Vector2(-99, -99);
    this.pointerDownPos = null;
    this.lastRaycastAt = 0;
    this.isKnobHovered = false;
    this.isOrbitDragging = false;
    this.isDrawingSequence = false;
    this.vortexIntensity = 0;
    this.shakeIntensity = 0;
    this.knobAngle = 0;
    this.flapAngle = 0;
    this.physicsSleeping = false;
    this.sleepIdleTime = 0;
    this.cameraTween = null;
    this.activeHeroTween = {
      active: false,
      elapsed: 0,
      duration: 0.72,
      p0: new THREE.Vector3(0, 0.78, 0.95),
      p1: new THREE.Vector3(0, 1.38, 2.95),
      p2: new THREE.Vector3(0, 2.38, 5.15),
    };
    this.clock = new THREE.Clock();
    this.rafId = null;
    this.resizeObserver = null;
    this.disposed = false;

    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);

    // 1. Renderer (capped pixelRatio <= 1.5 and hardware-adaptive anisotropy)
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(width, height);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = "block";
    this.renderer.domElement.style.width = "100%";
    this.renderer.domElement.style.height = "100%";
    this.renderer.domElement.style.outline = "none";
    container.appendChild(this.renderer.domElement);

    this.anisotropy = Math.min(
      4,
      this.renderer.capabilities.getMaxAnisotropy(),
    );

    // 2. Scene & PBR RoomEnvironment
    this.scene = new THREE.Scene();
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.pmremGenerator.compileEquirectangularShader();
    this.roomEnv = new RoomEnvironment();
    this.envRenderTarget = this.pmremGenerator.fromScene(this.roomEnv, 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    this.scene.environmentIntensity = 0.72;

    // 3. Camera & OrbitControls
    this.camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    this.camera.position.copy(DEFAULT_CAM_POS);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(DEFAULT_CAM_TARGET);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.enablePan = false;
    this.controls.minDistance = 5.0;
    this.controls.maxDistance = 12.2;
    this.controls.minPolarAngle = Math.PI * 0.16;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.update();
    this.controls.addEventListener("start", this.handleControlStart);
    this.controls.addEventListener("end", this.handleControlEnd);

    // 4. Lights & Studio Floor & Sparkles
    this.setupLighting();
    this.setupStudioStage();

    this.sparklePositions = new Float32Array(SPARKLE_COUNT * 3);
    this.sparkleSpeeds = new Float32Array(SPARKLE_COUNT);
    this.sparklePoints = this.createSparkleField();
    this.scene.add(this.sparklePoints);

    // 5. Machine Assembly & Textures
    this.ledController = createLedScreenController(
      options.initialSnapshot,
      this.anisotropy,
    );
    this.disposables.push(this.ledController.texture);

    this.machineGroup = new THREE.Group();
    this.knobPivot = new THREE.Group();
    this.flapPivot = new THREE.Group();
    this.knobRingMaterial = new THREE.MeshStandardMaterial({
      color: BRAND_COLORS.hex.goldPrimary,
      metalness: 0.88,
      roughness: 0.22,
      emissive: BRAND_COLORS.hex.goldPrimary,
      emissiveIntensity: 0.12,
    });
    this.statusLedMaterial = new THREE.MeshStandardMaterial({
      color: BRAND_COLORS.hex.ledReady,
      emissive: BRAND_COLORS.hex.ledReady,
      emissiveIntensity: 2.0,
      roughness: 0.2,
    });
    this.chamberLight = new THREE.PointLight(
      BRAND_COLORS.hex.goldChampagne,
      2.6,
      5.0,
      1.6,
    );
    this.knobHitMesh = new THREE.Mesh();
    this.heroCapsule = new THREE.Group();
    this.heroShakePivot = new THREE.Group();
    this.heroTopGroup = new THREE.Group();
    this.heroBottomGroup = new THREE.Group();
    this.heroCoreFlashMat = new THREE.MeshBasicMaterial({
      color: BRAND_COLORS.hex.goldChampagne,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.heroCoreFlash = new THREE.Mesh();
    this.heroGlow = new THREE.PointLight(
      BRAND_COLORS.hex.goldChampagne,
      2.4,
      4.2,
      1.8,
    );

    this.buildMachine();
    this.buildCapsules();
    this.buildHeroCapsule();
    this.scene.add(this.machineGroup);

    // 6. Font reload sync for canvas textures
    if (typeof document !== "undefined" && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (this.disposed) return;
        for (const item of this.redrawables) {
          item.redraw();
        }
        this.ledController.redraw();
      });
    }

    // 7. Listeners & ResizeObserver
    const dom = this.renderer.domElement;
    dom.addEventListener("pointermove", this.handlePointerMove);
    dom.addEventListener("pointerdown", this.handlePointerDown);
    dom.addEventListener("pointerup", this.handlePointerUp);
    dom.addEventListener("pointerleave", this.handlePointerLeave);
    document.addEventListener("visibilitychange", this.handleVisibilityChange);

    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(container);
    } else {
      window.addEventListener("resize", this.handleResize);
    }

    this.clock.start();
    if (!document.hidden) {
      this.startLoop();
    }
  }

  private track<T extends { dispose: () => void }>(resource: T): T {
    this.disposables.push(resource);
    return resource;
  }

  private setupLighting(): void {
    const hemi = new THREE.HemisphereLight(
      BRAND_COLORS.hex.pearl,
      BRAND_COLORS.hex.navyDeepest,
      0.55,
    );
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(BRAND_COLORS.hex.white, 2.1);
    keyLight.position.set(4.5, 8.5, 6.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    keyLight.shadow.camera.left = -4.5;
    keyLight.shadow.camera.right = 4.5;
    keyLight.shadow.camera.top = 6;
    keyLight.shadow.camera.bottom = -2;
    keyLight.shadow.bias = -0.0005;
    this.scene.add(keyLight);

    const goldRim = new THREE.DirectionalLight(
      BRAND_COLORS.hex.goldLight,
      1.75,
    );
    goldRim.position.set(-5.2, 5.4, -4.4);
    this.scene.add(goldRim);

    const indigoFill = new THREE.DirectionalLight(
      BRAND_COLORS.hex.navyGlow,
      1.15,
    );
    indigoFill.position.set(-4.5, 2.2, 4.5);
    this.scene.add(indigoFill);
  }

  private setupStudioStage(): void {
    const floorGeo = this.track(new THREE.CylinderGeometry(7.2, 7.4, 0.14, 64));
    const floorMat = this.track(
      new THREE.MeshStandardMaterial({
        color: BRAND_COLORS.hex.studioFloor,
        roughness: 0.24,
        metalness: 0.35,
      }),
    );
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = -0.07;
    floor.receiveShadow = true;
    this.scene.add(floor);

    const ringGeo = this.track(new THREE.TorusGeometry(2.55, 0.032, 14, 80));
    const ringMat = this.track(
      new THREE.MeshStandardMaterial({
        color: BRAND_COLORS.hex.goldPrimary,
        emissive: BRAND_COLORS.hex.goldPrimary,
        emissiveIntensity: 0.95,
        metalness: 0.85,
        roughness: 0.2,
      }),
    );
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.015;
    this.scene.add(ring);

    const outerRingGeo = this.track(
      new THREE.TorusGeometry(3.35, 0.014, 10, 80),
    );
    const outerRingMat = this.track(
      new THREE.MeshStandardMaterial({
        color: BRAND_COLORS.hex.goldLight,
        emissive: BRAND_COLORS.hex.goldPrimary,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.65,
      }),
    );
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    outerRing.rotation.x = Math.PI / 2;
    outerRing.position.y = 0.01;
    this.scene.add(outerRing);
  }

  private createSparkleField(): THREE.Points {
    for (let i = 0; i < SPARKLE_COUNT; i += 1) {
      const radius = 1.9 + Math.random() * 5.2;
      const theta = Math.random() * Math.PI * 2;
      this.sparklePositions[i * 3] = Math.cos(theta) * radius;
      this.sparklePositions[i * 3 + 1] = 0.25 + Math.random() * 5.8;
      this.sparklePositions[i * 3 + 2] = Math.sin(theta) * radius;
      this.sparkleSpeeds[i] = 0.12 + Math.random() * 0.26;
    }

    const geo = this.track(new THREE.BufferGeometry());
    geo.setAttribute(
      "position",
      new THREE.BufferAttribute(this.sparklePositions, 3),
    );

    const spriteTex = this.track(createSparkleSpriteTexture());
    const mat = this.track(
      new THREE.PointsMaterial({
        size: 0.12,
        map: spriteTex,
        color: BRAND_COLORS.hex.goldChampagne,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );

    return new THREE.Points(geo, mat);
  }

  private buildMachine(): void {
    const whiteBodyMat = this.track(
      new THREE.MeshPhysicalMaterial({
        color: 0xf9f9fb,
        roughness: 0.16,
        metalness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      }),
    );
    const navyAccentMat = this.track(
      new THREE.MeshStandardMaterial({
        color: BRAND_COLORS.hex.navyPrimary,
        roughness: 0.35,
        metalness: 0.25,
      }),
    );
    const chromeMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xe6e8ee,
        metalness: 0.94,
        roughness: 0.12,
      }),
    );
    const darkCavityMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x141724,
        roughness: 0.65,
        metalness: 0.15,
      }),
    );
    const goldTrimMat = this.track(
      new THREE.MeshStandardMaterial({
        color: BRAND_COLORS.hex.goldPrimary,
        metalness: 0.86,
        roughness: 0.24,
      }),
    );
    this.track(this.knobRingMaterial);
    this.track(this.statusLedMaterial);

    // 4 Caster Wheels
    const wheelGeo = this.track(
      new THREE.CylinderGeometry(0.11, 0.11, 0.09, 20),
    );
    const mountGeo = this.track(new THREE.CylinderGeometry(0.08, 0.1, 0.08, 16));
    const wheelOffsets: Array<[number, number]> = [
      [-1.02, -0.82],
      [1.02, -0.82],
      [-1.02, 0.82],
      [1.02, 0.82],
    ];
    for (const [wx, wz] of wheelOffsets) {
      const mount = new THREE.Mesh(mountGeo, chromeMat);
      mount.position.set(wx, 0.19, wz);
      mount.castShadow = true;
      this.machineGroup.add(mount);

      const wheel = new THREE.Mesh(wheelGeo, darkCavityMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.11, wz);
      wheel.castShadow = true;
      this.machineGroup.add(wheel);
    }

    // Lower Base Cabinet
    const lowerGeo = this.track(new RoundedBoxGeometry(2.6, 1.3, 2.16, 4, 0.1));
    const lowerBody = new THREE.Mesh(lowerGeo, whiteBodyMat);
    lowerBody.position.set(0, 0.87, 0);
    lowerBody.castShadow = true;
    lowerBody.receiveShadow = true;
    this.machineGroup.add(lowerBody);

    // Base gold plinth trim
    const baseTrimGeo = this.track(
      new RoundedBoxGeometry(2.66, 0.09, 2.22, 3, 0.03),
    );
    const baseTrim = new THREE.Mesh(baseTrimGeo, goldTrimMat);
    baseTrim.position.set(0, 0.27, 0);
    baseTrim.castShadow = true;
    this.machineGroup.add(baseTrim);

    // Mid Control Deck
    const midGeo = this.track(new RoundedBoxGeometry(2.68, 0.88, 2.24, 4, 0.09));
    const midDeck = new THREE.Mesh(midGeo, whiteBodyMat);
    midDeck.position.set(0, 1.94, 0);
    midDeck.castShadow = true;
    midDeck.receiveShadow = true;
    this.machineGroup.add(midDeck);

    // Subtle navy control fascia
    const fasciaGeo = this.track(
      new RoundedBoxGeometry(2.38, 0.76, 0.08, 3, 0.04),
    );
    const fascia = new THREE.Mesh(fasciaGeo, navyAccentMat);
    fascia.position.set(0, 1.94, 1.1);
    this.machineGroup.add(fascia);

    // Center Capsule-Shaped LED Screen
    const ledBezelGeo = this.track(
      new RoundedBoxGeometry(1.76, 0.36, 0.06, 4, 0.16),
    );
    const ledBezel = new THREE.Mesh(ledBezelGeo, goldTrimMat);
    ledBezel.position.set(0, 2.17, 1.13);
    this.machineGroup.add(ledBezel);

    const ledPlaneGeo = this.track(new THREE.PlaneGeometry(1.66, 0.32));
    const ledMat = this.track(
      new THREE.MeshBasicMaterial({
        map: this.ledController.texture,
        transparent: true,
      }),
    );
    const ledScreen = new THREE.Mesh(ledPlaneGeo, ledMat);
    ledScreen.position.set(0, 2.17, 1.166);
    this.machineGroup.add(ledScreen);

    // Interactive 3D Rotary Knob Assembly
    this.knobPivot.position.set(0, 1.74, 1.15);
    const knobBackPlateGeo = this.track(
      new THREE.CylinderGeometry(0.24, 0.26, 0.05, 36),
    );
    const knobBackPlate = new THREE.Mesh(knobBackPlateGeo, this.knobRingMaterial);
    knobBackPlate.rotation.x = Math.PI / 2;
    this.knobPivot.add(knobBackPlate);

    const knobFace = createKnobFaceTexture(this.anisotropy);
    this.redrawables.push(knobFace);
    this.track(knobFace.texture);

    const knobFaceGeo = this.track(new THREE.CircleGeometry(0.215, 36));
    const knobFaceMat = this.track(
      new THREE.MeshStandardMaterial({
        map: knobFace.texture,
        roughness: 0.35,
        metalness: 0.4,
      }),
    );
    const knobFaceMesh = new THREE.Mesh(knobFaceGeo, knobFaceMat);
    knobFaceMesh.position.z = 0.028;
    this.knobPivot.add(knobFaceMesh);

    const knobBarGeo = this.track(
      new RoundedBoxGeometry(0.38, 0.075, 0.09, 3, 0.028),
    );
    const knobBar = new THREE.Mesh(knobBarGeo, this.knobRingMaterial);
    knobBar.position.z = 0.065;
    knobBar.castShadow = true;
    this.knobPivot.add(knobBar);

    const knobHubGeo = this.track(
      new THREE.CylinderGeometry(0.065, 0.075, 0.11, 20),
    );
    const knobHub = new THREE.Mesh(knobHubGeo, chromeMat);
    knobHub.rotation.x = Math.PI / 2;
    knobHub.position.z = 0.06;
    this.knobPivot.add(knobHub);

    // Invisible generous hit-target for Raycaster
    const hitGeo = this.track(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 16));
    const hitMat = this.track(
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    this.knobHitMesh = new THREE.Mesh(hitGeo, hitMat);
    this.knobHitMesh.rotation.x = Math.PI / 2;
    this.knobHitMesh.position.z = 0.05;
    this.knobPivot.add(this.knobHitMesh);

    this.machineGroup.add(this.knobPivot);

    // Chrome Coin Slot (Right of knob)
    const coinPlateGeo = this.track(
      new RoundedBoxGeometry(0.28, 0.34, 0.05, 3, 0.03),
    );
    const coinPlate = new THREE.Mesh(coinPlateGeo, chromeMat);
    coinPlate.position.set(0.76, 1.75, 1.14);
    this.machineGroup.add(coinPlate);

    const coinSlitGeo = this.track(new THREE.BoxGeometry(0.036, 0.18, 0.06));
    const coinSlit = new THREE.Mesh(coinSlitGeo, darkCavityMat);
    coinSlit.position.set(0.76, 1.75, 1.15);
    this.machineGroup.add(coinSlit);

    // Status LED Indicator (Left of knob)
    const ledHousingGeo = this.track(
      new THREE.CylinderGeometry(0.075, 0.085, 0.04, 20),
    );
    const ledHousing = new THREE.Mesh(ledHousingGeo, chromeMat);
    ledHousing.rotation.x = Math.PI / 2;
    ledHousing.position.set(-0.76, 1.75, 1.135);
    this.machineGroup.add(ledHousing);

    const ledBulbGeo = this.track(new THREE.SphereGeometry(0.052, 16, 12));
    const ledBulb = new THREE.Mesh(ledBulbGeo, this.statusLedMaterial);
    ledBulb.position.set(-0.76, 1.75, 1.155);
    this.machineGroup.add(ledBulb);

    // Glass Capsule Chamber
    const pillarGeo = this.track(
      new THREE.CylinderGeometry(0.072, 0.072, 1.74, 18),
    );
    const pillarOffsets: Array<[number, number]> = [
      [-1.18, -0.98],
      [1.18, -0.98],
      [-1.18, 0.98],
      [1.18, 0.98],
    ];
    for (const [px, pz] of pillarOffsets) {
      const pillar = new THREE.Mesh(pillarGeo, chromeMat);
      pillar.position.set(px, 3.24, pz);
      pillar.castShadow = true;
      this.machineGroup.add(pillar);
    }

    // Chamber inner floor
    const chamberFloorGeo = this.track(new THREE.BoxGeometry(2.38, 0.06, 1.98));
    const chamberFloor = new THREE.Mesh(chamberFloorGeo, navyAccentMat);
    chamberFloor.position.set(0, 2.39, 0);
    chamberFloor.receiveShadow = true;
    this.machineGroup.add(chamberFloor);

    // Transparent 4-Sided Glass Chamber
    const glassMat = this.track(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.13,
        roughness: 0.04,
        metalness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        reflectivity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const frontBackGlassGeo = this.track(new THREE.PlaneGeometry(2.34, 1.68));
    const frontGlass = new THREE.Mesh(frontBackGlassGeo, glassMat);
    frontGlass.position.set(0, 3.24, 1.0);
    frontGlass.renderOrder = 2;
    this.machineGroup.add(frontGlass);

    const backGlass = new THREE.Mesh(frontBackGlassGeo, glassMat);
    backGlass.rotation.y = Math.PI;
    backGlass.position.set(0, 3.24, -1.0);
    backGlass.renderOrder = 2;
    this.machineGroup.add(backGlass);

    const sideGlassGeo = this.track(new THREE.PlaneGeometry(1.94, 1.68));
    const leftGlass = new THREE.Mesh(sideGlassGeo, glassMat);
    leftGlass.rotation.y = -Math.PI / 2;
    leftGlass.position.set(-1.19, 3.24, 0);
    leftGlass.renderOrder = 2;
    this.machineGroup.add(leftGlass);

    const rightGlass = new THREE.Mesh(sideGlassGeo, glassMat);
    rightGlass.rotation.y = Math.PI / 2;
    rightGlass.position.set(1.19, 3.24, 0);
    rightGlass.renderOrder = 2;
    this.machineGroup.add(rightGlass);

    // Internal LED Chamber Light Strip
    this.chamberLight.position.set(0, 3.96, 0.25);
    this.machineGroup.add(this.chamberLight);

    const ledStripGeo = this.track(new THREE.BoxGeometry(1.9, 0.04, 0.12));
    const ledStripMat = this.track(
      new THREE.MeshStandardMaterial({
        color: BRAND_COLORS.hex.white,
        emissive: BRAND_COLORS.hex.goldChampagne,
        emissiveIntensity: 1.6,
      }),
    );
    const ledStrip = new THREE.Mesh(ledStripGeo, ledStripMat);
    ledStrip.position.set(0, 4.06, 0.4);
    this.machineGroup.add(ledStrip);

    // Top Header Lightbox
    const topGeo = this.track(new RoundedBoxGeometry(2.68, 0.78, 2.24, 4, 0.09));
    const topBox = new THREE.Mesh(topGeo, whiteBodyMat);
    topBox.position.set(0, 4.48, 0);
    topBox.castShadow = true;
    this.machineGroup.add(topBox);

    const topGoldCrownGeo = this.track(
      new RoundedBoxGeometry(2.48, 0.08, 2.04, 3, 0.03),
    );
    const topGoldCrown = new THREE.Mesh(topGoldCrownGeo, goldTrimMat);
    topGoldCrown.position.set(0, 4.89, 0);
    this.machineGroup.add(topGoldCrown);

    const marquee = createMarqueeTexture(this.anisotropy);
    this.redrawables.push(marquee);
    this.track(marquee.texture);

    const marqueeGeo = this.track(new THREE.PlaneGeometry(2.44, 0.64));
    const marqueeMat = this.track(
      new THREE.MeshStandardMaterial({
        map: marquee.texture,
        emissiveMap: marquee.texture,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.42,
        roughness: 0.3,
      }),
    );
    const marqueeMesh = new THREE.Mesh(marqueeGeo, marqueeMat);
    marqueeMesh.position.set(0, 4.48, 1.132);
    this.machineGroup.add(marqueeMesh);

    // Lower Dispenser Chute + Hinged 3D PUSH Flap
    const chuteFrameGeo = this.track(
      new RoundedBoxGeometry(0.92, 0.68, 0.14, 3, 0.05),
    );
    const chuteFrame = new THREE.Mesh(chuteFrameGeo, goldTrimMat);
    chuteFrame.position.set(0, 0.82, 1.05);
    this.machineGroup.add(chuteFrame);

    const chuteCavityGeo = this.track(new THREE.BoxGeometry(0.76, 0.54, 0.36));
    const chuteCavity = new THREE.Mesh(chuteCavityGeo, darkCavityMat);
    chuteCavity.position.set(0, 0.82, 0.96);
    this.machineGroup.add(chuteCavity);

    // Flap hinge at top of chute opening
    this.flapPivot.position.set(0, 1.07, 1.11);
    const pushTex = createPushFlapTexture(this.anisotropy);
    this.redrawables.push(pushTex);
    this.track(pushTex.texture);

    const flapGeo = this.track(new RoundedBoxGeometry(0.74, 0.48, 0.04, 2, 0.015));
    const flapMat = this.track(
      new THREE.MeshStandardMaterial({
        map: pushTex.texture,
        roughness: 0.32,
        metalness: 0.25,
      }),
    );
    const flapMesh = new THREE.Mesh(flapGeo, flapMat);
    flapMesh.position.set(0, -0.25, 0);
    this.flapPivot.add(flapMesh);
    this.machineGroup.add(this.flapPivot);

    // Tilted NEW YEAR Sticker (Lower Left)
    const stickerTex = createNewYearStickerTexture(this.anisotropy);
    this.redrawables.push(stickerTex);
    this.track(stickerTex.texture);

    const stickerGeo = this.track(new THREE.PlaneGeometry(0.68, 0.34));
    const stickerMat = this.track(
      new THREE.MeshStandardMaterial({
        map: stickerTex.texture,
        transparent: true,
        roughness: 0.35,
      }),
    );
    const stickerMesh = new THREE.Mesh(stickerGeo, stickerMat);
    stickerMesh.position.set(-0.84, 0.92, 1.09);
    stickerMesh.rotation.z = 0.15;
    this.machineGroup.add(stickerMesh);

    // Vertical LUCKY DRAW / 2027 EDITION Graphic (Lower Right + Sides)
    const editionTex = createEditionSideTexture(this.anisotropy);
    this.redrawables.push(editionTex);
    this.track(editionTex.texture);

    const editionGeo = this.track(new THREE.PlaneGeometry(0.32, 0.94));
    const editionMat = this.track(
      new THREE.MeshStandardMaterial({
        map: editionTex.texture,
        roughness: 0.35,
      }),
    );
    const editionFront = new THREE.Mesh(editionGeo, editionMat);
    editionFront.position.set(0.9, 0.85, 1.09);
    this.machineGroup.add(editionFront);

    const sideEditionGeo = this.track(new THREE.PlaneGeometry(0.55, 1.05));
    const sideRight = new THREE.Mesh(sideEditionGeo, editionMat);
    sideRight.rotation.y = Math.PI / 2;
    sideRight.position.set(1.312, 0.87, 0);
    this.machineGroup.add(sideRight);

    const sideLeft = new THREE.Mesh(sideEditionGeo, editionMat);
    sideLeft.rotation.y = -Math.PI / 2;
    sideLeft.position.set(-1.312, 0.87, 0);
    this.machineGroup.add(sideLeft);
  }

  /**
   * Builds 60 two-tone capsules using 7 InstancedMeshes (5 top colors + 1 shared bottom + 1 shared seam ring).
   */
  private buildCapsules(): void {
    const topHemiGeo = this.track(
      new THREE.SphereGeometry(
        CAPSULE_RADIUS,
        18,
        12,
        0,
        Math.PI * 2,
        0,
        Math.PI / 2,
      ),
    );
    const bottomHemiGeo = this.track(
      new THREE.SphereGeometry(
        CAPSULE_RADIUS,
        18,
        12,
        0,
        Math.PI * 2,
        Math.PI / 2,
        Math.PI / 2,
      ),
    );
    const seamGeo = this.track(
      new THREE.TorusGeometry(CAPSULE_RADIUS * 0.99, 0.011, 8, 22),
    );
    seamGeo.rotateX(Math.PI / 2);

    const bottomMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xf4f4f8,
        roughness: 0.14,
        metalness: 0.06,
      }),
    );
    const seamMat = this.track(
      new THREE.MeshStandardMaterial({
        color: BRAND_COLORS.hex.goldLight,
        metalness: 0.8,
        roughness: 0.25,
      }),
    );

    const topMaterials = CAPSULE_COLORS.map((hex) =>
      this.track(
        new THREE.MeshStandardMaterial({
          color: hex,
          roughness: 0.2,
          metalness: hex === BRAND_COLORS.hex.goldPrimary ? 0.55 : 0.1,
        }),
      ),
    );

    const countsPerColor = new Array<number>(CAPSULE_COLORS.length).fill(0);
    for (let i = 0; i < CAPSULE_COUNT; i += 1) {
      countsPerColor[i % CAPSULE_COLORS.length] += 1;
    }

    this.topCapsuleMeshes = topMaterials.map((mat, colorIdx) => {
      const inst = this.track(
        new THREE.InstancedMesh(topHemiGeo, mat, countsPerColor[colorIdx]),
      );
      inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      inst.castShadow = false;
      this.machineGroup.add(inst);
      return inst;
    });

    this.bottomCapsuleMesh = this.track(
      new THREE.InstancedMesh(bottomHemiGeo, bottomMat, CAPSULE_COUNT),
    );
    this.bottomCapsuleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.bottomCapsuleMesh.castShadow = false;
    this.machineGroup.add(this.bottomCapsuleMesh);

    this.seamCapsuleMesh = this.track(
      new THREE.InstancedMesh(seamGeo, seamMat, CAPSULE_COUNT),
    );
    this.seamCapsuleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.seamCapsuleMesh.castShadow = false;
    this.machineGroup.add(this.seamCapsuleMesh);

    const nextIdxPerColor = new Array<number>(CAPSULE_COLORS.length).fill(0);

    for (let i = 0; i < CAPSULE_COUNT; i += 1) {
      const colorGroupIdx = i % CAPSULE_COLORS.length;
      const colorInstanceIdx = nextIdxPerColor[colorGroupIdx];
      nextIdxPerColor[colorGroupIdx] += 1;

      const col = i % 5;
      const row = Math.floor(i / 5) % 4;
      const layer = Math.floor(i / 20);

      const pos = new THREE.Vector3(
        -0.84 + col * 0.42 + (Math.random() - 0.5) * 0.08,
        2.56 + layer * 0.34 + (Math.random() - 0.5) * 0.06,
        -0.62 + row * 0.41 + (Math.random() - 0.5) * 0.08,
      );

      const rot = new THREE.Euler(
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2,
      );

      this.capsules.push({
        colorGroupIdx,
        colorInstanceIdx,
        globalIdx: i,
        pos,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 0.3,
          0,
          (Math.random() - 0.5) * 0.3,
        ),
        rot,
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 1.5,
          (Math.random() - 0.5) * 1.5,
          (Math.random() - 0.5) * 1.5,
        ),
      });
    }

    this.syncCapsuleMatrices();
  }

  private syncCapsuleMatrices(): void {
    const bottomMesh = this.bottomCapsuleMesh;
    const seamMesh = this.seamCapsuleMesh;
    if (!bottomMesh || !seamMesh) return;

    for (const c of this.capsules) {
      this.tempQuat.setFromEuler(c.rot);
      this.tempMatrix.compose(c.pos, this.tempQuat, this.tempScale);
      this.topCapsuleMeshes[c.colorGroupIdx].setMatrixAt(
        c.colorInstanceIdx,
        this.tempMatrix,
      );
      bottomMesh.setMatrixAt(c.globalIdx, this.tempMatrix);
      seamMesh.setMatrixAt(c.globalIdx, this.tempMatrix);
    }

    for (const topMesh of this.topCapsuleMeshes) {
      topMesh.instanceMatrix.needsUpdate = true;
    }
    bottomMesh.instanceMatrix.needsUpdate = true;
    seamMesh.instanceMatrix.needsUpdate = true;
  }

  private buildHeroCapsule(): void {
    const r = 0.24;
    const topGeo = this.track(
      new THREE.SphereGeometry(r, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2),
    );
    const botGeo = this.track(
      new THREE.SphereGeometry(
        r,
        28,
        18,
        0,
        Math.PI * 2,
        Math.PI / 2,
        Math.PI / 2,
      ),
    );
    const ringGeo = this.track(new THREE.TorusGeometry(r * 1.01, 0.016, 10, 28));
    const coreGeo = this.track(new THREE.SphereGeometry(r * 0.72, 20, 14));
    this.track(this.heroCoreFlashMat);

    const goldTopMat = this.track(
      new THREE.MeshPhysicalMaterial({
        color: BRAND_COLORS.hex.goldPrimary,
        emissive: BRAND_COLORS.hex.goldPrimary,
        emissiveIntensity: 0.45,
        metalness: 0.82,
        roughness: 0.16,
        clearcoat: 1.0,
      }),
    );
    const pearlBotMat = this.track(
      new THREE.MeshPhysicalMaterial({
        color: BRAND_COLORS.hex.goldChampagne,
        emissive: BRAND_COLORS.hex.goldLight,
        emissiveIntensity: 0.35,
        metalness: 0.3,
        roughness: 0.12,
        clearcoat: 1.0,
      }),
    );
    const ringMat = this.track(
      new THREE.MeshStandardMaterial({
        color: BRAND_COLORS.hex.white,
        emissive: BRAND_COLORS.hex.goldChampagne,
        emissiveIntensity: 0.85,
        metalness: 0.9,
        roughness: 0.15,
      }),
    );

    this.heroTopGroup.add(new THREE.Mesh(topGeo, goldTopMat));
    const seam = new THREE.Mesh(ringGeo, ringMat);
    seam.rotation.x = Math.PI / 2;
    this.heroTopGroup.add(seam);

    this.heroBottomGroup.add(new THREE.Mesh(botGeo, pearlBotMat));

    this.heroCoreFlash = new THREE.Mesh(coreGeo, this.heroCoreFlashMat);
    this.heroCoreFlash.scale.setScalar(0.15);

    this.heroShakePivot.add(this.heroTopGroup);
    this.heroShakePivot.add(this.heroBottomGroup);
    this.heroShakePivot.add(this.heroCoreFlash);
    this.heroShakePivot.add(this.heroGlow);

    this.heroCapsule.add(this.heroShakePivot);
    this.heroCapsule.visible = false;
    this.scene.add(this.heroCapsule);
  }

  private wakePhysics(): void {
    this.physicsSleeping = false;
    this.sleepIdleTime = 0;
  }

  public updateHud(snapshot: MachineHudSnapshot): void {
    this.ledController.update(snapshot);
    const ledColor = snapshot.isDrawing
      ? BRAND_COLORS.hex.ledDrawing
      : BRAND_COLORS.hex.ledReady;
    this.statusLedMaterial.color.setHex(ledColor);
    this.statusLedMaterial.emissive.setHex(ledColor);
  }

  public focusFrontView(duration = 0.55): void {
    this.cameraTween = {
      startPos: this.camera.position.clone(),
      endPos: FRONT_CAM_POS.clone(),
      startTarget: this.controls.target.clone(),
      endTarget: FRONT_CAM_TARGET.clone(),
      elapsed: 0,
      duration,
    };
  }

  public resetCamera(): void {
    this.cameraTween = {
      startPos: this.camera.position.clone(),
      endPos: DEFAULT_CAM_POS.clone(),
      startTarget: this.controls.target.clone(),
      endTarget: DEFAULT_CAM_TARGET.clone(),
      elapsed: 0,
      duration: 0.65,
    };
  }

  public resetHeroCapsule(): void {
    this.activeHeroTween.active = false;
    this.heroCapsule.visible = false;
    this.heroShakePivot.position.set(0, 0, 0);
    this.heroShakePivot.rotation.set(0, 0, 0);
    this.heroTopGroup.position.set(0, 0, 0);
    this.heroTopGroup.rotation.set(0, 0, 0);
    this.heroBottomGroup.position.set(0, 0, 0);
    this.heroBottomGroup.rotation.set(0, 0, 0);
    this.heroCoreFlash.scale.setScalar(0.15);
    this.heroCoreFlashMat.opacity = 0;
    this.heroGlow.intensity = 2.4;
    this.flapAngle = 0;
    this.flapPivot.rotation.x = 0;
  }

  /**
   * Executes the full choreographed 3D draw animation sequence:
   * 1) Smooth camera front-view + coin chime
   * 2) 360-degree knob rotation + ratchet clicks + machine shake + 3D vortex capsule spin
   * 3) Hinged PUSH flap opens + glowing gold hero capsule launches along Quadratic Bezier
   * 4) Hero capsule suspensefully shakes N times (default 3x) with rising glow & pitch
   * 5) Hero capsule splits open with golden core flash before revealing winners
   */
  public playDrawSequence(
    sound: SoundEngine,
    options?: DrawSequenceOptions,
  ): Promise<void> {
    if (this.disposed || this.isDrawingSequence) {
      return Promise.resolve();
    }

    const shakeCount = options?.shakeCount ?? 3;
    const speedKey = options?.speed ?? "normal";
    const speedFactor =
      ANIMATION_SPEED_OPTIONS.find((opt) => opt.value === speedKey)
        ?.multiplier ?? 1.0;

    this.isDrawingSequence = true;
    this.wakePhysics();
    this.resetHeroCapsule();
    this.focusFrontView(0.45 * speedFactor);
    sound.playCoin();

    return new Promise((resolve) => {
      const startTimestamp = performance.now();
      const knobTurnDelay = 220 * speedFactor;
      const spinDuration = 1750 * speedFactor;
      const launchDuration = 640 * speedFactor;
      const shakeLeadIn = (shakeCount > 0 ? 150 : 0) * speedFactor;
      const singleShakeDuration = 420 * speedFactor;
      const shakePhaseDuration =
        shakeLeadIn + shakeCount * singleShakeDuration;
      const openPhaseDuration = 380 * speedFactor;

      const spinEnd = knobTurnDelay + spinDuration;
      const launchEnd = spinEnd + launchDuration;
      const shakeEnd = launchEnd + shakePhaseDuration;
      const totalDuration = shakeEnd + openPhaseDuration;

      let ratchetCount = 0;
      let lastRattleAt = 0;
      let launched = false;
      let shakesTriggered = 0;
      let opened = false;
      let alignStartRotX = 0;
      let alignStartRotY = 0;
      let capturedAlignStart = false;
      const startKnobAngle = this.knobAngle;

      const step = () => {
        if (this.disposed) {
          resolve();
          return;
        }

        const elapsed = performance.now() - startTimestamp;

        if (elapsed < knobTurnDelay) {
          this.vortexIntensity = (elapsed / knobTurnDelay) * 0.25;
          this.shakeIntensity = 0.008;
        } else if (elapsed < spinEnd) {
          const spinT = (elapsed - knobTurnDelay) / spinDuration;
          const easedTurn = easeInOutCubic(spinT);
          this.knobAngle = startKnobAngle - easedTurn * Math.PI * 2;
          this.knobPivot.rotation.z = this.knobAngle;

          this.vortexIntensity = Math.sin(spinT * Math.PI) * 1.15 + 0.35;
          this.shakeIntensity = 0.022 * Math.sin(spinT * Math.PI);

          const expectedRatchets = Math.floor(easedTurn * 10);
          if (expectedRatchets > ratchetCount) {
            ratchetCount = expectedRatchets;
            sound.playRatchet();
          }

          if (elapsed - lastRattleAt > 125 * speedFactor) {
            lastRattleAt = elapsed;
            sound.playRattle();
          }
        } else if (elapsed < launchEnd) {
          if (!launched) {
            launched = true;
            this.vortexIntensity = 0;
            this.shakeIntensity = 0;
            this.machineGroup.position.set(0, 0, 0);
            sound.playChuteDrop();
            this.launchHeroCapsule(launchDuration / 1000);
          }

          const postT = Math.min(1, (elapsed - spinEnd) / launchDuration);
          this.flapAngle =
            postT < 0.45
              ? -1.25 * easeOutCubic(postT / 0.45)
              : -1.25 * (1 - easeInOutCubic((postT - 0.45) / 0.55) * 0.45);
          this.flapPivot.rotation.x = this.flapAngle;
        } else if (elapsed < shakeEnd) {
          this.flapAngle = 0;
          this.flapPivot.rotation.x = 0;

          if (!capturedAlignStart) {
            capturedAlignStart = true;
            alignStartRotX = this.heroShakePivot.rotation.x % (Math.PI * 2);
            alignStartRotY = this.heroShakePivot.rotation.y % (Math.PI * 2);
            if (alignStartRotX > Math.PI) alignStartRotX -= Math.PI * 2;
            if (alignStartRotY > Math.PI) alignStartRotY -= Math.PI * 2;
          }

          const shakeElapsed = elapsed - launchEnd;
          if (shakeLeadIn > 0 && shakeElapsed < shakeLeadIn) {
            const alignT = easeOutCubic(shakeElapsed / shakeLeadIn);
            this.heroShakePivot.rotation.x = alignStartRotX * (1 - alignT);
            this.heroShakePivot.rotation.y = alignStartRotY * (1 - alignT);
          } else if (shakeCount > 0) {
            this.heroShakePivot.rotation.x = 0;
            this.heroShakePivot.rotation.y = 0;
            const activeShakeTime = shakeElapsed - shakeLeadIn;
            const currentShakeIdx = Math.min(
              shakeCount - 1,
              Math.floor(activeShakeTime / singleShakeDuration),
            );
            const shakeLocalT =
              (activeShakeTime - currentShakeIdx * singleShakeDuration) /
              singleShakeDuration;

            if (currentShakeIdx + 1 > shakesTriggered) {
              shakesTriggered = currentShakeIdx + 1;
              sound.playCapsuleShake(shakesTriggered);
            }

            // Damped left-right wobble + micro-hop + pulsing glow
            const wobbleEnv = Math.sin(shakeLocalT * Math.PI);
            const wobble =
              Math.sin(shakeLocalT * Math.PI * 4) *
              (0.24 + currentShakeIdx * 0.04) *
              wobbleEnv;
            this.heroShakePivot.rotation.z = wobble;
            this.heroShakePivot.position.y = wobbleEnv * 0.06;
            this.heroGlow.intensity = 2.6 + (currentShakeIdx + wobbleEnv) * 0.9;
            this.heroCoreFlash.scale.setScalar(0.35 + wobbleEnv * 0.45);
            this.heroCoreFlashMat.opacity = 0.12 + wobbleEnv * 0.25;
          }
        } else {
          if (!opened) {
            opened = true;
            this.heroShakePivot.rotation.set(0, 0, 0);
            this.heroShakePivot.position.set(0, 0, 0);
            sound.playCapsuleOpen();
          }

          const openT = Math.min(1, (elapsed - shakeEnd) / openPhaseDuration);
          const easedOpen = easeOutCubic(openT);

          this.heroTopGroup.position.y = easedOpen * 0.34;
          this.heroTopGroup.rotation.x = -easedOpen * 0.68;
          this.heroBottomGroup.position.y = -easedOpen * 0.22;
          this.heroBottomGroup.rotation.x = easedOpen * 0.26;

          this.heroCoreFlash.scale.setScalar(0.35 + easedOpen * 2.5);
          this.heroCoreFlashMat.opacity =
            openT < 0.35
              ? 0.35 + (openT / 0.35) * 0.6
              : Math.max(0, 0.95 * (1 - (openT - 0.35) / 0.65));
          this.heroGlow.intensity = 4.8 - easedOpen * 1.4;
        }

        if (elapsed >= totalDuration) {
          this.vortexIntensity = 0;
          this.shakeIntensity = 0;
          this.machineGroup.position.set(0, 0, 0);
          this.isDrawingSequence = false;
          resolve();
          return;
        }

        window.requestAnimationFrame(step);
      };

      window.requestAnimationFrame(step);
    });
  }

  private launchHeroCapsule(durationSeconds: number): void {
    this.camera.getWorldDirection(this.tempCamDir);
    const targetWorld = this.camera.position
      .clone()
      .addScaledVector(this.tempCamDir, 2.25);

    this.activeHeroTween = {
      active: true,
      elapsed: 0,
      duration: durationSeconds,
      p0: new THREE.Vector3(0, 0.78, 1.02),
      p1: new THREE.Vector3(0, 1.45, 3.3),
      p2: targetWorld,
    };
    this.heroCapsule.position.copy(this.activeHeroTween.p0);
    this.heroCapsule.scale.setScalar(0.55);
    this.heroCapsule.visible = true;
  }

  private updateCapsulesPhysics(dt: number): void {
    if (this.physicsSleeping && this.vortexIntensity <= 0.01) {
      return;
    }

    const gravity = -9.5;
    const restitution = 0.42;
    const damping = Math.pow(0.985, dt * 60);
    const swirling = this.vortexIntensity > 0.01;

    for (const c of this.capsules) {
      c.vel.y += gravity * dt;

      if (swirling) {
        const dx = c.pos.x;
        const dz = c.pos.z;
        const dist = Math.hypot(dx, dz) + 0.001;
        const tx = -dz / dist;
        const tz = dx / dist;
        const swirl = 18.5 * this.vortexIntensity;
        c.vel.x += (tx * swirl + (Math.random() - 0.5) * 6.5) * dt;
        c.vel.z += (tz * swirl + (Math.random() - 0.5) * 6.5) * dt;
        c.vel.y +=
          (14.5 * this.vortexIntensity + (Math.random() - 0.3) * 4.5) * dt;
        c.rotVel.set(
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14,
        );
      }

      c.vel.multiplyScalar(damping);
      c.pos.addScaledVector(c.vel, dt);

      if (c.pos.x < CHAMBER_MIN.x) {
        c.pos.x = CHAMBER_MIN.x;
        c.vel.x = Math.abs(c.vel.x) * restitution;
      } else if (c.pos.x > CHAMBER_MAX.x) {
        c.pos.x = CHAMBER_MAX.x;
        c.vel.x = -Math.abs(c.vel.x) * restitution;
      }

      if (c.pos.y < CHAMBER_MIN.y) {
        c.pos.y = CHAMBER_MIN.y;
        c.vel.y = Math.abs(c.vel.y) * restitution * 0.65;
        c.vel.x *= 0.92;
        c.vel.z *= 0.92;
      } else if (c.pos.y > CHAMBER_MAX.y) {
        c.pos.y = CHAMBER_MAX.y;
        c.vel.y = -Math.abs(c.vel.y) * restitution;
      }

      if (c.pos.z < CHAMBER_MIN.z) {
        c.pos.z = CHAMBER_MIN.z;
        c.vel.z = Math.abs(c.vel.z) * restitution;
      } else if (c.pos.z > CHAMBER_MAX.z) {
        c.pos.z = CHAMBER_MAX.z;
        c.vel.z = -Math.abs(c.vel.z) * restitution;
      }
    }

    // 2-pass sphere-sphere collision resolution
    const minDist = CAPSULE_RADIUS * 2;
    const minDistSq = minDist * minDist;

    for (let pass = 0; pass < 2; pass += 1) {
      for (let i = 0; i < this.capsules.length; i += 1) {
        const a = this.capsules[i];
        for (let j = i + 1; j < this.capsules.length; j += 1) {
          const b = this.capsules[j];
          const dx = b.pos.x - a.pos.x;
          const dy = b.pos.y - a.pos.y;
          const dz = b.pos.z - a.pos.z;
          const distSq = dx * dx + dy * dy + dz * dz;

          if (distSq > 0.00001 && distSq < minDistSq) {
            const dist = Math.sqrt(distSq);
            const overlap = (minDist - dist) * 0.5;
            const nx = dx / dist;
            const ny = dy / dist;
            const nz = dz / dist;

            a.pos.x -= nx * overlap;
            a.pos.y -= ny * overlap;
            a.pos.z -= nz * overlap;
            b.pos.x += nx * overlap;
            b.pos.y += ny * overlap;
            b.pos.z += nz * overlap;

            const rvx = b.vel.x - a.vel.x;
            const rvy = b.vel.y - a.vel.y;
            const rvz = b.vel.z - a.vel.z;
            const velAlongNormal = rvx * nx + rvy * ny + rvz * nz;

            if (velAlongNormal < 0) {
              const jImpulse = -(1 + restitution) * velAlongNormal * 0.5;
              a.vel.x -= nx * jImpulse;
              a.vel.y -= ny * jImpulse;
              a.vel.z -= nz * jImpulse;
              b.vel.x += nx * jImpulse;
              b.vel.y += ny * jImpulse;
              b.vel.z += nz * jImpulse;
            }
          }
        }
      }
    }

    let totalSpeed = 0;
    for (const c of this.capsules) {
      const speed =
        Math.abs(c.vel.x) + Math.abs(c.vel.y) + Math.abs(c.vel.z);
      totalSpeed += speed;
      if (speed > 0.08 || swirling) {
        c.rot.x += c.rotVel.x * dt;
        c.rot.y += c.rotVel.y * dt;
        c.rot.z += c.rotVel.z * dt;
      }
    }

    this.syncCapsuleMatrices();

    if (!swirling && totalSpeed < SLEEP_SPEED_THRESHOLD) {
      this.sleepIdleTime += dt;
      if (this.sleepIdleTime >= SLEEP_IDLE_SECONDS) {
        for (const c of this.capsules) {
          c.vel.set(0, 0, 0);
        }
        this.physicsSleeping = true;
      }
    } else {
      this.sleepIdleTime = 0;
    }
  }

  private tick = (): void => {
    if (this.disposed || document.hidden) {
      this.rafId = null;
      return;
    }

    const rawDt = this.clock.getDelta();
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    // Update floating golden sparkles
    for (let i = 0; i < SPARKLE_COUNT; i += 1) {
      const yIndex = i * 3 + 1;
      this.sparklePositions[yIndex] += this.sparkleSpeeds[i] * dt;
      if (this.sparklePositions[yIndex] > 6.2) {
        this.sparklePositions[yIndex] = 0.25;
      }
    }
    this.sparklePoints.geometry.attributes.position.needsUpdate = true;
    this.sparklePoints.rotation.y += dt * 0.03;

    // Machine shake
    if (this.shakeIntensity > 0.0005) {
      this.machineGroup.position.set(
        (Math.random() - 0.5) * this.shakeIntensity,
        Math.abs(Math.random() - 0.5) * this.shakeIntensity * 0.5,
        (Math.random() - 0.5) * this.shakeIntensity,
      );
    }

    // Physics (InstancedMesh + Sleep Mode)
    this.updateCapsulesPhysics(dt);

    // Hero Capsule Quadratic Bezier Tween
    if (this.activeHeroTween.active) {
      this.activeHeroTween.elapsed += dt;
      const rawT = Math.min(
        1,
        this.activeHeroTween.elapsed / this.activeHeroTween.duration,
      );
      const t = easeOutCubic(rawT);
      const oneMinusT = 1 - t;

      const { p0, p1, p2 } = this.activeHeroTween;
      this.heroCapsule.position.set(
        oneMinusT * oneMinusT * p0.x + 2 * oneMinusT * t * p1.x + t * t * p2.x,
        oneMinusT * oneMinusT * p0.y + 2 * oneMinusT * t * p1.y + t * t * p2.y,
        oneMinusT * oneMinusT * p0.z + 2 * oneMinusT * t * p1.z + t * t * p2.z,
      );
      this.heroCapsule.scale.setScalar(0.55 + t * 0.95);
      this.heroShakePivot.rotation.y += dt * 7.5;
      this.heroShakePivot.rotation.x += dt * 4.2;

      if (rawT >= 1) {
        this.activeHeroTween.active = false;
      }
    }

    // Smooth Camera Tween
    if (this.cameraTween) {
      this.cameraTween.elapsed += dt;
      const t = Math.min(
        1,
        this.cameraTween.elapsed / this.cameraTween.duration,
      );
      const eased = easeOutCubic(t);
      this.camera.position.lerpVectors(
        this.cameraTween.startPos,
        this.cameraTween.endPos,
        eased,
      );
      this.controls.target.lerpVectors(
        this.cameraTween.startTarget,
        this.cameraTween.endTarget,
        eased,
      );
      if (t >= 1) {
        this.cameraTween = null;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.rafId = window.requestAnimationFrame(this.tick);
  };

  private startLoop(): void {
    if (this.disposed || this.rafId !== null) return;
    this.clock.getDelta();
    this.rafId = window.requestAnimationFrame(this.tick);
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private handleVisibilityChange = (): void => {
    if (this.disposed) return;
    if (document.hidden) {
      this.stopLoop();
    } else {
      this.startLoop();
    }
  };

  private handleControlStart = (): void => {
    this.isOrbitDragging = true;
    if (!this.isDrawingSequence) {
      this.cameraTween = null;
    }
  };

  private handleControlEnd = (): void => {
    this.isOrbitDragging = false;
  };

  private updatePointerNdc(event: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    this.pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private checkKnobIntersection(): boolean {
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObject(this.knobHitMesh, false);
    return hits.length > 0;
  }

  private handlePointerMove = (event: PointerEvent): void => {
    if (this.isDrawingSequence || this.isOrbitDragging) {
      return;
    }
    const now = performance.now();
    if (now - this.lastRaycastAt < RAYCAST_THROTTLE_MS) {
      return;
    }
    this.lastRaycastAt = now;

    this.updatePointerNdc(event);
    const hovered = this.checkKnobIntersection();
    if (hovered !== this.isKnobHovered) {
      this.isKnobHovered = hovered;
      this.renderer.domElement.style.cursor = hovered ? "pointer" : "grab";
      this.knobRingMaterial.emissiveIntensity = hovered ? 0.55 : 0.12;
    }
  };

  private handlePointerDown = (event: PointerEvent): void => {
    this.pointerDownPos = { x: event.clientX, y: event.clientY };
    if (!this.isKnobHovered) {
      this.renderer.domElement.style.cursor = "grabbing";
    }
  };

  private handlePointerUp = (event: PointerEvent): void => {
    if (!this.isKnobHovered) {
      this.renderer.domElement.style.cursor = "grab";
    }
    if (!this.pointerDownPos || this.isDrawingSequence) {
      this.pointerDownPos = null;
      return;
    }
    const dist = Math.hypot(
      event.clientX - this.pointerDownPos.x,
      event.clientY - this.pointerDownPos.y,
    );
    this.pointerDownPos = null;

    if (dist < 6) {
      this.updatePointerNdc(event);
      if (this.checkKnobIntersection()) {
        this.onKnobClick();
      }
    }
  };

  private handlePointerLeave = (): void => {
    this.isKnobHovered = false;
    this.pointerDownPos = null;
    this.knobRingMaterial.emissiveIntensity = 0.12;
    this.renderer.domElement.style.cursor = "default";
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(
      1,
      this.container.clientHeight || window.innerHeight,
    );
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    this.stopLoop();
    this.ledController.dispose();
    document.removeEventListener(
      "visibilitychange",
      this.handleVisibilityChange,
    );

    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    } else {
      window.removeEventListener("resize", this.handleResize);
    }

    const dom = this.renderer.domElement;
    dom.removeEventListener("pointermove", this.handlePointerMove);
    dom.removeEventListener("pointerdown", this.handlePointerDown);
    dom.removeEventListener("pointerup", this.handlePointerUp);
    dom.removeEventListener("pointerleave", this.handlePointerLeave);

    this.controls.removeEventListener("start", this.handleControlStart);
    this.controls.removeEventListener("end", this.handleControlEnd);
    this.controls.dispose();

    for (const item of this.disposables) {
      item.dispose();
    }
    this.disposables = [];

    this.envRenderTarget.dispose();
    this.roomEnv.dispose();
    this.pmremGenerator.dispose();
    this.renderer.dispose();

    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
