import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import type { CutMode, FishPiece, SpeciesTemplate } from '../../shared/types';
import {
  FishCuttingEngine,
  PLINTH_TOP_Y,
  computeDynamicPieceOffsetX,
  computeDynamicPieceOffsetZ,
  type FishModelBundle,
} from '../../fish/FishCuttingEngine';
import {
  getCompleteFishCameraPose,
  type CompleteFishCameraView,
} from '../../fish/cameraPresets';
import { loadFishGlbModel, type LoadedGlbModel } from '../../fish/FishModelLoader';
import { createSlateTextures } from '../../fish/textures';

export interface GlbStatusInfo {
  state: 'idle' | 'loading' | 'sliced_glb' | 'unsliced_glb' | 'error';
  meshCount?: number;
  message?: string;
}

export interface Fish3DViewerProps {
  species: SpeciesTemplate;
  pieces: ReadonlyArray<FishPiece>;
  cutMode: CutMode;
  selectedPieceIds: ReadonlyArray<string>;
  inspectedPieceId: string | null;
  currentUserId: string | null;
  explosionAmount: number;
  sliceSweepTrigger: number;
  cameraView: CompleteFishCameraView;
  cameraTrigger: number;
  customGlbUrl?: string | null;
  onInspectPiece: (pieceId: string) => void;
  onHoverPiece?: (pieceId: string | null) => void;
  onGlbStatus?: (status: GlbStatusInfo) => void;
}

interface CameraGoal {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();
const _colorNormal = new THREE.Color(0xffffff);
const _colorDimmed = new THREE.Color(0x6c8094);
const _colorUnavailable = new THREE.Color(0x546474);
const _colorOwnReserved = new THREE.Color(0xcff7f2);

export function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function buildStudioStage(
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): { group: THREE.Group; bladePlane: THREE.Mesh; dispose: () => void } {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const slateTex = createSlateTextures(maxAnisotropy);

  const slabShape = new THREE.Shape();
  const hw = 7.6;
  const hd = 2.1;
  const r = 0.24;
  slabShape.moveTo(-hw + r, -hd);
  slabShape.lineTo(hw - r, -hd);
  slabShape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  slabShape.lineTo(hw, hd - r);
  slabShape.quadraticCurveTo(hw, hd, hw - r, hd);
  slabShape.lineTo(-hw + r, hd);
  slabShape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  slabShape.lineTo(-hw, -hd + r);
  slabShape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const slabThickness = 0.16;
  const slabGeom = new THREE.ExtrudeGeometry(slabShape, {
    depth: slabThickness,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.035,
    bevelSegments: 3,
    curveSegments: 10,
  });
  slabGeom.rotateX(Math.PI / 2);
  const pos = slabGeom.attributes.position;
  const uv = slabGeom.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + hw) / (hw * 2), (pos.getZ(i) + hd) / (hd * 2));
  }
  uv.needsUpdate = true;
  slabGeom.computeVertexNormals();
  geometries.push(slabGeom);

  const slabMat = new THREE.MeshStandardMaterial({
    color: 0x526070,
    map: slateTex.map,
    normalMap: slateTex.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: slateTex.roughnessMap,
    roughness: 0.86,
    metalness: 0.04,
    envMapIntensity: 0.2,
  });
  materials.push(slabMat);

  const slabMesh = new THREE.Mesh(slabGeom, slabMat);
  slabMesh.position.set(0, PLINTH_TOP_Y - 0.032, 0);
  slabMesh.receiveShadow = !isSoftwareGl;
  group.add(slabMesh);

  // Subtle teal rim accent trim under slate plinth
  const trimGeom = new THREE.BoxGeometry(14.8, 0.028, 3.9);
  geometries.push(trimGeom);
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x0f3b4a,
    emissive: 0x0d9488,
    emissiveIntensity: 0.35,
    roughness: 0.35,
    metalness: 0.5,
  });
  materials.push(trimMat);
  const trimMesh = new THREE.Mesh(trimGeom, trimMat);
  trimMesh.position.set(0, PLINTH_TOP_Y - slabThickness - 0.04, 0);
  group.add(trimMesh);

  const floorGeom = new THREE.PlaneGeometry(80, 80);
  floorGeom.rotateX(-Math.PI / 2);
  geometries.push(floorGeom);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x04111f,
    roughness: 0.88,
    metalness: 0.08,
  });
  materials.push(floorMat);
  const floorMesh = new THREE.Mesh(floorGeom, floorMat);
  floorMesh.position.set(0, PLINTH_TOP_Y - slabThickness - 0.16, 0);
  floorMesh.receiveShadow = !isSoftwareGl;
  group.add(floorMesh);

  // Translucent aqua laser cutting plane for Start Cutting head-to-tail animation
  const bladeGeom = new THREE.PlaneGeometry(3.2, 3.8);
  bladeGeom.rotateY(Math.PI / 2);
  geometries.push(bladeGeom);
  const bladeMat = new THREE.MeshBasicMaterial({
    color: 0x2dd4bf,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  materials.push(bladeMat);
  const bladePlane = new THREE.Mesh(bladeGeom, bladeMat);
  bladePlane.position.set(-4.5, 0.2, 0);
  bladePlane.visible = false;
  group.add(bladePlane);

  return {
    group,
    bladePlane,
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      slateTex.dispose();
    },
  };
}

