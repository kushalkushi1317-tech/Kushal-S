import type { CutMode, FishPiece } from '../shared/types';
import { formatInr, formatWeight } from '../shared/pricing';

interface Fish2DFallbackProps {
  fishName: string;
  cutMode: CutMode;
  pieces: ReadonlyArray<FishPiece>;
  selectedPieceIds: ReadonlyArray<string>;
  currentUserId: string | null;
  onTogglePiece: (pieceId: string) => void;
}

/**
 * Interactive 2D horizontal cross-section fish steak selector fallback
 * when WebGL is disabled or a shopper prefers rapid 2D selection.
 */
export function Fish2DFallback({
  fishName,
  cutMode,
  pieces,
  selectedPieceIds,
  currentUserId,
  onTogglePiece,
}: Fish2DFallbackProps) {
  const selectedSet = new Set(selectedPieceIds);

  return (
    <div
      className="w-full h-full min-h-[360px] bg-[#061A2E] text-white rounded-xl p-5 flex flex-col justify-between"
      data-testid="fish-2d-fallback"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-wider text-teal-300 font-semibold">
            2D Horizontal Steak Layout · Head Left → Tail Right
          </p>
          <h3 className="font-display text-lg font-bold text-white mt-0.5">
            {fishName} ({cutMode.replace('_', ' ')})
          </h3>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-rose-300 inline-block" /> Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-teal-400 inline-block" /> Selected
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-slate-600 inline-block" /> Sold / Locked
          </span>
        </div>
      </div>

      {/* Horizontal fish anatomical slice strip */}
      <div className="my-5 overflow-x-auto pb-2">
        <div className="min-w-[560px] flex items-center justify-center gap-1.5 px-2">
          {pieces.map((piece, idx) => {
            const isLocked =
              piece.availabilityStatus === 'sold' ||
              (piece.availabilityStatus === 'reserved' && piece.reservedByUserId !== currentUserId);
            const isSelected = selectedSet.has(piece.id);
            const uMid = (piece.uStart + piece.uEnd) * 0.5;
            // Realistic anatomical vertical silhouette height per slice
            const relHeight = Math.round(
              72 + 108 * Math.sin(Math.min(1, Math.max(0.08, uMid * 1.05)) * Math.PI),
            );
            const widthPx = cutMode === 'fry_cut' ? 42 : cutMode === 'boneless_fillet' ? 86 : 58;

            return (
              <button
                key={piece.id}
                type="button"
                disabled={isLocked}
                onClick={() => onTogglePiece(piece.id)}
                style={{ height: `${relHeight}px`, minWidth: `${widthPx}px` }}
                className={`relative flex flex-col items-center justify-center rounded-xl border transition-all px-1.5 text-center ${
                  isLocked
                    ? 'bg-slate-700/70 border-slate-600 text-slate-400 cursor-not-allowed opacity-70'
                    : isSelected
                      ? 'bg-[#0D9488] border-teal-200 text-white -translate-y-2 shadow-lg cursor-pointer'
                      : 'bg-[#12304c] hover:bg-[#194064] border-sky-300/25 text-white cursor-pointer'
                }`}
                title={`${piece.zoneName} · ${formatWeight(piece.estimatedWeightGrams)} · ${formatInr(piece.priceInr)}`}
              >
                <span className="font-mono-tabular text-xs font-bold">#{piece.pieceNumber}</span>
                <span className="text-[10px] text-slate-200/90 mt-0.5 leading-tight">
                  {piece.estimatedWeightGrams}g
                </span>
                <span className="font-mono-tabular text-[11px] font-semibold text-teal-200 mt-0.5">
                  {formatInr(piece.priceInr)}
                </span>
                {idx === 0 && (
                  <span className="text-[9px] uppercase tracking-wide text-slate-300 mt-0.5">Head</span>
                )}
                {idx === pieces.length - 1 && (
                  <span className="text-[9px] uppercase tracking-wide text-slate-300 mt-0.5">Tail</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-xs text-slate-300">
        Tap any available cross-section steak above to select or deselect it. Locked grey slices are already claimed by other Mangalore buyers.
      </p>
    </div>
  );
}
