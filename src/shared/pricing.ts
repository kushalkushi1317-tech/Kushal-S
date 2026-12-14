import type { CutMode, FishPiece, FreshnessGrade, SpeciesTemplate } from './types.ts';

export interface SpeciesProfileConfig {
  species: SpeciesTemplate;
  displayName: string;
  localName: string;
  /** Biological tissue density in g/cm^3 for volume-to-weight estimation */
  densityGPerCm3: number;
  /** Default typical adult body aspect ratio (max depth / length) */
  depthRatio: number;
  /** Cross-section fullness factor */
  ovalFillFactor: number;
}

export const SPECIES_CONFIGS: Record<SpeciesTemplate, SpeciesProfileConfig> = {
  kingfish: {
    species: 'kingfish',
    displayName: 'Kingfish (Surmai)',
    localName: 'Anjal / Surmai',
    densityGPerCm3: 1.07,
    depthRatio: 0.22,
    ovalFillFactor: 0.68,
  },
  seer: {
    species: 'seer',
    displayName: 'Seer Fish (Vanjaram)',
    localName: 'Anjal / Neymeen',
    densityGPerCm3: 1.06,
    depthRatio: 0.21,
    ovalFillFactor: 0.66,
  },
  tuna: {
    species: 'tuna',
    displayName: 'Yellowfin Tuna',
    localName: 'Kera / Gedde',
    densityGPerCm3: 1.09,
    depthRatio: 0.28,
    ovalFillFactor: 0.78,
  },
  rohu: {
    species: 'rohu',
    displayName: 'Coastal Rohu',
    localName: 'Rohu',
    densityGPerCm3: 1.04,
    depthRatio: 0.27,
    ovalFillFactor: 0.72,
  },
  sardine: {
    species: 'sardine',
    displayName: 'Oil Sardine',
    localName: 'Bhootai',
    densityGPerCm3: 1.05,
    depthRatio: 0.2,
    ovalFillFactor: 0.62,
  },
  mackerel: {
    species: 'mackerel',
    displayName: 'Indian Mackerel',
    localName: 'Bangude',
    densityGPerCm3: 1.06,
    depthRatio: 0.23,
    ovalFillFactor: 0.68,
  },
  pomfret: {
    species: 'pomfret',
    displayName: 'Silver Pomfret',
    localName: 'Manji',
    densityGPerCm3: 1.05,
    depthRatio: 0.48,
    ovalFillFactor: 0.52,
  },
  lady_fish: {
    species: 'lady_fish',
    displayName: 'Coastal Lady Fish',
    localName: 'Kane / Nogale',
    densityGPerCm3: 1.04,
    depthRatio: 0.16,
    ovalFillFactor: 0.72,
  },
  prawns: {
    species: 'prawns',
    displayName: 'Wild Tiger Prawns',
    localName: 'Yetti / Sungta',
    densityGPerCm3: 1.06,
    depthRatio: 0.24,
    ovalFillFactor: 0.65,
  },
};

export const ZONE_MULTIPLIERS: Record<FishPiece['zoneCategory'], number> = {
  head: 0.65,
  collar: 1.05,
  middle_steak: 1.2,
  belly: 1.15,
  tail: 0.78,
  fillet: 1.28,
};

export interface PieceZoneTemplate {
  pieceNumber: number;
  zoneName: string;
  zoneCategory: FishPiece['zoneCategory'];
  meshName: string;
  uStart: number;
  uEnd: number;
  /** Relative anatomical cross-sectional area weight for volume distribution */
  relativeCrossArea: number;
}

