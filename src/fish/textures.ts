import * as THREE from 'three';
import type { SpeciesTemplate } from '../shared/types';
import { getSpeciesVisualConfig } from './FishSpeciesConfig';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('2D canvas unavailable');
  return [c, ctx];
}

interface CachedPbrCanvases {
  col: HTMLCanvasElement;
  normal: HTMLCanvasElement;
  bmp: HTMLCanvasElement;
  rgh: HTMLCanvasElement;
}

interface CachedFinCanvases {
  col: HTMLCanvasElement;
  alp: HTMLCanvasElement;
}

const skinCanvasCache = new Map<SpeciesTemplate, CachedPbrCanvases>();
const fleshCanvasCache = new Map<SpeciesTemplate, CachedPbrCanvases>();
const finCanvasCache = new Map<SpeciesTemplate, CachedFinCanvases>();
let eyeIrisCanvasCache: HTMLCanvasElement | null = null;
let slateCanvasCache: CachedPbrCanvases | null = null;

function wrapPbrCanvases(
  cached: CachedPbrCanvases,
  maxAnisotropy: number,
  repeat = false,
): PbrTextureSet {
  const map = configureTexture(cached.col, true, maxAnisotropy, repeat);
  const normalMap = configureTexture(cached.normal, false, maxAnisotropy, repeat);
  const bumpMap = configureTexture(cached.bmp, false, maxAnisotropy, repeat);
  const roughnessMap = configureTexture(cached.rgh, false, maxAnisotropy, repeat);
  return {
    map,
    normalMap,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      normalMap.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function smoothNoise(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x: number, y: number, octaves = 4): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    val += amp * smoothNoise(x * freq, y * freq);
    freq *= 2.02;
    amp *= 0.5;
  }
  return val;
}

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

export interface FinTextureSet {
  map: THREE.CanvasTexture;
  alphaMap: THREE.CanvasTexture;
  dispose: () => void;
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeat = false,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.anisotropy = Math.min(8, Math.max(1, anisotropy));
  tex.needsUpdate = true;
  return tex;
}

/**
 * Converts a greyscale height canvas into a true tangent-space RGB Normal Map via Sobel operator.
 */
