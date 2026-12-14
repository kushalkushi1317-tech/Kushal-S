import type { SpeciesTemplate } from '../shared/types';

export interface SpeciesCrossSectionSample {
  u: number;
  yTop: number;
  yBottom: number;
  cy: number;
  ry: number;
  halfW: number;
}

/**
 * Fritsch-Carlson Monotone Cubic Hermite (PCHIP) spline evaluator.
 * Guarantees C1 smooth curvature with ZERO overshoot or ringing near snout/tail endpoints.
 */
function evalSpline(knots: ReadonlyArray<readonly [number, number]>, u: number): number {
  const n = knots.length;
  if (n === 0) return 0;
  if (n === 1 || u <= knots[0][0]) return knots[0][1];
  if (u >= knots[n - 1][0]) return knots[n - 1][1];

  // Locate segment i such that knots[i][0] <= u <= knots[i+1][0]
  let i = 0;
  while (i < n - 2 && u > knots[i + 1][0]) i++;

  const h: number[] = new Array(n - 1);
  const delta: number[] = new Array(n - 1);
  for (let k = 0; k < n - 1; k++) {
    h[k] = Math.max(1e-6, knots[k + 1][0] - knots[k][0]);
    delta[k] = (knots[k + 1][1] - knots[k][1]) / h[k];
  }

  const m: number[] = new Array(n).fill(0);
  // Endpoint slopes clamped to prevent snout/tail flare overshoot
  if (n === 2) {
    m[0] = delta[0];
    m[1] = delta[0];
  } else {
    let d0 = ((2 * h[0] + h[1]) * delta[0] - h[0] * delta[1]) / (h[0] + h[1]);
    if (Math.sign(d0) !== Math.sign(delta[0])) d0 = 0;
    else if (Math.abs(d0) > 2.4 * Math.abs(delta[0])) d0 = 2.4 * delta[0];
    m[0] = d0;

    let dn =
      ((2 * h[n - 2] + h[n - 3]) * delta[n - 2] - h[n - 2] * delta[n - 3]) /
      (h[n - 2] + h[n - 3]);
    if (Math.sign(dn) !== Math.sign(delta[n - 2])) dn = 0;
    else if (Math.abs(dn) > 2.4 * Math.abs(delta[n - 2])) dn = 2.4 * delta[n - 2];
    m[n - 1] = dn;

    for (let k = 1; k < n - 1; k++) {
      if (delta[k - 1] * delta[k] <= 0) {
        m[k] = 0;
      } else {
        const w1 = 2 * h[k] + h[k - 1];
        const w2 = h[k] + 2 * h[k - 1];
        m[k] = (w1 + w2) / (w1 / delta[k - 1] + w2 / delta[k]);
      }
    }
  }

  const span = h[i];
  const t = (u - knots[i][0]) / span;
  const t2 = t * t;
  const t3 = t2 * t;

  const y1 = knots[i][1];
  const y2 = knots[i + 1][1];
  const m1 = m[i] * span;
  const m2 = m[i + 1] * span;

  return (
    (2 * t3 - 3 * t2 + 1) * y1 +
    (t3 - 2 * t2 + t) * m1 +
    (-2 * t3 + 3 * t2) * y2 +
    (t3 - t2) * m2
  );
}

export type FinStyle = 'scombrid' | 'tuna_sickle' | 'pomfret_falcate' | 'carp' | 'slender_coastal';
export type StripePattern =
  | 'kingfish_bars'
  | 'seer_chevrons'
  | 'tuna_gold_band'
  | 'mackerel_zebra'
  | 'pomfret_pearl'
  | 'sardine_mirror'
  | 'ladyfish_cream'
  | 'rohu_scales'
  | 'prawn_bands';

export interface FishSpeciesVisualConfig {
  species: SpeciesTemplate;
  commonName: string;
  localName: string;
  scientificName: string;
  cutType: 'steaks' | 'portions';
  defaultSectionCount: number;
  bodyLength: number;
  dorsalKnots: ReadonlyArray<readonly [number, number]>;
  ventralKnots: ReadonlyArray<readonly [number, number]>;
  widthKnots: ReadonlyArray<readonly [number, number]>;
  finStyle: FinStyle;
  stripePattern: StripePattern;
  hasFinlets: boolean;
  tailForkDepth: number;
  tailSpanY: number;
  eyeScale: number;
  eyeOffsetU: number;
  eyeOffsetYRatio: number;
  operculumU: number;
  skinPalette: {
    dorsalTop: string;
    dorsalMid: string;
    lateralUpper: string;
    flankSilver: string;
    bellyWhite: string;
    barColor: string;
    lateralTint: string;
    metalness: number;
    roughness: number;
    scaleDensity: number;
  };
  fleshPalette: {
    outerRim: string;
    coreLight: string;
    coreMid: string;
    coreDeep: string;
    bloodline: string;
    myomereLine: string;
    fatLine: string;
    boneOuter: string;
    boneMarrow: string;
  };
  finColor: number;
  finAccentHex: string;
}

