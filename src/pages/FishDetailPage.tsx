import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  Clock,
  Eye,
  Layers,
  Maximize2,
  MessageSquare,
  RotateCcw,
  Scissors,
  Upload,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch, ApiError } from '../lib/api';
import {
  computeFreshnessDecay,
  formatInr,
  formatSectionCode,
  formatWeight,
} from '../shared/pricing';
import { haversineDistanceKm } from '../shared/geo';
import type {
  CleaningOption,
  CutMode,
  ListingWithDetails,
  NegotiationMessage,
} from '../shared/types';
import { resolveSpeciesAsset } from '../fish/FishAssetRegistry';
import type {
  CompleteFishCameraView,
  SteakInspectionCameraView,
} from '../fish/cameraPresets';
import type { GlbStatusInfo } from '../components/fish3d/Fish3DViewer';
import { SteakCameraControls } from '../components/fish3d/SteakCameraControls';
import { SteakDetailsPanel } from '../components/fish3d/SteakDetailsPanel';
import { FishSectionSelector } from '../components/fish3d/FishSectionSelector';
import { FishCartIntegration } from '../components/fish3d/FishCartIntegration';
import { Fish2DFallback } from '../components/Fish2DFallback';

const LazyFish3DViewer = lazy(() => import('../components/fish3d/Fish3DViewer'));
const LazySteakInspectionViewer = lazy(
  () => import('../components/fish3d/SteakInspectionViewer'),
);

