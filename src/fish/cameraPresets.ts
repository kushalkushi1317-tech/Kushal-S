import type { SpeciesTemplate } from '../shared/types';
import { getSpeciesBoundingMetrics } from './FishSpeciesConfig';

export type CompleteFishCameraView =
  | 'reset'
  | 'front'
  | 'back'
  | 'left'
  | 'right'
  | 'top'
  | 'cross-section';

export type SteakInspectionCameraView =
  | 'reset'
  | 'front'
  | 'back'
  | 'left'
  | 'right'
  | 'top'
  | 'bottom'
  | 'orbit360';

export interface CameraPose {
  position: [number, number, number];
  target: [number, number, number];
  autoOrbit?: boolean;
}

/**
 * Computes responsive camera framing for the Complete Fish 3D Viewer,
 * calibrated to the specific species' anatomical proportions (e.g., tall Pomfret vs elongated Kingfish).
 */
export function getCompleteFishCameraPose(params: {
  view: CompleteFishCameraView;
  species: SpeciesTemplate;
  explosionAmount: number;
  focusCenterX?: number;
  aspect?: number;
  compactHero?: boolean;
}): CameraPose {
  const {
    view,
    species,
    explosionAmount,
    focusCenterX = 0,
    aspect = 1.6,
    compactHero = false,
  } = params;

  const metrics = getSpeciesBoundingMetrics(species);
  const lengthScale = metrics.bodyLength / 8.6;
  const heightScale = Math.max(1, metrics.maxHeight / 1.9);
  const spreadPull = explosionAmount * 4.9 * lengthScale;
  const narrowFactor = aspect < 1.52 ? Math.min(2.35, 1.54 / Math.max(0.45, aspect)) : 1.0;
  const distFactor = Math.max(lengthScale, heightScale * 0.92) * narrowFactor;

  if (compactHero) {
    return {
      position: [
        (2.4 + spreadPull * 0.35) * distFactor,
        1.55 * Math.min(1.4, distFactor),
        (9.2 + spreadPull * 0.95) * distFactor,
      ],
      target: [0.05, -0.12, 0],
    };
  }

  switch (view) {
    case 'front':
      // Full broadside front presentation (head left -> tail right)
      return {
        position: [0.08, 0.35 * heightScale, (11.2 + spreadPull * 1.1) * distFactor],
        target: [0.08, -0.1, 0],
      };
    case 'back':
      // Opposite broadside flank
      return {
        position: [0.08, 0.45 * heightScale, -(11.2 + spreadPull * 1.1) * distFactor],
        target: [0.08, -0.1, 0],
      };
    case 'left':
      // Looking from the head end along the spine
      return {
        position: [-(7.8 + spreadPull * 0.9) * distFactor, 1.35 * heightScale, 2.3 * narrowFactor],
        target: [0.0, -0.05, 0],
      };
    case 'right':
      // Looking from the tail end toward the head
      return {
        position: [(7.8 + spreadPull * 0.9) * distFactor, 1.35 * heightScale, 2.3 * narrowFactor],
        target: [0.0, -0.05, 0],
      };
    case 'top':
      return {
        position: [0.08, (10.0 + spreadPull * 1.1) * distFactor, 2.2],
        target: [0.08, -0.1, 0],
      };
    case 'cross-section':
      return {
        position: [
          focusCenterX + 2.85 * Math.min(1.4, distFactor),
          0.72 * heightScale,
          2.65 * Math.min(1.45, distFactor),
        ],
        target: [focusCenterX - 0.08, -0.05, 0],
      };
    case 'reset':
    default:
      return {
        position: [
          (2.65 + spreadPull * 0.4) * distFactor,
          (1.8 + spreadPull * 0.24) * Math.min(1.45, distFactor),
          (10.35 + spreadPull * 1.05) * distFactor,
        ],
        target: [0.08, -0.14, 0],
      };
  }
}

/**
 * Computes all 8 smooth camera inspection poses for the dedicated Individual Steak Inspection Viewer.
 * The isolated steak is centered at (0, 0, 0) with:
 * - Exposed anterior cut face on -X
 * - Exposed posterior cut face on +X
 * - Left flank skin on +Z, right flank skin on -Z
 * - Dorsal ridge on +Y, ventral underside on -Y
 */
export function getSteakInspectionCameraPose(params: {
  view: SteakInspectionCameraView;
  boundingRadius?: number;
  aspect?: number;
}): CameraPose {
  const { view, boundingRadius = 1.05, aspect = 1.4 } = params;
  const r = Math.max(0.55, boundingRadius);
  const narrowBoost = aspect < 1.1 ? Math.min(1.45, 1.15 / Math.max(0.5, aspect)) : 1.0;
  const d = r * 3.15 * narrowBoost;

  switch (view) {
    case 'front':
      // Direct view of the complete exposed anterior (-X) cross-section face
      return {
        position: [-d, r * 0.08, r * 0.12],
        target: [0, 0, 0],
        autoOrbit: false,
      };
    case 'back':
      // Direct view of the opposite posterior (+X) cut face
      return {
        position: [d, r * 0.08, -r * 0.12],
        target: [0, 0, 0],
        autoOrbit: false,
      };
    case 'left':
      // Left-side flank skin & thickness inspection (+Z)
      return {
        position: [0, r * 0.1, d],
        target: [0, 0, 0],
        autoOrbit: false,
      };
    case 'right':
      // Right-side flank skin & thickness inspection (-Z)
      return {
        position: [0, r * 0.1, -d],
        target: [0, 0, 0],
        autoOrbit: false,
      };
    case 'top':
      // Dorsal ridge & upper profile (+Y)
      return {
        position: [0.08 * r, d * 1.02, 0.22 * r],
        target: [0, 0, 0],
        autoOrbit: false,
      };
    case 'bottom':
      // Ventral belly underside (-Y)
      return {
        position: [0.08 * r, -d * 1.02, 0.22 * r],
        target: [0, 0, 0],
        autoOrbit: false,
      };
    case 'orbit360':
      // Smooth unrestricted 360-degree turntable showcase angle
      return {
        position: [d * 0.72, d * 0.44, d * 0.74],
        target: [0, 0, 0],
        autoOrbit: true,
      };
    case 'reset':
    default:
      // Signature 3/4 inspection angle revealing exposed pink-white flesh, bone, AND skin thickness together
      return {
        position: [d * 0.74, d * 0.34, d * 0.68],
        target: [0, 0, 0],
        autoOrbit: false,
      };
  }
}

export const STEAK_CAMERA_VIEW_LABELS: ReadonlyArray<{
  id: SteakInspectionCameraView;
  label: string;
  hint: string;
}> = [
  { id: 'front', label: 'Front', hint: 'Exposed anterior cut face' },
  { id: 'back', label: 'Back', hint: 'Opposite cut face' },
  { id: 'left', label: 'Left', hint: 'Left flank skin & thickness' },
  { id: 'right', label: 'Right', hint: 'Right flank skin & thickness' },
  { id: 'top', label: 'Top', hint: 'Dorsal ridge' },
  { id: 'bottom', label: 'Bottom', hint: 'Ventral underside' },
  { id: 'orbit360', label: '360°', hint: 'Smooth turntable rotation' },
  { id: 'reset', label: 'Reset', hint: 'Default 3/4 inspection angle' },
];