function heightCanvasToNormalCanvas(heightCanvas: HTMLCanvasElement, strength = 2.4): HTMLCanvasElement {
  const W = heightCanvas.width;
  const H = heightCanvas.height;
  const hCtx = heightCanvas.getContext('2d', { willReadFrequently: true })!;
  const hData = hCtx.getImageData(0, 0, W, H).data;

  const [nCanvas, nCtx] = makeCanvas(W, H);
  const nImg = nCtx.createImageData(W, H);
  const nd = nImg.data;

  const sample = (x: number, y: number) => {
    const cx = Math.max(0, Math.min(W - 1, x));
    const cy = Math.max(0, Math.min(H - 1, y));
    return hData[(cy * W + cx) * 4] / 255;
  };

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dX = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dY = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dZ = 1.0;

      const invLen = 1 / Math.hypot(dX, dY, dZ);
      const nx = -dX * invLen;
      const ny = -dY * invLen;
      const nz = dZ * invLen;

      const idx = (y * W + x) * 4;
      nd[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      nd[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      nd[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      nd[idx + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);
  return nCanvas;
}

/**
 * Generates high-resolution photorealistic species-specific wet marine fish skin albedo,
 * tangent-space normal map, bump map, and wet sheen roughness map.
 * UV convention: u = 0 (snout) -> 1 (tail); v = 0 (dorsal ridge), 0.5 (ventral belly), 1 (dorsal ridge).
 */
export function createSkinTextures(
  maxAnisotropy: number,
  species: SpeciesTemplate = 'kingfish',
): PbrTextureSet {
  const existing = skinCanvasCache.get(species);
  if (existing) {
    return wrapPbrCanvases(existing, maxAnisotropy, false);
  }

  const W = 1024;
  const H = 512;
  const cfg = getSpeciesVisualConfig(species);
  const pal = cfg.skinPalette;

  const [colCanvas, col] = makeCanvas(W, H);
  const [bmpCanvas, bmp] = makeCanvas(W, H);
  const [rghCanvas, rgh] = makeCanvas(W, H);

  // 1. Natural oceanic dorsal-to-ventral countershading gradient
  const bg = col.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0.0, pal.dorsalTop);
  bg.addColorStop(0.1, pal.dorsalMid);
  bg.addColorStop(0.22, pal.lateralUpper);
  bg.addColorStop(0.35, pal.flankSilver);
  bg.addColorStop(0.5, pal.bellyWhite);
  bg.addColorStop(0.65, pal.flankSilver);
  bg.addColorStop(0.78, pal.lateralUpper);
  bg.addColorStop(0.9, pal.dorsalMid);
  bg.addColorStop(1.0, pal.dorsalTop);
  col.fillStyle = bg;
  col.fillRect(0, 0, W, H);

  // 2. Organic biological skin pigment mottling (breaks up artificial CG gradients)
  const baseImg = col.getImageData(0, 0, W, H);
  const bd = baseImg.data;
  for (let y = 0; y < H; y++) {
    const vNorm = y / H;
    const dorsalMask = Math.max(0, 1 - Math.min(vNorm, 1 - vNorm) / 0.28);
    for (let x = 0; x < W; x++) {
      const idx = (y * W + x) * 4;
      const n1 = fbm(x * 0.015, y * 0.022, 2);
      const n2 = smoothNoise(x * 0.055 + 13, y * 0.055 + 7);
      const mottle = (n1 - 0.5) * (16 + dorsalMask * 16) + (n2 - 0.5) * 9;
      bd[idx] = Math.min(255, Math.max(0, bd[idx] + mottle * 0.92));
      bd[idx + 1] = Math.min(255, Math.max(0, bd[idx + 1] + mottle * 0.98));
      bd[idx + 2] = Math.min(255, Math.max(0, bd[idx + 2] + mottle * 1.06));
    }
  }
  col.putImageData(baseImg, 0, 0);

  // 3. Subtle iridescent guanine lateral sheen bands
  for (const flankCenter of [H * 0.27, H * 0.73]) {
    const sheen = col.createLinearGradient(0, flankCenter - 96, 0, flankCenter + 96);
    sheen.addColorStop(0, 'rgba(130, 180, 215, 0)');
    sheen.addColorStop(0.45, pal.lateralTint);
    sheen.addColorStop(0.55, 'rgba(230, 245, 255, 0.14)');
    sheen.addColorStop(1, 'rgba(130, 180, 215, 0)');
    col.fillStyle = sheen;
    col.fillRect(0, flankCenter - 96, W, 192);
  }

  // 4. Species-specific organic markings (feathered, never flat painted lines)
  if (cfg.stripePattern === 'kingfish_bars' || cfg.stripePattern === 'seer_chevrons') {
    const barCount = cfg.stripePattern === 'seer_chevrons' ? 32 : 26;
    for (let i = 0; i < barCount; i++) {
      const u = cfg.operculumU + 0.03 + (i / barCount) * (0.91 - cfg.operculumU);
      const x = u * W;
      const baseW = (cfg.stripePattern === 'seer_chevrons' ? 6 : 9) + hash2(i, 4) * 7;
      const depthSpan = 0.22 + hash2(i, 9) * 0.13;
      col.save();
      col.lineCap = 'round';
      for (const side of [-1, 1]) {
        // Soft outer penumbra + crisp inner bar core for realistic organic fish bars
        for (let pass = 0; pass < 2; pass++) {
          col.strokeStyle =
            pass === 0 ? 'rgba(22, 40, 58, 0.12)' : pal.barColor;
          col.lineWidth = pass === 0 ? baseW * 1.9 : baseW * 0.85;
          col.beginPath();
          for (let step = 0; step <= 10; step++) {
            const t = step / 10;
            const yNorm = side < 0 ? 0.045 + t * depthSpan : 0.955 - t * depthSpan;
            const wave =
              cfg.stripePattern === 'seer_chevrons'
                ? (t < 0.45 ? t * 18 : (1 - t) * 16) + Math.sin(t * Math.PI * 3 + i) * 3
                : Math.sin(t * Math.PI * 2.1 + i * 0.85) * 9 + (hash2(i, step) - 0.5) * 4;
            const px = x + wave;
            const py = yNorm * H;
            if (step === 0) col.moveTo(px, py);
            else col.lineTo(px, py);
          }
          col.stroke();
        }
      }
      col.restore();
    }
  } else if (cfg.stripePattern === 'mackerel_zebra') {
    for (let i = 0; i < 34; i++) {
      const u = 0.21 + (i / 34) * 0.72;
      const x = u * W;
      col.save();
      col.lineCap = 'round';
      for (const side of [-1, 1]) {
        col.strokeStyle = pal.barColor;
        col.lineWidth = 6 + hash2(i, 7) * 5;
        col.beginPath();
        for (let step = 0; step <= 8; step++) {
          const t = step / 8;
          const yNorm = side < 0 ? 0.02 + t * 0.23 : 0.98 - t * 0.23;
          const px = x + Math.sin(t * Math.PI * 2.6 + i * 1.1) * 11 - t * 18;
          const py = yNorm * H;
          if (step === 0) col.moveTo(px, py);
          else col.lineTo(px, py);
        }
        col.stroke();
      }
      col.restore();
    }
  } else if (cfg.stripePattern === 'tuna_gold_band') {
    // Authentic Yellowfin Tuna bright metallic golden lateral stripe + pale vertical ventral bars
    for (const cy of [H * 0.22, H * 0.78]) {
      const bandGrad = col.createLinearGradient(0, cy - 28, 0, cy + 28);
      bandGrad.addColorStop(0, 'rgba(245, 200, 62, 0)');
      bandGrad.addColorStop(0.5, pal.barColor);
      bandGrad.addColorStop(1, 'rgba(245, 200, 62, 0)');
      col.fillStyle = bandGrad;
      col.fillRect(W * 0.16, cy - 28, W * 0.76, 56);
    }
    // Faint silvery-white vertical belly bars characteristic of Thunnus albacares
    col.strokeStyle = 'rgba(240, 248, 255, 0.24)';
    col.lineWidth = 4;
    for (let i = 0; i < 18; i++) {
      const x = W * (0.28 + (i / 18) * 0.56);
      for (const side of [-1, 1]) {
        col.beginPath();
        const y0 = side < 0 ? H * 0.3 : H * 0.7;
        const y1 = side < 0 ? H * 0.46 : H * 0.54;
        col.moveTo(x, y0);
        col.quadraticCurveTo(x + 6, (y0 + y1) * 0.5, x - 4, y1);
        col.stroke();
      }
    }
  } else if (cfg.stripePattern === 'sardine_mirror') {
    // Golden operculum sheen + subtle blue-green flank stripe
    col.fillStyle = 'rgba(218, 184, 72, 0.24)';
    col.fillRect(W * 0.12, H * 0.16, W * 0.09, H * 0.68);
  } else if (cfg.stripePattern === 'pomfret_pearl') {
    // Opalescent mirror-silver sheen + subtle dorsal speckles
    for (const cy of [H * 0.34, H * 0.66]) {
      const pearl = col.createRadialGradient(W * 0.45, cy, 18, W * 0.45, cy, W * 0.36);
      pearl.addColorStop(0, 'rgba(255, 255, 255, 0.36)');
      pearl.addColorStop(1, 'rgba(255, 255, 255, 0)');
      col.fillStyle = pearl;
      col.fillRect(0, 0, W, H);
    }
    col.fillStyle = 'rgba(58, 74, 92, 0.18)';
    for (let i = 0; i < 240; i++) {
      const sx = W * (0.14 + hash2(i, 3) * 0.78);
      const sy = hash2(i, 7) < 0.5 ? H * (0.04 + hash2(i, 11) * 0.24) : H * (0.72 + hash2(i, 11) * 0.24);
      col.beginPath();
      col.arc(sx, sy, 1.4 + hash2(i, 15) * 1.4, 0, Math.PI * 2);
      col.fill();
    }
  } else if (cfg.stripePattern === 'prawn_bands') {
    for (let i = 0; i < 10; i++) {
      const x = (0.1 + i * 0.088) * W;
      col.fillStyle = pal.barColor;
      col.fillRect(x, 0, 22, H);
      col.fillStyle = 'rgba(255, 236, 224, 0.25)';
      col.fillRect(x + 22, 0, 10, H);
    }
  }

  // Initialize height & roughness maps
  bmp.fillStyle = '#808080';
  bmp.fillRect(0, 0, W, H);

  const rghGrad = rgh.createLinearGradient(0, 0, 0, H);
  rghGrad.addColorStop(0.0, '#3a3a3a');
  rghGrad.addColorStop(0.24, '#4c4c4c');
  rghGrad.addColorStop(0.5, '#686868');
  rghGrad.addColorStop(0.76, '#4c4c4c');
  rghGrad.addColorStop(1.0, '#3a3a3a');
  rgh.fillStyle = rghGrad;
  rgh.fillRect(0, 0, W, H);

  // 5. Realistic Imbricated Marine Scale Lattice (posterior to gill operculum only)
  const density = pal.scaleDensity;
  const scaleRx = Math.max(4.5, Math.round(7.4 / density));
  const scaleRy = Math.max(4.2, Math.round(6.6 / density));
  const stepX = scaleRx * 1.42;
  const stepY = scaleRy * 1.34;
  const scaleStartX = W * (cfg.operculumU + 0.008);

  for (let row = 0; row * stepY < H + stepY; row++) {
    const y = row * stepY;
    const xOffset = (row % 2) * (stepX * 0.5);
    const vNorm = y / H;
    const isFlank = (vNorm > 0.14 && vNorm < 0.45) || (vNorm > 0.55 && vNorm < 0.86);
    const isRohu = cfg.stripePattern === 'rohu_scales';

    for (let colIdx = 0; colIdx * stepX < W + stepX; colIdx++) {
      const x = colIdx * stepX + xOffset;
      if (x < scaleStartX) continue;

      const jitter = (hash2(colIdx, row) - 0.5) * 0.28;
      const tailScale = x > W * 0.78 ? Math.max(0.55, 1 - ((x - W * 0.78) / (W * 0.22)) * 0.42) : 1.0;
      const rx = scaleRx * tailScale;
      const ry = scaleRy * tailScale;

      const edgeAlpha = (isFlank ? 0.22 : 0.14) * (isRohu ? 1.65 : 1.0);
      const specAlpha = (isFlank ? 0.22 : 0.1) * (1 + jitter) * (isRohu ? 1.35 : 1.0);

      // Subtle overlapping scale crescent edge
      col.strokeStyle = `rgba(18, 30, 44, ${edgeAlpha.toFixed(3)})`;
      col.lineWidth = isRohu ? 1.45 : 0.95;
      col.beginPath();
      col.arc(x, y, rx * 0.74, -Math.PI * 0.46, Math.PI * 0.46);
      col.stroke();

      // Guanine silver-pearl specular fleck on anterior half of scale
      const fleckTint = hash2(colIdx * 1.9, row * 2.3) > 0.65 ? '220, 245, 255' : '248, 252, 255';
      col.fillStyle = `rgba(${fleckTint}, ${specAlpha.toFixed(3)})`;
      col.beginPath();
      col.ellipse(x - rx * 0.18, y, rx * 0.36, ry * 0.28, 0, 0, Math.PI * 2);
      col.fill();

      // Embossed height for normal map
      const bVal = Math.round(156 + jitter * 44);
      bmp.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bmp.beginPath();
      bmp.ellipse(x - rx * 0.12, y, rx * 0.48, ry * 0.4, 0, 0, Math.PI * 2);
      bmp.fill();

      bmp.strokeStyle = 'rgb(52,52,52)';
      bmp.lineWidth = isRohu ? 1.5 : 1.1;
      bmp.beginPath();
      bmp.arc(x, y, rx * 0.72, -Math.PI * 0.44, Math.PI * 0.44);
      bmp.stroke();

      // Glossy wet scale glint in roughness map
      if (hash2(colIdx * 3.1, row * 2.7) > 0.58) {
        rgh.fillStyle = 'rgba(26,26,26,0.46)';
        rgh.beginPath();
        rgh.ellipse(x - rx * 0.1, y, rx * 0.34, ry * 0.28, 0, 0, Math.PI * 2);
        rgh.fill();
      }
    }
  }

  // 6. Smooth Metallic Bony Head Plates, Cheek Highlight, Preoperculum & Curved Gill Operculum
  if (species !== 'prawns') {
    const headEnd = W * cfg.operculumU;
    const headGrad = col.createLinearGradient(0, 0, headEnd, 0);
    headGrad.addColorStop(0, 'rgba(18, 30, 44, 0.36)');
    headGrad.addColorStop(0.45, 'rgba(180, 205, 224, 0.08)');
    headGrad.addColorStop(0.88, 'rgba(218, 232, 244, 0.14)');
    headGrad.addColorStop(1.0, 'rgba(18, 28, 40, 0.0)');
    col.fillStyle = headGrad;
    col.fillRect(0, 0, headEnd, H);

    // Subtle smooth gloss on bony operculum cheek
    rgh.fillStyle = 'rgba(42, 42, 42, 0.48)';
    rgh.fillRect(0, 0, headEnd, H);

    for (const side of [-1, 1]) {
      const yTop = side < 0 ? H * 0.11 : H * 0.89;
      const yBot = side < 0 ? H * 0.44 : H * 0.56;
      const cx = W * cfg.operculumU;
      const ctrlX = W * (cfg.operculumU + 0.032);
      const midY = (yTop + yBot) * 0.5;

      // Primary curved bony gill cover highlight edge
      col.strokeStyle = 'rgba(232, 242, 250, 0.42)';
      col.lineWidth = 4.0;
      col.beginPath();
      col.moveTo(cx - 14, yTop);
      col.quadraticCurveTo(ctrlX - 5, midY, cx - 18, yBot);
      col.stroke();

      // Deep dark shadowed gill slit recess
      col.strokeStyle = 'rgba(10, 18, 28, 0.84)';
      col.lineWidth = 4.6;
      col.beginPath();
      col.moveTo(cx - 10, yTop);
      col.quadraticCurveTo(ctrlX, midY, cx - 14, yBot);
      col.stroke();

      // Delicate fresh crimson inner gill filament peek inside the slit
      col.strokeStyle = 'rgba(148, 34, 38, 0.48)';
      col.lineWidth = 2.0;
      col.beginPath();
      col.moveTo(cx - 7, yTop + (side < 0 ? 14 : -14));
      col.quadraticCurveTo(ctrlX + 2, midY, cx - 11, yBot - (side < 0 ? 14 : -14));
      col.stroke();

      // Secondary curved preoperculum cheek crease forward of main gill cover
      const preX = W * (cfg.operculumU - 0.044);
      col.strokeStyle = 'rgba(24, 38, 52, 0.34)';
      col.lineWidth = 2.4;
      col.beginPath();
      col.moveTo(preX - 6, yTop + (side < 0 ? 22 : -22));
      col.quadraticCurveTo(preX + 16, midY, preX - 18, yBot - (side < 0 ? 18 : -18));
      col.stroke();

      // Deep groove in height map -> crisp 3D normal crease!
      bmp.strokeStyle = 'rgb(218,218,218)';
      bmp.lineWidth = 7;
      bmp.beginPath();
      bmp.moveTo(cx - 14, yTop);
      bmp.quadraticCurveTo(ctrlX - 5, midY, cx - 18, yBot);
      bmp.stroke();

      bmp.strokeStyle = 'rgb(16,16,16)';
      bmp.lineWidth = 6.5;
      bmp.beginPath();
      bmp.moveTo(cx - 9, yTop);
      bmp.quadraticCurveTo(ctrlX + 1, midY, cx - 13, yBot);
      bmp.stroke();

      // Subtle maxillary jaw line extending smoothly back below the eye
      const jawY = side < 0 ? H * 0.31 : H * 0.69;
      const mouthTipY = side < 0 ? H * 0.28 : H * 0.72;
      col.strokeStyle = 'rgba(14, 22, 32, 0.72)';
      col.lineWidth = 3.2;
      col.beginPath();
      col.moveTo(W * 0.008, mouthTipY);
      col.quadraticCurveTo(W * 0.048, jawY + (side < 0 ? 8 : -8), W * 0.095, jawY + (side < 0 ? 14 : -14));
      col.stroke();

      bmp.strokeStyle = 'rgb(24,24,24)';
      bmp.lineWidth = 4;
      bmp.beginPath();
      bmp.moveTo(W * 0.008, mouthTipY);
      bmp.quadraticCurveTo(W * 0.048, jawY + (side < 0 ? 8 : -8), W * 0.095, jawY + (side < 0 ? 14 : -14));
      bmp.stroke();

      // Tiny nostril pit ahead of eye
      const nosX = W * (cfg.eyeOffsetU * 0.56);
      const nosY = side < 0 ? H * 0.165 : H * 0.835;
      col.fillStyle = 'rgba(12, 20, 30, 0.72)';
      col.beginPath();
      col.ellipse(nosX, nosY, 4.5, 2.5, side * 0.25, 0, Math.PI * 2);
      col.fill();
    }
  }

  // 7. Delicate Anatomical Lateral Line Seam
  for (const side of [-1, 1]) {
    col.save();
    col.strokeStyle = 'rgba(44, 66, 86, 0.42)';
    col.lineWidth = 1.9;
    bmp.strokeStyle = 'rgb(60,60,60)';
    bmp.lineWidth = 2.4;
    for (const ctx of [col, bmp]) {
      ctx.beginPath();
      for (let i = 0; i <= 48; i++) {
        const u = cfg.operculumU + (i / 48) * (0.97 - cfg.operculumU);
        const px = u * W;
        const dip = u < 0.56 ? Math.sin(((u - cfg.operculumU) / (0.56 - cfg.operculumU)) * Math.PI) * 0.036 : 0;
        const vLine = side < 0 ? 0.23 + dip : 0.77 - dip;
        const py = vLine * H;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    col.restore();
  }

  // 8. Freshly Caught Wet Mucus & Water-Droplet Micro-Sheen in Roughness Map
  for (let i = 0; i < 520; i++) {
    const x = hash2(i, 11) * W;
    const y = hash2(i, 29) * H;
    const rad = 6 + hash2(i, 53) * 26;
    const g = rgh.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, 'rgba(18,18,18,0.28)');
    g.addColorStop(1, 'rgba(18,18,18,0)');
    rgh.fillStyle = g;
    rgh.beginPath();
    rgh.arc(x, y, rad, 0, Math.PI * 2);
    rgh.fill();
  }

  const normalCanvas = heightCanvasToNormalCanvas(bmpCanvas, 2.35);
  const cached: CachedPbrCanvases = {
    col: colCanvas,
    normal: normalCanvas,
    bmp: bmpCanvas,
    rgh: rghCanvas,
  };
  skinCanvasCache.set(species, cached);
  return wrapPbrCanvases(cached, maxAnisotropy, false);
}

/**
 * Generates photorealistic moist raw cross-sectional fish steak flesh textures (768×768).
 * Features authentic butterfly epaxial/hypaxial W-shaped myomere muscle whorls (ZERO straight ruler lines!),
 * translucent collagen fascia, lateral dark-red myoglobin bloodline wedges, gutted belly-cavity arch,
 * outer dermal skin band with subcutaneous fat rim, and organic vertebra + haemal blood vessel + pin-bone cues.
 */
export function createFleshTextures(
  maxAnisotropy: number,
  species: SpeciesTemplate = 'kingfish',
): PbrTextureSet {
  const existing = fleshCanvasCache.get(species);
  if (existing) {
    return wrapPbrCanvases(existing, maxAnisotropy, false);
  }

  const S = 512;
  const cx = S * 0.5;
  const cy = S * 0.5;
  const cfg = getSpeciesVisualConfig(species);
  const fp = cfg.fleshPalette;

  const [colCanvas, col] = makeCanvas(S, S);
  const [bmpCanvas, bmp] = makeCanvas(S, S);
  const [rghCanvas, rgh] = makeCanvas(S, S);

  // 1. Rich moist raw fish meat radial gradient
  const baseGrad = col.createRadialGradient(cx, cy - 26, 16, cx, cy, S * 0.52);
  baseGrad.addColorStop(0.0, fp.coreLight);
  baseGrad.addColorStop(0.35, fp.coreMid);
  baseGrad.addColorStop(0.72, fp.coreDeep);
  baseGrad.addColorStop(0.91, fp.outerRim);
  baseGrad.addColorStop(1.0, cfg.skinPalette.dorsalMid);
  col.fillStyle = baseGrad;
  col.fillRect(0, 0, S, S);

  bmp.fillStyle = '#808080';
  bmp.fillRect(0, 0, S, S);
  rgh.fillStyle = '#444444';
  rgh.fillRect(0, 0, S, S);

  // 2. Organic Butterfly Myomere Muscle Whorls + Fibrous Grain (Pixel-Level Procedural Anatomy)
  const imgData = col.getImageData(0, 0, S, S);
  const bmpData = bmp.getImageData(0, 0, S, S);
  const rghData = rgh.getImageData(0, 0, S, S);
  const d = imgData.data;
  const bd = bmpData.data;
  const rd = rghData.data;

  // Spine center sits slightly dorsal (upper) of geometric center in real fish steaks
  const spineNy = -0.06;

  for (let py = 0; py < S; py++) {
    const ny = (py - cy) / (S * 0.5);
    for (let px = 0; px < S; px++) {
      const nx = (px - cx) / (S * 0.5);
      const idx = (py * S + px) * 4;

      const absX = Math.abs(nx);
      const dy = ny - spineNy;

      // Multi-scale organic warp so fascia lines look genuinely biological, never mathematical circles
      const warp1 = fbm(px * 0.032, py * 0.032, 2) - 0.5;
      const warp2 = smoothNoise(px * 0.095 + 19, py * 0.095 + 11) - 0.5;

      // Four anatomical muscle-lobe focal centers (paired dorsal epaxial loins & ventral hypaxial flanks)
      const isUpper = dy < 0;
      const lobeCx = 0.25;
      const lobeCy = isUpper ? -0.34 : 0.28;
      const dLobe = Math.hypot((absX - lobeCx) * 1.15, (dy - lobeCy) * 0.92);
      const dSpine = Math.hypot(nx * 1.1, dy * 0.95);

      // Blend lobe whorls with body-contour concentric myomeres
      const field = dLobe * 0.62 + dSpine * 0.44 + warp1 * 0.14 + warp2 * 0.035;
      const myomerePhase = field * 12.5;
      // Sharp thin pale translucent collagen fascia lines between plump moist muscle bands
      const fascia = Math.pow(0.5 + 0.5 * Math.cos(myomerePhase * Math.PI * 2), 14);
      // Fine parallel muscle fiber striations inside each myomere band
      const fiber = Math.sin((absX * 42 + dy * 18 + warp1 * 6) * Math.PI) * 0.5 + 0.5;

      // Natural organic dark-red lateral myoglobin wedge near left/right skin edge
      const flankDist = Math.hypot((absX - 0.78) * 1.65, (dy + 0.03) * 1.25 + warp1 * 0.16);
      const bloodMask = Math.max(0, 1 - flankDist / 0.52);
      const bloodFactor = Math.pow(bloodMask, 2.2) * (species === 'tuna' ? 0.62 : 0.46);

      // Subtle translucent white dorsal & lateral connective septum (soft organic wave, NOT straight line!)
      const septumH = Math.exp(-Math.pow((dy + warp1 * 0.07) / 0.022, 2)) * Math.min(1, dSpine * 2.2);
      const septumV = Math.exp(-Math.pow((nx + warp1 * 0.055) / 0.018, 2)) * (dy < 0.05 ? 1 : 0.35);
      const septum = Math.min(1, (septumH + septumV) * 0.55);

      // Apply shading
      const grain = warp1 * 18 + warp2 * 14 + (fiber - 0.5) * 7;
      let r = d[idx] + grain;
      let g = d[idx + 1] + grain * 0.85;
      let b = d[idx + 2] + grain * 0.78;

      // Dark red bloodline muscle tint
      r = r * (1 - bloodFactor) + 104 * bloodFactor;
      g = g * (1 - bloodFactor) + 34 * bloodFactor;
      b = b * (1 - bloodFactor) + 34 * bloodFactor;

      // Translucent pale-pink/ivory collagen fascia & myosepta
      const brightLine = Math.min(1, fascia * 0.75 + septum * 0.65);
      r = r + (252 - r) * brightLine * 0.42;
      g = g + (240 - g) * brightLine * 0.42;
      b = b + (234 - b) * brightLine * 0.4;

      d[idx] = Math.min(255, Math.max(0, r));
      d[idx + 1] = Math.min(255, Math.max(0, g));
      d[idx + 2] = Math.min(255, Math.max(0, b));

      // Heightfield: plump raised muscle bundles separated by slightly recessed fascia grooves
      const bv = Math.min(255, Math.max(0, 136 + warp2 * 36 + (fiber - 0.5) * 14 - fascia * 38 - septum * 28));
      bd[idx] = bd[idx + 1] = bd[idx + 2] = bv;

      // Moist raw flesh roughness (glistening wet highlights on curved muscle bundles)
      const rv = Math.min(255, Math.max(24, 62 + warp1 * 38 - fascia * 18));
      rd[idx] = rd[idx + 1] = rd[idx + 2] = rv;
    }
  }
  col.putImageData(imgData, 0, 0);
  bmp.putImageData(bmpData, 0, 0);
  rgh.putImageData(rghData, 0, 0);

  // 3. Subcutaneous Silver-Fat Rim & Outer Skin Margin
  col.strokeStyle = 'rgba(248, 240, 232, 0.55)';
  col.lineWidth = 10;
  col.beginPath();
  col.arc(cx, cy, S * 0.472, 0, Math.PI * 2);
  col.stroke();

  col.strokeStyle = cfg.skinPalette.dorsalTop;
  col.lineWidth = 13;
  col.beginPath();
  col.arc(cx, cy, S * 0.49, 0, Math.PI * 2);
  col.stroke();

  // 4. Organic Gutted Ventral Belly Cavity Arch (in lower half — authentic fishmonger steak detail)
  const bellyY = cy + S * 0.21;
  col.save();
  const bellyGrad = col.createRadialGradient(cx, bellyY, 8, cx, bellyY, S * 0.17);
  bellyGrad.addColorStop(0, 'rgba(72, 24, 28, 0.52)');
  bellyGrad.addColorStop(0.55, 'rgba(138, 66, 62, 0.28)');
  bellyGrad.addColorStop(0.85, 'rgba(224, 214, 212, 0.22)');
  bellyGrad.addColorStop(1, 'rgba(138, 66, 62, 0)');
  col.fillStyle = bellyGrad;
  col.beginPath();
  col.ellipse(cx, bellyY, S * 0.125, S * 0.165, 0, 0, Math.PI * 2);
  col.fill();

  // Delicate curved rib-cage lining around upper belly arch
  col.strokeStyle = 'rgba(246, 238, 228, 0.44)';
  col.lineWidth = 2.4;
  col.beginPath();
  col.arc(cx, bellyY + S * 0.03, S * 0.115, Math.PI * 1.15, Math.PI * 1.85);
  col.stroke();

  bmp.fillStyle = 'rgba(72, 72, 72, 0.55)';
  bmp.beginPath();
  bmp.ellipse(cx, bellyY, S * 0.105, S * 0.14, 0, 0, Math.PI * 2);
  bmp.fill();
  col.restore();

  // 5. Organic Central Spine Vertebra, Haemal Blood Vessel & Curved Pin-Bone Rays
  const boneY = cy + spineNy * S * 0.5;
  const boneR = S * 0.056;

  // Delicate naturally curved fine pin-bones (NOT rigid straight spokes)
  col.strokeStyle = 'rgba(246, 240, 230, 0.52)';
  col.lineWidth = 1.6;
  for (const side of [-1, 1]) {
    col.beginPath();
    col.moveTo(cx + side * boneR * 0.85, boneY - 4);
    col.quadraticCurveTo(cx + side * S * 0.14, boneY - S * 0.04, cx + side * S * 0.26, boneY - S * 0.01);
    col.stroke();

    col.beginPath();
    col.moveTo(cx + side * boneR * 0.75, boneY + boneR * 0.55);
    col.quadraticCurveTo(cx + side * S * 0.11, boneY + S * 0.11, cx + side * S * 0.16, boneY + S * 0.24);
    col.stroke();
  }

  // Deep moist tissue halo around spine
  const halo = col.createRadialGradient(cx, boneY, boneR * 0.7, cx, boneY, boneR * 1.85);
  halo.addColorStop(0, 'rgba(98, 28, 28, 0.56)');
  halo.addColorStop(1, 'rgba(98, 28, 28, 0)');
  col.fillStyle = halo;
  col.beginPath();
  col.arc(cx, boneY, boneR * 1.85, 0, Math.PI * 2);
  col.fill();

  // Calcified pearl-ivory vertebra body
  const boneGrad = col.createRadialGradient(cx - 4, boneY - 4, 2, cx, boneY, boneR);
  boneGrad.addColorStop(0, '#fcf8f0');
  boneGrad.addColorStop(0.75, fp.boneOuter);
  boneGrad.addColorStop(1, '#cfc2ad');
  col.fillStyle = boneGrad;
  col.beginPath();
  col.arc(cx, boneY, boneR, 0, Math.PI * 2);
  col.fill();

  // Inner dark crimson spinal marrow dot
  col.fillStyle = fp.boneMarrow;
  col.beginPath();
  col.arc(cx, boneY, boneR * 0.38, 0, Math.PI * 2);
  col.fill();

  // Tiny crimson haemal aorta dot directly below vertebra (authentic fish anatomy!)
  col.fillStyle = 'rgba(112, 22, 26, 0.88)';
  col.beginPath();
  col.arc(cx, boneY + boneR * 1.18, boneR * 0.24, 0, Math.PI * 2);
  col.fill();

  // Height & wet specular for bone
  bmp.fillStyle = '#f0f0f0';
  bmp.beginPath();
  bmp.arc(cx, boneY, boneR, 0, Math.PI * 2);
  bmp.fill();
  bmp.fillStyle = '#3c3c3c';
  bmp.beginPath();
  bmp.arc(cx, boneY, boneR * 0.36, 0, Math.PI * 2);
  bmp.fill();

  rgh.fillStyle = '#2c2c2c';
  rgh.beginPath();
  rgh.arc(cx, boneY, boneR, 0, Math.PI * 2);
  rgh.fill();

  const normalCanvas = heightCanvasToNormalCanvas(bmpCanvas, 2.1);
  const cached: CachedPbrCanvases = {
    col: colCanvas,
    normal: normalCanvas,
    bmp: bmpCanvas,
    rgh: rghCanvas,
  };
  fleshCanvasCache.set(species, cached);
  return wrapPbrCanvases(cached, maxAnisotropy, false);
}

/**
 * Generates a realistic metallic radial-striated marine fish iris texture (256×256).
 */
export function createEyeIrisTexture(maxAnisotropy: number): THREE.CanvasTexture {
  if (eyeIrisCanvasCache) {
    return configureTexture(eyeIrisCanvasCache, true, maxAnisotropy);
  }
  const S = 256;
  const cx = S * 0.5;
  const cy = S * 0.5;
  const [canvas, ctx] = makeCanvas(S, S);

  // Metallic silver-champagne iris ring
  const bg = ctx.createRadialGradient(cx, cy, S * 0.2, cx, cy, S * 0.5);
  bg.addColorStop(0.0, '#04070c');
  bg.addColorStop(0.42, '#070b12');
  bg.addColorStop(0.47, '#c7b88c');
  bg.addColorStop(0.64, '#e5e0cf');
  bg.addColorStop(0.84, '#b8c0c8');
  bg.addColorStop(0.95, '#3b4a58');
  bg.addColorStop(1.0, '#141e2a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, S, S);

  // Fine radial metallic iris fibers
  for (let i = 0; i < 90; i++) {
    const ang = (i / 90) * Math.PI * 2;
    const len0 = S * 0.24;
    const len1 = S * (0.43 + hash2(i, 5) * 0.05);
    ctx.strokeStyle =
      i % 2 === 0 ? 'rgba(255, 250, 232, 0.22)' : 'rgba(42, 54, 68, 0.24)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * len0, cy + Math.sin(ang) * len0);
    ctx.lineTo(cx + Math.cos(ang) * len1, cy + Math.sin(ang) * len1);
    ctx.stroke();
  }

  // Deep glossy jet-black pupil + tiny crisp catchlight hint
  ctx.fillStyle = '#03060a';
  ctx.beginPath();
  ctx.arc(cx, cy, S * 0.235, 0, Math.PI * 2);
  ctx.fill();

  // Subtle dorsal eyelid shadow across top of eye
  const brow = ctx.createLinearGradient(0, 0, 0, S * 0.45);
  brow.addColorStop(0, 'rgba(10, 18, 28, 0.52)');
  brow.addColorStop(1, 'rgba(10, 18, 28, 0)');
  ctx.fillStyle = brow;
  ctx.fillRect(0, 0, S, S * 0.45);

  eyeIrisCanvasCache = canvas;
  return configureTexture(canvas, true, maxAnisotropy);
}

/**
 * Generates high-resolution translucent rayed fin textures (`map` + `alphaMap`)
 * with fleshy opaque bases, delicate bony fin rays, and scalloped semi-translucent trailing edges.
 * UV convention: u = chord position (0 = leading edge -> 1 = trailing edge), v = span (0 = body root -> 1 = fin tip).
 */
export function createFinTextures(
  maxAnisotropy: number,
  species: SpeciesTemplate = 'kingfish',
): FinTextureSet {
  const existing = finCanvasCache.get(species);
  if (existing) {
    const map = configureTexture(existing.col, true, maxAnisotropy);
    const alphaMap = configureTexture(existing.alp, false, maxAnisotropy);
    return {
      map,
      alphaMap,
      dispose: () => {
        map.dispose();
        alphaMap.dispose();
      },
    };
  }
  const W = 384;
  const H = 384;
  const cfg = getSpeciesVisualConfig(species);
  const [colCanvas, col] = makeCanvas(W, H);
  const [alpCanvas, alp] = makeCanvas(W, H);

  // Color gradient: fleshy body pigment at root (v=0 -> y=H) fading to delicate smoky/tinted tip (v=1 -> y=0)
  const cg = col.createLinearGradient(0, H, 0, 0);
  cg.addColorStop(0.0, cfg.skinPalette.dorsalMid);
  cg.addColorStop(0.32, cfg.finAccentHex);
  cg.addColorStop(0.75, cfg.skinPalette.lateralUpper);
  cg.addColorStop(1.0, 'rgba(218, 228, 236, 0.92)');
  col.fillStyle = cg;
  col.fillRect(0, 0, W, H);

  // Alpha gradient: opaque fleshy root -> semi-translucent delicate membrane toward tip
  const ag = alp.createLinearGradient(0, H, 0, 0);
  ag.addColorStop(0.0, '#ffffff');
  ag.addColorStop(0.28, '#e8e8e8');
  ag.addColorStop(0.72, '#b8b8b8');
  ag.addColorStop(0.94, '#888888');
  ag.addColorStop(1.0, '#444444');
  alp.fillStyle = ag;
  alp.fillRect(0, 0, W, H);

  // Bony fin rays fanning gracefully from root to tip (both color contrast & higher alpha opacity!)
  const rayCount = 32;
  for (let i = 0; i < rayCount; i++) {
    const t = i / (rayCount - 1);
    const x0 = t * W;
    const x1 = x0 + (t - 0.35) * 44;

    col.strokeStyle = i < 4 ? 'rgba(22, 34, 48, 0.58)' : 'rgba(20, 32, 46, 0.36)';
    col.lineWidth = i < 3 ? 4.5 : 2.6;
    col.beginPath();
    col.moveTo(x0, H);
    col.quadraticCurveTo((x0 + x1) * 0.5, H * 0.45, x1, 0);
    col.stroke();

    col.strokeStyle = 'rgba(235, 244, 252, 0.24)';
    col.lineWidth = 1.3;
    col.beginPath();
    col.moveTo(x0 + 2, H);
    col.quadraticCurveTo((x0 + x1) * 0.5 + 2, H * 0.45, x1 + 2, 0);
    col.stroke();

    // Fin rays are more opaque than thin webbing between rays
    alp.strokeStyle = '#f2f2f2';
    alp.lineWidth = i < 3 ? 5.2 : 3.2;
    alp.beginPath();
    alp.moveTo(x0, H);
    alp.quadraticCurveTo((x0 + x1) * 0.5, H * 0.45, x1, 0);
    alp.stroke();
  }

  finCanvasCache.set(species, { col: colCanvas, alp: alpCanvas });
  const map = configureTexture(colCanvas, true, maxAnisotropy);
  const alphaMap = configureTexture(alpCanvas, false, maxAnisotropy);

  return {
    map,
    alphaMap,
    dispose: () => {
      map.dispose();
      alphaMap.dispose();
    },
  };
}

/**
 * Legacy helper alias retained for backwards compatibility.
 */
export function createFinTexture(
  maxAnisotropy: number,
  species: SpeciesTemplate = 'kingfish',
): THREE.CanvasTexture {
  return createFinTextures(maxAnisotropy, species).map;
}

/**
 * Generates dark obsidian honed coastal slate plinth textures with subtle wet specular sheen.
 */
export function createSlateTextures(maxAnisotropy: number): PbrTextureSet {
  if (slateCanvasCache) {
    return wrapPbrCanvases(slateCanvasCache, maxAnisotropy, true);
  }
  const S = 256;
  const [colCanvas, col] = makeCanvas(S, S);
  const [bmpCanvas, bmp] = makeCanvas(S, S);
  const [rghCanvas, rgh] = makeCanvas(S, S);

  const cImg = col.createImageData(S, S);
  const bImg = bmp.createImageData(S, S);
  const rImg = rgh.createImageData(S, S);
  const cd = cImg.data;
  const bd = bImg.data;
  const rd = rImg.data;

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const idx = (y * S + x) * 4;
      const n = fbm(x * 0.044, y * 0.024, 3);
      const fine = smoothNoise(x * 0.24 + 12, y * 0.24 + 4);
      const wetPatch = fbm(x * 0.03 + 31, y * 0.03 + 19, 2);

      // Deep dark obsidian-charcoal seafood photography slate
      cd[idx] = Math.min(255, 6 + n * 10 + fine * 4);
      cd[idx + 1] = Math.min(255, 11 + n * 13 + fine * 5);
      cd[idx + 2] = Math.min(255, 17 + n * 16 + fine * 6);
      cd[idx + 3] = 255;

      const bv = Math.min(255, Math.max(0, 114 + n * 44 + (fine - 0.5) * 28));
      bd[idx] = bd[idx + 1] = bd[idx + 2] = bv;
      bd[idx + 3] = 255;

      // Natural dark slate with subtle damp matte-satin sheen
      const rv = Math.min(255, Math.max(115, 205 - Math.max(0, wetPatch - 0.45) * 110 + (n - 0.5) * 32));
      rd[idx] = rd[idx + 1] = rd[idx + 2] = rv;
      rd[idx + 3] = 255;
    }
  }
  col.putImageData(cImg, 0, 0);
  bmp.putImageData(bImg, 0, 0);
  rgh.putImageData(rImg, 0, 0);

  const normalCanvas = heightCanvasToNormalCanvas(bmpCanvas, 1.3);
  slateCanvasCache = {
    col: colCanvas,
    normal: normalCanvas,
    bmp: bmpCanvas,
    rgh: rghCanvas,
  };
  return wrapPbrCanvases(slateCanvasCache, maxAnisotropy, true);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const S = 128;
  const [canvas, ctx] = makeCanvas(S, S);
  const g = ctx.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(1, 5, 12, 0.84)');
  g.addColorStop(0.55, 'rgba(1, 5, 12, 0.42)');
  g.addColorStop(1, 'rgba(1, 5, 12, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
