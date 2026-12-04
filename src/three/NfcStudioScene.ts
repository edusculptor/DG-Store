import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  buildCardStackProp,
  buildCounterStandAssembly,
  buildNfcCardAssembly,
  buildNfcPuckAssembly,
  buildSmartphoneAssembly,
  buildStudioPedestal,
  CardModelParts,
  CardStackParts,
  PhoneModelParts,
  PuckModelParts,
  StandModelParts,
} from './models';
import {
  createBackCardTexture,
  createFrontCardTexture,
  createPhoneScreenTexture,
  createPuckTopTexture,
  createStandeePlaqueTexture,
  createSurfaceRoughnessMap,
  FINISH_SPECS,
  LANGUAGE_PACKS,
} from './textures';
import {
  CameraPresetId,
  CardPersonalization,
  FinishId,
  FormFactorId,
  StudioSceneCallbacks,
} from './types';
import { playNfcTapChime } from './audio';

const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();

const CAMERA_PRESETS: Record<
  CameraPresetId,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  hero: { pos: [0.25, 2.35, 6.4], target: [0, 1.45, 0] },
  angle45: { pos: [4.3, 3.0, 4.7], target: [0, 1.45, 0] },
  edge: { pos: [5.5, 1.65, 0.75], target: [0, 1.45, 0] },
  rear: { pos: [-0.2, 2.2, -6.2], target: [0, 1.45, 0] },
};

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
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

export class NfcStudioScene {
  private container: HTMLElement;
  private callbacks: StudioSceneCallbacks;
  private isSoftwareGl: boolean;

  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private controls: OrbitControls;
  private envMap: THREE.Texture;

  private bodyMaterial: THREE.MeshPhysicalMaterial;
  private frontGraphicMaterial: THREE.MeshStandardMaterial;
  private rearGraphicMaterial: THREE.MeshStandardMaterial;
  private standeeFrontMaterial: THREE.MeshStandardMaterial;
  private puckGraphicMaterial: THREE.MeshStandardMaterial;
  private phoneScreenMaterial: THREE.MeshBasicMaterial;

  private cardParts: CardModelParts;
  private standParts: StandModelParts;
  private cardStackParts: CardStackParts;
  private puckOneParts: PuckModelParts;
  private puckTwoParts: PuckModelParts;
  private phoneParts: PhoneModelParts;
  private pedestalGroup: THREE.Group;
  private showcaseGroup: THREE.Group;
  private rippleRings: THREE.Mesh[] = [];

  private currentFinish: FinishId = 'ceramic';
  private currentFormFactor: FormFactorId = 'card';
  private currentPersonalization: CardPersonalization = {
    businessName: 'Aura Roastery & Cafe',
    category: 'Specialty Coffee & Bakery',
    customCategory: '',
    reviewUrl: 'g.page/r/aura-roastery/review',
    language: 'en',
    headerColor: '#1A73E8',
    bodyColor: '#FFFFFF',
  };

  private currentExploded = 0;
  private targetExploded = 0;

  private tapPhase: 'idle' | 'approaching' | 'holding' | 'returning' = 'idle';
  private tapTimer = 0;
  private tapSoundTriggered = false;
  private soundEnabled = true;

  private cameraTransitionActive = false;
  private activePreset: CameraPresetId = 'hero';

  private frameId = 0;
  private renderBusy = false;
  private renderDirty = false;
  private disposed = false;
  private lastTime = performance.now();

