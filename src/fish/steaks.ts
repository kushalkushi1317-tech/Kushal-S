import { STEAK_INTERVALS, getSteakThicknessMm } from './anatomy';

export interface SteakMetadata {
  id: string;
  index: number; // 0..9
  number: number; // 1..10
  name: string;
  shortLabel: string;
  region: 'Head' | 'Shoulder' | 'Prime Loin' | 'Mid-Loin' | 'Tail';
  weightGrams: number;
  thicknessMm: number;
  priceInr: number;
  boneProfile: string;
  bestFor: string;
  description: string;
  hasBellyCavity: boolean;
}

export interface CartSummary {
  itemCount: number;
  totalWeightGrams: number;
  totalPriceInr: number;
  isFullFish: boolean;
}

const RAW_STEAK_SPECS: ReadonlyArray<Omit<SteakMetadata, 'id' | 'index' | 'number' | 'thicknessMm' | 'hasBellyCavity'>> = [
  {
    name: 'Head & Collar Cut',
    shortLabel: 'Head',
    region: 'Head',
    weightGrams: 460,
    priceInr: 340,
    boneProfile: 'Collar bone & cheek meat',
    bestFor: 'Coastal Fish Curry · Fish Stock',
    description: 'Rich collagen-dense head and cheek section prized for authentic Konkan and Malabar curries.',
  },
  {
    name: 'Collar Pectoral Steak',
    shortLabel: 'Collar',
    region: 'Shoulder',
    weightGrams: 340,
    priceInr: 410,
    boneProfile: 'Central spine & rib arc',
    bestFor: 'Pan-Sear · Malvani Curry',
    description: 'Deep, succulent collar steak with tender marbled pectoral muscle and high natural omega oils.',
  },
  {
    name: 'Upper Shoulder Steak',
    shortLabel: 'Shoulder',
    region: 'Shoulder',
    weightGrams: 380,
    priceInr: 495,
    boneProfile: 'Central spine & fine ribs',
    bestFor: 'Rava Tawa Fry · Grill',
    description: 'Broad horseshoe cut with thick dorsal loin flesh that holds its structure beautifully on a hot skillet.',
  },
  {
    name: 'Prime Fore-Loin Steak',
    shortLabel: 'Fore-Loin',
    region: 'Prime Loin',
    weightGrams: 415,
    priceInr: 560,
    boneProfile: 'Single central vertebra',
    bestFor: 'Tawa Fry · Tandoor Steak',
    description: 'Signature thick Surmai darne cut featuring maximum dorsal meat thickness and firm pink-white flakes.',
  },
  {
    name: 'Center Prime Loin Steak',
    shortLabel: 'Center',
    region: 'Prime Loin',
    weightGrams: 410,
    priceInr: 560,
    boneProfile: 'Single central vertebra',
    bestFor: 'Pan-Roasted Steak · Rava Fry',
    description: 'The prized centerpiece cut with ideal meat-to-bone ratio and even cross-sectional thickness.',
  },
  {
    name: 'Mid-Back Loin Steak',
    shortLabel: 'Mid-Loin',
    region: 'Mid-Loin',
    weightGrams: 355,
    priceInr: 485,
    boneProfile: 'Central vertebra only (no belly ribs)',
    bestFor: 'Butter Garlic Sear · Curry',
    description: 'Solid full-ring steak just past the belly cavity—clean, dense loin meat all the way around the bone.',
  },
  {
    name: 'Lower Loin Steak',
    shortLabel: 'Lower Loin',
    region: 'Mid-Loin',
    weightGrams: 295,
    priceInr: 405,
    boneProfile: 'Central vertebra only',
    bestFor: 'Crispy Shallow Fry · Masala Curry',
    description: 'Firm, compact oval steak with zero rib bones—effortless to flake and cook evenly.',
  },
  {
    name: 'Posterior Oval Steak',
    shortLabel: 'Rear Cut',
    region: 'Tail',
    weightGrams: 235,
    priceInr: 325,
    boneProfile: 'Small central vertebra',
    bestFor: 'Spiced Pan Fry · Fish Tikka',
    description: 'Lean, muscular posterior ring cut that crisps up cleanly along the silver skin rim.',
  },
  {
    name: 'Tail Medallion Steak',
    shortLabel: 'Medallion',
    region: 'Tail',
    weightGrams: 175,
    priceInr: 245,
    boneProfile: 'Compact circular spine',
    bestFor: 'Crispy Rava Fry · Coconut Curry',
    description: 'Bite-sized circular medallion steak with sweet, tightly grained tail muscle.',
  },
  {
    name: 'Tail Peduncle & Fin Cut',
    shortLabel: 'Tail',
    region: 'Tail',
    weightGrams: 215,
    priceInr: 225,
    boneProfile: 'Tapered caudal spine',
    bestFor: 'Crispy Fry · Traditional Curry',
    description: 'Tapered tail section prized by seafood connoisseurs for its crisp skin and intense marine sweetness.',
  },
];

export const STEAK_CATALOG: readonly SteakMetadata[] = STEAK_INTERVALS.map((interval, idx) => {
  const spec = RAW_STEAK_SPECS[idx];
  return {
    id: `steak-${interval.number}`,
    index: interval.index,
    number: interval.number,
    thicknessMm: getSteakThicknessMm(interval.index),
    hasBellyCavity: interval.hasBellyCavity,
    ...spec,
  };
});

export function summarizeCart(selectedIds: ReadonlyArray<string>): CartSummary {
  const uniqueIds = new Set(selectedIds);
  let totalWeightGrams = 0;
  let totalPriceInr = 0;
  let itemCount = 0;

  for (const steak of STEAK_CATALOG) {
    if (uniqueIds.has(steak.id)) {
      itemCount += 1;
      totalWeightGrams += steak.weightGrams;
      totalPriceInr += steak.priceInr;
    }
  }

  return {
    itemCount,
    totalWeightGrams,
    totalPriceInr,
    isFullFish: itemCount === STEAK_CATALOG.length,
  };
}

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function formatWeight(grams: number): string {
  if (grams >= 1000) {
    return `${(grams / 1000).toFixed(2)} kg`;
  }
  return `${grams} g`;
}

/**
 * Computes exact group position offset so a steak mesh whose vertices are built around
 * `baseCenterX` rotates cleanly around its own center `(baseCenterX + offsetX, liftY, forwardZ)`.
 */
export function computeSteakPivotTransform(params: {
  baseCenterX: number;
  offsetX: number;
  liftY: number;
  forwardZ: number;
  rotationYRad: number;
}): { x: number; y: number; z: number; rotationY: number } {
  const { baseCenterX, offsetX, liftY, forwardZ, rotationYRad } = params;
  const cos = Math.cos(rotationYRad);
  const sin = Math.sin(rotationYRad);
  return {
    x: offsetX + baseCenterX * (1 - cos),
    y: liftY,
    z: forwardZ + baseCenterX * sin,
    rotationY: rotationYRad,
  };
}

