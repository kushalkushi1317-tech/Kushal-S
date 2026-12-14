import * as THREE from 'three';
import type { CutMode, FishPiece, SpeciesTemplate } from '../shared/types';
import {
  getSpeciesBoundingMetrics,
  getSpeciesVisualConfig,
  sampleSpeciesContour,
  sampleSpeciesSection,
  sampleSpeciesSurfaceNormal,
  speciesUToX,
} from './FishSpeciesConfig';
import {
  createContactShadowTexture,
  createEyeIrisTexture,
  createFinTextures,
  createFleshTextures,
  createSkinTextures,
} from './textures';

export const PLINTH_TOP_Y = -1.24;

export interface SteakMeshHandle {
  id: string;
  pieceNumber: number;
  index: number;
  baseCenterX: number;
  filletSide: -1 | 0 | 1;
  group: THREE.Group;
  skinMesh: THREE.Mesh;
  outlineMesh: THREE.Mesh;
  outlineMaterial: THREE.MeshBasicMaterial;
  skinMaterial: THREE.MeshPhysicalMaterial;
  fleshMaterial: THREE.MeshPhysicalMaterial;
  shadowMesh: THREE.Mesh;
}

export interface FishModelBundle {
  root: THREE.Group;
  species: SpeciesTemplate;
  cutMode: CutMode;
  steaks: SteakMeshHandle[];
  hitMeshes: THREE.Object3D[];
  groundYOffset: number;
  dispose: () => void;
}

export interface IsolatedSteakBundle {
  root: THREE.Group;
  species: SpeciesTemplate;
  pieceId: string;
  boundingRadius: number;
  dispose: () => void;
}

/**
 * Builds the outer skin mesh for a single cross-sectional steak [u0, u1].
 * CRITICAL: Assigns analytical surface normals sampled from the CONTINUOUS whole-fish body
 * (not per-slice face averages), so when assembled (`explosionAmount = 0`), adjacent slices
 * share identical boundary vertices AND identical normals — reconstructing a 100% seamless whole fish!
 */