export const FISH_SPECIES_VISUAL_CONFIGS: Record<SpeciesTemplate, FishSpeciesVisualConfig> = {
  kingfish: {
    species: 'kingfish',
    commonName: 'Indian Kingfish (Surmai)',
    localName: 'Anjal / Surmai',
    scientificName: 'Scomberomorus commerson',
    cutType: 'steaks',
    defaultSectionCount: 10,
    bodyLength: 8.6,
    // Sleek predatory scombrid snout tapering smoothly into muscular loin & slender caudal peduncle
    dorsalKnots: [
      [0.0, 0.015],
      [0.025, 0.13],
      [0.07, 0.34],
      [0.14, 0.57],
      [0.22, 0.76],
      [0.32, 0.89],
      [0.43, 0.92],
      [0.54, 0.85],
      [0.66, 0.68],
      [0.77, 0.45],
      [0.87, 0.24],
      [0.95, 0.14],
      [1.0, 0.11],
    ],
    ventralKnots: [
      [0.0, -0.02],
      [0.025, -0.11],
      [0.08, -0.31],
      [0.16, -0.56],
      [0.26, -0.78],
      [0.38, -0.89],
      [0.5, -0.84],
      [0.62, -0.68],
      [0.74, -0.46],
      [0.85, -0.24],
      [0.94, -0.14],
      [1.0, -0.1],
    ],
    widthKnots: [
      [0.0, 0.014],
      [0.03, 0.11],
      [0.08, 0.25],
      [0.16, 0.4],
      [0.26, 0.51],
      [0.38, 0.56],
      [0.5, 0.54],
      [0.62, 0.45],
      [0.74, 0.33],
      [0.85, 0.2],
      [0.94, 0.12],
      [1.0, 0.08],
    ],
    finStyle: 'scombrid',
    stripePattern: 'kingfish_bars',
    hasFinlets: true,
    tailForkDepth: 0.78,
    tailSpanY: 1.38,
    eyeScale: 1.0,
    eyeOffsetU: 0.075,
    eyeOffsetYRatio: 0.32,
    operculumU: 0.185,
    skinPalette: {
      dorsalTop: '#16293d',
      dorsalMid: '#2b4761',
      lateralUpper: '#6f879b',
      flankSilver: '#cfd8df',
      bellyWhite: '#eef3f6',
      barColor: 'rgba(20, 36, 52, 0.36)',
      lateralTint: 'rgba(130, 180, 210, 0.22)',
      metalness: 0.28,
      roughness: 0.34,
      scaleDensity: 1.12,
    },
    fleshPalette: {
      outerRim: '#d7bfb7',
      coreLight: '#f4dad0',
      coreMid: '#e8b9ab',
      coreDeep: '#cf9285',
      bloodline: '#762b29',
      myomereLine: 'rgba(255, 245, 240, 0.52)',
      fatLine: 'rgba(255, 238, 230, 0.34)',
      boneOuter: '#eee7d9',
      boneMarrow: '#8e4540',
    },
    finColor: 0x364a5b,
    finAccentHex: '#5c7488',
  },

  seer: {
    species: 'seer',
    commonName: 'Seer Fish (Vanjaram)',
    localName: 'Anjal / Neymeen',
    scientificName: 'Scomberomorus guttatus',
    cutType: 'steaks',
    defaultSectionCount: 12,
    bodyLength: 8.9,
    dorsalKnots: [
      [0.0, 0.012],
      [0.03, 0.13],
      [0.08, 0.33],
      [0.16, 0.55],
      [0.26, 0.72],
      [0.38, 0.83],
      [0.5, 0.81],
      [0.62, 0.67],
      [0.74, 0.47],
      [0.85, 0.26],
      [0.94, 0.14],
      [1.0, 0.1],
    ],
    ventralKnots: [
      [0.0, -0.018],
      [0.03, -0.11],
      [0.09, -0.3],
      [0.18, -0.53],
      [0.3, -0.73],
      [0.44, -0.81],
      [0.56, -0.74],
      [0.68, -0.57],
      [0.8, -0.36],
      [0.9, -0.18],
      [1.0, -0.095],
    ],
    widthKnots: [
      [0.0, 0.012],
      [0.04, 0.11],
      [0.11, 0.26],
      [0.2, 0.4],
      [0.32, 0.49],
      [0.45, 0.51],
      [0.58, 0.45],
      [0.72, 0.33],
      [0.85, 0.19],
      [0.94, 0.11],
      [1.0, 0.075],
    ],
    finStyle: 'scombrid',
    stripePattern: 'seer_chevrons',
    hasFinlets: true,
    tailForkDepth: 0.8,
    tailSpanY: 1.28,
    eyeScale: 0.96,
    eyeOffsetU: 0.072,
    eyeOffsetYRatio: 0.3,
    operculumU: 0.18,
    skinPalette: {
      dorsalTop: '#132438',
      dorsalMid: '#243f5a',
      lateralUpper: '#6d8aa2',
      flankSilver: '#d8e1e9',
      bellyWhite: '#f3f7fa',
      barColor: 'rgba(18, 34, 52, 0.38)',
      lateralTint: 'rgba(126, 184, 218, 0.26)',
      metalness: 0.3,
      roughness: 0.32,
      scaleDensity: 1.18,
    },
    fleshPalette: {
      outerRim: '#decbc4',
      coreLight: '#f7e2da',
      coreMid: '#edc4b8',
      coreDeep: '#d49f92',
      bloodline: '#7d302c',
      myomereLine: 'rgba(255, 248, 244, 0.55)',
      fatLine: 'rgba(255, 242, 236, 0.36)',
      boneOuter: '#f1eadc',
      boneMarrow: '#965249',
    },
    finColor: 0x304559,
    finAccentHex: '#5a758e',
  },

  tuna: {
    species: 'tuna',
    commonName: 'Yellowfin Tuna (Kera)',
    localName: 'Kera / Gedde',
    scientificName: 'Thunnus albacares',
    cutType: 'steaks',
    defaultSectionCount: 12,
    bodyLength: 8.2,
    // Deep muscular hydrodynamic fusiform torpedo
    dorsalKnots: [
      [0.0, 0.02],
      [0.03, 0.2],
      [0.09, 0.49],
      [0.18, 0.8],
      [0.28, 1.03],
      [0.4, 1.15],
      [0.52, 1.1],
      [0.64, 0.89],
      [0.76, 0.56],
      [0.87, 0.28],
      [0.95, 0.14],
      [1.0, 0.1],
    ],
    ventralKnots: [
      [0.0, -0.02],
      [0.03, -0.18],
      [0.09, -0.45],
      [0.18, -0.76],
      [0.29, -1.0],
      [0.41, -1.11],
      [0.53, -1.04],
      [0.65, -0.82],
      [0.77, -0.5],
      [0.88, -0.24],
      [0.95, -0.13],
      [1.0, -0.095],
    ],
    widthKnots: [
      [0.0, 0.018],
      [0.04, 0.18],
      [0.11, 0.4],
      [0.22, 0.62],
      [0.35, 0.76],
      [0.48, 0.77],
      [0.6, 0.65],
      [0.73, 0.46],
      [0.85, 0.26],
      [0.94, 0.13],
      [1.0, 0.085],
    ],
    finStyle: 'tuna_sickle',
    stripePattern: 'tuna_gold_band',
    hasFinlets: true,
    tailForkDepth: 0.84,
    tailSpanY: 1.65,
    eyeScale: 1.06,
    eyeOffsetU: 0.078,
    eyeOffsetYRatio: 0.26,
    operculumU: 0.21,
    skinPalette: {
      dorsalTop: '#0d1b38',
      dorsalMid: '#183362',
      lateralUpper: '#4c6d96',
      flankSilver: '#bcc9d6',
      bellyWhite: '#e6edf4',
      barColor: 'rgba(236, 192, 68, 0.5)',
      lateralTint: 'rgba(240, 194, 62, 0.3)',
      metalness: 0.32,
      roughness: 0.3,
      scaleDensity: 0.9,
    },
    fleshPalette: {
      outerRim: '#932f31',
      coreLight: '#d34e4c',
      coreMid: '#b43136',
      coreDeep: '#7d1b20',
      bloodline: '#480d12',
      myomereLine: 'rgba(255, 200, 192, 0.42)',
      fatLine: 'rgba(255, 222, 212, 0.24)',
      boneOuter: '#e8ddd0',
      boneMarrow: '#6f2424',
    },
    finColor: 0xd4a428,
    finAccentHex: '#f5c528',
  },

  pomfret: {
    species: 'pomfret',
    commonName: 'Silver Pomfret (Manji)',
    localName: 'Manji / Paplet',
    scientificName: 'Pampus argenteus',
    cutType: 'steaks',
    defaultSectionCount: 10,
    bodyLength: 6.4,
    // Tall laterally-compressed silver diamond disc with rounded steep forehead
    dorsalKnots: [
      [0.0, 0.015],
      [0.03, 0.28],
      [0.08, 0.66],
      [0.16, 1.08],
      [0.26, 1.44],
      [0.37, 1.7],
      [0.48, 1.78],
      [0.6, 1.54],
      [0.72, 1.08],
      [0.84, 0.56],
      [0.93, 0.24],
      [1.0, 0.14],
    ],
    ventralKnots: [
      [0.0, -0.015],
      [0.03, -0.26],
      [0.08, -0.64],
      [0.16, -1.04],
      [0.26, -1.4],
      [0.37, -1.66],
      [0.48, -1.74],
      [0.6, -1.48],
      [0.72, -1.02],
      [0.84, -0.52],
      [0.93, -0.22],
      [1.0, -0.13],
    ],
    widthKnots: [
      [0.0, 0.012],
      [0.05, 0.11],
      [0.14, 0.24],
      [0.26, 0.35],
      [0.4, 0.4],
      [0.54, 0.37],
      [0.68, 0.28],
      [0.82, 0.16],
      [0.93, 0.09],
      [1.0, 0.06],
    ],
    finStyle: 'pomfret_falcate',
    stripePattern: 'pomfret_pearl',
    hasFinlets: false,
    tailForkDepth: 0.9,
    tailSpanY: 1.72,
    eyeScale: 1.14,
    eyeOffsetU: 0.09,
    eyeOffsetYRatio: 0.18,
    operculumU: 0.21,
    skinPalette: {
      dorsalTop: '#607285',
      dorsalMid: '#8fa2b4',
      lateralUpper: '#c7d3de',
      flankSilver: '#eaf0f5',
      bellyWhite: '#f8fafc',
      barColor: 'rgba(130, 152, 174, 0.14)',
      lateralTint: 'rgba(218, 232, 245, 0.32)',
      metalness: 0.38,
      roughness: 0.26,
      scaleDensity: 1.38,
    },
    fleshPalette: {
      outerRim: '#e4e0dd',
      coreLight: '#faf3ef',
      coreMid: '#f0e1da',
      coreDeep: '#dcc8bf',
      bloodline: '#99524e',
      myomereLine: 'rgba(255, 255, 255, 0.62)',
      fatLine: 'rgba(255, 248, 244, 0.42)',
      boneOuter: '#f4f0e8',
      boneMarrow: '#b07e76',
    },
    finColor: 0x708294,
    finAccentHex: '#acb9c7',
  },

  mackerel: {
    species: 'mackerel',
    commonName: 'Indian Mackerel (Bangude)',
    localName: 'Bangude / Ayala',
    scientificName: 'Rastrelliger kanagurta',
    cutType: 'steaks',
    defaultSectionCount: 10,
    bodyLength: 7.4,
    dorsalKnots: [
      [0.0, 0.014],
      [0.03, 0.15],
      [0.1, 0.41],
      [0.2, 0.67],
      [0.32, 0.83],
      [0.44, 0.87],
      [0.56, 0.79],
      [0.68, 0.62],
      [0.8, 0.38],
      [0.91, 0.18],
      [1.0, 0.1],
    ],
    ventralKnots: [
      [0.0, -0.016],
      [0.03, -0.14],
      [0.1, -0.38],
      [0.21, -0.64],
      [0.33, -0.8],
      [0.46, -0.82],
      [0.58, -0.73],
      [0.7, -0.55],
      [0.82, -0.34],
      [0.92, -0.16],
      [1.0, -0.095],
    ],
    widthKnots: [
      [0.0, 0.012],
      [0.05, 0.14],
      [0.14, 0.32],
      [0.26, 0.47],
      [0.4, 0.54],
      [0.54, 0.5],
      [0.68, 0.38],
      [0.82, 0.22],
      [0.93, 0.11],
      [1.0, 0.07],
    ],
    finStyle: 'scombrid',
    stripePattern: 'mackerel_zebra',
    hasFinlets: true,
    tailForkDepth: 0.78,
    tailSpanY: 1.28,
    eyeScale: 1.12,
    eyeOffsetU: 0.08,
    eyeOffsetYRatio: 0.28,
    operculumU: 0.2,
    skinPalette: {
      dorsalTop: '#0d3a45',
      dorsalMid: '#15616a',
      lateralUpper: '#4c969b',
      flankSilver: '#d1e1e6',
      bellyWhite: '#eef5f7',
      barColor: 'rgba(8, 32, 40, 0.54)',
      lateralTint: 'rgba(72, 192, 172, 0.32)',
      metalness: 0.32,
      roughness: 0.3,
      scaleDensity: 1.25,
    },
    fleshPalette: {
      outerRim: '#c7a296',
      coreLight: '#e9ccc0',
      coreMid: '#d9ae9f',
      coreDeep: '#b88376',
      bloodline: '#6e2728',
      myomereLine: 'rgba(255, 240, 232, 0.48)',
      fatLine: 'rgba(255, 232, 224, 0.28)',
      boneOuter: '#ede4d8',
      boneMarrow: '#88433d',
    },
    finColor: 0x355b65,
    finAccentHex: '#5e979f',
  },

  sardine: {
    species: 'sardine',
    commonName: 'Coastal Oil Sardine (Bhootai)',
    localName: 'Bhootai / Mathi',
    scientificName: 'Sardinella longiceps',
    cutType: 'steaks',
    defaultSectionCount: 10,
    bodyLength: 7.4,
    dorsalKnots: [
      [0.0, 0.01],
      [0.04, 0.13],
      [0.12, 0.33],
      [0.24, 0.51],
      [0.38, 0.61],
      [0.52, 0.58],
      [0.66, 0.47],
      [0.8, 0.3],
      [0.91, 0.15],
      [1.0, 0.09],
    ],
    ventralKnots: [
      [0.0, -0.012],
      [0.04, -0.12],
      [0.12, -0.32],
      [0.24, -0.5],
      [0.38, -0.59],
      [0.52, -0.56],
      [0.66, -0.44],
      [0.8, -0.28],
      [0.91, -0.14],
      [1.0, -0.085],
    ],
    widthKnots: [
      [0.0, 0.01],
      [0.05, 0.1],
      [0.14, 0.23],
      [0.28, 0.34],
      [0.44, 0.37],
      [0.6, 0.32],
      [0.76, 0.22],
      [0.89, 0.12],
      [1.0, 0.06],
    ],
    finStyle: 'slender_coastal',
    stripePattern: 'sardine_mirror',
    hasFinlets: false,
    tailForkDepth: 0.74,
    tailSpanY: 1.06,
    eyeScale: 1.18,
    eyeOffsetU: 0.082,
    eyeOffsetYRatio: 0.26,
    operculumU: 0.21,
    skinPalette: {
      dorsalTop: '#14335c',
      dorsalMid: '#2a588c',
      lateralUpper: '#8db4d8',
      flankSilver: '#e3edf5',
      bellyWhite: '#f6fafd',
      barColor: 'rgba(180, 152, 64, 0.24)',
      lateralTint: 'rgba(104, 174, 232, 0.32)',
      metalness: 0.4,
      roughness: 0.25,
      scaleDensity: 1.4,
    },
    fleshPalette: {
      outerRim: '#c29f95',
      coreLight: '#e6c8be',
      coreMid: '#d3a599',
      coreDeep: '#b0786e',
      bloodline: '#652124',
      myomereLine: 'rgba(255, 240, 236, 0.44)',
      fatLine: 'rgba(255, 230, 224, 0.26)',
      boneOuter: '#ebe3d5',
      boneMarrow: '#803d3b',
    },
    finColor: 0x4c667d,
    finAccentHex: '#7d9cb8',
  },

  lady_fish: {
    species: 'lady_fish',
    commonName: 'Coastal Lady Fish (Kane)',
    localName: 'Kane / Nogale',
    scientificName: 'Sillago sihama',
    cutType: 'steaks',
    defaultSectionCount: 10,
    bodyLength: 8.1,
    dorsalKnots: [
      [0.0, 0.008],
      [0.05, 0.1],
      [0.14, 0.28],
      [0.26, 0.45],
      [0.4, 0.53],
      [0.55, 0.5],
      [0.7, 0.4],
      [0.83, 0.27],
      [0.93, 0.15],
      [1.0, 0.1],
    ],
    ventralKnots: [
      [0.0, -0.008],
      [0.05, -0.09],
      [0.14, -0.25],
      [0.26, -0.41],
      [0.4, -0.48],
      [0.55, -0.45],
      [0.7, -0.35],
      [0.83, -0.23],
      [0.93, -0.13],
      [1.0, -0.09],
    ],
    widthKnots: [
      [0.0, 0.01],
      [0.06, 0.1],
      [0.16, 0.25],
      [0.32, 0.4],
      [0.48, 0.43],
      [0.64, 0.37],
      [0.78, 0.26],
      [0.91, 0.14],
      [1.0, 0.08],
    ],
    finStyle: 'slender_coastal',
    stripePattern: 'ladyfish_cream',
    hasFinlets: false,
    tailForkDepth: 0.48,
    tailSpanY: 0.92,
    eyeScale: 1.05,
    eyeOffsetU: 0.088,
    eyeOffsetYRatio: 0.32,
    operculumU: 0.2,
    skinPalette: {
      dorsalTop: '#76705d',
      dorsalMid: '#a7a08a',
      lateralUpper: '#d8d2c1',
      flankSilver: '#efeae0',
      bellyWhite: '#faf8f2',
      barColor: 'rgba(182, 168, 134, 0.22)',
      lateralTint: 'rgba(235, 226, 200, 0.32)',
      metalness: 0.24,
      roughness: 0.32,
      scaleDensity: 1.3,
    },
    fleshPalette: {
      outerRim: '#ebe5de',
      coreLight: '#fcf8f4',
      coreMid: '#f3eae2',
      coreDeep: '#e3d2c6',
      bloodline: '#b06e65',
      myomereLine: 'rgba(255, 255, 255, 0.65)',
      fatLine: 'rgba(255, 252, 248, 0.42)',
      boneOuter: '#f6f3ea',
      boneMarrow: '#bc8f84',
    },
    finColor: 0x948d7b,
    finAccentHex: '#c4bdab',
  },

  rohu: {
    species: 'rohu',
    commonName: 'Coastal Rohu',
    localName: 'Rohu',
    scientificName: 'Labeo rohita',
    cutType: 'steaks',
    defaultSectionCount: 10,
    bodyLength: 7.8,
    dorsalKnots: [
      [0.0, 0.015],
      [0.04, 0.19],
      [0.12, 0.49],
      [0.23, 0.84],
      [0.36, 1.08],
      [0.5, 1.05],
      [0.64, 0.85],
      [0.77, 0.56],
      [0.89, 0.29],
      [1.0, 0.16],
    ],
    ventralKnots: [
      [0.0, -0.02],
      [0.04, -0.17],
      [0.12, -0.44],
      [0.23, -0.74],
      [0.36, -0.94],
      [0.5, -0.91],
      [0.64, -0.73],
      [0.77, -0.47],
      [0.89, -0.25],
      [1.0, -0.14],
    ],
    widthKnots: [
      [0.0, 0.016],
      [0.05, 0.17],
      [0.14, 0.37],
      [0.26, 0.55],
      [0.4, 0.63],
      [0.54, 0.58],
      [0.68, 0.45],
      [0.82, 0.28],
      [0.93, 0.15],
      [1.0, 0.09],
    ],
    finStyle: 'carp',
    stripePattern: 'rohu_scales',
    hasFinlets: false,
    tailForkDepth: 0.68,
    tailSpanY: 1.32,
    eyeScale: 1.06,
    eyeOffsetU: 0.078,
    eyeOffsetYRatio: 0.3,
    operculumU: 0.2,
    skinPalette: {
      dorsalTop: '#2c3622',
      dorsalMid: '#4f5d3a',
      lateralUpper: '#949b74',
      flankSilver: '#d6d3bf',
      bellyWhite: '#efede1',
      barColor: 'rgba(130, 108, 62, 0.26)',
      lateralTint: 'rgba(182, 166, 108, 0.26)',
      metalness: 0.24,
      roughness: 0.36,
      scaleDensity: 0.82,
    },
    fleshPalette: {
      outerRim: '#ded0c4',
      coreLight: '#f7eae0',
      coreMid: '#ebd2c2',
      coreDeep: '#d3ae9b',
      bloodline: '#8c423a',
      myomereLine: 'rgba(255, 248, 242, 0.54)',
      fatLine: 'rgba(255, 242, 232, 0.36)',
      boneOuter: '#f1ebe0',
      boneMarrow: '#a46456',
    },
    finColor: 0x574a40,
    finAccentHex: '#89705f',
  },

  prawns: {
    species: 'prawns',
    commonName: 'Wild Tiger Prawns',
    localName: 'Yetti / Sungta',
    scientificName: 'Penaeus monodon',
    cutType: 'portions',
    defaultSectionCount: 10,
    bodyLength: 7.2,
    dorsalKnots: [
      [0.0, 0.02],
      [0.12, 0.38],
      [0.28, 0.64],
      [0.45, 0.7],
      [0.62, 0.58],
      [0.78, 0.4],
      [0.92, 0.22],
      [1.0, 0.13],
    ],
    ventralKnots: [
      [0.0, -0.02],
      [0.12, -0.3],
      [0.28, -0.48],
      [0.45, -0.48],
      [0.62, -0.38],
      [0.78, -0.26],
      [0.92, -0.15],
      [1.0, -0.09],
    ],
    widthKnots: [
      [0.0, 0.02],
      [0.14, 0.32],
      [0.3, 0.52],
      [0.48, 0.56],
      [0.66, 0.46],
      [0.82, 0.3],
      [0.94, 0.17],
      [1.0, 0.09],
    ],
    finStyle: 'slender_coastal',
    stripePattern: 'prawn_bands',
    hasFinlets: false,
    tailForkDepth: 0.42,
    tailSpanY: 0.85,
    eyeScale: 1.0,
    eyeOffsetU: 0.075,
    eyeOffsetYRatio: 0.4,
    operculumU: 0.22,
    skinPalette: {
      dorsalTop: '#6b362b',
      dorsalMid: '#b55c43',
      lateralUpper: '#e59a7a',
      flankSilver: '#f4c5ad',
      bellyWhite: '#fae4d8',
      barColor: 'rgba(84, 34, 24, 0.45)',
      lateralTint: 'rgba(244, 152, 114, 0.36)',
      metalness: 0.18,
      roughness: 0.28,
      scaleDensity: 0.7,
    },
    fleshPalette: {
      outerRim: '#f2b8a0',
      coreLight: '#fdf3ee',
      coreMid: '#f6ddd2',
      coreDeep: '#e7bda9',
      bloodline: '#c46a52',
      myomereLine: 'rgba(255, 250, 246, 0.6)',
      fatLine: 'rgba(255, 242, 236, 0.4)',
      boneOuter: '#f9f2ec',
      boneMarrow: '#d78c74',
    },
    finColor: 0xc25b44,
    finAccentHex: '#f08c72',
  },
};