export function Fish3DViewer({
  species,
  pieces,
  cutMode,
  selectedPieceIds,
  inspectedPieceId,
  currentUserId,
  explosionAmount,
  sliceSweepTrigger,
  cameraView,
  cameraTrigger,
  customGlbUrl = null,
  onInspectPiece,
  onHoverPiece,
  onGlbStatus,
}: Fish3DViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const fishBundleRef = useRef<FishModelBundle | null>(null);
  const customGlbRef = useRef<LoadedGlbModel | null>(null);
  const bladePlaneRef = useRef<THREE.Mesh | null>(null);
  const maxAnisoRef = useRef<number>(4);

  const liftArrRef = useRef<Float32Array>(new Float32Array(0));
  const forwardArrRef = useRef<Float32Array>(new Float32Array(0));
  const rotYArrRef = useRef<Float32Array>(new Float32Array(0));

  const pieceMapRef = useRef<Map<string, FishPiece>>(new Map());
  pieceMapRef.current = new Map(pieces.map((p) => [p.id, p]));

  const stateRef = useRef({
    species,
    explosionTarget: explosionAmount,
    explosionCurrent: explosionAmount,
    sliceSweepProgress: -1,
    selectedSet: new Set<string>(selectedPieceIds),
    inspectedPieceId,
    hoveredId: null as string | null,
    currentUserId,
    cutMode,
    cameraGoal: null as CameraGoal | null,
    onInspectPiece,
    onHoverPiece,
    onGlbStatus,
  });

  const requestRenderRef = useRef<(() => void) | null>(null);
  const topologyKey = `${species}|${cutMode}|${pieces.map((p) => p.id).join(',')}`;

  useEffect(() => {
    stateRef.current.species = species;
  }, [species]);

  useEffect(() => {
    stateRef.current.explosionTarget = explosionAmount;
    requestRenderRef.current?.();
  }, [explosionAmount]);

  useEffect(() => {
    if (sliceSweepTrigger === 0) return;
    const targetExp = Math.max(0.7, explosionAmount);
    stateRef.current.sliceSweepProgress = 0;
    stateRef.current.explosionCurrent = 0;
    stateRef.current.explosionTarget = targetExp;

    // Smoothly pull camera back so every separated steak + forked tail stays framed
    const w = mountRef.current?.clientWidth || 800;
    const h = mountRef.current?.clientHeight || 480;
    const pose = getCompleteFishCameraPose({
      view: 'reset',
      species: stateRef.current.species,
      explosionAmount: targetExp,
      aspect: w / Math.max(1, h),
    });
    stateRef.current.cameraGoal = {
      position: new THREE.Vector3(...pose.position),
      target: new THREE.Vector3(...pose.target),
    };
    requestRenderRef.current?.();
  }, [sliceSweepTrigger]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    stateRef.current.selectedSet = new Set(selectedPieceIds);
    requestRenderRef.current?.();
  }, [selectedPieceIds]);

  useEffect(() => {
    stateRef.current.inspectedPieceId = inspectedPieceId;
    requestRenderRef.current?.();
  }, [inspectedPieceId]);

  useEffect(() => {
    stateRef.current.currentUserId = currentUserId;
    stateRef.current.cutMode = cutMode;
    stateRef.current.onInspectPiece = onInspectPiece;
    stateRef.current.onHoverPiece = onHoverPiece;
    stateRef.current.onGlbStatus = onGlbStatus;
    requestRenderRef.current?.();
  }, [currentUserId, cutMode, onInspectPiece, onHoverPiece, onGlbStatus, pieces]);

  useEffect(() => {
    if (cameraTrigger === 0) return;
    const w = mountRef.current?.clientWidth || 800;
    const h = mountRef.current?.clientHeight || 480;
    const bundle = fishBundleRef.current;
    let focusX = 0;
    if (bundle && bundle.steaks.length > 0) {
      const targetSteak =
        bundle.steaks.find((s) => s.id === stateRef.current.inspectedPieceId) ??
        bundle.steaks.find((s) => stateRef.current.selectedSet.has(s.id)) ??
        bundle.steaks[Math.min(3, bundle.steaks.length - 1)];
      const offX = computeDynamicPieceOffsetX(
        targetSteak.index,
        bundle.steaks.length,
        Math.max(0.65, stateRef.current.explosionTarget),
        bundle.cutMode,
      );
      focusX = targetSteak.baseCenterX + offX;
    }

    const pose = getCompleteFishCameraPose({
      view: cameraView,
      species: stateRef.current.species,
      explosionAmount: stateRef.current.explosionTarget,
      focusCenterX: focusX,
      aspect: w / Math.max(1, h),
    });
    stateRef.current.cameraGoal = {
      position: new THREE.Vector3(...pose.position),
      target: new THREE.Vector3(...pose.target),
    };
    requestRenderRef.current?.();
  }, [cameraView, cameraTrigger]);

  // Optional custom GLB/GLTF model loading via FishModelLoader
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    const cleanupGlb = () => {
      if (customGlbRef.current) {
        scene.remove(customGlbRef.current.root);
        customGlbRef.current.dispose();
        customGlbRef.current = null;
      }
      if (fishBundleRef.current) {
        fishBundleRef.current.root.visible = true;
      }
    };

    if (!customGlbUrl) {
      cleanupGlb();
      stateRef.current.onGlbStatus?.({ state: 'idle' });
      requestRenderRef.current?.();
      return;
    }

    let cancelled = false;
    stateRef.current.onGlbStatus?.({
      state: 'loading',
      message: 'Loading GLB/GLTF model and inspecting individual steak sub-meshes...',
    });

    loadFishGlbModel(customGlbUrl)
      .then((loaded) => {
        if (cancelled) {
          loaded.dispose();
          return;
        }
        cleanupGlb();
        if (fishBundleRef.current) fishBundleRef.current.root.visible = false;
        scene.add(loaded.root);
        customGlbRef.current = loaded;
        stateRef.current.onGlbStatus?.({
          state: loaded.isMultiMeshSliced ? 'sliced_glb' : 'unsliced_glb',
          meshCount: loaded.meshCount,
          message: loaded.message,
        });
        requestRenderRef.current?.();
      })
      .catch(() => {
        if (cancelled) return;
        cleanupGlb();
        stateRef.current.onGlbStatus?.({
          state: 'error',
          message: 'Could not load GLB/GLTF model. Using species-specific FISHPICK multi-mesh 3D steak model.',
        });
        requestRenderRef.current?.();
      });

    return () => {
      cancelled = true;
    };
  }, [customGlbUrl]);

  // Rebuild species-specific fish mesh whenever species / cutMode / pieces change
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || pieces.length === 0) return;

    if (fishBundleRef.current) {
      scene.remove(fishBundleRef.current.root);
      fishBundleRef.current.dispose();
    }

    const nextBundle = FishCuttingEngine.buildCompleteFish({
      species,
      pieces,
      cutMode,
      maxAnisotropy: maxAnisoRef.current,
    });
    nextBundle.root.visible = !customGlbRef.current;
    scene.add(nextBundle.root);
    fishBundleRef.current = nextBundle;
    liftArrRef.current = new Float32Array(nextBundle.steaks.length);
    forwardArrRef.current = new Float32Array(nextBundle.steaks.length);
    rotYArrRef.current = new Float32Array(nextBundle.steaks.length);
    stateRef.current.hoveredId = null;

    // Reframe camera automatically for the new species silhouette (e.g. Pomfret vs Kingfish)
    const w = mountRef.current?.clientWidth || 800;
    const h = mountRef.current?.clientHeight || 480;
    const pose = getCompleteFishCameraPose({
      view: 'reset',
      species,
      explosionAmount: stateRef.current.explosionTarget,
      aspect: w / Math.max(1, h),
    });
    stateRef.current.cameraGoal = {
      position: new THREE.Vector3(...pose.position),
      target: new THREE.Vector3(...pose.target),
    };
    requestRenderRef.current?.();
  }, [topologyKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Mount WebGLRenderer once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglError('WebGL rendering is unavailable in this browser. Use the 2D Section Picker below.');
      return;
    }

    const width = Math.max(260, container.clientWidth || 800);
    const height = Math.max(260, container.clientHeight || 460);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(width, height);

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x041221);
    scene.fog = new THREE.FogExp2(0x041221, 0.02);
    sceneRef.current = scene;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    const initialPose = getCompleteFishCameraPose({
      view: 'reset',
      species: stateRef.current.species,
      explosionAmount: stateRef.current.explosionTarget,
      aspect: width / height,
    });
    camera.position.set(...initialPose.position);

    const controls = new OrbitControls(camera, canvas);
    controls.target.set(...initialPose.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = true;
    controls.minDistance = 2.0;
    controls.maxDistance = 28;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.minPolarAngle = 0.1;
    controls.update();

    const hemiLight = new THREE.HemisphereLight(0xbce0fa, 0x051424, 0.78);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ec, 2.35);
    keyLight.position.set(3.8, 8.6, 6.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 1.0;
    keyLight.shadow.camera.far = 26;
    keyLight.shadow.camera.left = -9.5;
    keyLight.shadow.camera.right = 9.5;
    keyLight.shadow.camera.top = 5.0;
    keyLight.shadow.camera.bottom = -5.0;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x9ee6f5, 1.55);
    rimLight.position.set(-5.8, 5.4, -6.2);
    scene.add(rimLight);

    const cutFaceFill = new THREE.DirectionalLight(0xfff1e6, 0.98);
    cutFaceFill.position.set(7.4, 2.0, 3.6);
    scene.add(cutFaceFill);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight(0xeef6ff, 1.45, 11, 2.8);
      softbox.position.set(0, 5.8, 2.2);
      softbox.lookAt(0, 0, 0);
      scene.add(softbox);
    }

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    maxAnisoRef.current = maxAniso;

    const stage = buildStudioStage(maxAniso, isSoftwareGl);
    scene.add(stage.group);
    bladePlaneRef.current = stage.bladePlane;

    if (pieces.length > 0) {
      const initialBundle = FishCuttingEngine.buildCompleteFish({
        species,
        pieces,
        cutMode,
        maxAnisotropy: maxAniso,
      });
      scene.add(initialBundle.root);
      fishBundleRef.current = initialBundle;
      liftArrRef.current = new Float32Array(initialBundle.steaks.length);
      forwardArrRef.current = new Float32Array(initialBundle.steaks.length);
      rotYArrRef.current = new Float32Array(initialBundle.steaks.length);
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let disposed = false;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTickMs = performance.now();

    function afterDraw(cb: () => void): void {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function isPieceLockedByOther(piece: FishPiece | undefined): boolean {
      if (!piece) return false;
      if (piece.availabilityStatus === 'sold') return true;
      if (piece.availabilityStatus === 'reserved') {
        return !stateRef.current.currentUserId || piece.reservedByUserId !== stateRef.current.currentUserId;
      }
      return false;
    }

    function updateScene(dt: number): boolean {
      const st = stateRef.current;
      const bundle = fishBundleRef.current;
      const blade = bladePlaneRef.current;
      let needsAnotherFrame = false;
      const lambda = isSoftwareGl ? 14 : 7.5;

      // Head-to-tail Start Cutting sweep animation
      if (st.sliceSweepProgress >= 0 && st.sliceSweepProgress < 1) {
        const sweepSpeed = isSoftwareGl ? 1.65 : 0.85;
        st.sliceSweepProgress = Math.min(1, st.sliceSweepProgress + dt * sweepSpeed);
        if (blade) {
          blade.visible = st.sliceSweepProgress < 0.96;
          blade.position.x = THREE.MathUtils.lerp(-4.6, 4.6, st.sliceSweepProgress);
        }
        if (st.sliceSweepProgress >= 1) {
          st.sliceSweepProgress = -1;
          if (blade) blade.visible = false;
        } else {
          needsAnotherFrame = true;
        }
      } else if (blade) {
        blade.visible = false;
      }

      const prevExp = st.explosionCurrent;
      st.explosionCurrent = THREE.MathUtils.damp(st.explosionCurrent, st.explosionTarget, lambda, dt);
      if (Math.abs(st.explosionCurrent - st.explosionTarget) < 0.001) {
        st.explosionCurrent = st.explosionTarget;
      } else if (Math.abs(st.explosionCurrent - prevExp) > 1e-6) {
        needsAnotherFrame = true;
      }

      if (bundle) {
        const lifts = liftArrRef.current;
        const fwds = forwardArrRef.current;
        const rots = rotYArrRef.current;
        const total = bundle.steaks.length;
        const hasInspected = Boolean(st.inspectedPieceId);

        for (const steak of bundle.steaks) {
          const pieceData = pieceMapRef.current.get(steak.id);
          const lockedOther = isPieceLockedByOther(pieceData);
          const ownReserved =
            pieceData?.availabilityStatus === 'reserved' &&
            Boolean(st.currentUserId && pieceData.reservedByUserId === st.currentUserId);
          const isInspected = st.inspectedPieceId === steak.id;
          const isSelected = !lockedOther && st.selectedSet.has(steak.id);
          const isHovered = st.hoveredId === steak.id;

          // Pull inspected or selected steak forward/away from remaining fish into focus
          const targetLift = isInspected ? 0.42 : isSelected ? 0.24 : isHovered ? 0.08 : 0;
          const targetForward = isInspected ? 0.95 : isSelected ? 0.4 : isHovered ? 0.08 : 0;
          const targetRotY = isInspected ? 0.36 : 0;

          lifts[steak.index] = THREE.MathUtils.damp(lifts[steak.index], targetLift, lambda * 1.15, dt);
          fwds[steak.index] = THREE.MathUtils.damp(fwds[steak.index], targetForward, lambda * 1.15, dt);
          rots[steak.index] = THREE.MathUtils.damp(rots[steak.index], targetRotY, lambda * 1.15, dt);

          if (Math.abs(lifts[steak.index] - targetLift) < 0.001) lifts[steak.index] = targetLift;
          else needsAnotherFrame = true;

          if (Math.abs(fwds[steak.index] - targetForward) < 0.001) fwds[steak.index] = targetForward;
          else needsAnotherFrame = true;

          if (Math.abs(rots[steak.index] - targetRotY) < 0.002) rots[steak.index] = targetRotY;
          else needsAnotherFrame = true;

          let effectiveExplosion = st.explosionCurrent;
          if (st.sliceSweepProgress >= 0) {
            const sliceRatio = (steak.index + 0.5) / Math.max(1, total);
            const passed = THREE.MathUtils.clamp((st.sliceSweepProgress - sliceRatio + 0.14) / 0.2, 0, 1);
            effectiveExplosion = st.explosionTarget * passed;
          }

          const offsetX = computeDynamicPieceOffsetX(steak.index, total, effectiveExplosion, bundle.cutMode);
          const baseOffsetZ = computeDynamicPieceOffsetZ(steak.filletSide, effectiveExplosion);
          const liftY = lifts[steak.index];
          const forwardZ = baseOffsetZ + (steak.filletSide === -1 ? -fwds[steak.index] : fwds[steak.index]);

          steak.group.rotation.y = rots[steak.index];
          steak.group.position.set(
            steak.baseCenterX + offsetX,
            liftY + bundle.groundYOffset,
            forwardZ,
          );
          steak.shadowMesh.position.x = steak.baseCenterX + offsetX;
          steak.shadowMesh.position.z = forwardZ;
          const shadowMat = steak.shadowMesh.material as THREE.MeshBasicMaterial;
          shadowMat.opacity = Math.max(0.18, 0.56 - liftY * 0.9);

          // Glowing teal rim/outline for inspected, selected, or hovered steak
          const showOutline = isInspected || isSelected || isHovered;
          steak.outlineMesh.visible = showOutline;
          steak.outlineMaterial.opacity = isInspected ? 0.65 : isSelected ? 0.48 : isHovered ? 0.28 : 0;

          // In seamless Whole Fish View (0% gap), render natural continuous fish skin without grey sold bands;
          // once sliced/separated (>4% gap), clearly mute sold/locked sections so buyers see availability at a glance.
          if (lockedOther && (st.explosionCurrent >= 0.04 || hasInspected)) {
            steak.skinMaterial.color.copy(_colorUnavailable);
            steak.fleshMaterial.color.copy(_colorUnavailable);
            steak.skinMaterial.emissive.setHex(0x000000);
            steak.skinMaterial.emissiveIntensity = 0;
            steak.fleshMaterial.emissive.setHex(0x000000);
            steak.fleshMaterial.emissiveIntensity = 0;
          } else if (isInspected) {
            steak.skinMaterial.color.copy(_colorNormal);
            steak.fleshMaterial.color.copy(_colorNormal);
            steak.skinMaterial.emissive.setHex(0x14b8a6);
            steak.skinMaterial.emissiveIntensity = 0.42;
            steak.fleshMaterial.emissive.setHex(0x0f766e);
            steak.fleshMaterial.emissiveIntensity = 0.24;
          } else if (isSelected) {
            steak.skinMaterial.color.copy(_colorNormal);
            steak.fleshMaterial.color.copy(_colorNormal);
            steak.skinMaterial.emissive.setHex(0x0d9488);
            steak.skinMaterial.emissiveIntensity = 0.36;
            steak.fleshMaterial.emissive.setHex(0x0f766e);
            steak.fleshMaterial.emissiveIntensity = 0.2;
          } else if (ownReserved) {
            steak.skinMaterial.color.copy(_colorOwnReserved);
            steak.fleshMaterial.color.copy(_colorNormal);
            steak.skinMaterial.emissive.setHex(0x0f5156);
            steak.skinMaterial.emissiveIntensity = 0.28;
            steak.fleshMaterial.emissive.setHex(0x0a2e30);
            steak.fleshMaterial.emissiveIntensity = 0.16;
          } else if (isHovered) {
            steak.skinMaterial.color.copy(_colorNormal);
            steak.fleshMaterial.color.copy(_colorNormal);
            steak.skinMaterial.emissive.setHex(0x0e3a56);
            steak.skinMaterial.emissiveIntensity = 0.32;
            steak.fleshMaterial.emissive.setHex(0x1e1410);
            steak.fleshMaterial.emissiveIntensity = 0.2;
          } else if (hasInspected) {
            // Softly dim remaining sections in background while one steak is pulled into focus
            steak.skinMaterial.color.copy(_colorDimmed);
            steak.fleshMaterial.color.copy(_colorDimmed);
            steak.skinMaterial.emissive.setHex(0x000000);
            steak.skinMaterial.emissiveIntensity = 0;
            steak.fleshMaterial.emissive.setHex(0x000000);
            steak.fleshMaterial.emissiveIntensity = 0;
          } else {
            steak.skinMaterial.color.copy(_colorNormal);
            steak.fleshMaterial.color.copy(_colorNormal);
            steak.skinMaterial.emissive.setHex(0x000000);
            steak.skinMaterial.emissiveIntensity = 0;
            steak.fleshMaterial.emissive.setHex(0x000000);
            steak.fleshMaterial.emissiveIntensity = 0;
          }
        }
      }

      if (st.cameraGoal) {
        const camLambda = isSoftwareGl ? 18 : 6.4;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, st.cameraGoal.position.x, camLambda, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, st.cameraGoal.position.y, camLambda, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, st.cameraGoal.position.z, camLambda, dt);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, st.cameraGoal.target.x, camLambda, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, st.cameraGoal.target.y, camLambda, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, st.cameraGoal.target.z, camLambda, dt);

        if (
          camera.position.distanceTo(st.cameraGoal.position) < 0.015 &&
          controls.target.distanceTo(st.cameraGoal.target) < 0.015
        ) {
          camera.position.copy(st.cameraGoal.position);
          controls.target.copy(st.cameraGoal.target);
          st.cameraGoal = null;
        } else {
          needsAnotherFrame = true;
        }
      }

      const controlsChanged = controls.update();
      if (controlsChanged && !isSoftwareGl) {
        needsAnotherFrame = true;
      }

      return needsAnotherFrame;
    }

    function requestRender(): void {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        const now = performance.now();
        const dt = Math.min(0.1, Math.max(0.004, (now - lastTickMs) / 1000));
        lastTickMs = now;

        renderDirty = false;
        const keepGoing = updateScene(dt);
        renderer.render(scene, camera);

        const finish = () => {
          renderBusy = false;
          if (!disposed && (renderDirty || keepGoing)) {
            requestRender();
          }
        };

        if (isSoftwareGl) afterDraw(finish);
        else finish();
      });
    }

    requestRenderRef.current = requestRender;

    const onControlStart = () => {
      stateRef.current.cameraGoal = null;
    };
    const onControlChange = () => requestRender();
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    let pointerDownX = 0;
    let pointerDownY = 0;
    let lastHoverMs = 0;

    const raycastPiece = (e: PointerEvent): string | null => {
      const bundle = fishBundleRef.current;
      if (!bundle || !bundle.root.visible) return null;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointer, camera);
      const hits = _raycaster.intersectObjects(bundle.hitMeshes, false);
      if (hits.length === 0) return null;
      const id = hits[0].object.userData?.steakId;
      return typeof id === 'string' ? id : null;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverMs < 45) return;
      lastHoverMs = now;
      const hitId = raycastPiece(e);
      if (hitId !== stateRef.current.hoveredId) {
        stateRef.current.hoveredId = hitId;
        canvas.style.cursor = hitId ? 'pointer' : 'grab';
        stateRef.current.onHoverPiece?.(hitId);
        requestRender();
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownX;
      const dy = e.clientY - pointerDownY;
      if (dx * dx + dy * dy > 36) return;
      const hitId = raycastPiece(e);
      if (!hitId) return;
      stateRef.current.onInspectPiece(hitId);
    };

    const onPointerLeave = () => {
      if (stateRef.current.hoveredId !== null) {
        stateRef.current.hoveredId = null;
        canvas.style.cursor = 'grab';
        stateRef.current.onHoverPiece?.(null);
        requestRender();
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('WebGL context lost. Switch to 2D Quick Pick or reload.');
    };
    const onContextRestored = () => {
      setWebglError(null);
      requestRender();
    };

    canvas.style.cursor = 'grab';
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    const handleResize = () => {
      const w = Math.max(260, container.clientWidth);
      const h = Math.max(260, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);
    window.addEventListener('resize', handleResize);

    requestRender();

    return () => {
      disposed = true;
      requestRenderRef.current = null;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      if (fishBundleRef.current) {
        fishBundleRef.current.dispose();
        fishBundleRef.current = null;
      }
      if (customGlbRef.current) {
        customGlbRef.current.dispose();
        customGlbRef.current = null;
      }
      stage.dispose();
      envTarget.dispose();
      renderer.dispose();
      sceneRef.current = null;
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      className="relative w-full h-full min-h-[340px] bg-[#041221] overflow-hidden"
      data-testid="fish-3d-viewer"
      data-species={species}
      data-cut-mode={cutMode}
      data-camera-view={cameraView}
      data-explosion={explosionAmount.toFixed(2)}
      data-selected-count={selectedPieceIds.length}
      data-inspected-piece={inspectedPieceId ?? ''}
    >
      <div ref={mountRef} className="w-full h-full" />

      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center p-6 bg-[#061728]">
          <div className="max-w-md border border-sky-200/15 bg-[#0a2136] px-6 py-5 rounded-xl text-center">
            <p className="font-display text-lg font-semibold text-white">3D Viewer Unavailable</p>
            <p className="mt-2 text-sm text-slate-300">{webglError}</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default Fish3DViewer;
