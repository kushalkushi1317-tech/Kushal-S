import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  Bell,
  Box,
  Camera,
  CheckCircle2,
  ClipboardList,
  Clock,
  IndianRupee,
  MapPin,
  PackageCheck,
  PlusCircle,
  Scale,
  ShieldAlert,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import { playNewOrderChime } from '../lib/notificationSound';
import { subscribeSupabaseSellerOrders } from '../lib/supabaseClient';
import { getOrderStatusLabel, isPendingOrderStatus } from '../shared/orderStatus';
import { formatInr, formatWeight } from '../shared/pricing';
import { MANGALORE_AREAS } from '../shared/geo';
import type {
  CutMode,
  FishSizeType,
  FreshnessAssessment,
  ListingWithDetails,
  OrderWithDetails,
  Seller,
  SellerVerification,
  SpeciesTemplate,
} from '../shared/types';
import {
  CapturedEvidenceItem,
  InlineLiveSliceCamera,
  LiveCameraCapture,
} from '../components/LiveCameraCapture';

interface SellerDashData {
  seller: Seller | null;
  verifications: SellerVerification[];
  listings: ListingWithDetails[];
  orders: OrderWithDetails[];
  stats: {
    totalSalesInr: number;
    releasedEarningsInr: number;
    todayOrders: number;
    pendingOrders?: number;
    activeListings: number;
    totalStockKg: number;
    awaitingPrep: number;
    packedCount: number;
    completedCount: number;
  };
}

