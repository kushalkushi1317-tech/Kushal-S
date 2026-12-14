import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  SwitchCamera,
  Video,
  XCircle,
} from 'lucide-react';
import { verifyFishPhoto } from '../lib/api';
import {
  burnLiveWatermarkOntoCanvas,
  formatGpsCoordinates,
  formatLiveCaptureTimestamp,
  resolveCoastalLocationLabel,
} from '../shared/cameraWatermark';
import type {
  EvidenceType,
  FishPhotoVerificationMode,
  FishPhotoVerificationResult,
} from '../shared/types';

export interface CapturedEvidenceItem {
  evidenceType: EvidenceType;
  storagePath: string;
  capturedAt: string;
  latitude: number | null;
  longitude: number | null;
  locationLabel?: string;
  isDemoCapture: boolean;
  verification?: FishPhotoVerificationResult;
}

interface LiveCameraCaptureProps {
  items: CapturedEvidenceItem[];
  onChange: (items: CapturedEvidenceItem[]) => void;
  fishName?: string;
  fallbackArea?: string;
  sliceOnlyDefault?: boolean;
}

const STEPS: Array<{
  type: EvidenceType;
  label: string;
  shortLabel: string;
  hint: string;
  verifyMode: FishPhotoVerificationMode;
  isVideo?: boolean;
}> = [
  {
    type: 'slice',
    label: '1. Fish Slice / Cut',
    shortLabel: 'Fish Slice',
    hint: 'Point camera at fresh cut fish slices or cross-section steaks.',
    verifyMode: 'fish_slice',
  },
  {
    type: 'eye',
    label: '2. Clear Fish Eye',
    shortLabel: 'Fish Eye',
    hint: 'Hold camera close to the eye to show glassy clarity.',
    verifyMode: 'catch_fish',
  },
  {
    type: 'gills',
    label: '3. Red Gills',
    shortLabel: 'Red Gills',
    hint: 'Lift operculum gently to show bright cherry-red gills.',
    verifyMode: 'catch_fish',
  },
  {
    type: 'skin',
    label: '4. Shiny Skin',
    shortLabel: 'Shiny Skin',
    hint: 'Capture metallic silver scales and firm sheen.',
    verifyMode: 'catch_fish',
  },
  {
    type: 'belly',
    label: '5. Intact Belly',
    shortLabel: 'Intact Belly',
    hint: 'Show clean, firm ventral belly without tears.',
    verifyMode: 'catch_fish',
  },
  {
    type: 'live_video',
    label: '6. 5s Live Video',
    shortLabel: '5s Video',
    hint: 'Record a continuous 5-second live video of the fresh catch.',
    verifyMode: 'catch_fish',
    isVideo: true,
  },
];

interface GpsFix {
  lat: number;
  lng: number;
  accuracy: number | null;
  updatedAt: string;
}

/**
 * Shared hook managing live camera MediaStream, progressive constraint fallback,
 * front/rear camera switching, ticking live clock, and continuous GPS location watch.
 */