function buildSteakOuterSkinGeometry(
  species: SpeciesTemplate,
  u0: number,
  u1: number,
  xOffset: number,
  uSegs = 12,
  thetaSegs = 56,
  scaleRadius = 1.0,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iu = 0; iu <= uSegs; iu++) {
    const t = iu / uSegs;
    const u = u0 + (u1 - u0) * t;
    const x = speciesUToX(species, u) - xOffset;
    const sec = sampleSpeciesSection(species, u);

    // Subtle organic skin roll-in (micro-bevel) only when slice is a true interior cut
    const isFrontCutEdge = iu === 0 && u0 > 0.008;
    const isBackCutEdge = iu === uSegs && u1 < 0.992;
    const edgeInset = (isFrontCutEdge || isBackCutEdge) && scaleRadius === 1.0 ? 0.994 : 1.0;

    for (let it = 0; it <= thetaSegs; it++) {
      const vFrac = it / thetaSegs;
      const theta = vFrac * Math.PI * 2;
      const pt = sampleSpeciesContour(species, u, theta);
      const y = sec.cy + (pt.y - sec.cy) * scaleRadius * edgeInset;
      const z = pt.z * scaleRadius * edgeInset;
      positions.push(x, y, z);

      const n = sampleSpeciesSurfaceNormal(species, u, theta);
      normals.push(n.nx, n.ny, n.nz);
      uvs.push(u, vFrac);
    }
  }

  const stride = thetaSegs + 1;
  for (let iu = 0; iu < uSegs; iu++) {
    for (let it = 0; it < thetaSegs; it++) {
      const a = iu * stride + it;
      const b = (iu + 1) * stride + it;
      const c = (iu + 1) * stride + (it + 1);
      const d = iu * stride + (it + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  // Smooth rounded nose tip closure if this slice includes the anterior snout (u0 ≈ 0)
  if (u0 <= 0.005) {
    const tipSec = sampleSpeciesSection(species, 0);
    const tipIdx = positions.length / 3;
    const tipX = speciesUToX(species, 0) - xOffset - 0.035 * scaleRadius;
    positions.push(tipX, tipSec.cy, 0);
    normals.push(-1, 0, 0);
    uvs.push(0, 0.25);

    for (let it = 0; it < thetaSegs; it++) {
      indices.push(tipIdx, it, it + 1);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  return geom;
}

/**
 * Builds an organic cross-sectional fishmonger steak cut face at longitudinal plane u.
 * Features natural curved fish-body outline, subtle bevel into outer skin, gentle myomere flesh
 * surface relief, and a realistic concave gutted belly-cavity recess on abdominal steaks.
 */
function buildCrossSectionCapGeometry(
  species: SpeciesTemplate,
  u: number,
  xOffset: number,
  normalSign: -1 | 1,
  thetaSegs = 56,
  radialRings = 9,
): THREE.BufferGeometry {
  const xBase = speciesUToX(species, u) - xOffset;
  const sec = sampleSpeciesSection(species, u);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Spine center sits slightly above geometric center
  const spineY = sec.cy + sec.ry * 0.06;
  const isBellyZone = u >= 0.2 && u <= 0.56;

  // Center vertex (spine core)
  positions.push(xBase + normalSign * 0.008, spineY, 0);
  uvs.push(0.5, 0.47);

  for (let r = 1; r <= radialRings; r++) {
    const rf = r / radialRings;
    // Slight inward inset at outermost ring to meet skin micro-bevel cleanly
    const rScale = r === radialRings ? 0.994 : rf;

    for (let it = 0; it <= thetaSegs; it++) {
      const theta = (it / thetaSegs) * Math.PI * 2;
      const pt = sampleSpeciesContour(species, u, theta);
      const y = spineY + (pt.y - spineY) * rScale;
      const z = pt.z * rScale;

      // Subtle organic meat surface relief: plump myomere swells + concave belly pocket
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      let relief = Math.sin(rf * Math.PI) * 0.012 + Math.sin(rf * Math.PI * 5) * 0.0022;

      // Slight dorsal loin plumpness
      if (cosT > 0.1) {
        relief += 0.005 * Math.sin(rf * Math.PI) * cosT;
      }

      // Authentic subtle recessed abdominal gut cavity on belly steaks (never flat solid discs!)
      if (isBellyZone && cosT < -0.25 && Math.abs(sinT) < 0.58 && rf > 0.25 && rf < 0.78) {
        const bellyWeight =
          Math.sin(((u - 0.2) / 0.36) * Math.PI) *
          Math.max(0, -cosT - 0.25) *
          (1 - Math.abs(sinT) / 0.58);
        relief -= bellyWeight * 0.042;
      }

      // Outer edge rolls smoothly back into the skin seam
      if (r === radialRings) {
        relief = -0.004;
      }

      positions.push(xBase + relief * normalSign, y, z);

      // Map UVs consistently across cross-section (v=0 dorsal top, v=1 ventral bottom)
      const uvU = 0.5 + (sinT * rf) * 0.48 * normalSign;
      const uvV = 0.5 - (cosT * rf) * 0.48;
      uvs.push(uvU, uvV);
    }
  }

  const stride = thetaSegs + 1;
  // Center fan
  for (let it = 0; it < thetaSegs; it++) {
    const a = 0;
    const b = 1 + it;
    const c = 1 + it + 1;
    if (normalSign > 0) indices.push(a, b, c);
    else indices.push(a, c, b);
  }

  // Concentric rings
  for (let r = 1; r < radialRings; r++) {
    const innerStart = 1 + (r - 1) * stride;
    const outerStart = 1 + r * stride;
    for (let it = 0; it < thetaSegs; it++) {
      const a = innerStart + it;
      const b = outerStart + it;
      const c = outerStart + it + 1;
      const d = innerStart + it + 1;
      if (normalSign > 0) {
        indices.push(a, b, d);
        indices.push(b, c, d);
      } else {
        indices.push(a, d, b);
        indices.push(b, d, c);
      }
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

function buildFilletHalfGeometry(
  species: SpeciesTemplate,
  u0: number,
  u1: number,
  xOffset: number,
  side: -1 | 1,
  uSegs = 14,
  thetaSegs = 28,
): { skinGeom: THREE.BufferGeometry; fleshGeom: THREE.BufferGeometry } {
  const skinPos: number[] = [];
  const skinNor: number[] = [];
  const skinUv: number[] = [];
  const skinIdx: number[] = [];

  for (let iu = 0; iu <= uSegs; iu++) {
    const u = u0 + (u1 - u0) * (iu / uSegs);
    const x = speciesUToX(species, u) - xOffset;
    for (let it = 0; it <= thetaSegs; it++) {
      const frac = it / thetaSegs;
      const theta = side > 0 ? frac * Math.PI : Math.PI + frac * Math.PI;
      const pt = sampleSpeciesContour(species, u, theta);
      const n = sampleSpeciesSurfaceNormal(species, u, theta);
      skinPos.push(x, pt.y, pt.z);
      skinNor.push(n.nx, n.ny, n.nz);
      skinUv.push(u, theta / (Math.PI * 2));
    }
  }

  const stride = thetaSegs + 1;
  for (let iu = 0; iu < uSegs; iu++) {
    for (let it = 0; it < thetaSegs; it++) {
      const a = iu * stride + it;
      const b = (iu + 1) * stride + it;
      const c = (iu + 1) * stride + (it + 1);
      const d = iu * stride + (it + 1);
      skinIdx.push(a, d, b);
      skinIdx.push(b, d, c);
    }
  }

  const skinGeom = new THREE.BufferGeometry();
  skinGeom.setAttribute('position', new THREE.Float32BufferAttribute(skinPos, 3));
  skinGeom.setAttribute('normal', new THREE.Float32BufferAttribute(skinNor, 3));
  skinGeom.setAttribute('uv', new THREE.Float32BufferAttribute(skinUv, 2));
  skinGeom.setIndex(skinIdx);

  // Inner planar flesh face along z = side * 0.022
  const fPos: number[] = [];
  const fUv: number[] = [];
  const fIdx: number[] = [];
  const zPlane = side * 0.022;
  for (let iu = 0; iu <= uSegs; iu++) {
    const t = iu / uSegs;
    const u = u0 + (u1 - u0) * t;
    const x = speciesUToX(species, u) - xOffset;
    const sec = sampleSpeciesSection(species, u);
    fPos.push(x, sec.yTop, zPlane);
    fUv.push(t, 0.96);
    fPos.push(x, sec.cy, zPlane);
    fUv.push(t, 0.5);
    fPos.push(x, sec.yBottom, zPlane);
    fUv.push(t, 0.04);
  }
  for (let iu = 0; iu < uSegs; iu++) {
    const r0 = iu * 3;
    const r1 = (iu + 1) * 3;
    if (side > 0) {
      fIdx.push(r0, r0 + 1, r1, r1, r0 + 1, r1 + 1);
      fIdx.push(r0 + 1, r0 + 2, r1 + 1, r1 + 1, r0 + 2, r1 + 2);
    } else {
      fIdx.push(r0, r1, r0 + 1, r1, r1 + 1, r0 + 1);
      fIdx.push(r0 + 1, r1 + 1, r0 + 2, r1 + 1, r1 + 2, r0 + 2);
    }
  }
  const fleshGeom = new THREE.BufferGeometry();
  fleshGeom.setAttribute('position', new THREE.Float32BufferAttribute(fPos, 3));
  fleshGeom.setAttribute('uv', new THREE.Float32BufferAttribute(fUv, 2));
  fleshGeom.setIndex(fIdx);
  fleshGeom.computeVertexNormals();

  return { skinGeom, fleshGeom };
}

/**
 * Subtle organic vertebra bone & marrow relief nestled flush into the exposed cut face.
 * Avoids protruding plastic-looking discs while giving authentic 3D tactile spine depth.
 */
function buildVertebraRelief(
  species: SpeciesTemplate,
  u: number,
  xOffset: number,
  normalSign: -1 | 1,
  boneMat: THREE.Material,
  marrowMat: THREE.Material,
  geometries: THREE.BufferGeometry[],
): THREE.Group {
  const grp = new THREE.Group();
  const sec = sampleSpeciesSection(species, u);
  const r = Math.max(0.024, Math.min(0.072, sec.halfW * 0.145));
  const xPos = speciesUToX(species, u) - xOffset + normalSign * 0.01;
  const boneY = sec.cy + sec.ry * 0.06;

  // Slightly beveled natural vertebra centrum ring (organic torus/ring feel)
  const ringGeom = new THREE.TorusGeometry(r * 0.78, r * 0.24, 10, 20);
  ringGeom.rotateY(Math.PI / 2);
  ringGeom.scale(0.32, 1.0, 0.94);
  geometries.push(ringGeom);
  const ring = new THREE.Mesh(ringGeom, boneMat);
  ring.position.set(xPos, boneY, 0);
  grp.add(ring);

  // Tiny recessed spinal cord marrow core
  const marrowGeom = new THREE.SphereGeometry(r * 0.36, 12, 10);
  marrowGeom.scale(0.28, 1.0, 1.0);
  geometries.push(marrowGeom);
  const marrow = new THREE.Mesh(marrowGeom, marrowMat);
  marrow.position.set(xPos + normalSign * 0.001, boneY, 0);
  grp.add(marrow);

  return grp;
}

/**
 * Builds a genuinely sculpted, organically tapered 3D fish fin mesh between a smooth root baseline
 * and a graceful curved outer silhouette, tapering from a fleshy base thickness down to a razor-thin
 * translucent scalloped trailing edge (NO flat cardboard ExtrudeGeometry polygons!).
 */
function createLoftedOrganicFin(params: {
  rootPoints: ReadonlyArray<readonly [number, number]>;
  tipPoints: ReadonlyArray<readonly [number, number]>;
  baseHalfThickness?: number;
  tipHalfThickness?: number;
  camberZ?: number;
  uSegs?: number;
  vSegs?: number;
}): THREE.BufferGeometry {
  const {
    rootPoints,
    tipPoints,
    baseHalfThickness = 0.015,
    tipHalfThickness = 0.0018,
    camberZ = 0,
    uSegs = 16,
    vSegs = 10,
  } = params;

  const rootCurve = new THREE.SplineCurve(rootPoints.map(([x, y]) => new THREE.Vector2(x, y)));
  const tipCurve = new THREE.SplineCurve(tipPoints.map(([x, y]) => new THREE.Vector2(x, y)));

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const stride = uSegs + 1;
  const sideVertCount = (vSegs + 1) * stride;

  // Build both +Z and -Z sculpted fin surfaces tapering smoothly together at leading/tip edges
  for (const side of [1, -1] as const) {
    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs; // 0 = fleshy root on fish body -> 1 = delicate outer fin tip
      const thicknessProfile =
        baseHalfThickness * Math.pow(1 - v, 1.55) + tipHalfThickness * Math.pow(v, 0.7);

      for (let iu = 0; iu <= uSegs; iu++) {
        const u = iu / uSegs; // 0 = leading spine -> 1 = trailing membrane
        const rp = rootCurve.getPoint(u);
        const tp = tipCurve.getPoint(u);

        // Gentle organic arch between root and tip
        const arch = Math.sin(v * Math.PI) * 0.04;
        const x = rp.x + (tp.x - rp.x) * v + arch * 0.5;
        const y = rp.y + (tp.y - rp.y) * v;

        // Leading fin ray spine is slightly thicker; trailing edge tapers paper-thin
        const chordTaper = 1 - 0.65 * Math.pow(u, 1.3);
        const edgeSeal = iv === vSegs || iu === uSegs ? 0.15 : 1.0;
        const halfT = thicknessProfile * chordTaper * edgeSeal;

        // Natural hydrofoil lateral camber/wave
        const waveZ = camberZ * Math.sin(v * Math.PI * 0.85) * (0.4 + 0.6 * u);
        const z = waveZ + side * halfT;

        positions.push(x, y, z);
        uvs.push(u, v);
      }
    }
  }

  // Triangulate +Z side (offset 0) and -Z side (offset sideVertCount)
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = (iv + 1) * stride + iu + 1;
      const d = (iv + 1) * stride + iu;
      indices.push(a, b, c, a, c, d);

      const a2 = sideVertCount + a;
      const b2 = sideVertCount + b;
      const c2 = sideVertCount + c;
      const d2 = sideVertCount + d;
      indices.push(a2, c2, b2, a2, d2, c2);
    }
  }

  // Stitch outer leading & tip edges cleanly so fins are airtight 3D forms
  for (let iu = 0; iu < uSegs; iu++) {
    const topA = vSegs * stride + iu;
    const topB = topA + 1;
    const topA2 = sideVertCount + topA;
    const topB2 = sideVertCount + topB;
    indices.push(topA, topB, topB2, topA, topB2, topA2);
  }
  for (let iv = 0; iv < vSegs; iv++) {
    const leadA = iv * stride;
    const leadB = (iv + 1) * stride;
    const leadA2 = sideVertCount + leadA;
    const leadB2 = sideVertCount + leadB;
    indices.push(leadA, leadA2, leadB2, leadA, leadB2, leadB);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Attaches anatomically accurate multi-layered eyes, curved lip/jaw seam, sculpted lofted fins,
 * pelvic fins, scombrid finlets, and sweeping crescent forked caudal tail to matching steaks.
 */
function attachSpeciesAnatomicalDetails(params: {
  species: SpeciesTemplate;
  uStart: number;
  uEnd: number;
  xOffset: number;
  group: THREE.Group;
  finMat: THREE.Material;
  eyeSocketMat: THREE.Material;
  eyeIrisMat: THREE.Material;
  eyeGlossMat: THREE.Material;
  jawSeamMat: THREE.Material;
  geometries: THREE.BufferGeometry[];
  hitMeshes: THREE.Object3D[];
  steakId: string;
}): void {
  const {
    species,
    uStart,
    uEnd,
    xOffset,
    group,
    finMat,
    eyeSocketMat,
    eyeIrisMat,
    eyeGlossMat,
    jawSeamMat,
    geometries,
    hitMeshes,
    steakId,
  } = params;
  const cfg = getSpeciesVisualConfig(species);

  const addMesh = (mesh: THREE.Mesh, hittable = true) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.steakId = steakId;
    group.add(mesh);
    if (hittable) hitMeshes.push(mesh);
  };

  // 1. Multi-layer Photorealistic Marine Fish Eyes & Curved Conforming Jaw Seam
  if (uStart <= cfg.eyeOffsetU && uEnd >= cfg.eyeOffsetU && species !== 'prawns') {
    const eyeSec = sampleSpeciesSection(species, cfg.eyeOffsetU);
    const eyeX = speciesUToX(species, cfg.eyeOffsetU) - xOffset;
    const eyeY = eyeSec.cy + eyeSec.ry * cfg.eyeOffsetYRatio;
    const eyeR = Math.max(0.076, Math.min(0.16, eyeSec.ry * 0.32 * cfg.eyeScale));

    // Sample actual surface Z at eye height so the eye sits cleanly proud in the skull socket
    const thetaEye = Math.acos(Math.max(-0.9, Math.min(0.9, cfg.eyeOffsetYRatio)));
    const ptEye = sampleSpeciesContour(species, cfg.eyeOffsetU, thetaEye);
    const eyeZ = Math.max(0.06, Math.abs(ptEye.z));

    const socketGeom = new THREE.TorusGeometry(eyeR * 1.04, eyeR * 0.14, 10, 24);
    const irisDiskGeom = new THREE.CircleGeometry(eyeR * 0.96, 28);
    const corneaGeom = new THREE.SphereGeometry(eyeR * 1.02, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55);
    corneaGeom.rotateX(Math.PI / 2);
    geometries.push(socketGeom, irisDiskGeom, corneaGeom);

    for (const side of [-1, 1] as const) {
      const socket = new THREE.Mesh(socketGeom, eyeSocketMat);
      socket.position.set(eyeX, eyeY, side * (eyeZ * 1.015));
      socket.rotation.y = side > 0 ? 0 : Math.PI;
      socket.scale.set(1.04, 1.0, 0.52);
      addMesh(socket);

      const iris = new THREE.Mesh(irisDiskGeom, eyeIrisMat);
      iris.position.set(eyeX, eyeY, side * (eyeZ * 1.032));
      iris.rotation.y = side > 0 ? 0 : Math.PI;
      addMesh(iris);

      const cornea = new THREE.Mesh(corneaGeom, eyeGlossMat);
      cornea.position.set(eyeX, eyeY, side * (eyeZ * 0.99));
      cornea.scale.set(1.0, 1.0, 0.54);
      if (side < 0) cornea.rotation.y = Math.PI;
      group.add(cornea);
    }

    // Subtle curved anatomical mouth/maxilla seam wrapping tightly along the lower snout
    const jawPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const uJaw = 0.004 + t * 0.075;
      const xJaw = speciesUToX(species, uJaw) - xOffset;
      const thetaJaw = Math.PI * (0.52 + t * 0.14);
      const pt = sampleSpeciesContour(species, uJaw, thetaJaw);
      jawPts.push(new THREE.Vector3(xJaw, pt.y - 0.015 * t, pt.z * 1.005));
    }
    const rightJawCurve = new THREE.CatmullRomCurve3(jawPts);
    const leftJawCurve = new THREE.CatmullRomCurve3(
      jawPts.map((p) => new THREE.Vector3(p.x, p.y, -p.z)),
    );
    const rJawGeom = new THREE.TubeGeometry(rightJawCurve, 14, 0.011, 6, false);
    const lJawGeom = new THREE.TubeGeometry(leftJawCurve, 14, 0.011, 6, false);
    geometries.push(rJawGeom, lJawGeom);
    group.add(new THREE.Mesh(rJawGeom, jawSeamMat));
    group.add(new THREE.Mesh(lJawGeom, jawSeamMat));
  }

  // 2. Sculpted Swept Paired Pectoral Fins (just behind operculum) + Pelvic Belly Fins
  const pecU = cfg.operculumU + 0.025;
  if (uStart <= pecU + 0.02 && uEnd >= pecU - 0.02 && species !== 'prawns') {
    const pSec = sampleSpeciesSection(species, pecU);
    const px = speciesUToX(species, pecU) - xOffset;
    const finLen =
      cfg.finStyle === 'pomfret_falcate'
        ? 1.25
        : cfg.finStyle === 'tuna_sickle'
          ? 1.45
          : 0.95;
    const finH = cfg.finStyle === 'pomfret_falcate' ? 0.44 : 0.32;

    const pecGeom = createLoftedOrganicFin({
      rootPoints: [
        [0, 0.06],
        [0.06, -0.02],
        [0.12, -0.1],
      ],
      tipPoints: [
        [finLen * 0.52, finH * 0.34],
        [finLen, -finH * 0.16],
        [finLen * 0.44, -finH * 0.48],
      ],
      baseHalfThickness: 0.014,
      tipHalfThickness: 0.0015,
      camberZ: 0.06,
      uSegs: 12,
      vSegs: 8,
    });
    geometries.push(pecGeom);

    const thetaPec = Math.PI * 0.62;
    const ptPec = sampleSpeciesContour(species, pecU, thetaPec);

    for (const side of [-1, 1] as const) {
      const fin = new THREE.Mesh(pecGeom, finMat);
      fin.position.set(px, ptPec.y, side * Math.abs(ptPec.z) * 0.96);
      fin.rotation.y = -side * 0.28;
      fin.rotation.x = side * 0.2;
      if (side < 0) fin.scale.z = -1;
      addMesh(fin);
    }

    // Paired ventral pelvic fins (except Pomfret which lacks pelvic fins as adults!)
    if (species !== 'pomfret') {
      const pelvGeom = createLoftedOrganicFin({
        rootPoints: [
          [0, 0.04],
          [0.14, 0.02],
          [0.28, 0.0],
        ],
        tipPoints: [
          [0.18, -0.26],
          [0.44, -0.34],
          [0.54, -0.18],
        ],
        baseHalfThickness: 0.01,
        tipHalfThickness: 0.0015,
        camberZ: 0.04,
        uSegs: 8,
        vSegs: 6,
      });
      geometries.push(pelvGeom);
      for (const side of [-1, 1] as const) {
        const pelv = new THREE.Mesh(pelvGeom, finMat);
        pelv.position.set(px + 0.12, pSec.yBottom + 0.04, side * 0.07);
        pelv.rotation.x = side * 0.28;
        if (side < 0) pelv.scale.z = -1;
        addMesh(pelv);
      }
    }
  }

  // 3. Species-Specific Sculpted Primary Dorsal Fin
  const dorsalAnchorU = cfg.finStyle === 'pomfret_falcate' ? 0.37 : 0.34;
  if (uStart <= dorsalAnchorU && uEnd >= dorsalAnchorU - 0.05 && species !== 'prawns') {
    const dSec = sampleSpeciesSection(species, dorsalAnchorU);
    const dx = speciesUToX(species, dorsalAnchorU) - xOffset;

    let rootPts: ReadonlyArray<readonly [number, number]>;
    let tipPts: ReadonlyArray<readonly [number, number]>;

    if (cfg.finStyle === 'pomfret_falcate') {
      rootPts = [
        [-0.3, -0.06],
        [0.18, -0.04],
        [0.72, -0.14],
        [1.22, -0.36],
      ];
      tipPts = [
        [-0.08, 0.42],
        [0.24, 0.96],
        [0.58, 0.34],
        [1.18, -0.12],
      ];
    } else if (cfg.finStyle === 'tuna_sickle') {
      rootPts = [
        [-0.36, -0.05],
        [0.08, -0.04],
        [0.54, -0.07],
        [0.92, -0.12],
      ];
      tipPts = [
        [-0.14, 0.72],
        [0.16, 0.52],
        [0.52, 0.22],
        [0.88, 0.02],
      ];
    } else if (cfg.finStyle === 'carp') {
      rootPts = [
        [-0.38, -0.05],
        [0.1, -0.04],
        [0.58, -0.07],
        [1.04, -0.14],
      ];
      tipPts = [
        [-0.14, 0.56],
        [0.22, 0.48],
        [0.64, 0.32],
        [1.08, 0.08],
      ];
    } else {
      // Sleek scombrid spiny dorsal fin (Kingfish, Seer, Mackerel, Sardine, Lady Fish)
      rootPts = [
        [-0.34, -0.07],
        [0.04, -0.05],
        [0.42, -0.07],
        [0.74, -0.12],
      ];
      tipPts = [
        [-0.14, 0.45],
        [0.14, 0.36],
        [0.46, 0.16],
        [0.72, -0.01],
      ];
    }

    const dGeom = createLoftedOrganicFin({
      rootPoints: rootPts,
      tipPoints: tipPts,
      baseHalfThickness: 0.018,
      tipHalfThickness: 0.0018,
      uSegs: 16,
      vSegs: 9,
    });
    geometries.push(dGeom);
    const dMesh = new THREE.Mesh(dGeom, finMat);
    dMesh.position.set(dx, dSec.yTop - 0.03, 0);
    addMesh(dMesh);
  }

  // 4. Secondary Dorsal & Anal Sickle/Falcate Fins
  const rearFinU = cfg.finStyle === 'pomfret_falcate' ? 0.44 : 0.62;
  if (uStart <= rearFinU && uEnd >= rearFinU - 0.05 && species !== 'prawns') {
    const rSec = sampleSpeciesSection(species, rearFinU);
    const rx = speciesUToX(species, rearFinU) - xOffset;

    const analRoot: ReadonlyArray<readonly [number, number]> =
      cfg.finStyle === 'pomfret_falcate'
        ? [
            [-0.26, 0.08],
            [0.22, 0.06],
            [0.7, 0.18],
            [1.12, 0.38],
          ]
        : [
            [-0.2, 0.04],
            [0.08, 0.06],
            [0.36, 0.12],
          ];
    const analTip: ReadonlyArray<readonly [number, number]> =
      cfg.finStyle === 'pomfret_falcate'
        ? [
            [-0.04, -0.44],
            [0.26, -1.0],
            [0.58, -0.34],
            [1.08, 0.14],
          ]
        : cfg.finStyle === 'tuna_sickle'
          ? [
              [0.08, -0.84],
              [0.32, -0.44],
              [0.44, -0.02],
            ]
          : [
              [0.06, -0.46],
              [0.28, -0.22],
              [0.4, 0.02],
            ];

    const analGeom = createLoftedOrganicFin({
      rootPoints: analRoot,
      tipPoints: analTip,
      baseHalfThickness: 0.016,
      tipHalfThickness: 0.0016,
      uSegs: 14,
      vSegs: 8,
    });
    geometries.push(analGeom);
    const analMesh = new THREE.Mesh(analGeom, finMat);
    analMesh.position.set(rx, rSec.yBottom + 0.02, 0);
    addMesh(analMesh);

    if (cfg.finStyle !== 'pomfret_falcate' && cfg.finStyle !== 'carp') {
      const sdTip: ReadonlyArray<readonly [number, number]> =
        cfg.finStyle === 'tuna_sickle'
          ? [
              [0.08, 0.88],
              [0.32, 0.46],
              [0.44, 0.02],
            ]
          : [
              [0.06, 0.48],
              [0.28, 0.24],
              [0.4, -0.02],
            ];
      const sdGeom = createLoftedOrganicFin({
        rootPoints: [
          [-0.2, -0.04],
          [0.08, -0.06],
          [0.36, -0.12],
        ],
        tipPoints: sdTip,
        baseHalfThickness: 0.016,
        tipHalfThickness: 0.0016,
        uSegs: 14,
        vSegs: 8,
      });
      geometries.push(sdGeom);
      const sdMesh = new THREE.Mesh(sdGeom, finMat);
      sdMesh.position.set(rx, rSec.yTop - 0.02, 0);
      addMesh(sdMesh);
    }
  }

  // 5. Delicate Sculpted Scombrid Finlets (Kingfish, Seer, Tuna, Mackerel)
  if (cfg.hasFinlets) {
    const finletUs = [0.71, 0.75, 0.79, 0.83, 0.87, 0.91];
    for (const fu of finletUs) {
      if (fu >= uStart && fu <= uEnd) {
        const fSec = sampleSpeciesSection(species, fu);
        const fx = speciesUToX(species, fu) - xOffset;
        const flGeom = createLoftedOrganicFin({
          rootPoints: [
            [-0.05, -0.01],
            [0.01, -0.01],
            [0.07, -0.01],
          ],
          tipPoints: [
            [-0.01, 0.09],
            [0.05, 0.11],
            [0.11, 0.03],
          ],
          baseHalfThickness: 0.007,
          tipHalfThickness: 0.0012,
          uSegs: 6,
          vSegs: 4,
        });
        geometries.push(flGeom);
        const topFl = new THREE.Mesh(flGeom, finMat);
        topFl.position.set(fx, fSec.yTop - 0.01, 0);
        addMesh(topFl);

        const botFl = new THREE.Mesh(flGeom, finMat);
        botFl.scale.y = -1;
        botFl.position.set(fx, fSec.yBottom + 0.01, 0);
        addMesh(botFl);
      }
    }
  }

  // 6. Sculpted Sweeping Crescent Forked Caudal Tail Fin (Upper + Lower Tapered Lobes)
  if (uEnd >= 0.955 && species !== 'prawns') {
    const tailBaseX = speciesUToX(species, 0.985) - xOffset;
    const spanY = cfg.tailSpanY;
    const tipX = 1.02 + cfg.tailForkDepth * 0.48;
    const notchX = tipX * (1 - cfg.tailForkDepth * 0.56);

    const upperLobe = createLoftedOrganicFin({
      rootPoints: [
        [-0.14, 0.11],
        [-0.04, 0.05],
        [0.04, 0.0],
      ],
      tipPoints: [
        [tipX * 0.56, spanY * 0.68],
        [tipX, spanY],
        [tipX * 0.72, spanY * 0.36],
        [notchX, 0.0],
      ],
      baseHalfThickness: 0.024,
      tipHalfThickness: 0.002,
      camberZ: 0.03,
      uSegs: 16,
      vSegs: 10,
    });
    const lowerLobe = createLoftedOrganicFin({
      rootPoints: [
        [-0.14, -0.11],
        [-0.04, -0.05],
        [0.04, 0.0],
      ],
      tipPoints: [
        [tipX * 0.56, -spanY * 0.68],
        [tipX, -spanY],
        [tipX * 0.72, -spanY * 0.36],
        [notchX, 0.0],
      ],
      baseHalfThickness: 0.024,
      tipHalfThickness: 0.002,
      camberZ: -0.03,
      uSegs: 16,
      vSegs: 10,
    });
    geometries.push(upperLobe, lowerLobe);

    const uMesh = new THREE.Mesh(upperLobe, finMat);
    uMesh.position.set(tailBaseX, 0, 0);
    addMesh(uMesh);

    const lMesh = new THREE.Mesh(lowerLobe, finMat);
    lMesh.position.set(tailBaseX, 0, 0);
    addMesh(lMesh);
  }
}

/**
 * Builds realistic curved, organically tapered segmented tiger prawn portions (`species === 'prawns'`).
 */
function buildPrawnPortionGroup(
  xOffset: number,
  u0: number,
  u1: number,
  skinMat: THREE.Material,
  finMat: THREE.Material,
  eyeMat: THREE.Material,
  geometries: THREE.BufferGeometry[],
  steakId: string,
  hitMeshes: THREE.Object3D[],
): { group: THREE.Group; primaryMesh: THREE.Mesh } {
  const grp = new THREE.Group();
  const cx = (speciesUToX('prawns', u0) + speciesUToX('prawns', u1)) * 0.5 - xOffset;

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(cx - 0.24, -0.18, 0.08),
    new THREE.Vector3(cx - 0.14, 0.26, 0.12),
    new THREE.Vector3(cx + 0.14, 0.32, 0.03),
    new THREE.Vector3(cx + 0.26, 0.02, -0.06),
    new THREE.Vector3(cx + 0.18, -0.22, -0.1),
  ]);

  const segs = 28;
  const radial = 18;
  const frames = curve.computeFrenetFrames(segs, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    // Natural prawn taper (plump cephalothorax -> segmented abdomen -> slender tail)
    const segRidge = 1 + 0.06 * Math.sin(t * Math.PI * 12);
    const baseR = (0.24 * Math.sin(Math.pow(t, 0.65) * Math.PI * 0.88) + 0.055) * segRidge;

    for (let j = 0; j <= radial; j++) {
      const th = (j / radial) * Math.PI * 2;
      const cosT = Math.cos(th);
      const sinT = Math.sin(th);
      const rx = baseR * 1.15;
      const rz = baseR * 0.85;
      const vx = p.x + N.x * cosT * rx + B.x * sinT * rz;
      const vy = p.y + N.y * cosT * rx + B.y * sinT * rz;
      const vz = p.z + N.z * cosT * rx + B.z * sinT * rz;
      positions.push(vx, vy, vz);
      uvs.push(t, j / radial);
    }
  }

  const stride = radial + 1;
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + j + 1;
      const d = i * stride + j + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  const bodyGeom = new THREE.BufferGeometry();
  bodyGeom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  bodyGeom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  bodyGeom.setIndex(indices);
  bodyGeom.computeVertexNormals();
  geometries.push(bodyGeom);

  const primaryMesh = new THREE.Mesh(bodyGeom, skinMat);
  primaryMesh.castShadow = true;
  primaryMesh.receiveShadow = true;
  primaryMesh.userData.steakId = steakId;
  grp.add(primaryMesh);
  hitMeshes.push(primaryMesh);

  // Delicate prawn tail fan
  const fanGeom = createLoftedOrganicFin({
    rootPoints: [
      [0, -0.03],
      [0, 0.03],
    ],
    tipPoints: [
      [0.2, -0.14],
      [0.24, 0.0],
      [0.2, 0.14],
    ],
    baseHalfThickness: 0.008,
    tipHalfThickness: 0.0015,
    uSegs: 6,
    vSegs: 4,
  });
  geometries.push(fanGeom);
  const fanMesh = new THREE.Mesh(fanGeom, finMat);
  fanMesh.position.set(cx + 0.17, -0.23, -0.1);
  fanMesh.rotation.z = -1.1;
  fanMesh.userData.steakId = steakId;
  grp.add(fanMesh);

  // Dark glossy prawn eye beads
  const eyeG = new THREE.SphereGeometry(0.032, 10, 8);
  geometries.push(eyeG);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(eyeG, eyeMat);
    eye.position.set(cx - 0.24, -0.15, 0.08 + s * 0.09);
    grp.add(eye);
  }

  return { group: grp, primaryMesh };
}

/**
 * Computes longitudinal separation offset along X.
 * CRITICAL: Returns exact 0 when `explosionAmount === 0` (`Whole Fish View`) so adjacent steaks
 * lock seamlessly together into a single continuous whole fish without artificial ring gaps!
 */
export function computeDynamicPieceOffsetX(
  index: number,
  total: number,
  explosionAmount: number,
  cutMode: CutMode,
): number {
  if (explosionAmount <= 0.0005) return 0;
  const mid = (total - 1) * 0.5;
  if (cutMode === 'boneless_fillet') {
    return (index - mid) * explosionAmount * 0.26;
  }
  const spreadGap = total >= 12 ? 0.34 : 0.42;
  return (index - mid) * explosionAmount * spreadGap;
}

export function computeDynamicPieceOffsetZ(filletSide: -1 | 0 | 1, explosionAmount: number): number {
  if (filletSide === 0 || explosionAmount <= 0.0005) return 0;
  return filletSide * explosionAmount * 0.68;
}

/**
 * Builds the complete multi-mesh species-accurate photorealistic 3D fish model with:
 * - Seamless whole-fish reconstruction at explosionAmount = 0 (continuous normals, zero gap),
 * - Physically based wet marine skin (clearcoat + subtle guanine iridescence + normal map),
 * - Moist raw myomere steak cut faces (clearcoat + sheen + normal map + belly cavity),
 * - Sculpted multi-layered metallic fish eyes, conforming jaw seam, and translucent rayed fins.
 */
export function buildDynamicFishModel(params: {
  species: SpeciesTemplate;
  pieces: ReadonlyArray<FishPiece>;
  cutMode: CutMode;
  maxAnisotropy: number;
}): FishModelBundle {
  const { species, pieces, cutMode, maxAnisotropy } = params;
  const cfg = getSpeciesVisualConfig(species);
  const metrics = getSpeciesBoundingMetrics(species);

  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const skinTex = createSkinTextures(maxAnisotropy, species);
  const fleshTex = createFleshTextures(maxAnisotropy, species);
  const finTex = createFinTextures(maxAnisotropy, species);
  const irisTex = createEyeIrisTexture(maxAnisotropy);
  const shadowTex = createContactShadowTexture();

  const finMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: finTex.map,
    alphaMap: finTex.alphaMap,
    roughness: 0.32,
    metalness: 0.12,
    clearcoat: 0.72,
    clearcoatRoughness: 0.18,
    transparent: true,
    opacity: 0.94,
    alphaTest: 0.08,
    side: THREE.DoubleSide,
  });

  const eyeSocketMat = new THREE.MeshStandardMaterial({
    color: 0x162230,
    roughness: 0.42,
    metalness: 0.25,
  });
  const eyeIrisMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: irisTex,
    roughness: 0.16,
    metalness: 0.48,
    envMapIntensity: 1.15,
  });
  const eyeGlossMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.04,
    metalness: 0.0,
    transparent: true,
    opacity: 0.34,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    depthWrite: false,
  });
  const jawSeamMat = new THREE.MeshStandardMaterial({
    color: 0x0a121c,
    roughness: 0.38,
    metalness: 0.08,
  });
  const boneMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(cfg.fleshPalette.boneOuter),
    roughness: 0.28,
    metalness: 0.04,
  });
  const marrowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(cfg.fleshPalette.boneMarrow),
    roughness: 0.35,
    metalness: 0.02,
  });
  materials.push(finMat, eyeSocketMat, eyeIrisMat, eyeGlossMat, jawSeamMat, boneMat, marrowMat);

  // Ground lowest ventral point cleanly onto obsidian slate plinth
  const lowestVentralY = -metrics.maxHeight * 0.5;
  const groundYOffset = PLINTH_TOP_Y + 0.12 - lowestVentralY;

  const steaks: SteakMeshHandle[] = [];
  const hitMeshes: THREE.Object3D[] = [];
  const sorted = [...pieces].sort((a, b) => a.pieceNumber - b.pieceNumber);

  sorted.forEach((piece, index) => {
    const group = new THREE.Group();
    const u0 = piece.uStart;
    const u1 = piece.uEnd;
    const baseCenterX = (speciesUToX(species, u0) + speciesUToX(species, u1)) * 0.5;

    const skinMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: skinTex.map,
      normalMap: skinTex.normalMap,
      normalScale: new THREE.Vector2(0.82, 0.82),
      roughnessMap: skinTex.roughnessMap,
      roughness: cfg.skinPalette.roughness,
      metalness: cfg.skinPalette.metalness,
      clearcoat: 0.88,
      clearcoatRoughness: 0.13,
      iridescence: species === 'pomfret' || species === 'sardine' ? 0.52 : 0.36,
      iridescenceIOR: 1.38,
      envMapIntensity: 1.05,
    });

    const fleshMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: fleshTex.map,
      normalMap: fleshTex.normalMap,
      normalScale: new THREE.Vector2(0.88, 0.88),
      roughnessMap: fleshTex.roughnessMap,
      roughness: 0.28,
      metalness: 0.0,
      clearcoat: 0.78,
      clearcoatRoughness: 0.16,
      sheen: 0.32,
      sheenRoughness: 0.55,
      sheenColor: new THREE.Color(cfg.fleshPalette.coreLight),
      envMapIntensity: 0.65,
    });

    const outlineMat = new THREE.MeshBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0,
      side: THREE.BackSide,
      depthWrite: false,
    });
    materials.push(skinMat, fleshMat, outlineMat);

    const isFilletPiece = cutMode === 'boneless_fillet' && piece.zoneCategory === 'fillet';
    const filletSide: -1 | 0 | 1 = isFilletPiece ? (piece.pieceNumber % 2 === 0 ? 1 : -1) : 0;

    let skinMesh: THREE.Mesh;
    let outlineMesh: THREE.Mesh;

    if (species === 'prawns') {
      const prawn = buildPrawnPortionGroup(
        baseCenterX,
        u0,
        u1,
        skinMat,
        finMat,
        jawSeamMat,
        geometries,
        piece.id,
        hitMeshes,
      );
      group.add(prawn.group);
      skinMesh = prawn.primaryMesh;

      outlineMesh = new THREE.Mesh(prawn.primaryMesh.geometry, outlineMat);
      outlineMesh.scale.setScalar(1.06);
      outlineMesh.visible = false;
      group.add(outlineMesh);
    } else if (isFilletPiece) {
      const { skinGeom, fleshGeom } = buildFilletHalfGeometry(
        species,
        u0,
        u1,
        baseCenterX,
        filletSide as -1 | 1,
      );
      geometries.push(skinGeom, fleshGeom);
      skinMesh = new THREE.Mesh(skinGeom, skinMat);
      skinMesh.castShadow = true;
      skinMesh.receiveShadow = true;
      skinMesh.userData.steakId = piece.id;
      group.add(skinMesh);
      hitMeshes.push(skinMesh);

      const innerMesh = new THREE.Mesh(fleshGeom, fleshMat);
      innerMesh.userData.steakId = piece.id;
      group.add(innerMesh);
      hitMeshes.push(innerMesh);

      outlineMesh = new THREE.Mesh(skinGeom, outlineMat);
      outlineMesh.scale.set(1.02, 1.04, 1.055);
      outlineMesh.visible = false;
      group.add(outlineMesh);
    } else {
      const skinGeom = buildSteakOuterSkinGeometry(species, u0, u1, baseCenterX, 12, 56, 1.0);
      const outlineGeom = buildSteakOuterSkinGeometry(species, u0, u1, baseCenterX, 6, 32, 1.038);
      geometries.push(skinGeom, outlineGeom);

      skinMesh = new THREE.Mesh(skinGeom, skinMat);
      skinMesh.castShadow = true;
      skinMesh.receiveShadow = true;
      skinMesh.userData.steakId = piece.id;
      group.add(skinMesh);
      hitMeshes.push(skinMesh);

      outlineMesh = new THREE.Mesh(outlineGeom, outlineMat);
      outlineMesh.visible = false;
      group.add(outlineMesh);

      // Left (anterior, -X) organic cut face if not snout tip
      if (u0 > 0.01) {
        const leftCapGeom = buildCrossSectionCapGeometry(species, u0, baseCenterX, -1, 56, 9);
        geometries.push(leftCapGeom);
        const leftCap = new THREE.Mesh(leftCapGeom, fleshMat);
        leftCap.castShadow = true;
        leftCap.receiveShadow = true;
        leftCap.userData.steakId = piece.id;
        group.add(leftCap);
        hitMeshes.push(leftCap);

        group.add(buildVertebraRelief(species, u0, baseCenterX, -1, boneMat, marrowMat, geometries));
      }

      // Right (posterior, +X) organic cut face if not tail tip
      if (u1 < 0.99) {
        const rightCapGeom = buildCrossSectionCapGeometry(species, u1, baseCenterX, 1, 56, 9);
        geometries.push(rightCapGeom);
        const rightCap = new THREE.Mesh(rightCapGeom, fleshMat);
        rightCap.castShadow = true;
        rightCap.receiveShadow = true;
        rightCap.userData.steakId = piece.id;
        group.add(rightCap);
        hitMeshes.push(rightCap);

        group.add(buildVertebraRelief(species, u1, baseCenterX, 1, boneMat, marrowMat, geometries));
      }

      attachSpeciesAnatomicalDetails({
        species,
        uStart: u0,
        uEnd: u1,
        xOffset: baseCenterX,
        group,
        finMat,
        eyeSocketMat,
        eyeIrisMat,
        eyeGlossMat,
        jawSeamMat,
        geometries,
        hitMeshes,
        steakId: piece.id,
      });
    }

    group.position.set(baseCenterX, groundYOffset, 0);
    root.add(group);

    // Contact shadow grounding directly on slate plinth
    const midSec = sampleSpeciesSection(species, (u0 + u1) * 0.5);
    const segLen = Math.max(0.5, (u1 - u0) * cfg.bodyLength * 1.2);
    const shadowGeom = new THREE.PlaneGeometry(segLen, Math.max(0.6, midSec.halfW * 2.6));
    shadowGeom.rotateX(-Math.PI / 2);
    geometries.push(shadowGeom);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
    materials.push(shadowMat);
    const shadowMesh = new THREE.Mesh(shadowGeom, shadowMat);
    shadowMesh.position.set(baseCenterX, PLINTH_TOP_Y + 0.018, 0);
    root.add(shadowMesh);

    steaks.push({
      id: piece.id,
      pieceNumber: piece.pieceNumber,
      index,
      baseCenterX,
      filletSide,
      group,
      skinMesh,
      outlineMesh,
      outlineMaterial: outlineMat,
      skinMaterial: skinMat,
      fleshMaterial: fleshMat,
      shadowMesh,
    });
  });

  return {
    root,
    species,
    cutMode,
    steaks,
    hitMeshes,
    groundYOffset,
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      skinTex.dispose();
      fleshTex.dispose();
      finTex.dispose();
      irisTex.dispose();
      shadowTex.dispose();
    },
  };
}

