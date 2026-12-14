export interface CrossSectionSample {
  /** Longitudinal world X coordinate before steak gap offsets */
  x: number;
  /** Dorsal (top) Y boundary */
  yTop: number;
  /** Ventral (bottom) Y boundary */
  yBottom: number;
  /** Vertical centerline Y */
  yCenter: number;
  /** Vertical half-height */
  halfHeight: number;
  /** Lateral half-width (Z axis) */
  halfWidth: number;
}

export interface ContourPoint {
  y: number;
  z: number;
}

export interface SteakInterval {
  index: number; // 0..9
  number: number; // 1..10
  uStart: number;
  uEnd: number;
  hasLeftCutFace: boolean;
  hasRightCutFace: boolean;
  hasBellyCavity: boolean;
}

/**
 * Total anatomical body length from snout tip (u = 0) to caudal peduncle end (u = 1),
 * excluding the projecting forked caudal tail fin.
 */
export const FISH_BODY_LENGTH = 7.8;

/**
 * Small visible slice gap in assembled mode so every steak reads as an independent cut
 * while preserving the complete assembled fish silhouette.
 */
export const ASSEMBLED_SLICE_GAP = 0.036;

/**
 * Generous slice gap in exploded mode to clearly reveal every cross-section cut surface.
 */
export const EXPLODED_SLICE_GAP = 0.36;

/**
 * Visual X-shift so the whole fish (including the forked tail fin on the +X right)
 * stays visually balanced at world X = 0.
 */
export const FISH_VISUAL_CENTER_SHIFT_X = -0.32;

/**
 * 10 cross-section steak intervals partitioning u in [0, 1] strictly from head (left) to tail (right).
 */
export const STEAK_INTERVALS: readonly SteakInterval[] = [
  { index: 0, number: 1, uStart: 0.0, uEnd: 0.175, hasLeftCutFace: false, hasRightCutFace: true, hasBellyCavity: true },
  { index: 1, number: 2, uStart: 0.175, uEnd: 0.255, hasLeftCutFace: true, hasRightCutFace: true, hasBellyCavity: true },
  { index: 2, number: 3, uStart: 0.255, uEnd: 0.335, hasLeftCutFace: true, hasRightCutFace: true, hasBellyCavity: true },
  { index: 3, number: 4, uStart: 0.335, uEnd: 0.42, hasLeftCutFace: true, hasRightCutFace: true, hasBellyCavity: true },
  { index: 4, number: 5, uStart: 0.42, uEnd: 0.505, hasLeftCutFace: true, hasRightCutFace: true, hasBellyCavity: true },
  { index: 5, number: 6, uStart: 0.505, uEnd: 0.59, hasLeftCutFace: true, hasRightCutFace: true, hasBellyCavity: false },
  { index: 6, number: 7, uStart: 0.59, uEnd: 0.675, hasLeftCutFace: true, hasRightCutFace: true, hasBellyCavity: false },
  { index: 7, number: 8, uStart: 0.675, uEnd: 0.76, hasLeftCutFace: true, hasRightCutFace: true, hasBellyCavity: false },
  { index: 8, number: 9, uStart: 0.76, uEnd: 0.845, hasLeftCutFace: true, hasRightCutFace: true, hasBellyCavity: false },
  { index: 9, number: 10, uStart: 0.845, uEnd: 1.0, hasLeftCutFace: true, hasRightCutFace: false, hasBellyCavity: false },
];

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Evaluates a Catmull-Rom-like smooth cubic interpolation over sorted (u, value) control points.
 */
function samplePiecewiseSmooth(u: number, knots: ReadonlyArray<readonly [number, number]>): number {
  const t = clamp01(u);
  if (t <= knots[0][0]) return knots[0][1];
  if (t >= knots[knots.length - 1][0]) return knots[knots.length - 1][1];

  let seg = 0;
  for (let i = 0; i < knots.length - 1; i++) {
    if (t >= knots[i][0] && t <= knots[i + 1][0]) {
      seg = i;
      break;
    }
  }

  const [u0, v0] = knots[seg];
  const [u1, v1] = knots[seg + 1];
  const localT = (t - u0) / (u1 - u0);

  // Monotone-friendly Hermite tangents to prevent unnatural ringing in silhouette
  const prev = knots[Math.max(0, seg - 1)];
  const next = knots[Math.min(knots.length - 1, seg + 2)];

  const m0 = seg === 0 ? (v1 - v0) / (u1 - u0) : (v1 - prev[1]) / (u1 - prev[0]);
  const m1 = seg === knots.length - 2 ? (v1 - v0) / (u1 - u0) : (next[1] - v0) / (next[0] - u0);

  const du = u1 - u0;
  const s = localT;
  const s2 = s * s;
  const s3 = s2 * s;

  const h00 = 2 * s3 - 3 * s2 + 1;
  const h10 = s3 - 2 * s2 + s;
  const h01 = -2 * s3 + 3 * s2;
  const h11 = s3 - s2;

  return h00 * v0 + h10 * du * m0 + h01 * v1 + h11 * du * m1;
}

/**
 * Anatomical dorsal ridge silhouette (Indian Kingfish / Surmai — Scomberomorus commerson).
 * Sleek pointed snout rising smoothly to a broad fusiform shoulder, then tapering gracefully to the caudal peduncle.
 */