function useLiveCameraHardware(fallbackArea = 'Mangalore Coast') {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const watchIdRef = useRef<number | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [startingCamera, setStartingCamera] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [gpsFix, setGpsFix] = useState<GpsFix | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'idle' | 'locating' | 'locked' | 'denied'>('idle');
  const [liveNow, setLiveNow] = useState<Date>(() => new Date());

  // Tick live timestamp HUD every second
  useEffect(() => {
    const id = window.setInterval(() => setLiveNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const stopGpsWatch = useCallback(() => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  const requestLiveGps = useCallback(() => {
    if (!navigator.geolocation) {
      setGpsStatus('denied');
      return;
    }
    setGpsStatus((prev) => (prev === 'locked' ? 'locked' : 'locating'));

    const onPosition = (pos: GeolocationPosition) => {
      setGpsFix({
        lat: pos.coords.latitude,
        lng: pos.coords.longitude,
        accuracy: Number.isFinite(pos.coords.accuracy) ? pos.coords.accuracy : null,
        updatedAt: new Date().toISOString(),
      });
      setGpsStatus('locked');
    };

    const onError = () => {
      setGpsStatus((prev) => (prev === 'locked' ? 'locked' : 'denied'));
    };

    navigator.geolocation.getCurrentPosition(onPosition, onError, {
      enableHighAccuracy: true,
      timeout: 8000,
      maximumAge: 15_000,
    });

    stopGpsWatch();
    watchIdRef.current = navigator.geolocation.watchPosition(onPosition, onError, {
      enableHighAccuracy: true,
      timeout: 12_000,
      maximumAge: 10_000,
    });
  }, [stopGpsWatch]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setStartingCamera(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
      stopGpsWatch();
    };
  }, [stopCamera, stopGpsWatch]);

  const attachStreamToVideo = async (stream: MediaStream) => {
    const video = videoRef.current;
    if (!video) return;
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;

    // Wait for metadata so videoWidth / videoHeight are ready before play/capture
    await new Promise<void>((resolve) => {
      if (video.readyState >= 1 && video.videoWidth > 0) {
        resolve();
        return;
      }
      const onLoaded = () => {
        video.removeEventListener('loadedmetadata', onLoaded);
        resolve();
      };
      video.addEventListener('loadedmetadata', onLoaded, { once: true });
      window.setTimeout(() => {
        video.removeEventListener('loadedmetadata', onLoaded);
        resolve();
      }, 2000);
    });

    try {
      await video.play();
    } catch {
      // Autoplay policies may resolve silently once muted+playsInline is set
    }
  };

  const startCamera = useCallback(
    async (requestedFacing?: 'environment' | 'user') => {
      const targetFacing = requestedFacing ?? facingMode;
      setCameraError(null);
      setStartingCamera(true);
      requestLiveGps();

      if (!navigator.mediaDevices?.getUserMedia) {
        setStartingCamera(false);
        setCameraError(
          'Live camera API is unavailable in this browser or context. Open FISHPICK over HTTPS in Chrome, Safari, or Edge.',
        );
        return;
      }

      // Stop any existing stream cleanly before requesting a new one
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      const constraintAttempts: MediaStreamConstraints[] = [
        {
          video: {
            facingMode: { ideal: targetFacing },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        },
        {
          video: { facingMode: targetFacing },
          audio: false,
        },
        {
          video: true,
          audio: false,
        },
      ];

      let acquiredStream: MediaStream | null = null;
      let lastErr: unknown = null;

      for (const constraints of constraintAttempts) {
        try {
          acquiredStream = await navigator.mediaDevices.getUserMedia(constraints);
          break;
        } catch (err) {
          lastErr = err;
          // If permission was explicitly denied, do not retry further
          if (err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError')) {
            break;
          }
        }
      }

      if (!acquiredStream) {
        setStartingCamera(false);
        setCameraActive(false);
        if (lastErr instanceof DOMException) {
          if (lastErr.name === 'NotAllowedError' || lastErr.name === 'PermissionDeniedError') {
            setCameraError(
              'Camera access was blocked. Allow camera permission in your browser address bar, then click "Enable Live Camera" again.',
            );
          } else if (lastErr.name === 'NotFoundError' || lastErr.name === 'DevicesNotFoundError') {
            setCameraError('No camera device was detected on this device. Connect a webcam or use a mobile phone.');
          } else if (lastErr.name === 'NotReadableError') {
            setCameraError('Your camera is currently in use by another app or tab. Close it and retry.');
          } else {
            setCameraError(`Could not open live camera (${lastErr.name}). Please check camera permissions and retry.`);
          }
        } else {
          setCameraError('Could not start live camera. Please check browser permissions and try again.');
        }
        return;
      }

      streamRef.current = acquiredStream;
      setFacingMode(targetFacing);
      setCameraActive(true);
      await attachStreamToVideo(acquiredStream);
      setStartingCamera(false);
    },
    [facingMode, requestLiveGps],
  );

  const toggleFacingMode = async () => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    await startCamera(next);
  };

  const locationLabel = resolveCoastalLocationLabel(
    gpsFix?.lat ?? null,
    gpsFix?.lng ?? null,
    fallbackArea,
  );

  const captureStampedFrame = useCallback(
    (label: string, orderCode?: string | null) => {
      const video = videoRef.current;
      if (!video || !streamRef.current) return null;

      const width = video.videoWidth || 960;
      const height = video.videoHeight || 640;
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      ctx.drawImage(video, 0, 0, width, height);

      const capturedAtIso = new Date().toISOString();
      burnLiveWatermarkOntoCanvas(ctx, width, height, {
        label,
        capturedAtIso,
        latitude: gpsFix?.lat ?? null,
        longitude: gpsFix?.lng ?? null,
        locationLabel,
        accuracyMeters: gpsFix?.accuracy ?? null,
        orderCode: orderCode ?? null,
      });

      const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
      return {
        dataUrl,
        capturedAtIso,
        latitude: gpsFix?.lat ?? null,
        longitude: gpsFix?.lng ?? null,
        locationLabel,
      };
    },
    [gpsFix, locationLabel],
  );

  return {
    videoRef,
    streamRef,
    cameraActive,
    startingCamera,
    facingMode,
    cameraError,
    setCameraError,
    gpsFix,
    gpsStatus,
    liveNow,
    locationLabel,
    startCamera,
    stopCamera,
    toggleFacingMode,
    requestLiveGps,
    captureStampedFrame,
  };
}

export function LiveCameraCapture({
  items,
  onChange,
  fishName,
  fallbackArea = 'Mangalore Coast',
  sliceOnlyDefault = true,
}: LiveCameraCaptureProps) {
  const hw = useLiveCameraHardware(fallbackArea);
  const [activeStep, setActiveStep] = useState<EvidenceType>('slice');
  const [strictSliceMode, setStrictSliceMode] = useState(sliceOnlyDefault);
  const [verifying, setVerifying] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number | null>(null);
  const [rejectedAttempt, setRejectedAttempt] = useState<{
    dataUrl: string;
    reason: string;
    detectedSubject: string;
  } | null>(null);

  const currentStepDef = STEPS.find((s) => s.type === activeStep) ?? STEPS[0];
  const capturedMap = new Map(items.map((i) => [i.evidenceType, i]));

  const saveVerifiedEvidence = (
    evidenceType: EvidenceType,
    storagePath: string,
    capturedAt: string,
    latitude: number | null,
    longitude: number | null,
    locationLabel: string,
    verification?: FishPhotoVerificationResult,
  ) => {
    const nextItem: CapturedEvidenceItem = {
      evidenceType,
      storagePath,
      capturedAt,
      latitude,
      longitude,
      locationLabel,
      isDemoCapture: false,
      verification,
    };
    const filtered = items.filter((item) => item.evidenceType !== evidenceType);
    const updated = [...filtered, nextItem];
    onChange(updated);
  };

  const captureAndVerifyPhoto = async () => {
    if (!hw.cameraActive || verifying) return;
    setRejectedAttempt(null);
    hw.setCameraError(null);

    const stamped = hw.captureStampedFrame(currentStepDef.label);
    if (!stamped) {
      hw.setCameraError('Camera stream is warming up. Wait a moment and tap Capture again.');
      return;
    }

    setVerifying(true);
    try {
      const verifyMode: FishPhotoVerificationMode =
        strictSliceMode || currentStepDef.type === 'slice' ? 'fish_slice' : currentStepDef.verifyMode;

      const { verification } = await verifyFishPhoto({
        imageDataUrl: stamped.dataUrl,
        mode: verifyMode,
        stepType: currentStepDef.type,
        fishName,
      });

      if (!verification.allowed) {
        setRejectedAttempt({
          dataUrl: stamped.dataUrl,
          reason: verification.message,
          detectedSubject: verification.detectedSubject,
        });
        return;
      }

      saveVerifiedEvidence(
        activeStep,
        stamped.dataUrl,
        stamped.capturedAtIso,
        stamped.latitude,
        stamped.longitude,
        stamped.locationLabel,
        verification,
      );
    } catch (err) {
      hw.setCameraError(
        err instanceof Error
          ? err.message
          : 'Could not verify fish photo. Please retry in good lighting.',
      );
    } finally {
      setVerifying(false);
    }
  };

  const recordFiveSecondVideo = async () => {
    if (!hw.streamRef.current || !hw.cameraActive || verifying) return;
    setRejectedAttempt(null);
    hw.setCameraError(null);

    // First verify the live camera is actually pointed at real fish / fish slices before saving video
    const checkFrame = hw.captureStampedFrame('5s Live Fish Video Check');
    if (checkFrame) {
      setVerifying(true);
      try {
        const { verification } = await verifyFishPhoto({
          imageDataUrl: checkFrame.dataUrl,
          mode: strictSliceMode ? 'fish_slice' : 'catch_fish',
          stepType: 'live_video',
          fishName,
        });
        if (!verification.allowed) {
          setRejectedAttempt({
            dataUrl: checkFrame.dataUrl,
            reason: `Video blocked — ${verification.message}`,
            detectedSubject: verification.detectedSubject,
          });
          setVerifying(false);
          return;
        }
      } catch (err) {
        hw.setCameraError(err instanceof Error ? err.message : 'Fish verification failed before video capture.');
        setVerifying(false);
        return;
      } finally {
        setVerifying(false);
      }
    }

    if (typeof MediaRecorder === 'undefined') {
      await captureAndVerifyPhoto();
      return;
    }

    const chunks: BlobPart[] = [];
    const recorder = new MediaRecorder(hw.streamRef.current);
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };
    recorder.onstop = () => {
      setRecordingSeconds(null);
      const blob = new Blob(chunks, { type: 'video/webm' });
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          saveVerifiedEvidence(
            'live_video',
            reader.result,
            new Date().toISOString(),
            hw.gpsFix?.lat ?? null,
            hw.gpsFix?.lng ?? null,
            hw.locationLabel,
          );
        }
      };
      reader.readAsDataURL(blob);
    };
    recorder.start();
    setRecordingSeconds(5);

    let remaining = 5;
    const timer = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        window.clearInterval(timer);
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
      } else {
        setRecordingSeconds(remaining);
      }
    }, 1000);
  };

  const currentCaptured = capturedMap.get(activeStep);

  return (
    <div className="rounded-2xl glass-panel p-5 space-y-4" data-testid="live-camera-panel">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="font-display font-bold text-white text-base">
              Step 2: Live Camera Capture (Timestamp + GPS + Fish Slice Guard)
            </h4>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-md bg-teal-400/15 border border-teal-400/35 text-teal-300">
              <ShieldCheck className="w-3.5 h-3.5" /> Fish-Only AI Verified
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Live camera only (no gallery uploads). Every photo stamps live date, time &amp; GPS location directly onto the image and rejects non-fish photos automatically.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-200 bg-[#04111f]/75 border border-sky-200/15 px-3 py-1.5 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={strictSliceMode}
              onChange={(e) => setStrictSliceMode(e.target.checked)}
              data-testid="strict-slice-only-toggle"
              className="accent-teal-400 w-3.5 h-3.5"
            />
            Require Fish Slices Only
          </label>
          <span className="font-mono-tabular text-xs font-bold text-teal-300 bg-teal-400/15 border border-teal-400/30 px-2.5 py-1.5 rounded-lg">
            {items.length} / {STEPS.length} Captured
          </span>
        </div>
      </div>

      {/* Checklist Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {STEPS.map((step) => {
          const done = capturedMap.has(step.type);
          const isCurr = activeStep === step.type;
          return (
            <button
              key={step.type}
              type="button"
              onClick={() => {
                setActiveStep(step.type);
                setRejectedAttempt(null);
              }}
              data-testid={`camera-step-${step.type}`}
              className={`px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                isCurr
                  ? 'border-teal-400 bg-teal-400/15 text-white'
                  : done
                    ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200'
                    : 'border-sky-200/12 bg-[#04111f]/60 text-slate-300 hover:bg-white/8'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold leading-tight">{step.label}</span>
                {done && <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />}
              </div>
            </button>
          );
        })}
      </div>

      {/* Live Viewfinder + Verified Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl bg-[#04111f] border border-sky-200/15 text-white overflow-hidden flex flex-col justify-between min-h-[290px]">
          <div className="relative flex-1 bg-black/60 flex items-center justify-center min-h-[230px] overflow-hidden">
            {/* Keep video element rendered (never display:none) so play() works reliably on all browsers */}
            <video
              ref={hw.videoRef}
              autoPlay
              playsInline
              muted
              data-testid="live-camera-video"
              className={`w-full h-64 object-cover transition-opacity duration-200 ${
                hw.cameraActive ? 'opacity-100' : 'opacity-0 pointer-events-none absolute inset-0'
              }`}
            />

            {/* Live HUD Overlay: Real-time timestamp + GPS Location */}
            {hw.cameraActive && (
              <>
                <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#04111f]/80 border border-teal-400/40 text-[11px] font-mono-tabular font-bold text-teal-200">
                    <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
                    LIVE · {currentStepDef.shortLabel}
                  </div>
                  <div
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#04111f]/80 border border-sky-200/20 text-[11px] font-mono-tabular text-slate-100"
                    data-testid="live-camera-hud-timestamp"
                  >
                    <Clock className="w-3 h-3 text-teal-300" />
                    {formatLiveCaptureTimestamp(hw.liveNow)}
                  </div>
                </div>

                {/* Bottom GPS strip on viewfinder */}
                <div
                  className="absolute bottom-2 left-2.5 right-2.5 px-2.5 py-1.5 rounded-lg bg-[#04111f]/85 border border-sky-200/15 flex items-center justify-between gap-2 text-[11px] pointer-events-none"
                  data-testid="live-camera-hud-location"
                >
                  <span className="inline-flex items-center gap-1.5 text-slate-100 truncate">
                    <MapPin className="w-3.5 h-3.5 text-teal-300 shrink-0" />
                    <span className="truncate font-semibold">{hw.locationLabel}</span>
                  </span>
                  <span className="font-mono-tabular text-teal-300 shrink-0">
                    {hw.gpsFix
                      ? formatGpsCoordinates(hw.gpsFix.lat, hw.gpsFix.lng)
                      : hw.gpsStatus === 'locating'
                        ? 'Acquiring GPS...'
                        : 'GPS Pending'}
                  </span>
                </div>
              </>
            )}

            {/* Verifying Spinner Overlay */}
            {verifying && (
              <div
                className="absolute inset-0 bg-[#04111f]/80 backdrop-blur-xs flex flex-col items-center justify-center gap-2 z-10 px-4 text-center"
                data-testid="fish-verifying-overlay"
              >
                <Loader2 className="w-8 h-8 text-teal-300 animate-spin" />
                <div className="text-sm font-bold text-white">Verifying Fish / Slice Photo...</div>
                <div className="text-xs text-slate-300">
                  Checking that the live frame shows real fresh {strictSliceMode ? 'fish slices' : 'fish'}
                </div>
              </div>
            )}

            {/* Idle state before camera enabled */}
            {!hw.cameraActive && (
              <div className="relative z-10 p-6 text-center space-y-3">
                <Camera className="w-9 h-9 text-teal-300 mx-auto" />
                <p className="text-sm font-bold text-white">{currentStepDef.label}</p>
                <p className="text-xs text-slate-400 max-w-xs mx-auto">{currentStepDef.hint}</p>
                <button
                  type="button"
                  disabled={hw.startingCamera}
                  onClick={() => hw.startCamera()}
                  data-testid="enable-live-camera-btn"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-sm font-bold text-[#04111f] cursor-pointer disabled:opacity-60"
                >
                  {hw.startingCamera ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Starting Camera...
                    </>
                  ) : (
                    <>
                      <Camera className="w-4 h-4" /> Enable Live Camera
                    </>
                  )}
                </button>
              </div>
            )}

            {recordingSeconds !== null && (
              <div className="absolute top-12 right-3 px-2.5 py-1 rounded-md bg-rose-600 text-white font-mono-tabular text-xs font-bold z-10">
                REC · {recordingSeconds}s
              </div>
            )}
          </div>

          {/* Camera Control Bar */}
          <div className="p-3 bg-[#092138] flex flex-wrap items-center justify-between gap-2">
            {hw.cameraActive ? (
              <>
                {currentStepDef.isVideo ? (
                  <button
                    type="button"
                    disabled={recordingSeconds !== null || verifying}
                    onClick={recordFiveSecondVideo}
                    data-testid="record-live-video-btn"
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-sm font-semibold text-white cursor-pointer disabled:opacity-60"
                  >
                    <Video className="w-4 h-4" />
                    {recordingSeconds !== null ? `Recording (${recordingSeconds}s)...` : 'Record 5s Live Video'}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={verifying}
                    onClick={captureAndVerifyPhoto}
                    data-testid="capture-live-photo-btn"
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-teal-400 hover:bg-teal-300 text-sm font-bold text-[#04111f] cursor-pointer disabled:opacity-60"
                  >
                    <Camera className="w-4 h-4" />
                    {verifying ? 'Verifying Fish...' : `Capture ${currentStepDef.shortLabel}`}
                  </button>
                )}
                <button
                  type="button"
                  onClick={hw.toggleFacingMode}
                  title="Switch Front / Rear Camera"
                  className="inline-flex items-center gap-1 px-3 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-slate-200 cursor-pointer"
                >
                  <SwitchCamera className="w-4 h-4" /> Flip
                </button>
                <button
                  type="button"
                  onClick={hw.requestLiveGps}
                  title="Refresh Live GPS Location"
                  className="inline-flex items-center gap-1 px-2.5 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-teal-200 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> GPS
                </button>
                <button
                  type="button"
                  onClick={hw.stopCamera}
                  className="px-3 py-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-slate-200 cursor-pointer"
                >
                  Stop
                </button>
              </>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 w-full text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-teal-300" />
                  Live Clock: <strong className="font-mono-tabular text-white">{formatLiveCaptureTimestamp(hw.liveNow)}</strong>
                </span>
                <button
                  type="button"
                  onClick={hw.requestLiveGps}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-teal-200 cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  {hw.gpsFix ? 'GPS Locked' : 'Locate GPS'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Captured Preview & Verification Status */}
        <div className="rounded-xl border border-sky-200/12 bg-[#04111f]/75 p-4 flex flex-col justify-between">
          {rejectedAttempt ? (
            <div className="space-y-3" data-testid="fish-photo-rejected-panel">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-rose-300">
                  <XCircle className="w-4 h-4" /> Photo Rejected — Not Saved
                </span>
                <button
                  type="button"
                  onClick={() => setRejectedAttempt(null)}
                  className="text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
              <div className="relative">
                <img
                  src={rejectedAttempt.dataUrl}
                  alt="Rejected capture"
                  className="w-full h-48 rounded-lg object-contain bg-[#020b14] border border-rose-400/50 opacity-85"
                />
                <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-rose-600/90 text-[10px] font-bold uppercase text-white">
                  Non-Fish Detected
                </div>
              </div>
              <div className="rounded-lg bg-rose-500/15 border border-rose-400/35 p-3 text-xs text-rose-200 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  Detected: {rejectedAttempt.detectedSubject}
                </div>
                <p>{rejectedAttempt.reason}</p>
              </div>
            </div>
          ) : currentCaptured ? (
            <div className="space-y-3" data-testid="fish-photo-verified-panel">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-300">
                  <ShieldCheck className="w-4 h-4" /> Verified Live Capture · {currentStepDef.shortLabel}
                </span>
                <div className="flex items-center gap-3">
                  {STEPS.find((s) => s.type !== activeStep && !capturedMap.has(s.type)) && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = STEPS.find((s) => s.type !== activeStep && !capturedMap.has(s.type));
                        if (next) setActiveStep(next.type);
                      }}
                      className="text-xs font-bold text-teal-300 hover:text-teal-200 cursor-pointer"
                    >
                      Next Step →
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onChange(items.filter((i) => i.evidenceType !== activeStep))}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-rose-300 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Retake
                  </button>
                </div>
              </div>
              {currentCaptured.storagePath.startsWith('data:video/') ? (
                <video
                  src={currentCaptured.storagePath}
                  controls
                  className="w-full h-48 rounded-lg object-contain bg-black"
                />
              ) : (
                <img
                  src={currentCaptured.storagePath}
                  alt={currentStepDef.label}
                  className="w-full h-48 rounded-lg object-contain bg-[#020b14] border border-emerald-400/35"
                />
              )}
              <div className="text-xs text-slate-300 space-y-1">
                {currentCaptured.verification && (
                  <div className="text-emerald-300 font-semibold">
                    AI Verified: {currentCaptured.verification.detectedSubject} (
                    {Math.round(currentCaptured.verification.confidence * 100)}%)
                  </div>
                )}
                <div>
                  Live Timestamp:{' '}
                  <span className="font-mono-tabular font-medium text-white">
                    {formatLiveCaptureTimestamp(currentCaptured.capturedAt)}
                  </span>
                </div>
                <div>
                  Live Location:{' '}
                  <span className="font-mono-tabular font-medium text-teal-200">
                    {currentCaptured.locationLabel || hw.locationLabel}
                    {currentCaptured.latitude !== null && currentCaptured.longitude !== null
                      ? ` · ${formatGpsCoordinates(currentCaptured.latitude, currentCaptured.longitude)}`
                      : ''}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center py-8 text-slate-400">
              <ShieldCheck className="w-8 h-8 text-teal-300/70 mb-2" />
              <p className="text-sm font-semibold text-slate-200">No verified fish capture yet for {currentStepDef.label}</p>
              <p className="text-xs mt-1 max-w-xs">{currentStepDef.hint}</p>
              <p className="text-[11px] text-teal-300/80 mt-2">
                {strictSliceMode
                  ? 'Strict Slice Mode: Only real cut fish slices / steaks are accepted.'
                  : 'Fish Verification Active: Non-fish photos are automatically rejected.'}
              </p>
            </div>
          )}

          <div className="mt-3 pt-3 border-t border-sky-200/12 flex items-start gap-2 text-[11px] text-slate-400">
            <MapPin className="w-3.5 h-3.5 text-teal-300 shrink-0 mt-0.5" />
            <span>
              Live timestamp and GPS coordinates are stamped directly onto every photo at capture time. Gallery uploads are disabled.
            </span>
          </div>
        </div>
      </div>

      {hw.cameraError && (
        <p
          className="text-xs text-amber-200 bg-amber-500/15 border border-amber-400/30 rounded-lg px-3 py-2"
          data-testid="live-camera-error"
        >
          {hw.cameraError}
        </p>
      )}
    </div>
  );
}

/**
 * Compact live camera widget used inside the Seller "Upload Packing Proof" modal
 * so sellers capture live timestamped + GPS-stamped fish slice & scale photos directly.
 */
interface InlineLiveSliceCameraProps {
  orderCode: string;
  targetSlot: 'scale' | 'pieces';
  onSelectSlot: (slot: 'scale' | 'pieces') => void;
  scalePhotoUrl: string | null;
  piecesPhotoUrl: string | null;
  onCaptured: (slot: 'scale' | 'pieces', dataUrl: string, verification: FishPhotoVerificationResult) => void;
  fallbackArea?: string;
}

export function InlineLiveSliceCamera({
  orderCode,
  targetSlot,
  onSelectSlot,
  scalePhotoUrl,
  piecesPhotoUrl,
  onCaptured,
  fallbackArea = 'Mangalore Coast',
}: InlineLiveSliceCameraProps) {
  const hw = useLiveCameraHardware(fallbackArea);
  const [verifying, setVerifying] = useState(false);
  const [rejectionMessage, setRejectionMessage] = useState<string | null>(null);

  const captureSliceProof = async () => {
    if (!hw.cameraActive || verifying) return;
    setRejectionMessage(null);
    hw.setCameraError(null);

    const label = targetSlot === 'scale' ? 'Weighing Scale · Cut Fish Slices' : 'Packed Fish Slices Proof';
    const stamped = hw.captureStampedFrame(label, orderCode);
    if (!stamped) {
      hw.setCameraError('Camera stream is still loading. Try tapping Capture again.');
      return;
    }

    setVerifying(true);
    try {
      const { verification } = await verifyFishPhoto({
        imageDataUrl: stamped.dataUrl,
        mode: targetSlot === 'scale' ? 'packing_scale' : 'fish_slice',
        stepType: targetSlot === 'scale' ? 'scale_slices' : 'packed_fish_slices',
      });

      if (!verification.allowed) {
        setRejectionMessage(
          `Rejected (${verification.detectedSubject}): ${verification.message}`,
        );
        return;
      }

      onCaptured(targetSlot, stamped.dataUrl, verification);
      if (targetSlot === 'scale' && !piecesPhotoUrl) {
        onSelectSlot('pieces');
      }
    } catch (err) {
      hw.setCameraError(
        err instanceof Error ? err.message : 'Fish slice verification failed. Please retry.',
      );
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="rounded-xl bg-[#04111f] border border-sky-200/15 p-3.5 space-y-3" data-testid="packing-live-camera">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectSlot('scale')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer border ${
              targetSlot === 'scale'
                ? 'bg-teal-400/20 border-teal-400 text-teal-200'
                : 'bg-white/5 border-sky-200/15 text-slate-300'
            }`}
          >
            1. Scale + Slices {scalePhotoUrl ? '✓' : ''}
          </button>
          <button
            type="button"
            onClick={() => onSelectSlot('pieces')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer border ${
              targetSlot === 'pieces'
                ? 'bg-teal-400/20 border-teal-400 text-teal-200'
                : 'bg-white/5 border-sky-200/15 text-slate-300'
            }`}
          >
            2. Cut Fish Slices {piecesPhotoUrl ? '✓' : ''}
          </button>
        </div>
        <span className="text-[11px] font-mono-tabular text-teal-300">
          {formatLiveCaptureTimestamp(hw.liveNow)}
        </span>
      </div>

      <div className="relative rounded-lg overflow-hidden bg-black/60 min-h-[180px] flex items-center justify-center">
        <video
          ref={hw.videoRef}
          autoPlay
          playsInline
          muted
          className={`w-full h-48 object-cover ${
            hw.cameraActive ? 'opacity-100' : 'opacity-0 pointer-events-none absolute inset-0'
          }`}
        />

        {hw.cameraActive && (
          <div className="absolute bottom-2 left-2 right-2 px-2 py-1 rounded bg-[#04111f]/85 text-[10px] font-mono-tabular text-teal-200 flex items-center justify-between gap-2 pointer-events-none">
            <span className="truncate">{hw.locationLabel}</span>
            <span className="shrink-0">{formatGpsCoordinates(hw.gpsFix?.lat ?? null, hw.gpsFix?.lng ?? null)}</span>
          </div>
        )}

        {verifying && (
          <div className="absolute inset-0 bg-[#04111f]/80 flex flex-col items-center justify-center gap-1.5 z-10 text-xs text-white">
            <Loader2 className="w-6 h-6 text-teal-300 animate-spin" />
            <span>Verifying cut fish slices...</span>
          </div>
        )}

        {!hw.cameraActive && (
          <div className="relative z-10 text-center p-4 space-y-2">
            <p className="text-xs text-slate-300">
              Capture live {targetSlot === 'scale' ? 'fish slices on weighing scale' : 'cut fish slices'} with timestamp &amp; GPS stamp
            </p>
            <button
              type="button"
              disabled={hw.startingCamera}
              onClick={() => hw.startCamera()}
              data-testid="packing-enable-camera-btn"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-400 hover:bg-teal-300 text-xs font-bold text-[#04111f] cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              {hw.startingCamera ? 'Starting...' : 'Open Live Slice Camera'}
            </button>
          </div>
        )}
      </div>

      {hw.cameraActive && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={verifying}
            onClick={captureSliceProof}
            data-testid="packing-capture-slice-btn"
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-400 hover:bg-teal-300 text-xs font-bold text-[#04111f] cursor-pointer disabled:opacity-60"
          >
            <Camera className="w-3.5 h-3.5" />
            {verifying
              ? 'Checking Fish Slices...'
              : targetSlot === 'scale'
                ? 'Capture Scale + Fish Slices'
                : 'Capture Cut Fish Slices'}
          </button>
          <button
            type="button"
            onClick={hw.toggleFacingMode}
            className="px-2.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            <SwitchCamera className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={hw.stopCamera}
            className="px-2.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            Stop
          </button>
        </div>
      )}

      {rejectionMessage && (
        <div className="rounded-lg bg-rose-500/15 border border-rose-400/35 px-3 py-2 text-xs text-rose-200" data-testid="packing-slice-rejected">
          {rejectionMessage}
        </div>
      )}

      {hw.cameraError && (
        <div className="rounded-lg bg-amber-500/15 border border-amber-400/30 px-3 py-2 text-xs text-amber-200">
          {hw.cameraError}
        </div>
      )}
    </div>
  );
}