export function FishDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { profile, location, refreshCart, refreshProfile, realtimeTick, notify } = useApp();

  const viewportCardRef = useRef<HTMLDivElement | null>(null);

  const [listing, setListing] = useState<ListingWithDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Universal 3D Cutting & Inspection State
  const [cutMode, setCutMode] = useState<CutMode>('curry_cut');
  const [cutModeInitialized, setCutModeInitialized] = useState(false);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [explosionAmount, setExplosionAmount] = useState(0);
  const [sliceSweepTrigger, setSliceSweepTrigger] = useState(0);
  const [fishCameraView, setFishCameraView] = useState<CompleteFishCameraView>('reset');
  const [fishCameraTrigger, setFishCameraTrigger] = useState(0);

  // Individual Steak Inspection Mode
  const [inspectedPieceId, setInspectedPieceId] = useState<string | null>(null);
  const [steakCameraView, setSteakCameraView] = useState<SteakInspectionCameraView>('reset');
  const [steakCameraTrigger, setSteakCameraTrigger] = useState(0);
  const [zoomStepTrigger, setZoomStepTrigger] = useState({ delta: 0, seq: 0 });

  // Multi-Steak Selection & Cart
  const [selectedPieceIds, setSelectedPieceIds] = useState<string[]>([]);
  const [hoveredPieceId, setHoveredPieceId] = useState<string | null>(null);
  const [cleaningOption, setCleaningOption] = useState<CleaningOption>('curry_cut');
  const [weightGrams, setWeightGrams] = useState<number>(1000);
  const [submitting, setSubmitting] = useState(false);

  // Optional custom GLB/GLTF loader
  const [customGlbUrl, setCustomGlbUrl] = useState<string | null>(null);
  const [glbStatus, setGlbStatus] = useState<GlbStatusInfo>({ state: 'idle' });

  // AI / Rule-Based Price Negotiation
  const [showNegotiation, setShowNegotiation] = useState(false);
  const [offerPrice, setOfferPrice] = useState<string>('');
  const [negotiations, setNegotiations] = useState<NegotiationMessage[]>([]);
  const [negotiating, setNegotiating] = useState(false);

  // Reset inspection & selection cleanly when navigating to a different listing
  useEffect(() => {
    setInspectedPieceId(null);
    setSelectedPieceIds([]);
    setHoveredPieceId(null);
    setCutModeInitialized(false);
    setExplosionAmount(0);
    setFishCameraView('reset');
    setSteakCameraView('reset');
    setCustomGlbUrl(null);
    setGlbStatus({ state: 'idle' });
  }, [id]);

  useEffect(() => {
    return () => {
      if (customGlbUrl && customGlbUrl.startsWith('blob:')) {
        URL.revokeObjectURL(customGlbUrl);
      }
    };
  }, [customGlbUrl]);

  const loadListing = useCallback(
    async (requestedCutMode?: CutMode) => {
      if (!id) return;
      try {
        const qs = requestedCutMode ? `?cutMode=${encodeURIComponent(requestedCutMode)}` : '';
        const res = await apiFetch<{ listing: ListingWithDetails }>(`/api/listings/${id}${qs}`);
        setListing(res.listing);
        setError(null);
        if (!cutModeInitialized && !requestedCutMode) {
          setCutMode(res.listing.defaultCutMode);
          setCleaningOption(res.listing.defaultCutMode);
          setCutModeInitialized(true);
        }
        if (res.listing.modelUrl) {
          setCustomGlbUrl((prev) => prev ?? res.listing.modelUrl ?? null);
        }
        if (!offerPrice) {
          setOfferPrice(String(Math.max(100, res.listing.currentPricePerKg - 40)));
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load listing.');
      } finally {
        setLoading(false);
      }
    },
    [id, cutModeInitialized], // eslint-disable-line react-hooks/exhaustive-deps
  );

  useEffect(() => {
    loadListing(cutModeInitialized ? cutMode : undefined);
  }, [loadListing, realtimeTick]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!id || !showNegotiation) return;
    apiFetch<{ negotiations: NegotiationMessage[] }>(`/api/listings/${id}/negotiations`)
      .then((res) => setNegotiations(res.negotiations))
      .catch(() => {});
  }, [id, showNegotiation]);

  const activePieces = useMemo(() => {
    if (!listing) return [];
    const matching = listing.pieces.filter((p) => p.cutMode === cutMode);
    const base = matching.length > 0 ? matching : listing.pieces;
    return [...base].sort((a, b) => a.pieceNumber - b.pieceNumber);
  }, [listing, cutMode]);

  const isPieceLockedByOther = useCallback(
    (piece: { availabilityStatus: string; reservedByUserId: string | null } | null | undefined) => {
      if (!piece) return false;
      if (piece.availabilityStatus === 'sold') return true;
      if (piece.availabilityStatus === 'reserved') {
        return !profile?.id || piece.reservedByUserId !== profile.id;
      }
      return false;
    },
    [profile?.id],
  );

  // Drop selected IDs if another buyer locked them in real time
  useEffect(() => {
    if (activePieces.length === 0) return;
    const validIds = new Set(
      activePieces.filter((p) => !isPieceLockedByOther(p)).map((p) => p.id),
    );
    setSelectedPieceIds((prev) => prev.filter((pid) => validIds.has(pid)));
  }, [activePieces, isPieceLockedByOther]);

  const inspectedPiece = useMemo(
    () => (inspectedPieceId ? activePieces.find((p) => p.id === inspectedPieceId) ?? null : null),
    [activePieces, inspectedPieceId],
  );

  const hoveredPiece = useMemo(
    () => (hoveredPieceId ? activePieces.find((p) => p.id === hoveredPieceId) ?? null : null),
    [activePieces, hoveredPieceId],
  );

  // Featured piece shown in right panel when inspecting OR previewing in complete-fish view
  const panelActivePiece = useMemo(() => {
    if (inspectedPiece) return inspectedPiece;
    if (hoveredPiece) return hoveredPiece;
    if (selectedPieceIds.length > 0) {
      const lastSel = activePieces.find((p) => p.id === selectedPieceIds[selectedPieceIds.length - 1]);
      if (lastSel) return lastSel;
    }
    return (
      activePieces.find((p) => !isPieceLockedByOther(p) && p.zoneCategory === 'middle_steak') ??
      activePieces.find((p) => !isPieceLockedByOther(p)) ??
      activePieces[0] ??
      null
    );
  }, [inspectedPiece, hoveredPiece, selectedPieceIds, activePieces, isPieceLockedByOther]);

  const activeIndex = useMemo(
    () => (panelActivePiece ? activePieces.findIndex((p) => p.id === panelActivePiece.id) : -1),
    [activePieces, panelActivePiece],
  );

  const selectedPieces = useMemo(
    () => activePieces.filter((p) => selectedPieceIds.includes(p.id)),
    [activePieces, selectedPieceIds],
  );

  const handleChangeCutMode = async (nextMode: CutMode) => {
    setCutMode(nextMode);
    setCleaningOption(nextMode);
    setSelectedPieceIds([]);
    setInspectedPieceId(null);
    await loadListing(nextMode);
  };

  const handleInspectPiece = useCallback((pieceId: string) => {
    setInspectedPieceId(pieceId);
    setSteakCameraView('reset');
    setSteakCameraTrigger((n) => n + 1);
    viewportCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleToggleSelectPiece = useCallback(
    (pieceId: string) => {
      const piece = activePieces.find((p) => p.id === pieceId);
      if (!piece || isPieceLockedByOther(piece)) return;
      setSelectedPieceIds((prev) =>
        prev.includes(pieceId) ? prev.filter((p) => p !== pieceId) : [...prev, pieceId],
      );
    },
    [activePieces, isPieceLockedByOther],
  );

  const handleSelectAllAvailable = useCallback(() => {
    const openIds = activePieces.filter((p) => !isPieceLockedByOther(p)).map((p) => p.id);
    if (openIds.length === 0) {
      notify('No available steak sections remain on this fish.', 'error');
      return;
    }
    setSelectedPieceIds(openIds);
    notify(`Selected all ${openIds.length} available steak sections.`, 'success');
  }, [activePieces, isPieceLockedByOther, notify]);

  const handleStepInspection = useCallback(
    (delta: -1 | 1) => {
      if (activePieces.length === 0) return;
      const baseIdx = activeIndex >= 0 ? activeIndex : 0;
      const nextIdx = Math.max(0, Math.min(activePieces.length - 1, baseIdx + delta));
      const target = activePieces[nextIdx];
      if (target) {
        setInspectedPieceId(target.id);
        setSteakCameraView('reset');
        setSteakCameraTrigger((n) => n + 1);
      }
    },
    [activePieces, activeIndex],
  );

  const handleStartCutting = () => {
    setInspectedPieceId(null);
    setExplosionAmount(0.75);
    setSliceSweepTrigger((n) => n + 1);
  };

  const handleTriggerFishCamera = (view: CompleteFishCameraView) => {
    setFishCameraView(view);
    setFishCameraTrigger((n) => n + 1);
  };

  const handleTriggerSteakCamera = (view: SteakInspectionCameraView) => {
    setSteakCameraView(view);
    setSteakCameraTrigger((n) => n + 1);
  };

  const handleToggleFullscreen = () => {
    const el = viewportCardRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      el.requestFullscreen?.().catch(() => {});
    }
  };

  const handleGlbUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (customGlbUrl && customGlbUrl.startsWith('blob:')) {
      URL.revokeObjectURL(customGlbUrl);
    }
    setCustomGlbUrl(URL.createObjectURL(file));
    e.target.value = '';
  };

  const reservePiecesToCart = async (pieceIdsToReserve: string[]) => {
    if (!listing) return;
    if (!profile) {
      notify('Please sign in as a buyer to reserve fish steaks.', 'info');
      navigate('/auth');
      return;
    }
    if (pieceIdsToReserve.length === 0) {
      notify('Select at least one available steak section first.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch(`/api/listings/${listing.id}/reserve`, {
        method: 'POST',
        body: JSON.stringify({
          pieceIds: pieceIdsToReserve,
          cutMode,
          cleaningOption,
        }),
      });
      await refreshCart();
      setSelectedPieceIds([]);
      setInspectedPieceId(null);
      notify(
        `Reserved ${pieceIdsToReserve.length} steak section${pieceIdsToReserve.length === 1 ? '' : 's'} and added to your cart!`,
        'success',
      );
      navigate('/cart');
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        notify(err.message, 'error');
        await loadListing(cutMode);
      } else {
        notify(err instanceof Error ? err.message : 'Reservation failed.', 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddInspectedSteakToCart = async (pieceId: string) => {
    const merged = Array.from(new Set([...selectedPieceIds, pieceId]));
    await reservePiecesToCart(merged);
  };

  const handleAddWeightToCart = async () => {
    if (!listing) return;
    if (!profile) {
      notify('Please sign in to add fish to your cart.', 'info');
      navigate('/auth');
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch('/api/cart', {
        method: 'POST',
        body: JSON.stringify({
          listingId: listing.id,
          quantityGrams: weightGrams,
          cleaningOption,
        }),
      });
      await refreshCart();
      notify(`Added ${formatWeight(weightGrams)} of ${listing.fishName} to cart.`, 'success');
      navigate('/cart');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not add to cart.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleNegotiate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listing) return;
    if (!profile) {
      notify('Please sign in to negotiate with the fisherman.', 'info');
      navigate('/auth');
      return;
    }
    setNegotiating(true);
    try {
      const res = await apiFetch<{ negotiation: NegotiationMessage }>(
        `/api/listings/${listing.id}/negotiate`,
        {
          method: 'POST',
          body: JSON.stringify({ offeredPricePerKg: Number(offerPrice) }),
        },
      );
      setNegotiations((prev) => [res.negotiation, ...prev]);
      notify(
        res.negotiation.accepted
          ? 'Offer accepted! Your negotiated rate is recorded.'
          : 'Fisherman assistant sent a counteroffer.',
        res.negotiation.accepted ? 'success' : 'info',
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Negotiation failed.', 'error');
    } finally {
      setNegotiating(false);
    }
  };

  const handleToggleFavoriteSeller = async () => {
    if (!listing || !profile) {
      notify('Sign in to save favourite Mangalore fishermen.', 'info');
      return;
    }
    await apiFetch(`/api/buyer/saved-sellers/${listing.sellerId}`, { method: 'POST' });
    await refreshProfile();
    notify('Updated saved fishermen list.', 'success');
  };

  if (loading) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
        <div className="h-[540px] rounded-2xl bg-[#071c33]/70 border border-sky-200/10" />
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-white">Listing Not Available</h1>
        <p className="text-slate-300">{error ?? 'This fish listing could not be found.'}</p>
        <Link
          to="/marketplace"
          className="inline-block px-5 py-2.5 rounded-xl bg-[#0D9488] text-[#04111f] text-sm font-bold"
        >
          Back to Marketplace
        </Link>
      </div>
    );
  }

  const assetResolution = resolveSpeciesAsset(listing.species, customGlbUrl);
  const decay = computeFreshnessDecay({
    basePricePerKg: listing.basePricePerKg,
    minimumPricePerKg: listing.minimumPricePerKg,
    freshnessGrade: listing.freshnessGrade,
    catchTimeIso: listing.catchTime,
    freshnessWindowEndIso: listing.freshnessWindowEnd,
  });

  const distanceKm = haversineDistanceKm(
    location.lat,
    location.lng,
    listing.seller.locationLat,
    listing.seller.locationLng,
  );

  const isSavedSeller = Boolean(profile?.savedSellerIds?.includes(listing.sellerId));
  const claimedCount = activePieces.filter((p) => p.availabilityStatus !== 'available').length;
  const remainingCount = activePieces.length - claimedCount;

  return (
    <div className="max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6 py-5 sm:py-6 w-full space-y-6">
      {/* Top Navigation Breadcrumb + Catch Freshness Window */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/marketplace"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-300 hover:text-teal-300"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Mangalore Catch
        </Link>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1 font-semibold text-teal-300">
            <Clock className="w-3.5 h-3.5" /> {decay.ageLabel}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Freshness window:{' '}
            <strong className="font-mono-tabular text-white">{decay.minutesRemaining} min</strong> left
          </span>
        </div>
      </div>

      {/* UNIVERSAL 4-PANEL 3D FISH CUTTING & INDIVIDUAL STEAK INSPECTION WORKSPACE */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* LEFT PANEL (Desktop col 1-3, Mobile below viewer): Fish Overview & Selected Steak Summary */}
        <div className="order-2 xl:order-1 xl:col-span-3">
          <FishCartIntegration
            listing={listing}
            activePieces={activePieces}
            selectedPieces={selectedPieces}
            cutMode={cutMode}
            cleaningOption={cleaningOption}
            currentPricePerKg={decay.currentPricePerKg}
            distanceKm={distanceKm}
            isSavedSeller={isSavedSeller}
            submitting={submitting}
            weightGrams={weightGrams}
            onChangeCutMode={handleChangeCutMode}
            onChangeCleaningOption={setCleaningOption}
            onRemoveSelectedPiece={handleToggleSelectPiece}
            onSelectAllAvailable={handleSelectAllAvailable}
            onClearSelection={() => setSelectedPieceIds([])}
            onAddSelectedSteaksToCart={() => reservePiecesToCart(selectedPieceIds)}
            onToggleFavoriteSeller={handleToggleFavoriteSeller}
            onChangeWeightGrams={setWeightGrams}
            onAddWeightToCart={handleAddWeightToCart}
          />
        </div>

        {/* CENTER PANEL (Desktop col 4-9, Mobile first): Large Interactive 3D Fish / Isolated Steak Viewport */}
        <div
          ref={viewportCardRef}
          className="order-1 xl:order-2 xl:col-span-6 rounded-2xl bg-[#06182b] border border-sky-200/15 p-3.5 sm:p-4 space-y-3"
        >
          {/* Mode Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-semibold text-teal-300 tracking-wide">
                {inspectedPiece
                  ? `Individual 3D Steak Inspection · Section ${formatSectionCode(inspectedPiece.pieceNumber)}`
                  : `Universal 3D Fish Cutting Studio · ${assetResolution.isSupported ? assetResolution.config.commonName : listing.fishName}`}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                {inspectedPiece
                  ? 'Drag to inspect 360°, pinch/scroll to zoom, or use the 8 inspection camera angles below.'
                  : 'Click Start Cutting to separate sections, then click any steak on the 3D fish to inspect it up close.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {!inspectedPiece && (
                <>
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 border border-sky-200/15 text-[11px] font-semibold text-slate-200 cursor-pointer whitespace-nowrap">
                    <Upload className="w-3.5 h-3.5 text-teal-300" />
                    Test GLB
                    <input
                      type="file"
                      accept=".glb,.gltf"
                      onChange={handleGlbUpload}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setViewMode(viewMode === '3d' ? '2d' : '3d')}
                    data-testid="toggle-2d-3d-btn"
                    className="px-2.5 py-1.5 rounded-lg bg-white/8 hover:bg-white/16 text-[11px] font-semibold text-white cursor-pointer whitespace-nowrap"
                  >
                    {viewMode === '3d' ? '2D Map' : '3D View'}
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={handleToggleFullscreen}
                aria-label="Toggle fullscreen 3D studio"
                title="Fullscreen"
                data-testid="fullscreen-viewer-btn"
                className="p-1.5 rounded-lg bg-white/8 hover:bg-white/16 text-slate-200 cursor-pointer"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Honest GLB Inspection Banner */}
          {glbStatus.state !== 'idle' && !inspectedPiece && (
            <div
              className={`rounded-xl p-2.5 text-xs flex flex-wrap items-center justify-between gap-2 border ${
                glbStatus.state === 'unsliced_glb' || glbStatus.state === 'error'
                  ? 'bg-amber-950/60 border-amber-400/35 text-amber-100'
                  : 'bg-teal-950/60 border-teal-400/35 text-teal-100'
              }`}
            >
              <span className="inline-flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{glbStatus.message}</span>
              </span>
              {customGlbUrl && (
                <button
                  type="button"
                  onClick={() => setCustomGlbUrl(null)}
                  className="px-2.5 py-1 rounded-lg bg-[#0D9488] text-[#04111f] font-bold cursor-pointer shrink-0"
                >
                  Use Species 3D Steaks
                </button>
              )}
            </div>
          )}

          {/* MAIN 3D VIEWPORT CANVAS (Complete Fish OR Isolated Enlarged Steak Inspector) */}
          <div className="relative h-[380px] sm:h-[470px] w-full rounded-xl overflow-hidden border border-sky-200/15 bg-[#041221]">
            {!assetResolution.isSupported ? (
              /* Explicit non-misrepresenting fallback for unregistered custom species */
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-4 bg-[#041221]">
                <img
                  src={listing.imageUrl}
                  alt={listing.fishName}
                  referrerPolicy="no-referrer"
                  className="w-64 h-44 object-cover rounded-xl border border-sky-200/15"
                />
                <div className="max-w-md space-y-1">
                  <p className="font-display text-lg font-bold text-white">{listing.fishName}</p>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {'fallbackMessage' in assetResolution
                      ? assetResolution.fallbackMessage
                      : 'Dedicated 3D anatomical model is not yet registered for this species.'}
                  </p>
                </div>
              </div>
            ) : viewMode === '2d' ? (
              <Fish2DFallback
                fishName={listing.fishName}
                cutMode={cutMode}
                pieces={activePieces}
                selectedPieceIds={selectedPieceIds}
                currentUserId={profile?.id ?? null}
                onTogglePiece={handleToggleSelectPiece}
              />
            ) : inspectedPiece ? (
              /* DEDICATED INDIVIDUAL STEAK 3D INSPECTION VIEWER */
              <Suspense
                fallback={
                  <div className="w-full h-full flex items-center justify-center text-sm text-slate-300 bg-[#041221]">
                    Isolating Section {formatSectionCode(inspectedPiece.pieceNumber)} in 3D...
                  </div>
                }
              >
                <LazySteakInspectionViewer
                  species={listing.species}
                  piece={inspectedPiece}
                  allPieces={activePieces}
                  cutMode={cutMode}
                  cameraView={steakCameraView}
                  cameraTrigger={steakCameraTrigger}
                  zoomStepTrigger={zoomStepTrigger}
                />
              </Suspense>
            ) : (
              /* COMPLETE SPECIES-ACCURATE 3D FISH VIEWER */
              <Suspense
                fallback={
                  <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-sm text-slate-300 bg-[#041221]">
                    <img
                      src={listing.imageUrl}
                      alt={listing.fishName}
                      referrerPolicy="no-referrer"
                      className="w-44 h-28 object-cover rounded-xl opacity-75"
                    />
                    <span>Loading species-specific 3D fish cutting studio...</span>
                  </div>
                }
              >
                <LazyFish3DViewer
                  species={listing.species}
                  pieces={activePieces}
                  cutMode={cutMode}
                  selectedPieceIds={selectedPieceIds}
                  inspectedPieceId={inspectedPieceId}
                  currentUserId={profile?.id ?? null}
                  explosionAmount={explosionAmount}
                  sliceSweepTrigger={sliceSweepTrigger}
                  cameraView={fishCameraView}
                  cameraTrigger={fishCameraTrigger}
                  customGlbUrl={customGlbUrl}
                  onInspectPiece={handleInspectPiece}
                  onHoverPiece={setHoveredPieceId}
                  onGlbStatus={setGlbStatus}
                />
              </Suspense>
            )}

            {/* Solid dark floating readout (zero backdrop-filter over active WebGL canvas) */}
            {inspectedPiece ? (
              <div className="pointer-events-none absolute top-3 left-3 rounded-lg bg-[#04111f] border border-teal-400/45 px-3 py-2 text-xs text-white">
                <div className="font-bold text-teal-300">
                  Section {formatSectionCode(inspectedPiece.pieceNumber)} · {inspectedPiece.zoneName}
                </div>
                <div className="font-mono-tabular text-[11px] text-slate-300 mt-0.5">
                  {formatWeight(inspectedPiece.estimatedWeightGrams)} · {formatInr(inspectedPiece.priceInr)} · View: {steakCameraView.toUpperCase()}
                </div>
              </div>
            ) : (
              hoveredPiece && (
                <div className="pointer-events-none absolute top-3 left-3 rounded-lg bg-[#04111f] border border-teal-400/45 px-3 py-2 text-xs text-white">
                  <div className="font-bold">
                    Section {formatSectionCode(hoveredPiece.pieceNumber)} · {hoveredPiece.zoneName}
                  </div>
                  <div className="text-slate-300 font-mono-tabular mt-0.5">
                    {formatWeight(hoveredPiece.estimatedWeightGrams)} · {formatInr(hoveredPiece.priceInr)} · Click to inspect 3D
                  </div>
                </div>
              )
            )}
          </div>

          {/* VIEWPORT CONTROLS BAR: Steak Inspection 8-View Bar OR Complete Fish Controls */}
          {viewMode === '3d' && assetResolution.isSupported && (
            inspectedPiece ? (
              <SteakCameraControls
                activeView={steakCameraView}
                onSelectView={handleTriggerSteakCamera}
                onZoomIn={() => setZoomStepTrigger((z) => ({ delta: 1, seq: z.seq + 1 }))}
                onZoomOut={() => setZoomStepTrigger((z) => ({ delta: -1, seq: z.seq + 1 }))}
                onReturnToFish={() => setInspectedPieceId(null)}
                onToggleFullscreen={handleToggleFullscreen}
              />
            ) : (
              <div className="rounded-xl bg-[#071c33] border border-sky-200/15 p-3 space-y-2.5">
                {/* Primary Cutting & Exploded Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setExplosionAmount(0);
                        handleTriggerFishCamera('reset');
                      }}
                      data-testid="whole-fish-view-btn"
                      className={`px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                        explosionAmount <= 0.02
                          ? 'bg-teal-500/25 border border-teal-400/45 text-teal-200'
                          : 'bg-white/8 hover:bg-white/15 text-white'
                      }`}
                    >
                      Whole Fish View
                    </button>
                    <button
                      type="button"
                      onClick={handleStartCutting}
                      data-testid="start-cutting-btn"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0D9488] hover:bg-[#14b8a6] text-[#04111f] text-xs font-extrabold cursor-pointer whitespace-nowrap"
                    >
                      <Scissors className="w-3.5 h-3.5" /> Start Cutting
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setExplosionAmount(0.85);
                        handleTriggerFishCamera('reset');
                      }}
                      data-testid="exploded-view-btn"
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                        explosionAmount >= 0.65
                          ? 'bg-teal-500/25 border border-teal-400/45 text-teal-200'
                          : 'bg-white/8 hover:bg-white/15 text-white'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5 text-teal-300" /> Exploded View
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setExplosionAmount(0);
                        handleTriggerFishCamera('reset');
                      }}
                      data-testid="reassemble-fish-btn"
                      className="px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap bg-white/8 hover:bg-white/15 text-white"
                    >
                      Reassemble Fish
                    </button>
                  </div>

                  {/* Continuous Exploded-View Slider */}
                  <label className="flex items-center gap-2 text-xs text-slate-300">
                    <span className="whitespace-nowrap">Slice Gap</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={explosionAmount}
                      onChange={(e) => setExplosionAmount(Number(e.target.value))}
                      className="fishpick-slider w-24 sm:w-28"
                      aria-label="Exploded view slice gap"
                      data-testid="exploded-slider"
                    />
                    <span className="font-mono-tabular text-[11px] text-teal-300 w-8 text-right">
                      {Math.round(explosionAmount * 100)}%
                    </span>
                  </label>
                </div>

                {/* Complete Fish Viewing Angles: Front, Back, Left, Right, Top, Reset View */}
                <div className="pt-2 border-t border-sky-200/10 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-400">
                    Camera Angle:
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Complete fish camera views">
                    {(
                      [
                        { id: 'front', label: 'Front' },
                        { id: 'back', label: 'Back' },
                        { id: 'left', label: 'Left' },
                        { id: 'right', label: 'Right' },
                        { id: 'top', label: 'Top' },
                        { id: 'reset', label: 'Reset View' },
                      ] as Array<{ id: CompleteFishCameraView; label: string }>
                    ).map((cam) => (
                      <button
                        key={cam.id}
                        type="button"
                        onClick={() => handleTriggerFishCamera(cam.id)}
                        data-testid={`fish-cam-${cam.id}`}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors whitespace-nowrap inline-flex items-center gap-1 ${
                          fishCameraView === cam.id
                            ? 'bg-teal-500/25 text-teal-200 border border-teal-400/40'
                            : 'bg-white/8 text-slate-300 hover:bg-white/16'
                        }`}
                      >
                        {cam.id === 'reset' && <RotateCcw className="w-3 h-3" />}
                        {cam.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )
          )}
        </div>

        {/* RIGHT PANEL (Desktop col 10-12): Individual Steak Details & Purchase Actions */}
        <div className="order-3 xl:col-span-3">
          <SteakDetailsPanel
            listing={listing}
            activePiece={panelActivePiece}
            isInspecting={Boolean(inspectedPiece)}
            isSelected={Boolean(panelActivePiece && selectedPieceIds.includes(panelActivePiece.id))}
            isLockedByOther={isPieceLockedByOther(panelActivePiece)}
            ageLabel={decay.ageLabel}
            currentPricePerKg={decay.currentPricePerKg}
            distanceKm={distanceKm}
            submitting={submitting}
            hasPrevious={activeIndex > 0}
            hasNext={activeIndex >= 0 && activeIndex < activePieces.length - 1}
            onToggleSelect={handleToggleSelectPiece}
            onAddThisSteakToCart={handleAddInspectedSteakToCart}
            onInspectPrevious={() => handleStepInspection(-1)}
            onInspectNext={() => handleStepInspection(1)}
            onStartInspecting={handleInspectPiece}
            onReturnToCompleteFish={() => setInspectedPieceId(null)}
          />
        </div>
      </div>

      {/* BOTTOM PANEL (Full Width): Horizontal Scrollable Strip of All Steak Sections */}
      <FishSectionSelector
        species={listing.species}
        pieces={activePieces}
        selectedPieceIds={selectedPieceIds}
        inspectedPieceId={inspectedPieceId}
        currentUserId={profile?.id ?? null}
        onInspectPiece={handleInspectPiece}
        onToggleSelectPiece={handleToggleSelectPiece}
      />

      {/* MULTI-BUYER SHARING PROGRESS + OPTIONAL AI NEGOTIATION */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 glass-panel rounded-2xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 font-display font-bold text-white text-base">
              <Users className="w-4 h-4 text-teal-300" /> Real-Time Multi-Buyer Catch Sharing
            </div>
            <span className="font-mono-tabular text-xs font-bold text-teal-300">
              {claimedCount} of {activePieces.length} sections claimed · {remainingCount} available
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-teal-400 transition-all duration-300"
              style={{
                width: `${activePieces.length > 0 ? Math.round((claimedCount / activePieces.length) * 100) : 0}%`,
              }}
            />
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">{listing.description}</p>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 pt-1">
            <span>
              Scale Weight: <strong className="font-mono-tabular text-white">{listing.confirmedWeightKg} kg</strong>
            </span>
            <span>
              Households Sharing This Catch:{' '}
              <strong className="font-mono-tabular text-white">{listing.groupStats?.buyerCount ?? 1}</strong>
            </span>
          </div>
        </div>

        {/* AI / Rule-Based Price Negotiation Panel */}
        <div className="lg:col-span-5 glass-panel rounded-2xl p-5 space-y-3">
          <button
            type="button"
            onClick={() => setShowNegotiation((v) => !v)}
            className="w-full flex items-center justify-between text-left cursor-pointer"
            data-testid="toggle-negotiation-btn"
          >
            <span className="inline-flex items-center gap-2 text-sm font-bold text-white">
              <MessageSquare className="w-4 h-4 text-teal-300" />
              Negotiate Price per kg
            </span>
            <span className="text-xs font-semibold text-teal-300">
              {showNegotiation ? 'Hide' : 'Open'}
            </span>
          </button>

          {showNegotiation && (
            <div className="space-y-3 pt-2 border-t border-sky-200/10">
              <p className="text-xs text-slate-300">
                Submit a fair offer per kg. The negotiation assistant evaluates your offer against listed price, freshness age, and the fisherman&apos;s private minimum floor price.
              </p>
              <form onSubmit={handleNegotiate} className="flex gap-2">
                <input
                  type="number"
                  min={100}
                  max={listing.basePricePerKg}
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(e.target.value)}
                  placeholder="Offer ₹/kg"
                  className="flex-1 px-3 py-2 rounded-lg bg-[#04111f]/80 border border-sky-200/15 text-white text-sm font-mono-tabular"
                />
                <button
                  type="submit"
                  disabled={negotiating}
                  className="px-4 py-2 rounded-lg bg-[#0D9488] hover:bg-[#14b8a6] text-[#04111f] text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  {negotiating ? '...' : 'Send Offer'}
                </button>
              </form>

              {negotiations.length > 0 && (
                <div className="space-y-2 max-h-44 overflow-y-auto">
                  {negotiations.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-xl p-3 text-xs space-y-1 border ${
                        msg.accepted
                          ? 'bg-teal-950/60 border-teal-400/35 text-teal-100'
                          : 'bg-[#04111f]/70 border-sky-200/12 text-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between font-semibold">
                        <span>Your offer: {formatInr(msg.offeredPricePerKg)}/kg</span>
                        <span className="text-[10px] uppercase text-teal-300">
                          {msg.mode === 'gemini_ai' ? 'Gemini AI' : 'Rule-Based Demo'}
                        </span>
                      </div>
                      <p className="leading-relaxed text-slate-300">{msg.aiMessage}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* FRESHNESS EVIDENCE & HARBOUR INSPECTION GALLERY */}
      <section className="glass-panel rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-teal-300">
              <Camera className="w-4 h-4" /> Freshness Evidence & Visual Inspection
            </div>
            <h2 className="font-display text-xl font-extrabold text-white mt-1">
              Freshness Grade {listing.freshnessAssessment.grade} · Confidence{' '}
              {Math.round(listing.freshnessAssessment.confidenceScore * 100)}%
            </h2>
            <p className="text-sm text-slate-300 mt-1 max-w-3xl">
              {listing.freshnessAssessment.explanation}
            </p>
          </div>
          <div className="text-left sm:text-right text-xs text-slate-400">
            <div className="font-semibold text-teal-300">
              {listing.freshnessAssessment.mode === 'gemini_vision'
                ? 'AI Vision Evaluated'
                : 'Manual / Rule-Based Demo Assessment'}
            </div>
            <div className="max-w-xs mt-0.5">{listing.freshnessAssessment.disclaimer}</div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {listing.media.map((m) => (
            <div
              key={m.id}
              className="rounded-xl border border-sky-200/12 overflow-hidden bg-[#041221]"
            >
              <div className="aspect-[4/3] relative">
                {m.storagePath.startsWith('data:video/') ? (
                  <video src={m.storagePath} controls className="w-full h-full object-cover" />
                ) : (
                  <img
                    src={m.storagePath}
                    alt={`${m.evidenceType} inspection`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                )}
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#04111f]/90 text-teal-200 text-[10px] font-bold uppercase">
                  {m.evidenceType.replace('_', ' ')}
                </span>
              </div>
              <div className="p-2 text-[11px] text-slate-400 flex items-center gap-1">
                <Eye className="w-3 h-3 text-teal-400 shrink-0" />
                <span className="truncate font-mono-tabular">
                  {new Date(m.capturedAt).toLocaleTimeString('en-IN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
