import { Check, Eye, Lock } from 'lucide-react';
import type { FishPiece, SpeciesTemplate } from '../../shared/types';
import { formatInr, formatSectionCode, formatWeight } from '../../shared/pricing';
import { getSpeciesVisualConfig, sampleSpeciesSection } from '../../fish/FishSpeciesConfig';

export interface FishSectionSelectorProps {
  species: SpeciesTemplate;
  pieces: ReadonlyArray<FishPiece>;
  selectedPieceIds: ReadonlyArray<string>;
  inspectedPieceId: string | null;
  currentUserId: string | null;
  onInspectPiece: (pieceId: string) => void;
  onToggleSelectPiece: (pieceId: string) => void;
}

function SteakThumbGlyph({
  species,
  uMid,
  isInspected,
  isSelected,
  isLocked,
}: {
  species: SpeciesTemplate;
  uMid: number;
  isInspected: boolean;
  isSelected: boolean;
  isLocked: boolean;
}) {
  const cfg = getSpeciesVisualConfig(species);
  const sec = sampleSpeciesSection(species, uMid);
  // Normalize cross-section oval aspect to fit cleanly inside 44x32 viewBox
  const rx = Math.max(7, Math.min(18, sec.halfW * 26));
  const ry = Math.max(6, Math.min(13.5, sec.ry * 12));
  const skinStroke = isLocked ? '#475569' : cfg.skinPalette.dorsalMid;
  const fleshFill = isLocked ? '#334155' : cfg.fleshPalette.coreMid;
  const boneFill = isLocked ? '#64748b' : cfg.fleshPalette.boneOuter;

  return (
    <svg
      width="44"
      height="32"
      viewBox="0 0 44 32"
      className="shrink-0"
      aria-hidden="true"
    >
      <ellipse
        cx="22"
        cy="16"
        rx={rx}
        ry={ry}
        fill={fleshFill}
        stroke={isInspected ? '#2dd4bf' : isSelected ? '#14b8a6' : skinStroke}
        strokeWidth={isInspected || isSelected ? '2.4' : '2'}
      />
      <ellipse
        cx="22"
        cy="16"
        rx={rx * 0.62}
        ry={ry * 0.62}
        fill="none"
        stroke="rgba(255,255,255,0.35)"
        strokeWidth="0.9"
      />
      <circle cx="22" cy="15.5" r={Math.max(2.1, Math.min(3.4, rx * 0.22))} fill={boneFill} />
    </svg>
  );
}

export function FishSectionSelector({
  species,
  pieces,
  selectedPieceIds,
  inspectedPieceId,
  currentUserId,
  onInspectPiece,
  onToggleSelectPiece,
}: FishSectionSelectorProps) {
  const selectedSet = new Set(selectedPieceIds);

  return (
    <section
      className="rounded-2xl bg-[#06182b] border border-sky-200/15 p-3.5 sm:p-4 space-y-3"
      aria-label="Steak sections strip"
      data-testid="fish-section-selector"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display font-bold text-sm sm:text-base text-white">
            All {pieces.length} Cross-Sectional {species === 'prawns' ? 'Portions' : 'Steaks'} (Head → Tail)
          </h2>
          <p className="text-xs text-slate-400">
            Click any section to inspect in enlarged 3D, or toggle the checkmark to select multiple steaks.
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-slate-300">
          <span className="text-teal-300 font-semibold">Teal Border: Inspecting / Selected</span>
          <span aria-hidden="true">·</span>
          <span>Muted: Sold / Reserved</span>
        </div>
      </div>

      {/* Horizontal scrollable thumbnail strip */}
      <div className="flex gap-2.5 overflow-x-auto pb-2 snap-x">
        {pieces.map((piece) => {
          const isLockedOther =
            piece.availabilityStatus === 'sold' ||
            (piece.availabilityStatus === 'reserved' && piece.reservedByUserId !== currentUserId);
          const isSelected = selectedSet.has(piece.id);
          const isInspected = inspectedPieceId === piece.id;
          const code = formatSectionCode(piece.pieceNumber);
          const uMid = (piece.uStart + piece.uEnd) * 0.5;

          return (
            <div
              key={piece.id}
              className={`snap-start shrink-0 w-[166px] rounded-xl border p-2.5 transition-colors flex flex-col justify-between gap-2 ${
                isInspected
                  ? 'bg-teal-500/20 border-teal-400 ring-1 ring-teal-400/50'
                  : isSelected
                    ? 'bg-teal-500/12 border-teal-400/70'
                    : isLockedOther
                      ? 'bg-[#061524] border-white/10 text-slate-400'
                      : 'bg-[#081f36] border-sky-200/15 hover:border-teal-400/60'
              }`}
              data-testid={`section-strip-card-${piece.pieceNumber}`}
            >
              {/* Top row: section code + multi-select toggle */}
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono-tabular text-xs font-extrabold text-teal-300">
                  Section {code}
                </span>
                {isLockedOther ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-slate-400">
                    <Lock className="w-3 h-3" /> {piece.availabilityStatus}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onToggleSelectPiece(piece.id)}
                    aria-label={isSelected ? `Deselect section ${code}` : `Select section ${code}`}
                    data-testid={`strip-select-btn-${piece.pieceNumber}`}
                    className={`w-6 h-6 rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#0D9488] border-[#0D9488] text-[#04111f]'
                        : 'bg-[#04111f]/70 border-sky-200/25 text-slate-300 hover:border-teal-400'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Clickable inspection target */}
              <button
                type="button"
                onClick={() => onInspectPiece(piece.id)}
                data-testid={`strip-inspect-btn-${piece.pieceNumber}`}
                className="text-left flex items-center gap-2 cursor-pointer group"
              >
                <SteakThumbGlyph
                  species={species}
                  uMid={uMid}
                  isInspected={isInspected}
                  isSelected={isSelected}
                  isLocked={isLockedOther}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-white group-hover:text-teal-300 truncate">
                    {piece.zoneName}
                  </div>
                  <div className="font-mono-tabular text-[11px] text-slate-300 mt-0.5">
                    {formatWeight(piece.estimatedWeightGrams)}
                  </div>
                  <div className="font-mono-tabular text-xs font-extrabold text-teal-300">
                    {formatInr(piece.priceInr)}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onInspectPiece(piece.id)}
                className={`w-full py-1 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                  isInspected
                    ? 'bg-teal-400 text-[#04111f] font-bold'
                    : 'bg-white/8 hover:bg-white/15 text-slate-200'
                }`}
              >
                <Eye className="w-3 h-3" />
                {isInspected ? 'Inspecting 3D' : 'Inspect 3D'}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
