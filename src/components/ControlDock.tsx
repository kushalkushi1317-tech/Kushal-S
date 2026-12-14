import { Check, ChevronDown, ChevronUp, Layers, Plus } from 'lucide-react';
import { STEAK_CATALOG, SteakMetadata, formatInr } from '../fish/steaks';
import { CameraPresetId } from './FishStudioViewport';

export interface ControlDockProps {
  collapsed: boolean;
  onToggleCollapsed: () => void;
  explosionAmount: number;
  onChangeExplosion: (value: number) => void;
  cameraPreset: CameraPresetId;
  onSelectCameraPreset: (preset: CameraPresetId) => void;
  selectedSteakIndex: number | null;
  hoveredSteakIndex: number | null;
  onSelectSteak: (index: number | null) => void;
  cartSteakIds: ReadonlyArray<string>;
  onToggleSteakInCart: (steakId: string) => void;
  onSelectAllSteaks: () => void;
}

const CAMERA_OPTIONS: ReadonlyArray<{ id: CameraPresetId; label: string }> = [
  { id: 'hero', label: '3/4 View' },
  { id: 'side', label: 'Side' },
  { id: 'cross-section', label: 'Cut Surface' },
  { id: 'top', label: 'Top' },
];

export function ControlDock({
  collapsed,
  onToggleCollapsed,
  explosionAmount,
  onChangeExplosion,
  cameraPreset,
  onSelectCameraPreset,
  selectedSteakIndex,
  hoveredSteakIndex,
  onSelectSteak,
  cartSteakIds,
  onToggleSteakInCart,
  onSelectAllSteaks,
}: ControlDockProps) {
  const isExploded = explosionAmount >= 0.45;
  const activeIndex = selectedSteakIndex ?? hoveredSteakIndex;
  const activeSteak: SteakMetadata | null = activeIndex !== null ? STEAK_CATALOG[activeIndex] : null;
  const cartSet = new Set(cartSteakIds);
  const allInCart = cartSet.size === STEAK_CATALOG.length;

  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center w-[min(940px,95vw)] pointer-events-none"
      data-testid="control-dock"
      data-collapsed={collapsed ? 'true' : 'false'}
    >
      {/* Collapse / Expand Handle (Zen Mode toggle) */}
      <button
        type="button"
        onClick={onToggleCollapsed}
        aria-expanded={!collapsed}
        className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-slate-200 bg-[#081d31]/95 hover:bg-[#0d2842] border border-sky-200/15 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-300"
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Show Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Hide Controls</span>
          </>
        )}
      </button>

      {/* Main Unified Dock Surface (solid rgba over WebGL — no backdrop-filter) */}
      <div
        className={`pointer-events-auto w-full rounded-xl border border-sky-200/15 bg-[#071a2c]/95 shadow-2xl transition-all duration-200 ease-out overflow-hidden ${
          collapsed ? 'max-h-0 opacity-0 border-transparent pointer-events-none' : 'max-h-[420px] opacity-100'
        }`}
      >
        <div className="px-4 py-3 flex flex-col gap-3">
          {/* Top Control Row: Assembled / Exploded + Spread Slider + Camera Presets */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* View Mode Toggle + Precision Gap Slider */}
            <div className="flex flex-wrap items-center gap-3">
              <div
                className="inline-flex items-center p-0.5 rounded-lg bg-[#04101c] border border-sky-200/12"
                role="group"
                aria-label="Fish assembly view"
              >
                <button
                  type="button"
                  onClick={() => onChangeExplosion(0)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    !isExploded
                      ? 'bg-[#e6f2fc] text-[#051524]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Assembled
                </button>
                <button
                  type="button"
                  onClick={() => onChangeExplosion(1)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    isExploded
                      ? 'bg-[#e6f2fc] text-[#051524]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Exploded
                </button>
              </div>

              <label className="flex items-center gap-2.5 text-xs text-slate-300">
                <Layers className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden="true" />
                <span className="whitespace-nowrap">Steak Gap</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={Math.round(explosionAmount * 100)}
                  onChange={(e) => onChangeExplosion(Number(e.target.value) / 100)}
                  aria-label="Steak separation gap"
                  className="fishpick-slider w-24 sm:w-32"
                />
                <span className="font-mono-tabular text-[11px] text-slate-400 w-8 text-right">
                  {Math.round(explosionAmount * 100)}%
                </span>
              </label>
            </div>

            {/* Camera Angle Presets */}
            <div
              className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#04101c] border border-sky-200/12"
              role="group"
              aria-label="Camera angles"
            >
              {CAMERA_OPTIONS.map((cam) => {
                const active = cameraPreset === cam.id;
                return (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => onSelectCameraPreset(cam.id)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#173957] text-white'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {cam.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hairline Divider */}
          <div className="h-px w-full bg-sky-200/10" />

          {/* 10 Independent Cross-Section Steak Selector Strip (Head -> Tail) */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
              <span>10 Cross-Section Steaks (Head left to Tail right)</span>
              <button
                type="button"
                onClick={onSelectAllSteaks}
                className="text-xs font-medium text-sky-300 hover:text-sky-200 transition-colors whitespace-nowrap shrink-0"
              >
                {allInCart ? 'All 10 in Bag' : 'Add Whole Fish (All 10)'}
              </button>
            </div>

            <div
              className="flex sm:grid sm:grid-cols-10 gap-1.5 overflow-x-auto pb-0.5 sm:pb-0"
              role="listbox"
              aria-label="Select individual fish steak"
            >
              {STEAK_CATALOG.map((steak) => {
                const isSelected = selectedSteakIndex === steak.index;
                const isInCart = cartSet.has(steak.id);
                return (
                  <button
                    key={steak.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    aria-label={`Steak ${steak.number}: ${steak.name}, ${steak.weightGrams} grams, ${formatInr(steak.priceInr)}`}
                    onClick={() => onSelectSteak(isSelected ? null : steak.index)}
                    className={`relative flex flex-col items-center justify-center py-1.5 px-2 sm:px-1 min-w-[54px] sm:min-w-0 shrink-0 rounded-lg border text-center transition-colors ${
                      isSelected
                        ? 'bg-[#e6f2fc] text-[#051524] border-[#e6f2fc]'
                        : isInCart
                          ? 'bg-[#102d47] text-sky-100 border-sky-400/40 hover:bg-[#153959]'
                          : 'bg-[#04111e] text-slate-300 border-sky-200/10 hover:border-sky-200/30 hover:text-white'
                    }`}
                  >
                    <span className="font-mono-tabular text-xs font-semibold leading-none">
                      {steak.number}
                    </span>
                    <span
                      className={`mt-1 text-[10px] leading-none truncate max-w-full ${
                        isSelected ? 'text-[#1c3d59]' : 'text-slate-400'
                      }`}
                    >
                      {steak.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Cut Details & Quick Add Action */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-sky-200/10">
            {activeSteak ? (
              <>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="font-display text-sm font-semibold text-white">
                      Cut {activeSteak.number}: {activeSteak.name}
                    </span>
                    <span className="text-xs text-slate-400 font-mono-tabular">
                      {activeSteak.weightGrams}g · {activeSteak.thicknessMm} mm thick
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5 truncate">
                    {activeSteak.boneProfile} · Best for {activeSteak.bestFor}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono-tabular text-sm font-semibold text-white">
                    {formatInr(activeSteak.priceInr)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleSteakInCart(activeSteak.id)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      cartSet.has(activeSteak.id)
                        ? 'bg-[#173957] text-sky-100 hover:bg-[#1e486d]'
                        : 'bg-[#e6f2fc] text-[#051524] hover:bg-white'
                    }`}
                  >
                    {cartSet.has(activeSteak.id) ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>In Bag</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Add Cut {activeSteak.number}</span>
                      </>
                    )}
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 w-full text-xs text-slate-300">
                <span>
                  Click any of the 10 steaks on the 3D fish or below to inspect its cut surface and weight. Drag to orbit.
                </span>
                <span className="font-mono-tabular text-slate-400 whitespace-nowrap">
                  Whole Fish · 3.28 kg · ₹4,050
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