export const CURRY_CUT_ZONES: readonly PieceZoneTemplate[] = [
  { pieceNumber: 1, zoneName: 'Head & Collar Cut', zoneCategory: 'head', meshName: 'steak-1', uStart: 0.0, uEnd: 0.175, relativeCrossArea: 0.74 },
  { pieceNumber: 2, zoneName: 'Collar Pectoral Steak', zoneCategory: 'collar', meshName: 'steak-2', uStart: 0.175, uEnd: 0.255, relativeCrossArea: 0.94 },
  { pieceNumber: 3, zoneName: 'Upper Shoulder Steak', zoneCategory: 'belly', meshName: 'steak-3', uStart: 0.255, uEnd: 0.335, relativeCrossArea: 1.05 },
  { pieceNumber: 4, zoneName: 'Prime Fore-Loin Steak', zoneCategory: 'middle_steak', meshName: 'steak-4', uStart: 0.335, uEnd: 0.42, relativeCrossArea: 1.12 },
  { pieceNumber: 5, zoneName: 'Center Prime Loin Steak', zoneCategory: 'middle_steak', meshName: 'steak-5', uStart: 0.42, uEnd: 0.505, relativeCrossArea: 1.1 },
  { pieceNumber: 6, zoneName: 'Mid-Back Loin Steak', zoneCategory: 'middle_steak', meshName: 'steak-6', uStart: 0.505, uEnd: 0.59, relativeCrossArea: 0.96 },
  { pieceNumber: 7, zoneName: 'Lower Loin Steak', zoneCategory: 'middle_steak', meshName: 'steak-7', uStart: 0.59, uEnd: 0.675, relativeCrossArea: 0.79 },
  { pieceNumber: 8, zoneName: 'Posterior Oval Steak', zoneCategory: 'middle_steak', meshName: 'steak-8', uStart: 0.675, uEnd: 0.76, relativeCrossArea: 0.61 },
  { pieceNumber: 9, zoneName: 'Tail Medallion Steak', zoneCategory: 'tail', meshName: 'steak-9', uStart: 0.76, uEnd: 0.845, relativeCrossArea: 0.44 },
  { pieceNumber: 10, zoneName: 'Tail Peduncle & Fin Cut', zoneCategory: 'tail', meshName: 'steak-10', uStart: 0.845, uEnd: 1.0, relativeCrossArea: 0.32 },
];

export const FRY_CUT_ZONES: readonly PieceZoneTemplate[] = [
  { pieceNumber: 1, zoneName: 'Head Cut (Curry Bonus)', zoneCategory: 'head', meshName: 'fry-1', uStart: 0.0, uEnd: 0.16, relativeCrossArea: 0.7 },
  { pieceNumber: 2, zoneName: 'Collar Tawa Slice 1', zoneCategory: 'collar', meshName: 'fry-2', uStart: 0.16, uEnd: 0.22, relativeCrossArea: 0.92 },
  { pieceNumber: 3, zoneName: 'Shoulder Fry Slice 2', zoneCategory: 'belly', meshName: 'fry-3', uStart: 0.22, uEnd: 0.28, relativeCrossArea: 1.02 },
  { pieceNumber: 4, zoneName: 'Belly-Arch Fry Slice 3', zoneCategory: 'belly', meshName: 'fry-4', uStart: 0.28, uEnd: 0.34, relativeCrossArea: 1.08 },
  { pieceNumber: 5, zoneName: 'Prime Loin Fry Slice 4', zoneCategory: 'middle_steak', meshName: 'fry-5', uStart: 0.34, uEnd: 0.4, relativeCrossArea: 1.12 },
  { pieceNumber: 6, zoneName: 'Prime Loin Fry Slice 5', zoneCategory: 'middle_steak', meshName: 'fry-6', uStart: 0.4, uEnd: 0.46, relativeCrossArea: 1.12 },
  { pieceNumber: 7, zoneName: 'Center Tawa Slice 6', zoneCategory: 'middle_steak', meshName: 'fry-7', uStart: 0.46, uEnd: 0.52, relativeCrossArea: 1.08 },
  { pieceNumber: 8, zoneName: 'Mid-Loin Fry Slice 7', zoneCategory: 'middle_steak', meshName: 'fry-8', uStart: 0.52, uEnd: 0.58, relativeCrossArea: 0.98 },
  { pieceNumber: 9, zoneName: 'Solid Ring Slice 8', zoneCategory: 'middle_steak', meshName: 'fry-9', uStart: 0.58, uEnd: 0.64, relativeCrossArea: 0.86 },
  { pieceNumber: 10, zoneName: 'Lower Loin Fry Slice 9', zoneCategory: 'middle_steak', meshName: 'fry-10', uStart: 0.64, uEnd: 0.7, relativeCrossArea: 0.74 },
  { pieceNumber: 11, zoneName: 'Rear Oval Fry Slice 10', zoneCategory: 'middle_steak', meshName: 'fry-11', uStart: 0.7, uEnd: 0.76, relativeCrossArea: 0.6 },
  { pieceNumber: 12, zoneName: 'Crisp Medallion Slice 11', zoneCategory: 'tail', meshName: 'fry-12', uStart: 0.76, uEnd: 0.82, relativeCrossArea: 0.48 },
  { pieceNumber: 13, zoneName: 'Small Medallion Slice 12', zoneCategory: 'tail', meshName: 'fry-13', uStart: 0.82, uEnd: 0.88, relativeCrossArea: 0.36 },
  { pieceNumber: 14, zoneName: 'Tail Fin Cut', zoneCategory: 'tail', meshName: 'fry-14', uStart: 0.88, uEnd: 1.0, relativeCrossArea: 0.28 },
];

