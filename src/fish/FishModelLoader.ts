import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { PLINTH_TOP_Y } from './buildFishModel';

export interface LoadedGlbModel {
  root: THREE.Group;
  meshCount: number;
  isMultiMeshSliced: boolean;
  message: string;
  dispose: () => void;
}

const gltfTemplateCache = new Map<string, Promise<GLTF>>();

function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.geometry?.dispose();
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material?.dispose();
      }
    }
  });
}

/**
 * Cached Three.js GLB/GLTF model loader with honest multi-mesh steak inspection.
 * Never claims a single unsliced mesh is sliced into individual steaks.
 */
export async function loadFishGlbModel(url: string): Promise<LoadedGlbModel> {
  let promise = gltfTemplateCache.get(url);
  if (!promise) {
    const loader = new GLTFLoader();
    promise = new Promise<GLTF>((resolve, reject) => {
      loader.load(url, resolve, undefined, reject);
    });
    if (!url.startsWith('blob:')) {
      gltfTemplateCache.set(url, promise);
    }
  }

  let gltf: GLTF;
  try {
    gltf = await promise;
  } catch (err) {
    gltfTemplateCache.delete(url);
    throw err;
  }

  const root = new THREE.Group();
  const model = gltf.scene.clone(true);
  const meshes: THREE.Mesh[] = [];
  model.traverse((child) => {
    const m = child as THREE.Mesh;
    if (m.isMesh) {
      m.castShadow = true;
      m.receiveShadow = true;
      meshes.push(m);
    }
  });

  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const scale = 8.4 / maxDim;
  model.scale.setScalar(scale);
  model.position.set(
    -center.x * scale,
    PLINTH_TOP_Y - box.min.y * scale + 0.04,
    -center.z * scale,
  );
  root.add(model);

  const isMultiMeshSliced = meshes.length >= 8;
  const message = isMultiMeshSliced
    ? `Loaded GLB model with ${meshes.length} separate mesh parts.`
    : `This GLB contains only ${meshes.length} mesh${meshes.length === 1 ? '' : 'es'} without separate horizontal steak sub-meshes. Switch back to FISHPICK's true multi-mesh 3D steak geometry to inspect and select individual steaks.`;

  return {
    root,
    meshCount: meshes.length,
    isMultiMeshSliced,
    message,
    dispose: () => disposeObject3D(root),
  };
}