export function getSpeciesVisualConfig(species: SpeciesTemplate): FishSpeciesVisualConfig {
  return FISH_SPECIES_VISUAL_CONFIGS[species] ?? FISH_SPECIES_VISUAL_CONFIGS.kingfish;
}

export function speciesUToX(species: SpeciesTemplate, u: number): number {
  const cfg = getSpeciesVisualConfig(species);
  return (u - 0.5) * cfg.bodyLength;
}

export function sampleSpeciesSection(species: SpeciesTemplate, u: number): SpeciesCrossSectionSample {
  const cfg = getSpeciesVisualConfig(species);
  const cu = Math.max(0, Math.min(1, u));
  const yTop = evalSpline(cfg.dorsalKnots, cu);
  const yBottom = evalSpline(cfg.ventralKnots, cu);
  const halfW = Math.max(0.008, evalSpline(cfg.widthKnots, cu));
  const cy = (yTop + yBottom) * 0.5;
  const ry = Math.max(0.012, (yTop - yBottom) * 0.5);
  return { u: cu, yTop, yBottom, cy, ry, halfW };
}

/**
 * Evaluates the anatomically sculpted fish-body cross-section at longitudinal coordinate u ∈ [0, 1]
 * and angular coordinate theta ∈ [0, 2π] (0 = dorsal ridge, π/2 = right flank, π = ventral keel).
 * Includes authentic epaxial dorsal shoulder fullness, pinched spine & belly keels, subtle lateral-line
 * muscle seam, 3D head cheek/operculum relief, and scombrid caudal peduncle lateral keel.
 */
