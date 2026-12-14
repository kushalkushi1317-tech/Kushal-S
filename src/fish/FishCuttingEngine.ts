import type { CutMode, FishPiece, SpeciesTemplate } from '../shared/types';
import {
  PLINTH_TOP_Y,
  buildDynamicFishModel,
  buildIsolatedSteakModel,
  computeDynamicPieceOffsetX,
  computeDynamicPieceOffsetZ,
  type FishModelBundle,
  type IsolatedSteakBundle,
} from './buildFishModel';

export {
  PLINTH_TOP_Y,
  buildDynamicFishModel,
  buildIsolatedSteakModel,
  computeDynamicPieceOffsetX,
  computeDynamicPieceOffsetZ,
  type FishModelBundle,
  type IsolatedSteakBundle,
};

/**
 * High-level FishCuttingEngine facade coordinating whole-fish cross-section cutting
 * and isolated individual steak mesh creation for every supported FishPick species.
 */
export const FishCuttingEngine = {
  buildCompleteFish(params: {
    species: SpeciesTemplate;
    pieces: ReadonlyArray<FishPiece>;
    cutMode: CutMode;
    maxAnisotropy: number;
  }): FishModelBundle {
    return buildDynamicFishModel(params);
  },

  buildIsolatedSteak(params: {
    species: SpeciesTemplate;
    piece: FishPiece;
    cutMode: CutMode;
    maxAnisotropy: number;
  }): IsolatedSteakBundle {
    return buildIsolatedSteakModel(params);
  },
};