const DORSAL_KNOTS: ReadonlyArray<readonly [number, number]> = [
  [0.0, 0.04],
  [0.03, 0.21],
  [0.09, 0.43],
  [0.175, 0.65],
  [0.26, 0.78],
  [0.36, 0.85],
  [0.48, 0.83],
  [0.6, 0.72],
  [0.72, 0.54],
  [0.83, 0.33],
  [0.92, 0.175],
  [0.97, 0.13],
  [1.0, 0.125],
];

/**
 * Anatomical ventral belly silhouette.
 */
const VENTRAL_KNOTS: ReadonlyArray<readonly [number, number]> = [
  [0.0, -0.02],
  [0.03, -0.17],
  [0.09, -0.36],
  [0.175, -0.58],
  [0.26, -0.73],
  [0.37, -0.82],
  [0.49, -0.80],
  [0.61, -0.68],
  [0.73, -0.49],
  [0.84, -0.30],
  [0.92, -0.165],
  [0.97, -0.125],
  [1.0, -0.12],
];

/**
 * Lateral half-width profile along the body.
 * Surmai has a plump, meaty oval cross-section (approx 0.64 width-to-height ratio in prime loin,
 * becoming almost circular around the pre-tail medallions and slightly keeled at the peduncle).
 */
const WIDTH_KNOTS: ReadonlyArray<readonly [number, number]> = [
  [0.0, 0.02],
  [0.03, 0.14],
  [0.09, 0.29],
  [0.175, 0.43],
  [0.26, 0.51],
  [0.37, 0.55],
  [0.49, 0.53],
  [0.61, 0.45],
  [0.73, 0.35],
  [0.84, 0.24],
  [0.92, 0.15],
  [0.97, 0.12],
  [1.0, 0.105],
];

/**
 * Samples the anatomical cross-section bounds at normalized position u in [0, 1].
 */
export function sampleFishSection(u: number): CrossSectionSample {
  const t = clamp01(u);

  // Smooth rounded nose taper right at the very tip so snout is organic, not flat
  const noseRound = t < 0.025 ? Math.sqrt(t / 0.025) : 1.0;

  const rawTop = samplePiecewiseSmooth(t, DORSAL_KNOTS);
  const rawBottom = samplePiecewiseSmooth(t, VENTRAL_KNOTS);
  const rawWidth = samplePiecewiseSmooth(t, WIDTH_KNOTS);

  const yMidBase = 0.01 * (1 - t);
  const yTop = yMidBase + (rawTop - yMidBase) * noseRound;
  const yBottom = yMidBase + (rawBottom - yMidBase) * noseRound;
  const yCenter = 0.5 * (yTop + yBottom);
  const halfHeight = Math.max(0.008, 0.5 * (yTop - yBottom));
  const halfWidth = Math.max(0.006, rawWidth * noseRound);

  const x = (t - 0.5) * FISH_BODY_LENGTH;

  return {
    x,
    yTop,
    yBottom,
    yCenter,
    halfHeight,
    halfWidth,
  };
}

/**
 * Evaluates a point on the perimeter of the fish's oval/teardrop cross-section at (u, theta).
 * theta = 0 is dorsal top, theta = PI/2 is front flank (+Z), theta = PI is ventral bottom,
 * theta = 3*PI/2 is back flank (-Z).
 */
export function sampleContourPoint(u: number, theta: number): ContourPoint {
  const sec = sampleFishSection(u);
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);

  // Realistic teardrop-oval marine fish cross-section:
  // Upper shoulder is subtly fuller; lower ventral keel tapers cleanly.
  const upperFullness = 1 + 0.085 * cosT * (1 - smoothstep(0.75, 0.96, u));
  // Subtle lateral peduncle keel ridge near tail (characteristic of Scomberomorus / Kingfish)
  const peduncleKeel = smoothstep(0.84, 0.98, u) * 0.14 * Math.pow(Math.abs(sinT), 6);

  const y = sec.yCenter + sec.halfHeight * cosT;
  const z = sec.halfWidth * sinT * (upperFullness + peduncleKeel);

  return { y, z };
}

/**
 * Returns the X-axis translation offset for a given steak index (0..9)
 * at a normalized explosion factor in [0, 1].
 */
export function computeSteakOffsetX(steakIndex: number, explosionAmount: number): number {
  const t = clamp01(explosionAmount);
  const gap = ASSEMBLED_SLICE_GAP + (EXPLODED_SLICE_GAP - ASSEMBLED_SLICE_GAP) * t;
  // Center the 9 inter-steak gaps symmetrically around the midpoint (index 4.5)
  const centeredGapOffset = (steakIndex - 4.5) * gap;
  return centeredGapOffset + FISH_VISUAL_CENTER_SHIFT_X;
}

/**
 * Returns the world X center of a steak given its index and explosion factor.
 */
export function getSteakWorldCenterX(steakIndex: number, explosionAmount: number): number {
  const interval = STEAK_INTERVALS[steakIndex];
  const uMid = 0.5 * (interval.uStart + interval.uEnd);
  const baseX = (uMid - 0.5) * FISH_BODY_LENGTH;
  return baseX + computeSteakOffsetX(steakIndex, explosionAmount);
}

/**
 * Returns the physical thickness of a steak in millimeters (scaled to an ~82 cm / 3.8 kg Indian Kingfish).
 */
export function getSteakThicknessMm(steakIndex: number): number {
  const interval = STEAK_INTERVALS[steakIndex];
  const realFishLengthMm = 820;
  return Math.round((interval.uEnd - interval.uStart) * realFishLengthMm);
}