export function sampleSpeciesContour(
  species: SpeciesTemplate,
  u: number,
  theta: number,
): { y: number; z: number } {
  const cfg = getSpeciesVisualConfig(species);
  const cu = Math.max(0, Math.min(1, u));
  const sec = sampleSpeciesSection(species, cu);
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);
  const absSin = Math.abs(sinT);

  // 1. Dorsal spine keel + fleshy epaxial loin shoulders (real tear-drop fish cross-section)
  const dorsalPinch = cosT > 0 ? 1 - 0.28 * Math.pow(cosT, 2.2) : 1.0;
  const shoulderFullness = cosT > 0.05 ? 1 + 0.11 * Math.sin(cosT * Math.PI) : 1.0;

  // 2. Ventral belly keel pinch (sharper on Pomfret & Sardine, rounder on Tuna & Rohu)
  const ventralPinchAmp =
    species === 'pomfret' ? 0.36 : species === 'sardine' ? 0.28 : species === 'tuna' ? 0.14 : 0.22;
  const ventralPinch = cosT < 0 ? 1 - ventralPinchAmp * Math.pow(-cosT, 1.85) : 1.0;

  // 3. Subtle lateral-line myoseptum indentation separating dorsal loin from ventral flank
  const lateralBand = Math.exp(-Math.pow((cosT - 0.06) / 0.22, 2));
  const bodyBlend = Math.max(0, Math.min(1, (cu - 0.2) / 0.08)) * Math.max(0, Math.min(1, (0.86 - cu) / 0.08));
  const lateralCrease = 1 - 0.028 * lateralBand * bodyBlend;

  // 4. Sculpted 3D gill operculum flange & cheek plane on the head (u ≈ 0.15..0.22)
  let operculumRelief = 1.0;
  if (species !== 'prawns' && cu > 0.08 && cu < 0.25) {
    const flankMask = Math.pow(absSin, 1.4) * Math.exp(-Math.pow((cosT + 0.12) / 0.68, 2));
    // Curved posterior rim sweeps slightly forward toward dorsal/ventral edges
    const rimU = cfg.operculumU + 0.016 * (1 - cosT * cosT);
    const dist = cu - rimU;
    if (dist > -0.045 && dist < 0.028) {
      // Gentle raised bony gill plate leading up to rim, then crisp recessed shadow crease behind it
      const ridge = Math.exp(-Math.pow((dist + 0.01) / 0.016, 2)) * 0.065;
      const groove = Math.exp(-Math.pow((dist - 0.008) / 0.0065, 2)) * -0.055;
      operculumRelief += (ridge + groove) * flankMask;
    }
  }

  // 5. Subtle hydrodynamic lateral caudal keel before tail fin for scombrids
  let caudalKeel = 1.0;
  if (cfg.hasFinlets && cu > 0.82) {
    const kFade = Math.sin(Math.min(1, (cu - 0.82) / 0.16) * Math.PI);
    const midSpike = Math.exp(-Math.pow(cosT / 0.2, 2));
    caudalKeel += 0.26 * kFade * midSpike;
  }

  // 6. Subtle natural predatory snout & jaw camber on head
  let snoutYShift = 0;
  if (species !== 'prawns' && cu < 0.14) {
    const snoutT = 1 - cu / 0.14;
    // Slight upward predatory snout line & recessed jaw underside
    snoutYShift = (cosT > 0 ? 0.022 : -0.014) * snoutT * sec.ry;
  }

  // Slight organic superellipse squaring on flanks for Pomfret / Tuna
  const flankCurve = species === 'pomfret' ? 0.96 : 1.04;
  const y = sec.cy + sec.ry * cosT + snoutYShift;
  const z =
    sec.halfW *
    sinT *
    dorsalPinch *
    shoulderFullness *
    ventralPinch *
    lateralCrease *
    operculumRelief *
    caudalKeel *
    flankCurve;

  return { y, z };
}

