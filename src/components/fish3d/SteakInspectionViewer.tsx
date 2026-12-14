import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { CutMode, FishPiece, SpeciesTemplate } from '../../shared/types';
import {
  FishCuttingEngine,
  computeDynamicPieceOffsetX,
  computeDynamicPieceOffsetZ,
  type FishModelBundle,
  type IsolatedSteakBundle,
} from '../../fish/FishCuttingEngine';
import {
  getSteakInspectionCameraPose,
  type SteakInspectionCameraView,
} from '../../fish/cameraPresets';
import { detectSoftwareWebGL } from './Fish3DViewer';

export interface SteakInspectionViewerProps {
  species: SpeciesTemplate;
  piece: FishPiece;
  allPieces?: ReadonlyArray<FishPiece>;
  cutMode: CutMode;
  cameraView: SteakInspectionCameraView;
  cameraTrigger: number;
  zoomStepTrigger: { delta: number; seq: number };
}

interface CameraGoal {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

const _camDir = new THREE.Vector3();
const _bgTint = new THREE.Color(0x23384d);

export function SteakInspectionViewer({
  species,
  piece,
  allPieces,
  cutMode,
  cameraView,
  cameraTrigger,
  zoomStepTrigger,
}: SteakInspectionViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const steakBundleRef = useRef<IsolatedSteakBundle | null>(null);
  const bgFishBundleRef = useRef<FishModelBundle | null>(null);
  const bgFishPivotRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const maxAnisoRef = useRef<number>(4);
  const requestRenderRef = useRef<(() => void) | null>(null);

  const stateRef = useRef({
    cameraGoal: null as CameraGoal | null,
    autoOrbit: false,
    boundingRadius: 1.05,
  });

  const applyCameraView = (view: SteakInspectionCameraView) => {
    const w = mountRef.current?.clientWidth || 720;
    const h = mountRef.current?.clientHeight || 460;
    const pose = getSteakInspectionCameraPose({
      view,
      boundingRadius: stateRef.current.boundingRadius,
      aspect: w / Math.max(1, h),
    });
    stateRef.current.cameraGoal = {
      position: new THREE.Vector3(...pose.position),
      target: new THREE.Vector3(...pose.target),
    };
    stateRef.current.autoOrbit = Boolean(pose.autoOrbit);
    requestRenderRef.current?.();
  };

  /**
   * Builds or updates the softly-lit remaining fish visible in the deep studio background
   * with the currently inspected steak visibly pulled out of its anatomical slot.
   */
  const syncBackgroundFish = (
    scene: THREE.Scene,
    pivot: THREE.Group,
    currentSpecies: SpeciesTemplate,
    currentCutMode: CutMode,
    currentPieceId: string,
    piecesList?: ReadonlyArray<FishPiece>,
  ) => {
    if (bgFishBundleRef.current) {
      pivot.remove(bgFishBundleRef.current.root);
      bgFishBundleRef.current.dispose();
      bgFishBundleRef.current = null;
    }
    if (!piecesList || piecesList.length < 2) return;

    const bgBundle = FishCuttingEngine.buildCompleteFish({
      species: currentSpecies,
      pieces: piecesList,
      cutMode: currentCutMode,
      maxAnisotropy: Math.min(2, maxAnisoRef.current),
    });

    const total = bgBundle.steaks.length;
    for (const steak of bgBundle.steaks) {
      const isPulledOut = steak.id === currentPieceId;
      steak.group.visible = !isPulledOut;
      steak.shadowMesh.visible = false;
      steak.outlineMesh.visible = false;

      // Subtle separation & muted studio backdrop shading so foreground steak pops unmistakably
      const offX = computeDynamicPieceOffsetX(steak.index, total, 0.28, bgBundle.cutMode);
      const offZ = computeDynamicPieceOffsetZ(steak.filletSide, 0.28);
      steak.group.position.set(steak.baseCenterX + offX, 0, offZ);

      steak.skinMaterial.color.copy(_bgTint);
      steak.skinMaterial.clearcoat = 0.2;
      steak.skinMaterial.iridescence = 0;
      steak.skinMaterial.roughness = 0.65;
      steak.skinMaterial.envMapIntensity = 0.3;

      steak.fleshMaterial.color.copy(_bgTint);
      steak.fleshMaterial.clearcoat = 0.15;
      steak.fleshMaterial.roughness = 0.72;
      steak.fleshMaterial.envMapIntensity = 0.25;
    }

    bgBundle.root.scale.setScalar(0.32);
    pivot.add(bgBundle.root);
    bgFishBundleRef.current = bgBundle;
    if (!scene.children.includes(pivot)) {
      scene.add(pivot);
    }
  };

  // Trigger smooth camera angle transitions (Front, Back, Left, Right, Top, Bottom, 360°, Reset)
  useEffect(() => {
    if (cameraTrigger === 0) return;
    applyCameraView(cameraView);
  }, [cameraView, cameraTrigger]); // eslint-disable-line react-hooks/exhaustive-deps

  // Handle explicit Zoom In / Zoom Out toolbar buttons
  useEffect(() => {
    if (zoomStepTrigger.seq === 0) return;
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const offset = cam.position.clone().sub(ctrl.target);
    const factor = zoomStepTrigger.delta > 0 ? 0.82 : 1.22;
    const nextLen = THREE.MathUtils.clamp(offset.length() * factor, 1.35, 9.5);
    offset.setLength(nextLen);
    stateRef.current.cameraGoal = {
      position: ctrl.target.clone().add(offset),
      target: ctrl.target.clone(),
    };
    requestRenderRef.current?.();
  }, [zoomStepTrigger.seq, zoomStepTrigger.delta]);

  const piecesKey = allPieces ? allPieces.map((p) => p.id).join(',') : '';

  // Swap isolated steak 3D mesh + update remaining background fish seamlessly when switching sections
  useEffect(() => {
    const scene = sceneRef.current;
    const bgPivot = bgFishPivotRef.current;
    if (!scene || !bgPivot) return;

    if (steakBundleRef.current) {
      scene.remove(steakBundleRef.current.root);
      steakBundleRef.current.dispose();
      steakBundleRef.current = null;
    }

    const nextSteak = FishCuttingEngine.buildIsolatedSteak({
      species,
      piece,
      cutMode,
      maxAnisotropy: maxAnisoRef.current,
    });
    scene.add(nextSteak.root);
    steakBundleRef.current = nextSteak;
    stateRef.current.boundingRadius = nextSteak.boundingRadius;

    syncBackgroundFish(scene, bgPivot, species, cutMode, piece.id, allPieces);
    applyCameraView(cameraView);
  }, [species, piece.id, cutMode, piecesKey]); // eslint-disable-line react-hooks/exhaustive-deps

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
      setWebglError('WebGL inspection view unavailable in this browser.');
      return;
    }

