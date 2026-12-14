import {
  ArrowLeft,
  BadgeCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  MapPin,
  Ruler,
  Scale,
  ShoppingCart,
  Star,
} from 'lucide-react';
import type { FishPiece, ListingWithDetails } from '../../shared/types';
import {
  computePieceThicknessMm,
  formatInr,
  formatSectionCode,
  formatWeight,
} from '../../shared/pricing';
import { getSpeciesVisualConfig } from '../../fish/FishSpeciesConfig';

export interface SteakDetailsPanelProps {
  listing: ListingWithDetails;
  activePiece: FishPiece | null;
  isInspecting: boolean;
  isSelected: boolean;
  isLockedByOther: boolean;
  ageLabel: string;
  currentPricePerKg: number;
  distanceKm: number;
  submitting: boolean;
  hasPrevious: boolean;
  hasNext: boolean;
  onToggleSelect: (pieceId: string) => void;
  onAddThisSteakToCart: (pieceId: string) => void;
  onInspectPrevious: () => void;
  onInspectNext: () => void;
  onStartInspecting: (pieceId: string) => void;
  onReturnToCompleteFish: () => void;
}

export function SteakDetailsPanel({
  listing,
  activePiece,
  isInspecting,
  isSelected,
  isLockedByOther,
  ageLabel,
  currentPricePerKg,
  distanceKm,
  submitting,
  hasPrevious,
  hasNext,
  onToggleSelect,
  onAddThisSteakToCart,
  onInspectPrevious,
  onInspectNext,
  onStartInspecting,
  onReturnToCompleteFish,
}: SteakDetailsPanelProps) {
  const speciesCfg = getSpeciesVisualConfig(listing.species);

  if (!activePiece) {
    return (
      <aside
        className="rounded-2xl bg-[#06182b] border border-sky-200/15 p-4 space-y-4"
        data-testid="steak-details-panel"
      >
        <div className="space-y-1">
          <p className="text-xs font-semibold text-teal-300">Individual Steak Inspector</p>
          <h2 className="font-display text-lg font-bold text-white">Click Any Steak Section</h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Click any cross-sectional slice on the 3D fish or the bottom strip to isolate it in enlarged 3D, inspect front/back cut faces, and review calibrated weight, thickness, and price.
          </p>
        </div>
      </aside>
    );
  }

  const sectionCode = formatSectionCode(activePiece.pieceNumber);
  const thicknessMm =
    activePiece.thicknessMm ??
    computePieceThicknessMm(activePiece.uStart, activePiece.uEnd, listing.lengthCm);
  const effectiveRatePerKg = Math.round(currentPricePerKg * activePiece.zoneMultiplier);

  const statusLabel =
    activePiece.availabilityStatus === 'sold'
      ? 'Sold'
      : activePiece.availabilityStatus === 'reserved'
        ? isLockedByOther
          ? 'Reserved by Another Buyer'
          : 'Reserved in Your Cart'
        : 'Available Now';

  const statusClass =
    activePiece.availabilityStatus === 'sold'
      ? 'bg-rose-500/15 text-rose-200 border-rose-400/30'
      : activePiece.availabilityStatus === 'reserved'
        ? 'bg-amber-500/15 text-amber-200 border-amber-400/30'
        : 'bg-teal-500/15 text-teal-200 border-teal-400/35';

  return (
    <aside
      className="rounded-2xl bg-[#06182b] border border-sky-200/15 p-4 space-y-4"
      data-testid="steak-details-panel"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-[11px] font-semibold text-teal-300 uppercase tracking-wider">
            {isInspecting ? 'Isolated 3D Inspection' : 'Featured Section Preview'}
          </div>
          <h2
            className="font-display text-xl font-extrabold text-white mt-0.5"
            data-testid="inspected-section-heading"
          >
            Section {sectionCode}
          </h2>
          <p className="text-xs font-semibold text-slate-200 mt-0.5">{activePiece.zoneName}</p>
        </div>
        <span className={`px-2.5 py-1 rounded-md border text-[11px] font-bold whitespace-nowrap ${statusClass}`}>
          {statusLabel}
        </span>
      </div>

      {/* Species & Scientific Context */}
      <div className="rounded-xl bg-[#081f36] border border-sky-200/12 p-3 text-xs space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-slate-400">Species</span>
          <span className="font-semibold text-white text-right">{speciesCfg.commonName}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-slate-400">Local Name</span>
          <span className="text-slate-200">{listing.localName}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-slate-400">Freshness</span>
          <span className="text-teal-300 font-semibold inline-flex items-center gap-1">
            <Clock className="w-3 h-3" /> Grade {listing.freshnessGrade} · {ageLabel}
          </span>
        </div>
      </div>

      {/* Key Metrics Grid: Weight, Thickness, Rate, Exact Section Price */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-xl bg-[#081f36] border border-sky-200/12 p-3">
          <div className="text-[11px] text-slate-400 inline-flex items-center gap-1">
            <Scale className="w-3 h-3 text-teal-300" /> Approx. Weight
          </div>
          <div
            className="font-mono-tabular text-base font-extrabold text-white mt-1"
            data-testid="inspected-section-weight"
          >
            {formatWeight(activePiece.estimatedWeightGrams)}
          </div>
        </div>
        <div className="rounded-xl bg-[#081f36] border border-sky-200/12 p-3">
          <div className="text-[11px] text-slate-400 inline-flex items-center gap-1">
            <Ruler className="w-3 h-3 text-teal-300" /> Thickness
          </div>
          <div
            className="font-mono-tabular text-base font-extrabold text-white mt-1"
            data-testid="inspected-section-thickness"
          >
            ~{thicknessMm} mm
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-[#09233c] border border-teal-400/25 p-3.5 flex items-center justify-between gap-3">
        <div>
          <div className="text-[11px] text-slate-300">Section Price ({formatInr(effectiveRatePerKg)}/kg)</div>
          <div
            className="font-mono-tabular text-2xl font-extrabold text-teal-300 mt-0.5"
            data-testid="inspected-section-price"
          >
            {formatInr(activePiece.priceInr)}
          </div>
        </div>
        <div className="text-right text-[11px] text-slate-400">
          <div>Cut Multiplier</div>
          <div className="font-mono-tabular font-bold text-slate-200">
            ×{activePiece.zoneMultiplier.toFixed(2)}
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="space-y-2">
        {!isInspecting && (
          <button
            type="button"
            onClick={() => onStartInspecting(activePiece.id)}
            data-testid="open-steak-inspector-btn"
            className="w-full py-2.5 px-3.5 rounded-xl bg-white/10 hover:bg-white/18 border border-teal-400/35 text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Eye className="w-4 h-4 text-teal-300" />
            Inspect Section {sectionCode} in Enlarged 3D
          </button>
        )}

        <button
          type="button"
          disabled={isLockedByOther}
          onClick={() => onToggleSelect(activePiece.id)}
          data-testid="select-this-steak-btn"
          className={`w-full py-2.5 px-3.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
            isSelected
              ? 'bg-teal-500/25 border border-teal-400 text-teal-200 hover:bg-teal-500/35'
              : 'bg-white/10 hover:bg-white/18 border border-sky-200/20 text-white'
          }`}
        >
          <Check className="w-4 h-4" />
          {isSelected ? `Selected (Section ${sectionCode}) — Remove` : 'Select This Steak'}
        </button>

        <button
          type="button"
          disabled={isLockedByOther || submitting}
          onClick={() => onAddThisSteakToCart(activePiece.id)}
          data-testid="add-inspected-steak-cart-btn"
          className="w-full py-3 px-4 rounded-xl bg-[#0D9488] hover:bg-[#14b8a6] disabled:bg-slate-700 disabled:text-slate-400 text-[#04111f] text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          <ShoppingCart className="w-4 h-4" />
          {submitting ? 'Reserving Steak...' : `Add Section ${sectionCode} to Cart`}
        </button>
      </div>

      {/* Seamless Section Stepping + Return */}
      <div className="pt-2 border-t border-sky-200/12 space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!hasPrevious}
            onClick={onInspectPrevious}
            data-testid="inspect-prev-steak-btn"
            className="py-2 px-2.5 rounded-xl bg-white/8 hover:bg-white/15 disabled:opacity-35 text-xs font-semibold text-white inline-flex items-center justify-center gap-1 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Inspect Previous
          </button>
          <button
            type="button"
            disabled={!hasNext}
            onClick={onInspectNext}
            data-testid="inspect-next-steak-btn"
            className="py-2 px-2.5 rounded-xl bg-white/8 hover:bg-white/15 disabled:opacity-35 text-xs font-semibold text-white inline-flex items-center justify-center gap-1 cursor-pointer disabled:cursor-not-allowed"
          >
            Inspect Next <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {isInspecting && (
          <button
            type="button"
            onClick={onReturnToCompleteFish}
            data-testid="return-complete-fish-btn"
            className="w-full py-2 px-3 rounded-xl bg-white/6 hover:bg-white/14 border border-sky-200/15 text-xs font-semibold text-slate-200 inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-teal-300" /> Return to Complete Fish
          </button>
        )}
      </div>

      {/* Verified Seller Info */}
      <div className="rounded-xl bg-[#081f36] border border-sky-200/12 p-3 text-xs space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold text-white inline-flex items-center gap-1.5 truncate">
            {listing.seller.verified && <BadgeCheck className="w-3.5 h-3.5 text-teal-400 shrink-0" />}
            <span className="truncate">{listing.seller.businessName}</span>
          </span>
          <span className="font-mono-tabular font-bold text-amber-300 inline-flex items-center gap-0.5 shrink-0">
            <Star className="w-3 h-3 fill-amber-300 text-amber-300" /> {listing.seller.rating.toFixed(1)}
          </span>
        </div>
        <div className="text-slate-400 inline-flex items-center gap-1">
          <MapPin className="w-3 h-3 text-teal-400 shrink-0" />
          {listing.seller.area} · {distanceKm.toFixed(1)} km away
        </div>
      </div>
    </aside>
  );
}