/**
 * Evaluates a 3D point on the continuous whole-fish outer skin surface.
 */
export function sampleSpeciesSurfacePoint(
  species: SpeciesTemplate,
  u: number,
  theta: number,
): { x: number; y: number; z: number } {
  const cu = Math.max(0, Math.min(1, u));
  const x = speciesUToX(species, cu);
  const { y, z } = sampleSpeciesContour(species, cu, theta);
  return { x, y, z };
}

/**
 * Evaluates the exact outward surface normal on the continuous whole-fish body via central finite
 * differences. Using continuous whole-fish normals across slice boundaries guarantees 100% seamless
 * shading when steaks are assembled (`Whole Fish View`), eliminating visible ring seams!
 */
export function sampleSpeciesSurfaceNormal(
  species: SpeciesTemplate,
  u: number,
  theta: number,
): { nx: number; ny: number; nz: number } {
  const du = 0.0022;
  const dth = 0.012;
  const uMinus = Math.max(0, u - du);
  const uPlus = Math.min(1, u + du);

  const pU0 = sampleSpeciesSurfacePoint(species, uMinus, theta);
  const pU1 = sampleSpeciesSurfacePoint(species, uPlus, theta);
  const pT0 = sampleSpeciesSurfacePoint(species, u, theta - dth);
  const pT1 = sampleSpeciesSurfacePoint(species, u, theta + dth);

  // Tangent along +u (head -> tail)
  const tux = pU1.x - pU0.x;
  const tuy = pU1.y - pU0.y;
  const tuz = pU1.z - pU0.z;

  // Tangent along +theta (dorsal -> +Z right flank -> ventral)
  const ttx = pT1.x - pT0.x;
  const tty = pT1.y - pT0.y;
  const ttz = pT1.z - pT0.z;

  // Cross product (dP/dtheta × dP/du) points outward from the closed fish hull
  let nx = tty * tuz - ttz * tuy;
  let ny = ttz * tux - ttx * tuz;
  let nz = ttx * tuy - tty * tux;

  const len = Math.hypot(nx, ny, nz);
  if (len < 1e-6) {
    return { nx: u < 0.05 ? -1 : 0, ny: Math.cos(theta), nz: Math.sin(theta) };
  }
  nx /= len;
  ny /= len;
  nz /= len;
  return { nx, ny, nz };
}