/**
 * Builds the isolated, centered, enlarged 3D steak model directly from the EXACT same
 * organic steak geometry & physical PBR materials used on the complete fish.
 */
export function buildIsolatedSteakModel(params: {
  species: SpeciesTemplate;
  piece: FishPiece;
  cutMode: CutMode;
  maxAnisotropy: number;
}): IsolatedSteakBundle {
  const { species, piece, cutMode, maxAnisotropy } = params;
  const cfg = getSpeciesVisualConfig(species);

  const root = new THREE.Group();
  const steakGroup = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const skinTex = createSkinTextures(maxAnisotropy, species);
  const fleshTex = createFleshTextures(maxAnisotropy, species);
  const finTex = createFinTextures(maxAnisotropy, species);
  const irisTex = createEyeIrisTexture(maxAnisotropy);

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: skinTex.map,
    normalMap: skinTex.normalMap,
    normalScale: new THREE.Vector2(0.88, 0.88),
    roughnessMap: skinTex.roughnessMap,
    roughness: cfg.skinPalette.roughness,
    metalness: cfg.skinPalette.metalness,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
    iridescence: 0.42,
    iridescenceIOR: 1.38,
    envMapIntensity: 1.1,
  });

  const fleshMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: fleshTex.map,
    normalMap: fleshTex.normalMap,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: fleshTex.roughnessMap,
    roughness: 0.26,
    metalness: 0.0,
    clearcoat: 0.82,
    clearcoatRoughness: 0.15,
    sheen: 0.35,
    sheenRoughness: 0.52,
    sheenColor: new THREE.Color(cfg.fleshPalette.coreLight),
    envMapIntensity: 0.72,
  });

  const finMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: finTex.map,
    alphaMap: finTex.alphaMap,
    roughness: 0.3,
    metalness: 0.12,
    clearcoat: 0.72,
    transparent: true,
    opacity: 0.94,
    alphaTest: 0.08,
    side: THREE.DoubleSide,
  });

  const eyeSocketMat = new THREE.MeshStandardMaterial({ color: 0x162230, roughness: 0.4 });
  const eyeIrisMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: irisTex,
    roughness: 0.16,
    metalness: 0.48,
  });
  const eyeGlossMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.04,
    transparent: true,
    opacity: 0.34,
    clearcoat: 1.0,
    depthWrite: false,
  });
  const jawSeamMat = new THREE.MeshStandardMaterial({ color: 0x0a121c, roughness: 0.36 });
  const boneMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(cfg.fleshPalette.boneOuter),
    roughness: 0.26,
    metalness: 0.04,
  });
  const marrowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(cfg.fleshPalette.boneMarrow),
    roughness: 0.34,
    metalness: 0.02,
  });

  materials.push(
    skinMat,
    fleshMat,
    finMat,
    eyeSocketMat,
    eyeIrisMat,
    eyeGlossMat,
    jawSeamMat,
    boneMat,
    marrowMat,
  );

  const u0 = piece.uStart;
  const u1 = piece.uEnd;
  const baseCenterX = (speciesUToX(species, u0) + speciesUToX(species, u1)) * 0.5;
  const isFilletPiece = cutMode === 'boneless_fillet' && piece.zoneCategory === 'fillet';
  const filletSide: -1 | 1 = piece.pieceNumber % 2 === 0 ? 1 : -1;

  if (species === 'prawns') {
    const prawn = buildPrawnPortionGroup(
      baseCenterX,
      u0,
      u1,
      skinMat,
      finMat,
      jawSeamMat,
      geometries,
      piece.id,
      [],
    );
    steakGroup.add(prawn.group);
  } else if (isFilletPiece) {
    const { skinGeom, fleshGeom } = buildFilletHalfGeometry(
      species,
      u0,
      u1,
      baseCenterX,
      filletSide,
      18,
      32,
    );
    geometries.push(skinGeom, fleshGeom);
    steakGroup.add(new THREE.Mesh(skinGeom, skinMat));
    steakGroup.add(new THREE.Mesh(fleshGeom, fleshMat));
  } else {
    const skinGeom = buildSteakOuterSkinGeometry(species, u0, u1, baseCenterX, 14, 64, 1.0);
    geometries.push(skinGeom);
    const skinMesh = new THREE.Mesh(skinGeom, skinMat);
    skinMesh.castShadow = true;
    skinMesh.receiveShadow = true;
    steakGroup.add(skinMesh);

    if (u0 > 0.01) {
      const leftCapGeom = buildCrossSectionCapGeometry(species, u0, baseCenterX, -1, 64, 10);
      geometries.push(leftCapGeom);
      const leftCap = new THREE.Mesh(leftCapGeom, fleshMat);
      leftCap.castShadow = true;
      leftCap.receiveShadow = true;
      steakGroup.add(leftCap);
      steakGroup.add(buildVertebraRelief(species, u0, baseCenterX, -1, boneMat, marrowMat, geometries));
    }

    if (u1 < 0.99) {
      const rightCapGeom = buildCrossSectionCapGeometry(species, u1, baseCenterX, 1, 64, 10);
      geometries.push(rightCapGeom);
      const rightCap = new THREE.Mesh(rightCapGeom, fleshMat);
      rightCap.castShadow = true;
      rightCap.receiveShadow = true;
      steakGroup.add(rightCap);
      steakGroup.add(buildVertebraRelief(species, u1, baseCenterX, 1, boneMat, marrowMat, geometries));
    }

    attachSpeciesAnatomicalDetails({
      species,
      uStart: u0,
      uEnd: u1,
      xOffset: baseCenterX,
      group: steakGroup,
      finMat,
      eyeSocketMat,
      eyeIrisMat,
      eyeGlossMat,
      jawSeamMat,
      geometries,
      hitMeshes: [],
      steakId: piece.id,
    });
  }

  // Center exact bounding box at origin (0, 0, 0) and normalize visual size
  const box = new THREE.Box3().setFromObject(steakGroup);
  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);
  steakGroup.position.sub(center);

  const maxExtent = Math.max(size.x, size.y, size.z, 0.35);
  const normScale = 2.15 / maxExtent;
  steakGroup.scale.setScalar(normScale);
  root.add(steakGroup);

  const finalBox = new THREE.Box3().setFromObject(root);
  const finalSphere = new THREE.Sphere();
  finalBox.getBoundingSphere(finalSphere);

  return {
    root,
    species,
    pieceId: piece.id,
    boundingRadius: Math.max(0.75, finalSphere.radius),
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      skinTex.dispose();
      fleshTex.dispose();
      finTex.dispose();
      irisTex.dispose();
    },
  };
}