export function SellerDashboardPage() {
  const { profile, seller, realtimeTick, subscribeRealtimeListener, notify } = useApp();
  const [tab, setTab] = useState<'orders' | 'create' | 'listings' | 'verification'>('orders');
  const [data, setData] = useState<SellerDashData | null>(null);
  const [loading, setLoading] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [liveIncomingOrder, setLiveIncomingOrder] = useState<OrderWithDetails | null>(null);
  const [busyOrderIds, setBusyOrderIds] = useState<Record<string, boolean>>({});
  const seenOrderIdsRef = useRef<Set<string>>(new Set());
  const soundEnabledRef = useRef(true);
  soundEnabledRef.current = soundEnabled;

  // Create Listing form state
  const [species, setSpecies] = useState<SpeciesTemplate>('kingfish');
  const [fishName, setFishName] = useState('Kingfish (Surmai)');
  const [localName, setLocalName] = useState('Anjal');
  const [sizeType, setSizeType] = useState<FishSizeType>('big');
  const [totalWeightKg, setTotalWeightKg] = useState(7.5);
  const [lengthCm, setLengthCm] = useState(92);
  const [girthCm, setGirthCm] = useState(41);
  const [pricePerKg, setPricePerKg] = useState(900);
  const [minimumPricePerKg, setMinimumPricePerKg] = useState(800);
  const [freshnessWindowHours, setFreshnessWindowHours] = useState(6);
  const [catchLocation, setCatchLocation] = useState('Bunder Harbour Jetty, Mangalore');
  const [description, setDescription] = useState('Fresh morning line-caught Mangalore catch on crushed ice.');
  const [defaultCutMode, setDefaultCutMode] = useState<CutMode>('curry_cut');
  const [modelUrl, setModelUrl] = useState('');
  const [evidenceItems, setEvidenceItems] = useState<CapturedEvidenceItem[]>([]);
  const [assessment, setAssessment] = useState<FreshnessAssessment | null>(null);
  const [evaluating, setEvaluating] = useState(false);
  const [publishing, setPublishing] = useState(false);

  // Packing Proof Modal state
  const [packingOrder, setPackingOrder] = useState<OrderWithDetails | null>(null);
  const [actualGrams, setActualGrams] = useState<number>(1000);
  const [orderCodeVisible, setOrderCodeVisible] = useState(true);
  const [markReadyWithProof, setMarkReadyWithProof] = useState(true);
  const [packingNotes, setPackingNotes] = useState('Cut fresh after order, weighed on calibrated digital scale with order slip.');
  const [packingCameraSlot, setPackingCameraSlot] = useState<'scale' | 'pieces'>('scale');
  const [scalePhotoUrl, setScalePhotoUrl] = useState<string | null>(null);
  const [piecesPhotoUrl, setPiecesPhotoUrl] = useState<string | null>(null);

  // Verification form
  const [vBusiness, setVBusiness] = useState('');
  const [vPhone, setVPhone] = useState('');
  const [vArea, setVArea] = useState('Bunder Harbour');
  const [vAddress, setVAddress] = useState('');
  const [vDetails, setVDetails] = useState('');
  const [vDoc, setVDoc] = useState('');

  const loadData = useCallback(async () => {
    if (!profile || profile.role !== 'seller') {
      setLoading(false);
      return;
    }
    try {
      const res = await apiFetch<SellerDashData>('/api/seller/dashboard');
      res.orders.forEach((o) => seenOrderIdsRef.current.add(o.id));
      setData(res);
      if (res.seller && !vBusiness) {
        setVBusiness(res.seller.businessName);
        setVArea(res.seller.area);
        setVAddress(res.seller.address);
        setVDetails(res.seller.fishermanDetails);
        setVPhone(profile.phone);
      }
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  }, [profile]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadData();
  }, [loadData, realtimeTick]);

  // Seller-scoped live order subscription (both Supabase Realtime & authenticated SSE)
  const activeSellerId = seller?.id ?? data?.seller?.id ?? null;

  useEffect(() => {
    if (!profile || profile.role !== 'seller' || !activeSellerId) return;

    const handleIncomingOrder = (incoming: OrderWithDetails) => {
      if (incoming.sellerId !== activeSellerId) return;
      const isBrandNew = !seenOrderIdsRef.current.has(incoming.id);
      seenOrderIdsRef.current.add(incoming.id);

      setData((prev) => {
        if (!prev) return prev;
        const exists = prev.orders.some((o) => o.id === incoming.id);
        const nextOrders = exists
          ? prev.orders.map((o) => (o.id === incoming.id ? incoming : o))
          : [incoming, ...prev.orders];
        const pendingOrders = nextOrders.filter((o) => isPendingOrderStatus(o.orderStatus)).length;
        return {
          ...prev,
          orders: nextOrders,
          stats: {
            ...prev.stats,
            todayOrders: nextOrders.length,
            pendingOrders,
          },
        };
      });

      if (isBrandNew) {
        setLiveIncomingOrder(incoming);
        if (soundEnabledRef.current) {
          playNewOrderChime();
        }
        notify(
          `New order ${incoming.orderCode} from ${incoming.buyerName} (${formatWeight(incoming.estimatedTotalGrams)} · ${formatInr(incoming.totalAmountInr)})`,
          'success',
        );
      }
    };

    const unsubSse = subscribeRealtimeListener((msg) => {
      if (msg.type === 'order_created' || msg.type === 'order_updated') {
        const orderObj = msg.payload?.order as OrderWithDetails | undefined;
        if (orderObj && orderObj.sellerId === activeSellerId) {
          handleIncomingOrder(orderObj);
        } else if (msg.payload?.sellerId === activeSellerId) {
          void loadData();
        }
      }
    });

    const unsubSupabase = subscribeSupabaseSellerOrders({
      sellerId: activeSellerId,
      onInsert: () => {
        if (soundEnabledRef.current) {
          playNewOrderChime();
        }
        void loadData();
      },
      onUpdate: () => {
        void loadData();
      },
    });

    return () => {
      unsubSse();
      unsubSupabase();
    };
  }, [activeSellerId, loadData, notify, profile, subscribeRealtimeListener]);

  const handleEvaluateFreshness = async () => {
    if (evidenceItems.length < 4) {
      notify('Capture Eye, Gills, Skin, and Belly evidence first (or click Simulate All 5 Live Captures).', 'error');
      return;
    }
    setEvaluating(true);
    try {
      const findUrl = (t: string) => evidenceItems.find((i) => i.evidenceType === t)?.storagePath;
      const res = await apiFetch<{ assessment: FreshnessAssessment }>('/api/freshness/evaluate', {
        method: 'POST',
        body: JSON.stringify({
          species,
          fishName,
          hoursSinceCatch: 1.0,
          eyePhotoDataUrl: findUrl('slice') || findUrl('eye'),
          gillsPhotoDataUrl: findUrl('gills'),
          skinPhotoDataUrl: findUrl('skin'),
          bellyPhotoDataUrl: findUrl('belly'),
          hasLiveVideo: Boolean(findUrl('live_video')),
        }),
      });
      setAssessment(res.assessment);
      notify(`Freshness evaluated: Grade ${res.assessment.grade}`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Freshness evaluation failed.', 'error');
    } finally {
      setEvaluating(false);
    }
  };

  const handlePublishListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (evidenceItems.length < 1) {
      notify('Please capture at least one AI-verified live fish / slice photo with timestamp & GPS before publishing.', 'error');
      return;
    }
    setPublishing(true);
    try {
      await apiFetch('/api/listings', {
        method: 'POST',
        body: JSON.stringify({
          species,
          fishName,
          localName,
          sizeType,
          totalWeightKg,
          lengthCm,
          girthCm,
          pricePerKg,
          minimumPricePerKg,
          freshnessWindowHours,
          catchLocation,
          description,
          defaultCutMode,
          modelUrl: modelUrl.trim() || null,
          freshnessAssessment: assessment,
          media: evidenceItems,
        }),
      });
      notify('Live catch published to Mangalore marketplace!', 'success');
      setEvidenceItems([]);
      setAssessment(null);
      setModelUrl('');
      setTab('listings');
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not publish listing.', 'error');
    } finally {
      setPublishing(false);
    }
  };

  const handleOrderStatus = async (orderId: string, status: string) => {
    if (busyOrderIds[orderId]) return;
    setBusyOrderIds((prev) => ({ ...prev, [orderId]: true }));
    try {
      const res = await apiFetch<{ order: OrderWithDetails }>(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      if (liveIncomingOrder?.id === orderId) {
        setLiveIncomingOrder(null);
      }
      setData((prev) => {
        if (!prev) return prev;
        const nextOrders = prev.orders.map((o) => (o.id === orderId ? res.order : o));
        return {
          ...prev,
          orders: nextOrders,
          stats: {
            ...prev.stats,
            pendingOrders: nextOrders.filter((o) => isPendingOrderStatus(o.orderStatus)).length,
          },
        };
      });
      notify(
        `Order ${res.order.orderCode} updated to ${getOrderStatusLabel(res.order.orderStatus, Boolean(res.order.riderAssignment))}.`,
        'success',
      );
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Status update failed.', 'error');
    } finally {
      setBusyOrderIds((prev) => ({ ...prev, [orderId]: false }));
    }
  };

  const handlePackingProofSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!packingOrder) return;
    if (!scalePhotoUrl || !piecesPhotoUrl) {
      notify(
        'Capture both live verified fish-slice photos (Scale + Cut Fish Slices) using the live camera before submitting.',
        'error',
      );
      return;
    }
    try {
      const res = await apiFetch<{ order: OrderWithDetails }>(
        `/api/orders/${packingOrder.id}/packing-proof`,
        {
          method: 'POST',
          body: JSON.stringify({
            scalePhotoUrl,
            piecesPhotoUrl,
            actualWeightGrams: actualGrams,
            orderCodeVisible,
            notes: packingNotes,
            markReadyForPickup: markReadyWithProof,
          }),
        },
      );
      notify(
        markReadyWithProof
          ? `Packing proof uploaded! ${res.order.orderCode} marked Ready for Pickup.`
          : `Packing proof uploaded for ${res.order.orderCode} (Fish Packed).`,
        'success',
      );
      setPackingOrder(null);
      setScalePhotoUrl(null);
      setPiecesPhotoUrl(null);
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not upload packing proof.', 'error');
    }
  };

  const handleVerificationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/seller/verification', {
        method: 'POST',
        body: JSON.stringify({
          businessName: vBusiness,
          phone: vPhone,
          area: vArea,
          address: vAddress,
          fishermanDetails: vDetails,
          documentSummary: vDoc || 'Boat registration & harbour vendor permit (Demo submission)',
        }),
      });
      notify('Seller verification details submitted for admin approval.', 'success');
      await loadData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Verification submission failed.', 'error');
    }
  };

  if (!profile || profile.role !== 'seller') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="rounded-2xl glass-panel p-10 space-y-4">
          <ShieldAlert className="w-12 h-12 text-amber-300 mx-auto" />
          <h1 className="font-display text-2xl font-extrabold text-white">
            Fisherman / Seller Account Required
          </h1>
          <p className="text-sm text-slate-300">
            Sign in with a Verified Fisherman demo account (e.g. Harish Mogaveera) to list live catch, track sold vs. available 3D pieces, and upload packing proof.
          </p>
          <Link
            to="/auth"
            className="inline-block px-6 py-3 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#04111f] font-bold text-sm"
          >
            Switch to Fisherman Account
          </Link>
        </div>
      </div>
    );
  }

  const pendingOrdersCount =
    data?.orders.filter((o) => isPendingOrderStatus(o.orderStatus)).length ??
    data?.stats?.pendingOrders ??
    0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-6">
      {/* Live New Order Notification Banner (instant cross-device arrival without refresh) */}
      {liveIncomingOrder && (
        <div
          data-testid="seller-live-order-alert"
          role="alert"
          className="rounded-2xl bg-teal-500/15 border border-teal-400/50 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-lg"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-teal-400 text-[#04111f] flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-teal-300">
                New Live Order Received · {liveIncomingOrder.orderCode}
              </div>
              <p className="text-sm font-bold text-white mt-0.5">
                {liveIncomingOrder.buyerName} ordered {liveIncomingOrder.fishName} (
                {formatWeight(liveIncomingOrder.estimatedTotalGrams)}) ·{' '}
                <span className="text-teal-300">{formatInr(liveIncomingOrder.totalAmountInr)}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isPendingOrderStatus(liveIncomingOrder.orderStatus) && (
              <button
                type="button"
                onClick={() => handleOrderStatus(liveIncomingOrder.id, 'accepted')}
                className="px-4 py-2 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#04111f] text-xs font-extrabold cursor-pointer"
              >
                Accept Order
              </button>
            )}
            <button
              type="button"
              onClick={() => setLiveIncomingOrder(null)}
              aria-label="Dismiss order alert"
              className="p-2 rounded-xl bg-white/8 hover:bg-white/15 text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Header + KPI Strip */}
      <div className="rounded-2xl glass-panel border-teal-400/20 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-teal-300">
              {data?.seller?.verified ? (
                <>
                  <BadgeCheck className="w-4 h-4" /> Verified Mangalore Fisherman
                </>
              ) : (
                <>Verification Status: {data?.seller?.verificationStatus ?? 'pending'}</>
              )}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-1">
              {data?.seller?.businessName ?? profile.fullName}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              aria-label={soundEnabled ? 'Mute new order alerts' : 'Enable new order alert sound'}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/8 hover:bg-white/15 border border-sky-200/15 text-slate-200 text-xs font-bold cursor-pointer"
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="w-4 h-4 text-teal-300" /> Alert Sound On
                </>
              ) : (
                <>
                  <VolumeX className="w-4 h-4 text-slate-400" /> Sound Muted
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setTab('create')}
              data-testid="seller-new-listing-btn"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#04111f] text-sm font-extrabold cursor-pointer transition-colors"
            >
              <PlusCircle className="w-5 h-5" /> List Fresh Catch
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 pt-4 border-t border-sky-200/12">
          <div>
            <div className="text-xs text-slate-400">Pending Orders</div>
            <div
              data-testid="seller-pending-count"
              className={`font-mono-tabular text-2xl font-extrabold mt-0.5 ${
                pendingOrdersCount > 0 ? 'text-amber-300' : 'text-white'
              }`}
            >
              {pendingOrdersCount}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Total Orders</div>
            <div className="font-mono-tabular text-2xl font-extrabold text-white mt-0.5">
              {data?.orders?.length ?? 0}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Released Earnings</div>
            <div className="font-mono-tabular text-2xl font-extrabold text-teal-300 mt-0.5">
              {formatInr(data?.stats?.releasedEarningsInr ?? 0)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Total Catch Sales</div>
            <div className="font-mono-tabular text-2xl font-extrabold text-white mt-0.5">
              {formatInr(data?.stats?.totalSalesInr ?? 0)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Active Catch Listings</div>
            <div className="font-mono-tabular text-2xl font-extrabold text-white mt-0.5">
              {data?.stats?.activeListings ?? data?.listings?.length ?? 0}
            </div>
          </div>
        </div>
      </div>

      {/* Large Touch-Friendly Navigation Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {(
          [
            {
              id: 'orders',
              label: `Incoming Orders (${data?.orders.length ?? 0})${pendingOrdersCount > 0 ? ` · ${pendingOrdersCount} Pending` : ''}`,
              icon: ClipboardList,
            },
            { id: 'create', label: 'Create Live Catch', icon: Camera },
            { id: 'listings', label: `Stock & 3D Pieces (${data?.listings.length ?? 0})`, icon: PackageCheck },
            { id: 'verification', label: 'Harbour Verification', icon: BadgeCheck },
          ] as const
        ).map((tItem) => {
          const Icon = tItem.icon;
          const active = tab === tItem.id;
          return (
            <button
              key={tItem.id}
              type="button"
              onClick={() => setTab(tItem.id)}
              className={`p-4 rounded-2xl border text-left flex items-center gap-3 cursor-pointer transition-all ${
                active
                  ? 'bg-teal-400 border-teal-400 text-[#04111f]'
                  : 'glass-panel-subtle text-white hover:border-teal-400/45'
              }`}
            >
              <Icon className={`w-5 h-5 shrink-0 ${active ? 'text-[#04111f]' : 'text-teal-300'}`} />
              <span className="font-display font-bold text-sm">{tItem.label}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="h-64 rounded-2xl glass-panel animate-pulse" />
      ) : tab === 'orders' ? (
        <div className="space-y-4">
          {!data?.orders.length ? (
            <div className="rounded-2xl glass-panel p-10 text-center text-sm text-slate-400">
              No incoming orders yet. Once a Mangalore buyer places an order, it appears here automatically without refreshing.
            </div>
          ) : (
            data.orders.map((ord) => {
              const isPending = isPendingOrderStatus(ord.orderStatus);
              const isBusy = Boolean(busyOrderIds[ord.id]);
              const statusLabel = getOrderStatusLabel(ord.orderStatus, Boolean(ord.riderAssignment));
              const cutLabel = (ord.cutType || ord.items[0]?.cleaningOption || 'curry_cut').replace(/_/g, ' ');
              const deliveryDisplay =
                ord.deliveryMethod === 'seller_pickup'
                  ? 'Seller Harbour Pickup'
                  : [ord.deliveryAddress, ord.deliveryLandmark, ord.deliveryArea].filter(Boolean).join(', ');

              return (
                <article
                  key={ord.id}
                  data-testid={`seller-order-${ord.orderCode}`}
                  className={`rounded-2xl glass-panel p-5 space-y-4 transition-colors ${
                    isPending ? 'border-amber-400/45' : ''
                  }`}
                >
                  {/* Top Row: Fish Photo, Order ID, Status, Buyer, Price & Payment */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <img
                        src={
                          ord.fishImageUrl ||
                          ord.items[0]?.fishImageUrl ||
                          '/src/assets/images/fish_kingfish_surmai_1797225829608.jpg'
                        }
                        alt={ord.fishName || 'Ordered fish'}
                        referrerPolicy="no-referrer"
                        className="w-20 h-20 rounded-xl object-cover bg-[#04111f] border border-sky-200/15 shrink-0"
                      />
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono-tabular font-extrabold text-lg text-white">
                            {ord.orderCode}
                          </span>
                          <span
                            data-testid={`seller-order-status-${ord.orderCode}`}
                            className={`text-xs font-bold uppercase px-2.5 py-0.5 rounded-md border ${
                              ord.orderStatus === 'rejected'
                                ? 'bg-rose-500/15 text-rose-300 border-rose-400/35'
                                : isPending
                                  ? 'bg-amber-400/15 text-amber-300 border-amber-400/35'
                                  : 'bg-teal-400/15 text-teal-300 border-teal-400/30'
                            }`}
                          >
                            {statusLabel}
                          </span>
                          <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-md bg-white/8 text-slate-200 border border-sky-200/15">
                            Payment: {ord.paymentStatus}
                          </span>
                        </div>
                        <div className="font-display font-bold text-base text-white">
                          {ord.fishName || ord.items[0]?.fishName}
                        </div>
                        <p className="text-xs text-slate-300">
                          Buyer: <strong className="text-white">{ord.buyerName}</strong> ({ord.buyerPhone})
                        </p>
                        <p className="text-xs text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-teal-300" />
                            {new Date(ord.createdAt).toLocaleString('en-IN')}
                          </span>
                          <span className="capitalize">
                            Cut Type: <strong className="text-slate-200">{cutLabel}</strong>
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="sm:text-right shrink-0">
                      <div className="font-mono-tabular text-xl font-extrabold text-teal-300">
                        {formatInr(ord.totalAmountInr)}
                      </div>
                      <div className="font-mono-tabular text-xs font-semibold text-white">
                        Quantity: {formatWeight(ord.estimatedTotalGrams)}
                      </div>
                      {ord.actualTotalGrams !== null && (
                        <div className="font-mono-tabular text-[11px] text-emerald-300">
                          Weighed: {formatWeight(ord.actualTotalGrams)}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Selected Fish Pieces & Delivery Address */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl bg-[#04111f]/75 border border-sky-200/10 p-3.5 space-y-1.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Selected Fish Pieces & Cuts
                      </div>
                      {ord.items.map((it) => (
                        <div key={it.id} className="flex justify-between gap-2">
                          <span className="font-semibold text-white">
                            {it.fishName} {it.pieceLabel ? `— ${it.pieceLabel}` : ''} (
                            {it.cleaningOption.replace(/_/g, ' ')})
                          </span>
                          <span className="font-mono-tabular font-bold text-teal-300 shrink-0">
                            {formatWeight(it.quantityGrams)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-xl bg-[#04111f]/75 border border-sky-200/10 p-3.5 space-y-1.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-teal-300" /> Delivery Address
                      </div>
                      <p className="text-slate-200 font-medium">{deliveryDisplay}</p>
                      {ord.deliveryInstructions && (
                        <p className="text-slate-400">Notes: {ord.deliveryInstructions}</p>
                      )}
                    </div>
                  </div>

                  {/* Complete Seller Order Action Controls */}
                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    {isPending && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleOrderStatus(ord.id, 'accepted')}
                          data-testid={`accept-order-${ord.orderCode}`}
                          className="px-5 py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#04111f] text-sm font-extrabold cursor-pointer disabled:opacity-50"
                        >
                          Accept Order
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleOrderStatus(ord.id, 'rejected')}
                          data-testid={`reject-order-${ord.orderCode}`}
                          className="px-5 py-2.5 rounded-xl border border-rose-400/35 text-rose-300 hover:bg-rose-500/15 text-sm font-bold cursor-pointer disabled:opacity-50"
                        >
                          Reject Order
                        </button>
                      </>
                    )}

                    {ord.orderStatus === 'accepted' && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleOrderStatus(ord.id, 'preparing')}
                          data-testid={`prepare-order-${ord.orderCode}`}
                          className="px-5 py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#04111f] text-sm font-extrabold cursor-pointer disabled:opacity-50"
                        >
                          Start Preparing
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleOrderStatus(ord.id, 'rejected')}
                          data-testid={`reject-order-${ord.orderCode}`}
                          className="px-4 py-2.5 rounded-xl border border-rose-400/35 text-rose-300 hover:bg-rose-500/15 text-xs font-bold cursor-pointer disabled:opacity-50"
                        >
                          Reject Order
                        </button>
                      </>
                    )}

                    {(ord.orderStatus === 'preparing' || ord.orderStatus === 'weighed') && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleOrderStatus(ord.id, 'packed')}
                        data-testid={`pack-order-${ord.orderCode}`}
                        className="px-5 py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#04111f] text-sm font-extrabold cursor-pointer disabled:opacity-50"
                      >
                        Mark as Packed
                      </button>
                    )}

                    {['accepted', 'preparing', 'weighed', 'packed', 'ready_for_pickup'].includes(
                      ord.orderStatus,
                    ) &&
                      !ord.packingProof && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setPackingOrder(ord);
                            setActualGrams(ord.estimatedTotalGrams);
                            setMarkReadyWithProof(ord.orderStatus === 'packed' || ord.orderStatus === 'ready_for_pickup');
                          }}
                          data-testid={`upload-proof-${ord.orderCode}`}
                          className="px-4 py-2.5 rounded-xl bg-white/12 hover:bg-white/20 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                        >
                          <Scale className="w-4 h-4 text-teal-300" /> Upload Packing Proof
                        </button>
                      )}

                    {ord.orderStatus === 'packed' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleOrderStatus(ord.id, 'ready_for_pickup')}
                        data-testid={`ready-order-${ord.orderCode}`}
                        className="px-5 py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#04111f] text-sm font-extrabold cursor-pointer disabled:opacity-50"
                      >
                        Ready for Pickup
                      </button>
                    )}

                    {ord.packingProof && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300 px-3 py-2 bg-emerald-500/15 rounded-xl border border-emerald-400/30">
                        <CheckCircle2 className="w-4 h-4" /> Packing Proof Uploaded (
                        {formatWeight(ord.packingProof.actualWeightGrams)})
                      </span>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      ) : tab === 'create' ? (
        <form onSubmit={handlePublishListing} className="space-y-6">
          <div className="rounded-2xl glass-panel p-5 sm:p-6 space-y-5">
            <h2 className="font-display text-xl font-extrabold text-white">
              Step 1: Catch Specifications, 3D Model & Fair Pricing
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Fish Species</label>
                <select
                  value={species}
                  onChange={(e) => {
                    const sp = e.target.value as SpeciesTemplate;
                    setSpecies(sp);
                    if (sp === 'kingfish') { setFishName('Kingfish (Surmai)'); setLocalName('Anjal'); setSizeType('big'); }
                    else if (sp === 'seer') { setFishName('Seer Fish (Vanjaram)'); setLocalName('Neymeen'); setSizeType('big'); }
                    else if (sp === 'tuna') { setFishName('Yellowfin Tuna'); setLocalName('Kera'); setSizeType('big'); }
                    else if (sp === 'rohu') { setFishName('Coastal Rohu'); setLocalName('Rohu'); setSizeType('big'); }
                    else if (sp === 'pomfret') { setFishName('Silver Pomfret'); setLocalName('Manji'); setSizeType('medium'); }
                    else if (sp === 'mackerel') { setFishName('Indian Mackerel'); setLocalName('Bangude'); setSizeType('medium'); }
                    else if (sp === 'lady_fish') { setFishName('Coastal Lady Fish'); setLocalName('Kane'); setSizeType('medium'); }
                    else if (sp === 'prawns') { setFishName('Wild Tiger Prawns'); setLocalName('Yetti'); setSizeType('medium'); }
                    else { setFishName('Oil Sardine'); setLocalName('Bhootai'); setSizeType('small'); }
                  }}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
                >
                  <option value="kingfish" className="bg-[#061A2E]">Kingfish / Surmai (3D Steaks)</option>
                  <option value="seer" className="bg-[#061A2E]">Seer Fish / Vanjaram (3D Steaks)</option>
                  <option value="tuna" className="bg-[#061A2E]">Yellowfin Tuna (3D Steaks)</option>
                  <option value="rohu" className="bg-[#061A2E]">Coastal Rohu (3D Steaks)</option>
                  <option value="pomfret" className="bg-[#061A2E]">Silver Pomfret (3D Steaks)</option>
                  <option value="mackerel" className="bg-[#061A2E]">Indian Mackerel (3D Steaks)</option>
                  <option value="lady_fish" className="bg-[#061A2E]">Lady Fish / Kane (3D Steaks)</option>
                  <option value="sardine" className="bg-[#061A2E]">Oil Sardine / Bhootai (3D Steaks)</option>
                  <option value="prawns" className="bg-[#061A2E]">Wild Tiger Prawns (3D Portions)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Display Name</label>
                <input
                  type="text"
                  required
                  value={fishName}
                  onChange={(e) => setFishName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Size Category</label>
                <select
                  value={sizeType}
                  onChange={(e) => setSizeType(e.target.value as FishSizeType)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
                >
                  <option value="big" className="bg-[#061A2E]">Big Fish (Interactive 3D Steak Picker)</option>
                  <option value="medium" className="bg-[#061A2E]">Medium Fish (Sold by Weight)</option>
                  <option value="small" className="bg-[#061A2E]">Small Fish (Sold by Weight)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Scale Weight (kg)</label>
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  required
                  value={totalWeightKg}
                  onChange={(e) => setTotalWeightKg(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Length (cm)</label>
                <input
                  type="number"
                  value={lengthCm}
                  onChange={(e) => setLengthCm(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Girth (cm)</label>
                <input
                  type="number"
                  value={girthCm}
                  onChange={(e) => setGirthCm(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Price / kg (₹)</label>
                <input
                  type="number"
                  min="100"
                  required
                  value={pricePerKg}
                  onChange={(e) => setPricePerKg(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Floor Price / kg (₹)</label>
                <input
                  type="number"
                  min="80"
                  required
                  value={minimumPricePerKg}
                  onChange={(e) => setMinimumPricePerKg(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm font-mono-tabular"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Catch Location</label>
                <input
                  type="text"
                  value={catchLocation}
                  onChange={(e) => setCatchLocation(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Freshness Window (Hours)</label>
                <select
                  value={freshnessWindowHours}
                  onChange={(e) => setFreshnessWindowHours(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
                >
                  <option value={4} className="bg-[#061A2E]">4 Hours (Peak Morning)</option>
                  <option value={6} className="bg-[#061A2E]">6 Hours (Standard Fresh)</option>
                  <option value={8} className="bg-[#061A2E]">8 Hours (Chilled Ice Box)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Default Cut Mode</label>
                <select
                  value={defaultCutMode}
                  onChange={(e) => setDefaultCutMode(e.target.value as CutMode)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
                >
                  <option value="curry_cut" className="bg-[#061A2E]">Curry Cut (10 Thick Steaks)</option>
                  <option value="fry_cut" className="bg-[#061A2E]">Fry Cut (14 Thin Slices)</option>
                </select>
              </div>
            </div>

            {sizeType === 'big' && (
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1 flex items-center gap-1.5">
                  <Box className="w-3.5 h-3.5 text-teal-300" /> Optional Custom 3D GLB/GLTF Model URL
                </label>
                <input
                  type="url"
                  value={modelUrl}
                  onChange={(e) => setModelUrl(e.target.value)}
                  placeholder="Leave blank to use FISHPICK's true 10-steak anatomical 3D mesh, or paste https://.../fish.glb"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm placeholder:text-slate-500"
                />
              </div>
            )}

            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe boat landing time, flesh firmness, and cutting quality..."
              className="w-full px-3 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
            />
          </div>

          {/* Step 2: Live Camera Capture */}
          <LiveCameraCapture
            items={evidenceItems}
            onChange={setEvidenceItems}
            fishName={fishName}
            fallbackArea={catchLocation || seller?.area || 'Mangalore Coast'}
          />

          {/* Step 3: Evaluate Freshness & Publish */}
          <div className="rounded-2xl glass-panel p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              {assessment ? (
                <div className="space-y-1">
                  <div className="font-display font-extrabold text-lg text-teal-300">
                    Freshness Grade {assessment.grade} ({Math.round(assessment.confidenceScore * 100)}% confidence)
                  </div>
                  <p className="text-xs text-slate-300 max-w-xl">{assessment.explanation}</p>
                </div>
              ) : (
                <div className="text-sm text-slate-300">
                  Run automated freshness evaluation on your live captures before publishing to buyers.
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                type="button"
                disabled={evaluating}
                onClick={handleEvaluateFreshness}
                className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-bold cursor-pointer"
              >
                {evaluating ? 'Evaluating...' : 'Evaluate Freshness Grade'}
              </button>
              <button
                type="submit"
                disabled={publishing}
                data-testid="publish-listing-btn"
                className="px-6 py-3 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#04111f] text-sm font-extrabold cursor-pointer"
              >
                {publishing ? 'Publishing...' : 'Publish Live Catch'}
              </button>
            </div>
          </div>
        </form>
      ) : tab === 'listings' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {data?.listings.map((l) => {
            const availPieces = l.pieces.filter((p) => p.availabilityStatus === 'available');
            const reservedPieces = l.pieces.filter((p) => p.availabilityStatus === 'reserved');
            const soldPieces = l.pieces.filter((p) => p.availabilityStatus === 'sold');

            return (
              <div key={l.id} className="rounded-2xl glass-panel p-5 space-y-4">
                <div className="flex gap-4 justify-between">
                  <div className="flex gap-3.5">
                    <img
                      src={l.imageUrl}
                      alt={l.fishName}
                      referrerPolicy="no-referrer"
                      className="w-24 h-20 rounded-xl object-cover bg-[#04111f] border border-sky-200/15 shrink-0"
                    />
                    <div className="space-y-1">
                      <Link
                        to={`/fish/${l.id}`}
                        className="font-display font-bold text-base text-white hover:text-teal-300"
                      >
                        {l.fishName}
                      </Link>
                      <div className="text-xs text-slate-400">
                        Grade {l.freshnessGrade} · {l.availableWeightKg.toFixed(2)} / {l.totalWeightKg} kg left
                      </div>
                      <div className="font-mono-tabular text-sm font-bold text-teal-300">
                        {formatInr(l.currentPricePerKg)}/kg (Floor {formatInr(l.minimumPricePerKg)})
                      </div>
                    </div>
                  </div>
                  <div className="text-right text-[11px] font-bold uppercase text-teal-200">
                    {l.listingStatus}
                  </div>
                </div>

                {/* Explicit Available vs Sold Pieces Breakdown for Big Fish */}
                {l.sizeType === 'big' && l.pieces.length > 0 && (
                  <div className="rounded-xl bg-[#04111f]/75 border border-sky-200/12 p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-300">3D Steak Pieces Inventory</span>
                      <div className="flex items-center gap-3 font-mono-tabular text-[11px]">
                        <span className="text-emerald-300 font-bold">
                          Available: {availPieces.length}
                        </span>
                        <span className="text-amber-300 font-bold">
                          Reserved: {reservedPieces.length}
                        </span>
                        <span className="text-rose-300 font-bold">
                          Sold: {soldPieces.length}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                      {l.pieces.map((p) => {
                        const statusCls =
                          p.availabilityStatus === 'sold'
                            ? 'bg-rose-500/20 border-rose-400/40 text-rose-200'
                            : p.availabilityStatus === 'reserved'
                              ? 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                              : 'bg-teal-400/15 border-teal-400/35 text-teal-200';
                        return (
                          <div
                            key={p.id}
                            title={`#${p.pieceNumber} ${p.zoneName} · ${p.availabilityStatus}`}
                            className={`rounded-md border px-1 py-1.5 text-center font-mono-tabular text-[11px] font-bold ${statusCls}`}
                          >
                            #{p.pieceNumber}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <form onSubmit={handleVerificationSubmit} className="rounded-2xl glass-panel p-6 max-w-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-extrabold text-white">Fisherman Verification Profile</h2>
            <span className="text-xs font-bold uppercase px-2.5 py-1 rounded-md bg-teal-400/15 text-teal-300 border border-teal-400/30">
              {data?.seller?.verificationStatus ?? 'pending'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={vBusiness}
              onChange={(e) => setVBusiness(e.target.value)}
              placeholder="Business / Boat Name"
              className="px-3 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
            />
            <input
              type="tel"
              required
              value={vPhone}
              onChange={(e) => setVPhone(e.target.value)}
              placeholder="Phone Number"
              className="px-3 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={vArea}
              onChange={(e) => setVArea(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
            >
              {MANGALORE_AREAS.map((a) => (
                <option key={a.name} value={a.name} className="bg-[#061A2E]">
                  {a.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={vAddress}
              onChange={(e) => setVAddress(e.target.value)}
              placeholder="Landing Jetty / Stall Address"
              className="px-3 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
            />
          </div>
          <textarea
            rows={2}
            value={vDetails}
            onChange={(e) => setVDetails(e.target.value)}
            placeholder="Fishing boat registration, years at Mangalore harbour..."
            className="w-full px-3 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
          />
          <input
            type="text"
            value={vDoc}
            onChange={(e) => setVDoc(e.target.value)}
            placeholder="Verification Document Reference (Demo ID / Boat Reg)"
            className="w-full px-3 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
          />
          <button
            type="submit"
            className="px-6 py-3 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#04111f] text-sm font-extrabold cursor-pointer"
          >
            Submit Verification Details
          </button>
        </form>
      )}

      {/* Packing Proof Upload Modal */}
      {packingOrder && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handlePackingProofSubmit}
            className="glass-panel rounded-2xl max-w-xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-extrabold text-white">
                Live Fish Slice Packing Proof · {packingOrder.orderCode}
              </h3>
              <IndianRupee className="w-4 h-4 text-teal-300" />
            </div>
            <p className="text-xs text-slate-300">
              Use the live camera to capture timestamped &amp; GPS-stamped photos of the cut fish slices and digital scale for order{' '}
              <strong className="text-white">{packingOrder.orderCode}</strong>. Only AI-verified fish slice photos are allowed.
            </p>

            <InlineLiveSliceCamera
              orderCode={packingOrder.orderCode}
              targetSlot={packingCameraSlot}
              onSelectSlot={setPackingCameraSlot}
              scalePhotoUrl={scalePhotoUrl}
              piecesPhotoUrl={piecesPhotoUrl}
              fallbackArea={data?.seller?.area || seller?.area || 'Mangalore Coast'}
              onCaptured={(slot, dataUrl, verification) => {
                if (slot === 'scale') setScalePhotoUrl(dataUrl);
                else setPiecesPhotoUrl(dataUrl);
                notify(`Verified live fish slice photo (${verification.detectedSubject}).`, 'success');
              }}
            />

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-300 mb-1">1. Scale + Slices Proof</label>
                {scalePhotoUrl ? (
                  <img
                    src={scalePhotoUrl}
                    alt="Scale proof"
                    className="w-full h-24 object-cover rounded-lg border border-emerald-400/40"
                  />
                ) : (
                  <div className="w-full h-24 rounded-lg border border-dashed border-sky-200/20 bg-[#04111f]/60 flex items-center justify-center text-[11px] text-slate-400 text-center px-2">
                    Pending live camera capture
                  </div>
                )}
              </div>
              <div>
                <label className="block font-bold text-slate-300 mb-1">2. Cut Fish Slices Proof</label>
                {piecesPhotoUrl ? (
                  <img
                    src={piecesPhotoUrl}
                    alt="Packed pieces"
                    className="w-full h-24 object-cover rounded-lg border border-emerald-400/40"
                  />
                ) : (
                  <div className="w-full h-24 rounded-lg border border-dashed border-sky-200/20 bg-[#04111f]/60 flex items-center justify-center text-[11px] text-slate-400 text-center px-2">
                    Pending live camera capture
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Actual Scale Weight (grams)
                </label>
                <input
                  type="number"
                  required
                  min={100}
                  value={actualGrams}
                  onChange={(e) => setActualGrams(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm font-mono-tabular"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={orderCodeVisible}
                    onChange={(e) => setOrderCodeVisible(e.target.checked)}
                    className="accent-teal-400 w-4 h-4"
                  />
                  Order slip visible in photo
                </label>
              </div>
            </div>
            <input
              type="text"
              value={packingNotes}
              onChange={(e) => setPackingNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
            />
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={markReadyWithProof}
                onChange={(e) => setMarkReadyWithProof(e.target.checked)}
                className="accent-teal-400 w-4 h-4"
              />
              Also advance order to Ready for Pickup &amp; assign rider immediately
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setPackingOrder(null);
                  setScalePhotoUrl(null);
                  setPiecesPhotoUrl(null);
                }}
                className="px-4 py-2.5 rounded-xl border border-sky-200/15 text-slate-200 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                data-testid="submit-packing-proof-btn"
                className="px-5 py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#04111f] text-xs font-extrabold cursor-pointer"
              >
                {markReadyWithProof ? 'Submit Proof & Mark Ready for Pickup' : 'Upload Proof & Mark as Packed'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