export interface SpeciesBoundingMetrics {
  species: SpeciesTemplate;
  bodyLength: number;
  maxHeight: number;
  maxWidth: number;
  heightToWidthRatio: number;
  heightToLengthRatio: number;
}

export function getSpeciesBoundingMetrics(species: SpeciesTemplate): SpeciesBoundingMetrics {
  const cfg = getSpeciesVisualConfig(species);
  let maxTop = -Infinity;
  let minBottom = Infinity;
  let maxHalfW = 0;

  for (let i = 0; i <= 40; i++) {
    const sec = sampleSpeciesSection(species, i / 40);
    if (sec.yTop > maxTop) maxTop = sec.yTop;
    if (sec.yBottom < minBottom) minBottom = sec.yBottom;
    if (sec.halfW > maxHalfW) maxHalfW = sec.halfW;
  }

  const maxHeight = Math.max(0.1, maxTop - minBottom);
  const maxWidth = Math.max(0.05, maxHalfW * 2);
  return {
    species,
    bodyLength: cfg.bodyLength,
    maxHeight,
    maxWidth,
    heightToWidthRatio: Number((maxHeight / maxWidth).toFixed(3)),
    heightToLengthRatio: Number((maxHeight / cfg.bodyLength).toFixed(3)),
  };
}