export const BONELESS_FILLET_ZONES: readonly PieceZoneTemplate[] = [
  { pieceNumber: 1, zoneName: 'Head & Spine Soup Frame', zoneCategory: 'head', meshName: 'fillet-1', uStart: 0.0, uEnd: 0.175, relativeCrossArea: 0.78 },
  { pieceNumber: 2, zoneName: 'Left Upper Boneless Loin', zoneCategory: 'fillet', meshName: 'fillet-2', uStart: 0.175, uEnd: 0.54, relativeCrossArea: 1.08 },
  { pieceNumber: 3, zoneName: 'Right Upper Boneless Loin', zoneCategory: 'fillet', meshName: 'fillet-3', uStart: 0.175, uEnd: 0.54, relativeCrossArea: 1.08 },
  { pieceNumber: 4, zoneName: 'Left Tail Boneless Fillet', zoneCategory: 'fillet', meshName: 'fillet-4', uStart: 0.54, uEnd: 0.86, relativeCrossArea: 0.76 },
  { pieceNumber: 5, zoneName: 'Right Tail Boneless Fillet', zoneCategory: 'fillet', meshName: 'fillet-5', uStart: 0.54, uEnd: 0.86, relativeCrossArea: 0.76 },
  { pieceNumber: 6, zoneName: 'Tail Fin Section', zoneCategory: 'tail', meshName: 'fillet-6', uStart: 0.86, uEnd: 1.0, relativeCrossArea: 0.32 },
];

export function getZonesForCutMode(cutMode: CutMode): readonly PieceZoneTemplate[] {
  if (cutMode === 'fry_cut') return FRY_CUT_ZONES;
  if (cutMode === 'boneless_fillet') return BONELESS_FILLET_ZONES;
  return CURRY_CUT_ZONES;
}

export function computePieceThicknessMm(uStart: number, uEnd: number, lengthCm: number): number {
  const span = Math.max(0.04, uEnd - uStart);
  const safeLengthCm = Math.max(12, lengthCm || 45);
  return Math.max(12, Math.round(span * safeLengthCm * 10));
}

/**
 * Generates species-calibrated, normalized fish pieces for any marketplace fish listing.
 * Formula:
 *   rawZoneWeight = zoneVolume(lengthCm, girthCm, uSpan) * speciesDensity
 * Normalized strictly so sum(estimatedWeightGrams) <= confirmedWeightKg * 1000.
 * Price:
 *   piecePrice = estimatedWeightKg * pricePerKg * zoneMultiplier
 */
export function generateCalibratedFishPieces(params: {
  listingId: string;
  species: SpeciesTemplate;
  cutMode: CutMode;
  lengthCm: number;
  girthCm: number;
  confirmedWeightKg: number;
  pricePerKg: number;
}): FishPiece[] {
  const { listingId, species, cutMode, lengthCm, girthCm, confirmedWeightKg, pricePerKg } = params;
  const spec = SPECIES_CONFIGS[species] ?? SPECIES_CONFIGS.kingfish;
  const zones = getZonesForCutMode(cutMode);

  // Max cross-sectional area estimated from girth: A = girth^2 / (4 * PI) * ovalFillFactor
  const maxCrossAreaCm2 = ((girthCm * girthCm) / (4 * Math.PI)) * spec.ovalFillFactor;

  const rawWeights = zones.map((zone) => {
    const segLengthCm = Math.max(1.2, (zone.uEnd - zone.uStart) * lengthCm);
    const zoneVolumeCm3 = segLengthCm * maxCrossAreaCm2 * zone.relativeCrossArea;
    return zoneVolumeCm3 * spec.densityGPerCm3;
  });

  const rawTotal = rawWeights.reduce((acc, w) => acc + w, 0) || 1;
  const confirmedTotalGrams = Math.max(250, Math.round(confirmedWeightKg * 1000));
  const minPieceGrams = Math.max(20, Math.min(40, Math.floor(confirmedTotalGrams / (zones.length * 2))));

  // Always calibrate estimated piece weights against the seller's confirmed scale weight
  let runningGrams = 0;
  return zones.map((zone, idx) => {
    const isLast = idx === zones.length - 1;
    let grams = Math.max(minPieceGrams, Math.round((rawWeights[idx] / rawTotal) * confirmedTotalGrams));
    if (isLast) {
      grams = Math.max(minPieceGrams, confirmedTotalGrams - runningGrams);
    } else if (runningGrams + grams > confirmedTotalGrams - minPieceGrams) {
      grams = Math.max(minPieceGrams, confirmedTotalGrams - runningGrams - minPieceGrams);
    }
    runningGrams += grams;

    const multiplier = ZONE_MULTIPLIERS[zone.zoneCategory];
    const priceInr = Math.max(15, Math.round((grams / 1000) * pricePerKg * multiplier));
    const thicknessMm = computePieceThicknessMm(zone.uStart, zone.uEnd, lengthCm);

    const zoneLabel =
      species === 'prawns'
        ? `Prawn Portion Pack ${String(zone.pieceNumber).padStart(2, '0')}`
        : zone.zoneName;

    return {
      id: `${listingId}-${cutMode}-p${zone.pieceNumber}`,
      listingId,
      pieceNumber: zone.pieceNumber,
      zoneName: zoneLabel,
      zoneCategory: zone.zoneCategory,
      cutMode,
      meshName: zone.meshName,
      uStart: zone.uStart,
      uEnd: zone.uEnd,
      thicknessMm,
      estimatedWeightGrams: grams,
      actualWeightGrams: null,
      zoneMultiplier: multiplier,
      priceInr,
      availabilityStatus: 'available',
      reservedByUserId: null,
      reservedByName: null,
      reservationExpiresAt: null,
      orderId: null,
    };
  });
}