  private frontTexture: THREE.CanvasTexture | null = null;
  private backTexture: THREE.CanvasTexture | null = null;
  private standeeTexture: THREE.CanvasTexture | null = null;
  private puckTexture: THREE.CanvasTexture | null = null;
  private roughnessTexture: THREE.CanvasTexture | null = null;
  private phoneTexture: THREE.CanvasTexture | null = null;

  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, callbacks: StudioSceneCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    // 1. Clean bright studio horizon
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf4f3ef);
    this.scene.fog = new THREE.Fog(0xf4f3ef, 15, 30);

    // 2. Camera
    this.camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    this.camera.position.set(...CAMERA_PRESETS.hero.pos);

    // 3. Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

    // 4. Studio PMREM RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envMap;
    pmrem.dispose();

    // 5. Shadow-free Frontal Studio Lighting + Soft Floor Key Shadow
    this.setupLighting();

    // 6. OrbitControls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...CAMERA_PRESETS.hero.target);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 3.2;
    this.controls.maxDistance = 12.5;
    this.controls.minPolarAngle = 0.22;
    this.controls.maxPolarAngle = Math.PI * 0.48;

    this.controls.addEventListener('start', () => {
      this.cameraTransitionActive = false;
    });
    this.controls.addEventListener('change', () => {
      this.requestRender();
    });

    // 7. Materials
    this.bodyMaterial = new THREE.MeshPhysicalMaterial({
      color: FINISH_SPECS.ceramic.baseColor,
      metalness: FINISH_SPECS.ceramic.metalness,
      roughness: FINISH_SPECS.ceramic.roughness,
      anisotropy: FINISH_SPECS.ceramic.anisotropy,
      clearcoat: FINISH_SPECS.ceramic.clearcoat,
    });

    this.frontGraphicMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.04,
      roughness: 0.42,
      envMapIntensity: 0.55,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    this.rearGraphicMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.04,
      roughness: 0.42,
      envMapIntensity: 0.55,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    this.standeeFrontMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.04,
      roughness: 0.4,
      envMapIntensity: 0.55,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    this.puckGraphicMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.04,
      roughness: 0.36,
      envMapIntensity: 0.55,
    });

    this.phoneScreenMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
    });

    // 8. Build Composite Procedural Models
    this.pedestalGroup = buildStudioPedestal();
    this.scene.add(this.pedestalGroup);

    this.showcaseGroup = new THREE.Group();
    this.scene.add(this.showcaseGroup);

    this.cardParts = buildNfcCardAssembly(
      this.bodyMaterial,
      this.frontGraphicMaterial,
      this.rearGraphicMaterial
    );
    this.standParts = buildCounterStandAssembly(
      this.bodyMaterial,
      this.standeeFrontMaterial,
      this.rearGraphicMaterial
    );
    this.cardStackParts = buildCardStackProp(this.bodyMaterial, this.frontGraphicMaterial);
    this.puckOneParts = buildNfcPuckAssembly(this.puckGraphicMaterial);
    this.puckTwoParts = buildNfcPuckAssembly(this.puckGraphicMaterial);
    this.phoneParts = buildSmartphoneAssembly(this.phoneScreenMaterial);

    this.showcaseGroup.add(this.cardParts.root);
    this.showcaseGroup.add(this.standParts.root);
    this.showcaseGroup.add(this.cardStackParts.root);
    this.showcaseGroup.add(this.puckOneParts.root);
    this.showcaseGroup.add(this.puckTwoParts.root);

    this.phoneParts.root.visible = false;
    this.scene.add(this.phoneParts.root);

    // 9. NFC Wave Ripple Rings
    const ringGeo = new THREE.RingGeometry(0.45, 0.5, 48);
    for (let i = 0; i < 3; i++) {
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x2563eb,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.visible = false;
      this.scene.add(ring);
      this.rippleRings.push(ring);
    }

    // 10. Initial Textures & Layout
    this.refreshCardTextures();
    this.refreshPhoneTexture(false);
    this.applyFormFactorLayout();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.requestRender();
  }

  private setupLighting(): void {
    // Soft overhead-rear key light casting clean grounded floor shadow (never across card face)
    const keyLight = new THREE.DirectionalLight(0xfffaf2, 1.35);
    keyLight.position.set(2.5, 7.5, 3.8);
    if (!this.isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 20;
      const d = 5.5;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(keyLight);

    // Dedicated shadow-free frontal fill light so card face & colors stay crisp and bright
    const frontFill = new THREE.DirectionalLight(0xffffff, 1.15);
    frontFill.position.set(-1.5, 2.4, 6.5);
    frontFill.castShadow = false;
    this.scene.add(frontFill);

    // Cool/Neutral Hemisphere Fill
    const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0xd6d3cd, 0.95);
    hemiLight.position.set(0, 12, 0);
    this.scene.add(hemiLight);

    // Rim Backlight for edge separation
    const rimLight = new THREE.DirectionalLight(0xe0f2fe, 0.9);
    rimLight.position.set(-3.5, 4.0, -5.5);
    this.scene.add(rimLight);

    if (!this.isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softboxFront = new THREE.RectAreaLight(0xffffff, 1.8, 5.5, 3.2);
      softboxFront.position.set(0, 3.2, 5.0);
      softboxFront.lookAt(0, 1.4, 0);
      this.scene.add(softboxFront);
    }
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onWebGLContextLost?.();
  };

  private handleContextRestored = (): void => {
    this.callbacks.onWebGLContextRestored?.();
    this.requestRender();
  };

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 320);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.requestRender();
  }

  private applyFormFactorLayout(): void {
    const ff = this.currentFormFactor;

    if (ff === 'card') {
      this.cardParts.root.visible = true;
      this.cardParts.root.position.set(0, 1.44, 0);
      this.cardParts.root.rotation.set(-0.08, 0, 0);

      this.standParts.root.visible = false;
      this.cardStackParts.root.visible = false;
      this.puckOneParts.root.visible = false;
      this.puckTwoParts.root.visible = false;
    } else if (ff === 'stand') {
      this.cardParts.root.visible = false;
      this.standParts.root.visible = true;
      this.standParts.root.position.set(0, 0, 0);
      this.standParts.root.rotation.set(0, 0, 0);

      this.cardStackParts.root.visible = false;
      this.puckOneParts.root.visible = false;
      this.puckTwoParts.root.visible = false;
    } else {
      // Curated Bundle Layout:
      // Left-rear: Upright Countertop Standee
      // Front-right: Stacked NFC Cards + Leaning Hero Card
      // Front-left & Right: Two Branded Table Tap Discs
      this.cardParts.root.visible = false;

      this.standParts.root.visible = true;
      this.standParts.root.position.set(-1.18, 0, -0.35);
      this.standParts.root.rotation.set(0, 0.22, 0);

      this.cardStackParts.root.visible = true;
      this.cardStackParts.root.position.set(1.25, 0, 0.15);
      this.cardStackParts.root.rotation.set(0, -0.25, 0);

      this.puckOneParts.root.visible = true;
      this.puckOneParts.root.position.set(0.18, 0, 1.55);
      this.puckOneParts.root.scale.setScalar(0.95);

      this.puckTwoParts.root.visible = true;
      this.puckTwoParts.root.position.set(1.65, 0, 1.55);
      this.puckTwoParts.root.scale.setScalar(0.95);
    }

    this.requestRender();
  }

  public setFinish(finishId: FinishId): void {
    this.currentFinish = finishId;
    const spec = FINISH_SPECS[finishId];

    this.bodyMaterial.color.setHex(spec.baseColor);
    this.bodyMaterial.metalness = spec.metalness;
    this.bodyMaterial.roughness = spec.roughness;
    this.bodyMaterial.anisotropy = spec.anisotropy;
    this.bodyMaterial.clearcoat = spec.clearcoat;

    this.roughnessTexture?.dispose();
    this.roughnessTexture = createSurfaceRoughnessMap(spec);
    this.bodyMaterial.roughnessMap = this.roughnessTexture;
    this.bodyMaterial.needsUpdate = true;

    this.refreshCardTextures();
    this.requestRender();
  }

  public setFormFactor(formFactor: FormFactorId): void {
    this.currentFormFactor = formFactor;
    this.applyFormFactorLayout();
  }

  public setPersonalization(personalization: CardPersonalization): void {
    this.currentPersonalization = { ...personalization };
    this.refreshCardTextures();
    this.refreshPhoneTexture(this.tapPhase === 'holding');
    this.requestRender();
  }

  public setExploded(value: number): void {
    this.targetExploded = THREE.MathUtils.clamp(value, 0, 1);
    this.requestRender();
  }

  public setCameraPreset(preset: CameraPresetId): void {
    this.activePreset = preset;
    this.cameraTransitionActive = true;
    this.requestRender();
  }

  public setSoundEnabled(enabled: boolean): void {
    this.soundEnabled = enabled;
  }

  public triggerNfcTapDemo(): void {
    this.tapPhase = 'approaching';
    this.tapTimer = 0;
    this.tapSoundTriggered = false;
    this.phoneParts.root.visible = true;
    this.refreshPhoneTexture(false);
    this.requestRender();
  }

  private refreshCardTextures(): void {
    const spec = FINISH_SPECS[this.currentFinish];
    const lang = LANGUAGE_PACKS[this.currentPersonalization.language] || LANGUAGE_PACKS.en;
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    const nextFront = createFrontCardTexture(spec, this.currentPersonalization, lang, maxAniso);
    const nextBack = createBackCardTexture(spec, this.currentPersonalization, lang, maxAniso);
    const nextStandee = createStandeePlaqueTexture(
      this.currentPersonalization,
      lang,
      maxAniso
    );
    const nextPuck = createPuckTopTexture(this.currentPersonalization, maxAniso);

    this.frontGraphicMaterial.map = nextFront;
    this.frontGraphicMaterial.needsUpdate = true;
    this.frontTexture?.dispose();
    this.frontTexture = nextFront;

    this.rearGraphicMaterial.map = nextBack;
    this.rearGraphicMaterial.needsUpdate = true;
    this.backTexture?.dispose();
    this.backTexture = nextBack;

    this.standeeFrontMaterial.map = nextStandee;
    this.standeeFrontMaterial.needsUpdate = true;
    this.standeeTexture?.dispose();
    this.standeeTexture = nextStandee;

    this.puckGraphicMaterial.map = nextPuck;
    this.puckGraphicMaterial.needsUpdate = true;
    this.puckTexture?.dispose();
    this.puckTexture = nextPuck;
  }

  private refreshPhoneTexture(tapConfirmed: boolean): void {
    const lang = LANGUAGE_PACKS[this.currentPersonalization.language] || LANGUAGE_PACKS.en;
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    const nextPhone = createPhoneScreenTexture(
      this.currentPersonalization,
      lang,
      tapConfirmed,
      maxAniso
    );
    this.phoneScreenMaterial.map = nextPhone;
    this.phoneScreenMaterial.needsUpdate = true;
    this.phoneTexture?.dispose();
    this.phoneTexture = nextPhone;
  }

  private updateExplodedLayers(dt: number): boolean {
    if (Math.abs(this.currentExploded - this.targetExploded) < 0.0008) {
      this.currentExploded = this.targetExploded;
    } else {
      this.currentExploded = THREE.MathUtils.damp(
        this.currentExploded,
        this.targetExploded,
        10,
        dt
      );
    }

    const e = this.currentExploded;

    // Card exploded separation
    this.cardParts.frontGraphic.position.z = 0.036 + e * 0.92;
    this.cardParts.frontPlate.position.z = 0.022 + e * 0.9;
    this.cardParts.chassisFrame.position.z = e * 0.3;
    this.cardParts.copperCoil.position.z = -e * 0.08;
    this.cardParts.siliconChipGroup.position.z = -e * 0.25;
    this.cardParts.rearPlate.position.z = -0.022 - e * 0.85;
    this.cardParts.rearGraphic.position.z = -0.036 - e * 0.87;

    // Standee exploded separation
    this.standParts.plaqueFrontGraphic.position.z = 0.046 + e * 0.85;
    this.standParts.plaqueCoil.position.z = e * 0.35;
    this.standParts.plaqueRearGraphic.position.z = -0.046 - e * 0.72;

    return Math.abs(this.currentExploded - this.targetExploded) >= 0.0008;
  }

  private updateCameraTransition(dt: number): boolean {
    if (!this.cameraTransitionActive) return false;
    const preset = CAMERA_PRESETS[this.activePreset];
    _camGoalPos.set(...preset.pos);
    _camGoalTarget.set(...preset.target);

    const alpha = 1 - Math.exp(-7 * dt);
    this.camera.position.lerp(_camGoalPos, alpha);
    this.controls.target.lerp(_camGoalTarget, alpha);

    if (
      this.camera.position.distanceToSquared(_camGoalPos) < 0.0005 &&
      this.controls.target.distanceToSquared(_camGoalTarget) < 0.0005
    ) {
      this.camera.position.copy(_camGoalPos);
      this.controls.target.copy(_camGoalTarget);
      this.cameraTransitionActive = false;
      return false;
    }
    return true;
  }

  private updateTapSimulation(dt: number): boolean {
    if (this.tapPhase === 'idle') return false;

    this.tapTimer += dt;
    const targetAnchor =
      this.currentFormFactor === 'card'
        ? this.cardParts.root.position
        : new THREE.Vector3(
            this.standParts.root.position.x,
            1.95,
            this.standParts.root.position.z
          );

    const tapX = targetAnchor.x + 0.25;
    const tapY = targetAnchor.y + 0.5;
    const tapZ = targetAnchor.z + 0.65;

    if (this.tapPhase === 'approaching') {
      const p = Math.min(this.tapTimer / 0.65, 1);
      const ease = 1 - Math.pow(1 - p, 3);
      this.phoneParts.root.position.set(
        THREE.MathUtils.lerp(tapX + 2.4, tapX, ease),
        THREE.MathUtils.lerp(tapY + 1.4, tapY, ease),
        THREE.MathUtils.lerp(tapZ + 2.2, tapZ, ease)
      );
      this.phoneParts.root.rotation.set(
        THREE.MathUtils.lerp(-0.4, -0.18, ease),
        THREE.MathUtils.lerp(0.55, -0.1, ease),
        THREE.MathUtils.lerp(0.2, 0.02, ease)
      );

      if (p >= 1) {
        this.tapPhase = 'holding';
        this.tapTimer = 0;
        if (!this.tapSoundTriggered) {
          this.tapSoundTriggered = true;
          playNfcTapChime(this.soundEnabled);
          this.refreshPhoneTexture(true);
          this.callbacks.onTapComplete?.();
        }
      }
      return true;
    }

    if (this.tapPhase === 'holding') {
      const duration = 2.0;
      const p = Math.min(this.tapTimer / duration, 1);

      this.phoneParts.root.position.y = tapY + Math.sin(this.tapTimer * 4) * 0.02;

      this.rippleRings.forEach((ring, idx) => {
        const waveAge = ((this.tapTimer * 1.15 - idx * 0.28) % 1.0 + 1.0) % 1.0;
        ring.visible = true;
        ring.position.set(targetAnchor.x, targetAnchor.y + 0.05, targetAnchor.z + 0.18);
        ring.rotation.set(-0.15, 0, 0);
        const s = 0.6 + waveAge * 2.5;
        ring.scale.set(s, s, 1);
        const mat = ring.material as THREE.MeshBasicMaterial;
        mat.opacity = (1 - waveAge) * 0.72;
      });

      if (p >= 1) {
        this.tapPhase = 'returning';
        this.tapTimer = 0;
        this.rippleRings.forEach((r) => {
          r.visible = false;
        });
      }
      return true;
    }

    if (this.tapPhase === 'returning') {
      const p = Math.min(this.tapTimer / 0.55, 1);
      const ease = p * p;
      this.phoneParts.root.position.set(
        THREE.MathUtils.lerp(tapX, tapX + 2.8, ease),
        THREE.MathUtils.lerp(tapY, tapY + 1.6, ease),
        THREE.MathUtils.lerp(tapZ, tapZ + 2.4, ease)
      );
      if (p >= 1) {
        this.tapPhase = 'idle';
        this.phoneParts.root.visible = false;
        return false;
      }
      return true;
    }

    return false;
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  public requestRender(): void {
    if (this.disposed) return;
    if (this.renderBusy) {
      this.renderDirty = true;
      return;
    }
    this.renderBusy = true;
    this.frameId = requestAnimationFrame(() => {
      if (this.disposed) return;
      this.renderDirty = false;

      const now = performance.now();
      const dt = Math.min((now - this.lastTime) / 1000, 0.05);
      this.lastTime = now;

      const controlsChanged = this.controls.update();
      const explodedActive = this.updateExplodedLayers(dt);
      const camActive = this.updateCameraTransition(dt);
      const tapActive = this.updateTapSimulation(dt);

      this.renderer.render(this.scene, this.camera);

      const keepAnimating = controlsChanged || explodedActive || camActive || tapActive;

      const done = () => {
        this.renderBusy = false;
        if (this.renderDirty || keepAnimating) {
          this.requestRender();
        }
      };

      if (this.isSoftwareGl) {
        this.afterDraw(done);
      } else {
        done();
      }
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();

    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener(
      'webglcontextrestored',
      this.handleContextRestored
    );

    this.controls.dispose();
    this.frontTexture?.dispose();
    this.backTexture?.dispose();
    this.standeeTexture?.dispose();
    this.puckTexture?.dispose();
    this.roughnessTexture?.dispose();
    this.phoneTexture?.dispose();
    this.envMap.dispose();

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material.dispose();
        }
      }
    });

    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
