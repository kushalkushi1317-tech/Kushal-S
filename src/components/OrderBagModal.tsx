import { Check, Trash2, X } from 'lucide-react';
import { STEAK_CATALOG, formatInr, formatWeight, summarizeCart } from '../fish/steaks';

export interface OrderBagModalProps {
  open: boolean;
  cartSteakIds: ReadonlyArray<string>;
  orderPlaced: boolean;
  onClose: () => void;
  onRemoveSteak: (steakId: string) => void;
  onAddAllSteaks: () => void;
  onClearBag: () => void;
  onPlaceOrder: () => void;
}

export function OrderBagModal({
  open,
  cartSteakIds,
  orderPlaced,
  onClose,
  onRemoveSteak,
  onAddAllSteaks,
  onClearBag,
  onPlaceOrder,
}: OrderBagModalProps) {
  if (!open) return null;

  const cartSet = new Set(cartSteakIds);
  const selectedSteaks = STEAK_CATALOG.filter((s) => cartSet.has(s.id));
  const summary = summarizeCart(cartSteakIds);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-end bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="FISHPICK Order Bag"
    >
      <div className="w-full max-w-md max-h-[90vh] flex flex-col rounded-xl border border-sky-200/15 bg-[#071a2c] text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-sky-200/10">
          <div>
            <h2 className="font-display text-base font-semibold text-white">Your Cut Selection</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Indian Kingfish (Surmai) · Fresh Cross-Section Steaks
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order bag"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-[#0e2a45] transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {orderPlaced ? (
            <div className="py-10 text-center flex flex-col items-center">
              <div className="w-11 h-11 rounded-full bg-sky-400/15 border border-sky-300/30 flex items-center justify-center text-sky-200 mb-4">
                <Check className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-lg font-semibold text-white">
                Fresh Cut Order Reserved
              </h3>
              <p className="mt-2 text-sm text-slate-300 max-w-xs">
                Your {summary.itemCount} custom-sliced Surmai {summary.itemCount === 1 ? 'steak' : 'steaks'} ({formatWeight(summary.totalWeightGrams)}) are queued for chilled coastal dispatch.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 px-5 py-2.5 text-xs font-semibold rounded-lg bg-[#e6f2fc] text-[#051524] hover:bg-white transition-colors"
              >
                Continue Exploring
              </button>
            </div>
          ) : selectedSteaks.length === 0 ? (
            <div className="py-10 text-center">
              <p className="font-display text-sm font-medium text-white">No steaks selected yet</p>
              <p className="mt-1.5 text-xs text-slate-400 max-w-xs mx-auto">
                Click any individual steak on the 3D fish to inspect its cross-section and add specific cuts to your bag.
              </p>
              <button
                type="button"
                onClick={onAddAllSteaks}
                className="mt-5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#e6f2fc] text-[#051524] hover:bg-white transition-colors"
              >
                Select Whole Fish (All 10 Steaks)
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-sky-200/10">
              {selectedSteaks.map((steak) => (
                <li key={steak.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">
                      Cut {steak.number} · {steak.name}
                    </p>
                    <p className="text-xs text-slate-400 font-mono-tabular mt-0.5">
                      {steak.weightGrams} g · {steak.thicknessMm} mm · {steak.region}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono-tabular text-sm font-semibold text-white">
                      {formatInr(steak.priceInr)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveSteak(steak.id)}
                      aria-label={`Remove Cut ${steak.number}: ${steak.name}`}
                      className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-[#112f4b] transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer Totals & Checkout */}
        {!orderPlaced && selectedSteaks.length > 0 && (
          <div className="px-5 py-4 border-t border-sky-200/10 bg-[#051423] flex flex-col gap-3">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>
                {summary.itemCount} {summary.itemCount === 1 ? 'steak' : 'steaks'} · {formatWeight(summary.totalWeightGrams)}
              </span>
              <button
                type="button"
                onClick={onClearBag}
                className="text-slate-400 hover:text-white transition-colors"
              >
                Clear All
              </button>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-200">Total</span>
              <span className="font-mono-tabular text-lg font-semibold text-white">
                {formatInr(summary.totalPriceInr)}
              </span>
            </div>
            <button
              type="button"
              onClick={onPlaceOrder}
              className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-[#e6f2fc] text-[#051524] hover:bg-white transition-colors"
            >
              Reserve Selected Cuts
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
