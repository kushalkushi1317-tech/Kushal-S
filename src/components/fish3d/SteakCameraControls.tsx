import { ArrowLeft, Maximize2, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import {
  STEAK_CAMERA_VIEW_LABELS,
  type SteakInspectionCameraView,
} from '../../fish/cameraPresets';

export interface SteakCameraControlsProps {
  activeView: SteakInspectionCameraView;
  onSelectView: (view: SteakInspectionCameraView) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReturnToFish: () => void;
  onToggleFullscreen?: () => void;
}

export function SteakCameraControls({
  activeView,
  onSelectView,
  onZoomIn,
  onZoomOut,
  onReturnToFish,
  onToggleFullscreen,
}: SteakCameraControlsProps) {
  return (
    <div
      className="rounded-xl bg-[#071c33] border border-sky-200/15 p-2.5 sm:p-3 flex flex-wrap items-center justify-between gap-2.5"
      data-testid="steak-camera-controls"
    >
      {/* 8 Camera Inspection Angles: Front, Back, Left, Right, Top, Bottom, 360°, Reset */}
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Steak camera views">
        {STEAK_CAMERA_VIEW_LABELS.map((cam) => {
          const active = activeView === cam.id;
          return (
            <button
              key={cam.id}
              type="button"
              onClick={() => onSelectView(cam.id)}
              title={cam.hint}
              data-testid={`steak-cam-${cam.id}`}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1 ${
                active
                  ? 'bg-[#0D9488] text-[#04111f] font-bold'
                  : 'bg-white/8 text-slate-200 hover:bg-white/16'
              }`}
            >
              {cam.id === 'reset' && <RotateCcw className="w-3 h-3" />}
              {cam.label}
            </button>
          );
        })}
      </div>

      {/* Zoom + Return to Complete Fish */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onZoomIn}
          aria-label="Zoom in steak"
          title="Zoom in"
          data-testid="steak-zoom-in"
          className="p-1.5 rounded-lg bg-white/8 hover:bg-white/16 text-slate-200 cursor-pointer"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onZoomOut}
          aria-label="Zoom out steak"
          title="Zoom out"
          data-testid="steak-zoom-out"
          className="p-1.5 rounded-lg bg-white/8 hover:bg-white/16 text-slate-200 cursor-pointer"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        {onToggleFullscreen && (
          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label="Toggle fullscreen viewer"
            title="Fullscreen"
            className="p-1.5 rounded-lg bg-white/8 hover:bg-white/16 text-slate-200 cursor-pointer"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        )}
        <button
          type="button"
          onClick={onReturnToFish}
          data-testid="return-complete-fish-bar-btn"
          className="ml-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/12 hover:bg-white/20 text-xs font-bold text-white cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-teal-300" />
          Complete Fish
        </button>
      </div>
    </div>
  );
}
