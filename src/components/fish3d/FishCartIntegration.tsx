import {
  BadgeCheck,
  CheckSquare,
  Heart,
  MapPin,
  Scale,
  ShoppingCart,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CleaningOption,
  CutMode,
  FishPiece,
  ListingWithDetails,
} from '../../shared/types';
import {
  computeSteakSelectionSummary,
  formatInr,
  formatSectionCode,
  formatWeight,
} from '../../shared/pricing';

export interface FishCartIntegrationProps {
  listing: ListingWithDetails;
  activePieces: ReadonlyArray<FishPiece>;
  selectedPieces: ReadonlyArray<FishPiece>;
  cutMode: CutMode;
  cleaningOption: CleaningOption;
  currentPricePerKg: number;
  distanceKm: number;
  isSavedSeller: boolean;
  submitting: boolean;
  weightGrams: number;
  onChangeCutMode: (mode: CutMode) => void;
  onChangeCleaningOption: (opt: CleaningOption) => void;
  onRemoveSelectedPiece: (pieceId: string) => void;
  onSelectAllAvailable: () => void;
  onClearSelection: () => void;
  onAddSelectedSteaksToCart: () => void;
  onToggleFavoriteSeller: () => void;
  onChangeWeightGrams: (grams: number) => void;
  onAddWeightToCart: () => void;
}

