import type { SpeciesTemplate } from '../shared/types';
import {
  FISH_SPECIES_VISUAL_CONFIGS,
  type FishSpeciesVisualConfig,
} from './FishSpeciesConfig';

export interface SpeciesAssetEntry {
  species: SpeciesTemplate;
  isSupported: true;
  modelType: 'procedural_steak_mesh' | 'procedural_portion_mesh' | 'glb';
  glbUrl: string | null;
  config: FishSpeciesVisualConfig;
}

export interface UnsupportedSpeciesFallback {
  species: string;
  isSupported: false;
  modelType: 'unsupported_fallback';
  glbUrl: null;
  config: null;
  fallbackMessage: string;
}

export type ResolvedSpeciesAsset = SpeciesAssetEntry | UnsupportedSpeciesFallback;

const REGISTERED_SPECIES_KEYS = new Set<string>(Object.keys(FISH_SPECIES_VISUAL_CONFIGS));

export function isRegisteredSpecies(species: string): species is SpeciesTemplate {
  return REGISTERED_SPECIES_KEYS.has(species);
}

/**
 * Centralized FishAssetRegistry.
 * Resolves a marketplace species to its dedicated species-specific 3D model configuration.
 * Never substitutes or misrepresents another species when an unmapped species is passed.
 */
export function resolveSpeciesAsset(
  species: string,
  customGlbUrl?: string | null,
): ResolvedSpeciesAsset {
  const normalized = (species || '').trim().toLowerCase();
  if (!isRegisteredSpecies(normalized)) {
    return {
      species,
      isSupported: false,
      modelType: 'unsupported_fallback',
      glbUrl: null,
      config: null,
      fallbackMessage: `Dedicated 3D anatomical model for "${species || 'Unknown Species'}" is not yet registered. Showing verified product details and section availability without substituting another fish species.`,
    };
  }

  const config = FISH_SPECIES_VISUAL_CONFIGS[normalized];
  return {
    species: normalized,
    isSupported: true,
    modelType: customGlbUrl
      ? 'glb'
      : config.cutType === 'portions'
        ? 'procedural_portion_mesh'
        : 'procedural_steak_mesh',
    glbUrl: customGlbUrl ?? null,
    config,
  };
}

export function listRegisteredSpecies(): SpeciesTemplate[] {
  return Object.keys(FISH_SPECIES_VISUAL_CONFIGS) as SpeciesTemplate[];
}