    const width = Math.max(260, container.clientWidth || 720);
    const height = Math.max(260, container.clientHeight || 460);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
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
    scene.fog = new THREE.FogExp2(0x041221, 0.058);
    sceneRef.current = scene;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.08, 60);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, canvas);
    controlsRef.current = controls;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = true;
    controls.minDistance = 1.35;
    controls.maxDistance = 9.5;
    controls.minPolarAngle = 0.04;
    controls.maxPolarAngle = Math.PI - 0.04;

    // Macro seafood photography 3-point lighting + opposite cut-face fill
    const hemi = new THREE.HemisphereLight(0xc2e4fb, 0x051424, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ec, 2.35);
    keyLight.position.set(4.2, 5.4, 4.8);
    keyLight.castShadow = !isSoftwareGl;
    scene.add(keyLight);

    const oppositeFaceFill = new THREE.DirectionalLight(0xffefe2, 1.55);
    oppositeFaceFill.position.set(-4.6, 2.4, -2.8);
    scene.add(oppositeFaceFill);

    const silverRim = new THREE.DirectionalLight(0x8de2f2, 1.25);
    silverRim.position.set(0.4, 4.6, -5.4);
    scene.add(silverRim);

    const underFill = new THREE.DirectionalLight(0x8ec5e8, 0.72);
    underFill.position.set(0, -4.6, 1.4);
    scene.add(underFill);

    // Subtle studio specimen ring below enlarged steak
    const ringGeom = new THREE.RingGeometry(1.18, 1.22, 64);
    ringGeom.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ringMesh = new THREE.Mesh(ringGeom, ringMat);
    ringMesh.position.set(0, -1.34, 0);
    scene.add(ringMesh);

    const bgPivot = new THREE.Group();
    scene.add(bgPivot);
    bgFishPivotRef.current = bgPivot;

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    maxAnisoRef.current = maxAniso;

    const initialSteak = FishCuttingEngine.buildIsolatedSteak({
      species,
      piece,
      cutMode,
      maxAnisotropy: maxAniso,
    });
    scene.add(initialSteak.root);
    steakBundleRef.current = initialSteak;
    stateRef.current.boundingRadius = initialSteak.boundingRadius;

    syncBackgroundFish(scene, bgPivot, species, cutMode, piece.id, allPieces);

    const initialPose = getSteakInspectionCameraPose({
      view: cameraView,
      boundingRadius: initialSteak.boundingRadius,
      aspect: width / height,
    });
    camera.position.set(...initialPose.position);
    controls.target.set(...initialPose.target);
    stateRef.current.autoOrbit = Boolean(initialPose.autoOrbit);
    controls.update();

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
          frameId = window.setTimeout(cb, 85);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function positionBackgroundFishBehindSteak(): void {
      const pivot = bgFishPivotRef.current;
      if (!pivot) return;
      // Place softly lit remaining fish deeper & lower in the studio backdrop so hero steak stays unobstructed
      camera.getWorldDirection(_camDir);
      pivot.position.set(
        _camDir.x * 8.0,
        Math.max(-2.15, _camDir.y * 8.0 - 1.75),
        _camDir.z * 8.0,
      );
      pivot.lookAt(camera.position.x, pivot.position.y, camera.position.z);
    }

    function updateInspectionScene(dt: number): boolean {
      const st = stateRef.current;
      let keepGoing = false;

      if (st.cameraGoal) {
        const camLambda = isSoftwareGl ? 18 : 7.0;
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
          keepGoing = true;
        }
      } else if (st.autoOrbit && steakBundleRef.current) {
        const speed = isSoftwareGl ? 0.55 : 0.72;
        steakBundleRef.current.root.rotation.y += dt * speed;
        keepGoing = true;
      }

      const changed = controls.update();
      positionBackgroundFishBehindSteak();
      if (changed && !isSoftwareGl) keepGoing = true;
      return keepGoing;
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
        const keepGoing = updateInspectionScene(dt);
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
      stateRef.current.autoOrbit = false;
    };
    const onControlChange = () => requestRender();
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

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

    canvas.style.cursor = 'grab';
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
      if (steakBundleRef.current) {
        steakBundleRef.current.dispose();
        steakBundleRef.current = null;
      }
      if (bgFishBundleRef.current) {
        bgFishBundleRef.current.dispose();
        bgFishBundleRef.current = null;
      }
      ringGeom.dispose();
      ringMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      sceneRef.current = null;
      bgFishPivotRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      className="relative w-full h-full min-h-[340px] bg-[#041221] overflow-hidden"
      data-testid="steak-inspection-viewer"
      data-species={species}
      data-piece-number={piece.pieceNumber}
      data-camera-view={cameraView}
    >
      <div ref={mountRef} className="w-full h-full" />

      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center p-6 bg-[#061728]">
          <div className="max-w-md border border-sky-200/15 bg-[#0a2136] px-6 py-5 rounded-xl text-center">
            <p className="font-display text-lg font-semibold text-white">3D Steak Inspector Unavailable</p>
            <p className="mt-2 text-sm text-slate-300">{webglError}</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default SteakInspectionViewer;