export function FishCartIntegration({
  listing,
  activePieces,
  selectedPieces,
  cutMode,
  cleaningOption,
  currentPricePerKg,
  distanceKm,
  isSavedSeller,
  submitting,
  weightGrams,
  onChangeCutMode,
  onChangeCleaningOption,
  onRemoveSelectedPiece,
  onSelectAllAvailable,
  onClearSelection,
  onAddSelectedSteaksToCart,
  onToggleFavoriteSeller,
  onChangeWeightGrams,
  onAddWeightToCart,
}: FishCartIntegrationProps) {
  const summary = computeSteakSelectionSummary(selectedPieces);
  const availableCount = activePieces.filter((p) => p.availabilityStatus === 'available').length;

  return (
    <aside
      className="rounded-2xl bg-[#06182b] border border-sky-200/15 p-4 space-y-4"
      data-testid="fish-cart-panel"
    >
      {/* Fish Name, Species, Base Price */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold text-teal-300">
            Grade {listing.freshnessGrade} · {listing.localName}
          </div>
          <h1 className="font-display text-lg sm:text-xl font-extrabold text-white leading-snug mt-0.5">
            {listing.fishName}
          </h1>
          <div className="text-xs text-slate-400 mt-0.5 font-mono-tabular">
            {listing.confirmedWeightKg} kg · {listing.lengthCm} cm · {availableCount}/{activePieces.length} open
          </div>
        </div>
        <button
          type="button"
          onClick={onToggleFavoriteSeller}
          aria-label="Save fisherman"
          title="Save fisherman"
          className={`p-2 rounded-xl border shrink-0 cursor-pointer transition-colors ${
            isSavedSeller
              ? 'bg-rose-500/20 border-rose-400/40 text-rose-300'
              : 'bg-white/6 border-sky-200/15 text-slate-300 hover:text-rose-300'
          }`}
        >
          <Heart className={`w-4 h-4 ${isSavedSeller ? 'fill-rose-400' : ''}`} />
        </button>
      </div>

      {/* Price/kg + Seller Card */}
      <div className="rounded-xl bg-[#081f36] border border-sky-200/12 p-3 space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-mono-tabular text-2xl font-extrabold text-teal-300">
            {formatInr(currentPricePerKg)}
            <span className="text-xs font-medium text-slate-400"> / kg</span>
          </span>
          {currentPricePerKg < listing.basePricePerKg && (
            <span className="font-mono-tabular text-xs text-slate-500 line-through">
              {formatInr(listing.basePricePerKg)}/kg
            </span>
          )}
        </div>
        <div className="pt-2 border-t border-sky-200/10 text-xs space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-white inline-flex items-center gap-1 truncate">
              {listing.seller.verified && <BadgeCheck className="w-3.5 h-3.5 text-teal-400 shrink-0" />}
              <span className="truncate">{listing.seller.businessName}</span>
            </span>
            <span className="font-mono-tabular font-bold text-amber-300 inline-flex items-center gap-0.5 shrink-0">
              <Star className="w-3 h-3 fill-amber-300 text-amber-300" /> {listing.seller.rating.toFixed(1)}
            </span>
          </div>
          <div className="text-slate-400 flex items-center gap-1">
            <MapPin className="w-3 h-3 text-teal-400 shrink-0" />
            <span className="truncate">{listing.catchLocation.split(',')[0]} · {distanceKm.toFixed(1)} km</span>
          </div>
        </div>
      </div>

      {/* Cut Style Selector */}
      <div className="space-y-1.5">
        <label className="text-xs font-bold text-slate-200 block">Cut Style</label>
        <div className="grid grid-cols-1 gap-1.5">
          {(
            [
              { id: 'curry_cut', label: 'Curry Cut (10 Steaks)' },
              { id: 'fry_cut', label: 'Fry Cut (14 Thin Slices)' },
              { id: 'boneless_fillet', label: 'Boneless Fillet (6 Cuts)' },
            ] as Array<{ id: CutMode; label: string }>
          )
            .filter((m) => listing.supportedCutModes.includes(m.id))
            .map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => onChangeCutMode(mode.id)}
                data-testid={`cut-mode-${mode.id}`}
                className={`px-3 py-2 rounded-xl text-xs font-semibold text-left transition-colors cursor-pointer ${
                  cutMode === mode.id
                    ? 'bg-[#0D9488] text-[#04111f] font-bold'
                    : 'bg-white/6 hover:bg-white/12 text-slate-200 border border-sky-200/12'
                }`}
              >
                {mode.label}
              </button>
            ))}
        </div>
      </div>

      {/* Selected Steaks Summary */}
      <div className="rounded-xl bg-[#081f36] border border-teal-400/25 p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-white">Selected Steak Summary</span>
          <span className="font-mono-tabular text-xs font-bold text-teal-300">
            {summary.count} picked
          </span>
        </div>

        {/* Exact required format: Selected Sections: 03, 05, 08 */}
        <div
          className="text-xs text-slate-200 font-mono-tabular bg-[#04111f]/80 border border-sky-200/12 rounded-lg px-2.5 py-2"
          data-testid="selected-sections-summary"
        >
          Selected Sections:{' '}
          <strong className="text-teal-300">
            {summary.count > 0 ? summary.formattedSections : 'None yet'}
          </strong>
        </div>

        {/* Removable individual chips */}
        {selectedPieces.length > 0 && (
          <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
            {[...selectedPieces]
              .sort((a, b) => a.pieceNumber - b.pieceNumber)
              .map((p) => {
                const code = formatSectionCode(p.pieceNumber);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onRemoveSelectedPiece(p.id)}
                    aria-label={`Remove section ${code}`}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-teal-500/20 border border-teal-400/35 text-[11px] font-mono-tabular font-bold text-teal-200 hover:bg-rose-500/20 hover:border-rose-400/40 hover:text-rose-200 cursor-pointer"
                  >
                    #{code} ({formatWeight(p.estimatedWeightGrams)})
                    <X className="w-3 h-3" />
                  </button>
                );
              })}
          </div>
        )}

        {/* Quick Multi-Select Controls */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onSelectAllAvailable}
            data-testid="select-all-available-btn"
            className="py-1.5 px-2.5 rounded-lg bg-white/8 hover:bg-white/15 text-[11px] font-semibold text-white inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <CheckSquare className="w-3.5 h-3.5 text-teal-300" /> Select All Open
          </button>
          <button
            type="button"
            disabled={selectedPieces.length === 0}
            onClick={onClearSelection}
            data-testid="clear-selection-btn"
            className="py-1.5 px-2.5 rounded-lg bg-white/8 hover:bg-rose-500/20 disabled:opacity-35 text-[11px] font-semibold text-slate-200 inline-flex items-center justify-center gap-1 cursor-pointer disabled:cursor-not-allowed"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear Selection
          </button>
        </div>

        {/* Cleaning / Preparation Option */}
        <div className="space-y-1">
          <label htmlFor="cleaning-pref-select" className="text-[11px] font-semibold text-slate-300 block">
            Cleaning & Preparation
          </label>
          <select
            id="cleaning-pref-select"
            value={cleaningOption}
            onChange={(e) => onChangeCleaningOption(e.target.value as CleaningOption)}
            className="w-full px-2.5 py-2 rounded-lg bg-[#04111f]/90 border border-sky-200/15 text-xs text-white"
          >
            <option value="curry_cut" className="bg-[#061a2e]">Descaled, Gutted & Curry Steaks</option>
            <option value="fry_cut" className="bg-[#061a2e]">Descaled, Gutted & Tawa Fry Cuts</option>
            <option value="boneless_fillet" className="bg-[#061a2e]">Skin-on Boneless Fillet</option>
            <option value="cleaned" className="bg-[#061a2e]">Cleaned & Gutted Only</option>
          </select>
        </div>

        {/* Totals */}
        <div className="pt-2 border-t border-sky-200/12 space-y-1.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-300">Total Selected Weight</span>
            <strong className="font-mono-tabular text-white" data-testid="total-selected-weight">
              {formatWeight(summary.totalGrams)}
            </strong>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="font-bold text-white">Total Price</span>
            <strong className="font-mono-tabular text-lg text-teal-300" data-testid="total-selected-price">
              {formatInr(summary.totalPriceInr)}
            </strong>
          </div>
        </div>

        <button
          type="button"
          disabled={submitting || summary.count === 0}
          onClick={onAddSelectedSteaksToCart}
          data-testid="reserve-pieces-btn"
          className="w-full py-3 px-3.5 rounded-xl bg-[#0D9488] hover:bg-[#14b8a6] disabled:bg-slate-700 disabled:text-slate-400 text-[#04111f] text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          <ShoppingCart className="w-4 h-4" />
          {submitting
            ? 'Locking Steaks...'
            : summary.count > 0
              ? `Add ${summary.count} Selected Steak${summary.count === 1 ? '' : 's'} to Cart`
              : 'Add Selected Steaks to Cart'}
        </button>
      </div>

      {/* Optional Quick Weight Order for Medium/Small catches */}
      {listing.sizeType !== 'big' && (
        <div className="rounded-xl bg-[#081f36] border border-sky-200/12 p-3 space-y-2.5">
          <div className="text-xs font-bold text-white inline-flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5 text-teal-300" /> Or Order Whole Batch by Weight
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {[500, 1000, 1500].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => onChangeWeightGrams(g)}
                className={`py-1.5 rounded-lg text-xs font-mono-tabular font-bold cursor-pointer ${
                  weightGrams === g
                    ? 'bg-teal-500/25 border border-teal-400 text-teal-200'
                    : 'bg-[#04111f]/70 border border-sky-200/15 text-slate-300'
                }`}
              >
                {formatWeight(g)}
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={submitting || listing.availableWeightKg <= 0}
            onClick={onAddWeightToCart}
            data-testid="add-weight-cart-btn"
            className="w-full py-2 rounded-lg bg-white/10 hover:bg-white/18 text-white text-xs font-bold cursor-pointer"
          >
            Add {formatWeight(weightGrams)} ({formatInr((weightGrams / 1000) * currentPricePerKg)})
          </button>
        </div>
      )}
    </aside>
  );
}