export function formatSectionCode(pieceNumber: number): string {
  return String(pieceNumber).padStart(2, '0');
}

export function computeSteakSelectionSummary(pieces: ReadonlyArray<FishPiece>): {
  count: number;
  sectionCodes: string[];
  formattedSections: string;
  totalGrams: number;
  totalPriceInr: number;
} {
  const sorted = [...pieces].sort((a, b) => a.pieceNumber - b.pieceNumber);
  const sectionCodes = sorted.map((p) => formatSectionCode(p.pieceNumber));
  const totalGrams = sorted.reduce((sum, p) => sum + p.estimatedWeightGrams, 0);
  const totalPriceInr = sorted.reduce((sum, p) => sum + p.priceInr, 0);
  return {
    count: sorted.length,
    sectionCodes,
    formattedSections: sectionCodes.join(', '),
    totalGrams,
    totalPriceInr,
  };
}

/**
 * Computes live age, expiry state, and dynamic freshness-based price decay.
 * Price decay NEVER goes below minimumPricePerKg.
 */
export function computeFreshnessDecay(params: {
  basePricePerKg: number;
  minimumPricePerKg: number;
  freshnessGrade: FreshnessGrade;
  catchTimeIso: string;
  freshnessWindowEndIso: string;
  nowMs?: number;
}): {
  hoursSinceCatch: number;
  minutesRemaining: number;
  isExpired: boolean;
  currentPricePerKg: number;
  ageLabel: string;
} {
  const now = params.nowMs ?? Date.now();
  const catchMs = new Date(params.catchTimeIso).getTime();
  const endMs = new Date(params.freshnessWindowEndIso).getTime();
  const totalWindowMs = Math.max(60_000, endMs - catchMs);
  const elapsedMs = Math.max(0, now - catchMs);
  const remainingMs = Math.max(0, endMs - now);

  const hoursSinceCatch = Math.round((elapsedMs / 3_600_000) * 10) / 10;
  const minutesRemaining = Math.ceil(remainingMs / 60_000);
  const isExpired = now >= endMs;

  // Grade-based initial factor + smooth linear decay up to 14% across freshness window
  const gradeDiscount = params.freshnessGrade === 'A' ? 0 : params.freshnessGrade === 'B' ? 0.05 : 0.12;
  const elapsedFraction = Math.min(1, elapsedMs / totalWindowMs);
  const timeDecay = elapsedFraction > 0.45 ? ((elapsedFraction - 0.45) / 0.55) * 0.12 : 0;

  const decayed = Math.round(params.basePricePerKg * (1 - gradeDiscount - timeDecay));
  const currentPricePerKg = Math.max(params.minimumPricePerKg, decayed);

  const wholeHours = Math.floor(elapsedMs / 3_600_000);
  const remMins = Math.floor((elapsedMs % 3_600_000) / 60_000);
  const ageLabel =
    wholeHours <= 0
      ? `Caught ${Math.max(1, remMins)} min ago`
      : wholeHours === 1
        ? 'Caught 1 hour ago'
        : `Caught ${wholeHours} hours ago`;

  return {
    hoursSinceCatch,
    minutesRemaining,
    isExpired,
    currentPricePerKg,
    ageLabel,
  };
}

export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatWeight(grams: number): string {
  if (grams >= 1000) {
    return `${(grams / 1000).toFixed(2)} kg`;
  }
  return `${Math.round(grams)} g`;
}

/**
 * Checks whether a buyer is still within the 30-minute complaint window after delivery.
 */
export function isWithinComplaintWindow(deliveredOrConfirmedIso: string | null, nowMs = Date.now()): boolean {
  if (!deliveredOrConfirmedIso) return false;
  const refMs = new Date(deliveredOrConfirmedIso).getTime();
  return nowMs - refMs <= 30 * 60 * 1000;
}
