import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  MapPin,
  Package,
  Scale,
  ShieldCheck,
  Star,
  Truck,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import { subscribeSupabaseBuyerOrders } from '../lib/supabaseClient';
import {
  BUYER_TRACKING_STEPS,
  getBuyerTrackingStepIndex,
  getOrderStatusLabel,
} from '../shared/orderStatus';
import { formatInr, formatWeight, isWithinComplaintWindow } from '../shared/pricing';
import { MANGALORE_AREAS } from '../shared/geo';
import type {
  ComplaintReason,
  OrderStatus,
  OrderWithDetails,
  PaymentRecord,
  Seller,
} from '../shared/types';

const HISTORY_STATUSES = new Set<OrderStatus>(['completed', 'cancelled', 'rejected', 'refunded']);

export function OrdersDashboardPage() {
  const { profile, realtimeTick, subscribeRealtimeListener, notify, refreshProfile } = useApp();
  const [tab, setTab] = useState<'orders' | 'addresses' | 'sellers' | 'payments' | 'profile'>('orders');
  const [orders, setOrders] = useState<OrderWithDetails[]>([]);
  const [savedSellers, setSavedSellers] = useState<Seller[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Profile management state
  const [editName, setEditName] = useState(profile?.fullName ?? '');
  const [editPhone, setEditPhone] = useState(profile?.phone ?? '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Rating modal state
  const [ratingOrderId, setRatingOrderId] = useState<string | null>(null);
  const [rFresh, setRFresh] = useState(5);
  const [rWeight, setRWeight] = useState(5);
  const [rPack, setRPack] = useState(5);
  const [rSeller, setRSeller] = useState(5);
  const [rComment, setRComment] = useState('');

  // Complaint modal state
  const [complaintOrderId, setComplaintOrderId] = useState<string | null>(null);
  const [cReason, setCReason] = useState<ComplaintReason>('poor_freshness');
  const [cAction, setCAction] = useState<'refund' | 'replacement'>('refund');
  const [cDesc, setCDesc] = useState('');

  // Saved address form
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrArea, setAddrArea] = useState('Kadri');
  const [addrText, setAddrText] = useState('');
  const [addrLandmark, setAddrLandmark] = useState('');

  useEffect(() => {
    if (profile) {
      setEditName(profile.fullName);
      setEditPhone(profile.phone);
    }
  }, [profile]);

  const loadDashboard = useCallback(async () => {
    if (!profile) {
      setLoading(false);
      return;
    }
    try {
      const data = await apiFetch<{
        orders: OrderWithDetails[];
        savedSellers: Seller[];
        payments: PaymentRecord[];
      }>('/api/buyer/dashboard');
      setOrders(data.orders);
      setSavedSellers(data.savedSellers);
      setPayments(data.payments);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard, realtimeTick]);

  // Buyer-scoped live order status subscription (both Supabase Realtime & authenticated SSE)
  useEffect(() => {
    if (!profile) return;

    const unsubSse = subscribeRealtimeListener((msg) => {
      if (msg.type !== 'order_updated' && msg.type !== 'order_created') return;
      const updated = msg.payload?.order as OrderWithDetails | undefined;
      if (updated && updated.buyerId === profile.id) {
        setOrders((prev) => {
          const exists = prev.some((o) => o.id === updated.id);
          const next = exists
            ? prev.map((o) => (o.id === updated.id ? updated : o))
            : [updated, ...prev];
          return next;
        });
        if (msg.type === 'order_updated') {
          notify(
            `Live update · ${updated.orderCode}: ${getOrderStatusLabel(updated.orderStatus, Boolean(updated.riderAssignment))}`,
            'info',
          );
        }
      } else if (msg.payload?.buyerId === profile.id) {
        void loadDashboard();
      }
    });

    const unsubSupabase = subscribeSupabaseBuyerOrders({
      buyerId: profile.id,
      onChange: () => {
        void loadDashboard();
      },
    });

    return () => {
      unsubSse();
      unsubSupabase();
    };
  }, [loadDashboard, notify, profile, subscribeRealtimeListener]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await apiFetch('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({ fullName: editName, phone: editPhone }),
      });
      await refreshProfile();
      notify('Customer profile updated.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Profile update failed.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleConfirmDelivery = async (orderId: string) => {
    try {
      await apiFetch(`/api/orders/${orderId}/confirm-delivery`, { method: 'POST' });
      notify('Delivery confirmed! Payment released to the fisherman.', 'success');
      await loadDashboard();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Confirmation failed.', 'error');
    }
  };

  const handleSubmitRating = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ratingOrderId) return;
    try {
      await apiFetch(`/api/orders/${ratingOrderId}/rating`, {
        method: 'POST',
        body: JSON.stringify({
          freshnessScore: rFresh,
          weightAccuracyScore: rWeight,
          packagingScore: rPack,
          sellerExperienceScore: rSeller,
          comment: rComment,
        }),
      });
      notify('Thank you for rating your fisherman!', 'success');
      setRatingOrderId(null);
      setRComment('');
      await loadDashboard();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not save rating.', 'error');
    }
  };

  const handleSubmitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaintOrderId) return;
    try {
      await apiFetch(`/api/orders/${complaintOrderId}/complaint`, {
        method: 'POST',
        body: JSON.stringify({
          reason: cReason,
          description: cDesc,
          requestedAction: cAction,
        }),
      });
      notify('Quality complaint logged for admin review within the 30-min window.', 'success');
      setComplaintOrderId(null);
      setCDesc('');
      await loadDashboard();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not submit complaint.', 'error');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const areaObj = MANGALORE_AREAS.find((a) => a.name === addrArea) ?? MANGALORE_AREAS[1];
    try {
      await apiFetch('/api/buyer/addresses', {
        method: 'POST',
        body: JSON.stringify({
          label: addrLabel,
          area: addrArea,
          address: addrText,
          landmark: addrLandmark,
          lat: areaObj.lat,
          lng: areaObj.lng,
        }),
      });
      await refreshProfile();
      setAddrText('');
      setAddrLandmark('');
      notify('Saved new Mangalore delivery address.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save address.', 'error');
    }
  };

  if (!profile) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="rounded-2xl glass-panel p-10 space-y-4">
          <Package className="w-12 h-12 text-teal-300/70 mx-auto" />
          <h1 className="font-display text-2xl font-extrabold text-white">
            Sign In to Your Customer Dashboard
          </h1>
          <p className="text-sm text-slate-300">
            Track live cutting & weighing proof, selected 3D steak pieces, payment status, and Mangalore delivery addresses.
          </p>
          <Link
            to="/auth"
            className="inline-block px-6 py-3 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#04111f] font-bold text-sm"
          >
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  const activeOrders = orders.filter((o) => !HISTORY_STATUSES.has(o.orderStatus));
  const pastOrders = orders.filter((o) => HISTORY_STATUSES.has(o.orderStatus));

  const renderOrderCard = (order: OrderWithDetails) => {
    const hasRider = Boolean(order.riderAssignment);
    const stepIdx = getBuyerTrackingStepIndex(order.orderStatus, hasRider);
    const statusLabel = getOrderStatusLabel(order.orderStatus, hasRider);
    const canConfirm = order.orderStatus === 'delivered';
    const canRate =
      (order.orderStatus === 'confirmed' || order.orderStatus === 'completed') && !order.rating;
    const canComplain =
      !order.complaint &&
      (order.orderStatus === 'delivered' || order.orderStatus === 'confirmed') &&
      isWithinComplaintWindow(order.deliveredAt ?? order.deliveryConfirmedAt);

    return (
      <article
        key={order.id}
        data-testid={`order-card-${order.orderCode}`}
        className="rounded-2xl glass-panel p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-sky-200/12">
          <div className="flex items-start gap-3.5">
            <img
              src={
                order.fishImageUrl ||
                order.items[0]?.fishImageUrl ||
                '/src/assets/images/fish_kingfish_surmai_1797225829608.jpg'
              }
              alt={order.fishName || 'Fresh fish order'}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-xl object-cover bg-[#04111f] border border-sky-200/15 shrink-0"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono-tabular font-extrabold text-lg text-white">
                  {order.orderCode}
                </span>
                <span
                  data-testid={`buyer-order-status-${order.orderCode}`}
                  className={`text-xs font-bold uppercase px-2.5 py-0.5 rounded-md border ${
                    order.orderStatus === 'rejected'
                      ? 'bg-rose-500/15 text-rose-300 border-rose-400/35'
                      : 'bg-teal-400/15 text-teal-300 border-teal-400/30'
                  }`}
                >
                  {statusLabel}
                </span>
                <span className="text-xs font-semibold text-slate-400">
                  Payment: <strong className="uppercase text-teal-200">{order.paymentStatus}</strong>
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Fisherman: <strong className="text-slate-200">{order.sellerName}</strong> ·{' '}
                {new Date(order.createdAt).toLocaleString('en-IN')} · {order.deliveryArea}
              </p>
            </div>
          </div>

          <div className="text-right">
            <div className="font-mono-tabular text-xl font-extrabold text-white">
              {formatInr(order.totalAmountInr)}
            </div>
            <div className="text-xs text-slate-400">
              Est. {formatWeight(order.estimatedTotalGrams)}
              {order.actualTotalGrams !== null && (
                <>
                  {' '}
                  · Actual <strong className="text-teal-300">{formatWeight(order.actualTotalGrams)}</strong>
                </>
              )}
            </div>
          </div>
        </div>

        {/* 9-Step Live Buyer Order Tracker */}
        {stepIdx >= 0 ? (
          <div className="overflow-x-auto pb-2">
            <div className="min-w-[660px] flex items-center justify-between gap-1">
              {BUYER_TRACKING_STEPS.map((step, i) => {
                const completed = stepIdx >= i;
                const current = stepIdx === i;
                return (
                  <div key={step.key} className="flex-1 flex flex-col items-center text-center">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-colors ${
                        completed
                          ? 'bg-teal-400 text-[#04111f]'
                          : 'bg-white/6 text-slate-500 border border-sky-200/15'
                      } ${current ? 'ring-2 ring-teal-300/60' : ''}`}
                    >
                      {i + 1}
                    </div>
                    <span
                      className={`text-[10px] mt-1 font-medium ${
                        completed ? 'text-teal-200 font-bold' : 'text-slate-500'
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="rounded-xl bg-rose-500/10 border border-rose-400/30 px-4 py-3 text-xs text-rose-200 font-semibold">
            Current Status: {statusLabel}. Any held test-mode payment has been refunded and fish stock released.
          </div>
        )}

        {/* Ordered Items & Packing Proof */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl bg-[#04111f]/75 border border-sky-200/12 p-4 space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Selected Fish Pieces & Cuts
            </div>
            {order.items.map((it) => (
              <div
                key={it.id}
                className="flex items-center justify-between text-xs py-1.5 border-b border-sky-200/10 last:border-0"
              >
                <div>
                  <div className="font-bold text-white">
                    {it.fishName} {it.pieceLabel ? `· ${it.pieceLabel}` : ''}
                  </div>
                  <div className="text-slate-400">
                    {formatWeight(it.quantityGrams)} · {it.cleaningOption.replace(/_/g, ' ')}
                  </div>
                </div>
                <span className="font-mono-tabular font-bold text-teal-300">
                  {formatInr(it.priceInr)}
                </span>
              </div>
            ))}

            {order.riderAssignment && (
              <div className="pt-2 border-t border-sky-200/12 text-xs text-slate-300 flex items-center gap-2">
                <Truck className="w-4 h-4 text-teal-300 shrink-0" />
                <span>
                  Rider: <strong className="text-white">{order.riderAssignment.riderName}</strong> ({order.riderAssignment.riderPhone}) ·{' '}
                  <strong className="uppercase text-teal-300">
                    {order.riderAssignment.status.replace(/_/g, ' ')}
                  </strong>
                </span>
              </div>
            )}
          </div>

          <div className="rounded-xl bg-[#04111f]/75 border border-sky-200/12 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 inline-flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5 text-teal-300" /> Weighing & Packing Proof
              </span>
              {order.packingProof?.orderCodeVisible && (
                <span className="text-[11px] font-bold text-emerald-300 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Order Slip Verified
                </span>
              )}
            </div>

            {order.packingProof ? (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <img
                    src={order.packingProof.scalePhotoUrl}
                    alt="Digital scale weighing proof"
                    referrerPolicy="no-referrer"
                    className="w-full h-24 rounded-lg object-cover border border-sky-200/15"
                  />
                  <img
                    src={order.packingProof.piecesPhotoUrl}
                    alt="Packed fish pieces proof"
                    referrerPolicy="no-referrer"
                    className="w-full h-24 rounded-lg object-cover border border-sky-200/15"
                  />
                </div>
                <div className="text-xs text-slate-300">
                  Actual Scale Weight:{' '}
                  <strong className="font-mono-tabular text-teal-300">
                    {formatWeight(order.packingProof.actualWeightGrams)}
                  </strong>{' '}
                  (Est. {formatWeight(order.packingProof.estimatedWeightGrams)})
                </div>
                {order.packingProof.notes && (
                  <p className="text-[11px] text-slate-400">{order.packingProof.notes}</p>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-400 py-4">
                Fisherman will upload scale weight & cut pieces proof once preparation begins.
              </p>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2.5">
            {canConfirm && (
              <button
                type="button"
                onClick={() => handleConfirmDelivery(order.id)}
                data-testid={`confirm-delivery-${order.orderCode}`}
                className="px-4 py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#04111f] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" /> Confirm Delivery & Release Payment
              </button>
            )}
            {canRate && (
              <button
                type="button"
                onClick={() => setRatingOrderId(order.id)}
                className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Star className="w-4 h-4 text-amber-300" /> Rate Fisherman
              </button>
            )}
            {canComplain && (
              <button
                type="button"
                onClick={() => setComplaintOrderId(order.id)}
                className="px-4 py-2.5 rounded-xl border border-rose-400/35 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <AlertTriangle className="w-4 h-4" /> Report Quality Issue (30-Min Window)
              </button>
            )}
          </div>

          {order.rating && (
            <span className="text-xs font-semibold text-amber-300 inline-flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
              Rated {order.rating.overallScore.toFixed(1)}/5
            </span>
          )}
          {order.complaint && (
            <span className="text-xs font-semibold text-rose-300">
              Complaint: {order.complaint.status} ({order.complaint.resolution.replace(/_/g, ' ')})
            </span>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-teal-300">
            Customer Dashboard · {profile.fullName}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-1">
            Orders, Selected Pieces & Profile
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'orders', label: `Orders (${orders.length})` },
              { id: 'addresses', label: 'Saved Addresses' },
              { id: 'sellers', label: `Saved Fishermen (${savedSellers.length})` },
              { id: 'payments', label: `Payments (${payments.length})` },
              { id: 'profile', label: 'Profile Settings' },
            ] as const
          ).map((tItem) => (
            <button
              key={tItem.id}
              type="button"
              onClick={() => setTab(tItem.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                tab === tItem.id
                  ? 'bg-teal-400 text-[#04111f]'
                  : 'glass-panel-subtle text-slate-200 hover:border-teal-400/50'
              }`}
            >
              {tItem.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="h-64 rounded-2xl glass-panel animate-pulse" />
      ) : tab === 'orders' ? (
        orders.length === 0 ? (
          <div className="rounded-2xl glass-panel p-10 text-center space-y-3">
            <p className="font-display font-bold text-lg text-white">No orders yet</p>
            <p className="text-sm text-slate-400">
              Explore today's Mangalore catches and pick exact horizontal steaks in our 3D cutting viewer.
            </p>
            <Link
              to="/marketplace"
              className="inline-block px-5 py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#04111f] text-sm font-bold"
            >
              Explore Fresh Catch
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            {activeOrders.length > 0 && (
              <section className="space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-widest text-teal-300">
                  Current Live Orders ({activeOrders.length})
                </h2>
                <div className="space-y-5">{activeOrders.map(renderOrderCard)}</div>
              </section>
            )}
            {pastOrders.length > 0 && (
              <section className="space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-widest text-slate-400">
                  Order History ({pastOrders.length})
                </h2>
                <div className="space-y-5">{pastOrders.map(renderOrderCard)}</div>
              </section>
            )}
          </div>
        )
      ) : tab === 'addresses' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl glass-panel p-5 space-y-3">
            <h2 className="font-display font-bold text-base text-white">Saved Mangalore Addresses</h2>
            {profile.savedAddresses.length === 0 ? (
              <p className="text-sm text-slate-400">No saved addresses yet.</p>
            ) : (
              profile.savedAddresses.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl bg-[#04111f]/75 border border-sky-200/12 p-3.5 text-sm"
                >
                  <div className="font-bold text-white flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-teal-300" /> {a.label} · {a.area}
                  </div>
                  <p className="text-xs text-slate-300 mt-1">{a.address}</p>
                  {a.landmark && <p className="text-xs text-slate-400">Landmark: {a.landmark}</p>}
                </div>
              ))
            )}
          </div>
          <form onSubmit={handleAddAddress} className="rounded-2xl glass-panel p-5 space-y-3">
            <h2 className="font-display font-bold text-base text-white">Add New Address</h2>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={addrLabel}
                onChange={(e) => setAddrLabel(e.target.value)}
                placeholder="Label (Home / Office)"
                className="px-3 py-2 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
              />
              <select
                value={addrArea}
                onChange={(e) => setAddrArea(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
              >
                {MANGALORE_AREAS.map((a) => (
                  <option key={a.name} value={a.name} className="bg-[#061A2E] text-white">
                    {a.name}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              required
              value={addrText}
              onChange={(e) => setAddrText(e.target.value)}
              placeholder="House / Flat / Road"
              className="w-full px-3 py-2 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
            />
            <input
              type="text"
              value={addrLandmark}
              onChange={(e) => setAddrLandmark(e.target.value)}
              placeholder="Nearby Landmark"
              className="w-full px-3 py-2 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#04111f] text-xs font-extrabold cursor-pointer"
            >
              Save Address
            </button>
          </form>
        </div>
      ) : tab === 'sellers' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {savedSellers.length === 0 ? (
            <div className="col-span-full rounded-2xl glass-panel p-8 text-center text-sm text-slate-400">
              No saved fishermen yet. Tap the heart icon on any fish listing to bookmark your preferred Mangalore boat.
            </div>
          ) : (
            savedSellers.map((s) => (
              <div key={s.id} className="rounded-2xl glass-panel p-5 space-y-2">
                <div className="font-display font-bold text-base text-white flex items-center gap-1.5">
                  {s.verified && <BadgeCheck className="w-4 h-4 text-teal-300" />} {s.businessName}
                </div>
                <p className="text-xs text-slate-300">{s.fishermanDetails}</p>
                <div className="text-xs text-slate-400">
                  {s.area} · ★ {s.rating.toFixed(1)}
                </div>
              </div>
            ))
          )}
        </div>
      ) : tab === 'payments' ? (
        <div className="rounded-2xl glass-panel overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#04111f]/70 border-b border-sky-200/12 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-4 py-3">Transaction Ref</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Webhook</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-200/10 text-xs">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-mono-tabular font-semibold text-white">
                    {p.transactionRef}
                  </td>
                  <td className="px-4 py-3 font-mono-tabular font-bold text-teal-300">
                    {formatInr(p.amountInr)}
                  </td>
                  <td className="px-4 py-3 uppercase font-bold text-white">{p.status}</td>
                  <td className="px-4 py-3 text-emerald-300">
                    {p.webhookVerified ? (
                      <span className="inline-flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" /> HMAC Verified
                      </span>
                    ) : (
                      'Pending'
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-400">
                    {new Date(p.createdAt).toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <form onSubmit={handleSaveProfile} className="rounded-2xl glass-panel p-6 max-w-xl space-y-4">
          <div className="flex items-center gap-2 text-white font-display font-bold text-lg">
            <User className="w-5 h-5 text-teal-300" /> Profile Management
          </div>
          <p className="text-xs text-slate-400">
            Keep your name and Mangalore contact phone up to date for riders and fishermen.
          </p>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                data-testid="profile-name-input"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Email (Account ID)</label>
              <input
                type="email"
                disabled
                value={profile.email}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-sky-200/10 text-slate-400 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Phone Number</label>
              <input
                type="tel"
                required
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                data-testid="profile-phone-input"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            data-testid="save-profile-btn"
            className="px-5 py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#04111f] text-xs font-extrabold cursor-pointer disabled:opacity-60"
          >
            {savingProfile ? 'Saving...' : 'Save Profile Changes'}
          </button>
        </form>
      )}

      {/* Rating Modal */}
      {ratingOrderId && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form onSubmit={handleSubmitRating} className="glass-panel rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-display text-lg font-extrabold text-white">Rate Your Fisherman</h3>
            <div className="grid grid-cols-2 gap-3 text-xs">
              {[
                { label: 'Freshness', val: rFresh, set: setRFresh },
                { label: 'Weight Accuracy', val: rWeight, set: setRWeight },
                { label: 'Packaging Quality', val: rPack, set: setRPack },
                { label: 'Seller Experience', val: rSeller, set: setRSeller },
              ].map((m) => (
                <label key={m.label} className="space-y-1 font-semibold text-slate-200">
                  <span>
                    {m.label}: {m.val}/5
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={m.val}
                    onChange={(e) => m.set(Number(e.target.value))}
                    className="w-full accent-teal-400"
                  />
                </label>
              ))}
            </div>
            <textarea
              rows={3}
              required
              value={rComment}
              onChange={(e) => setRComment(e.target.value)}
              placeholder="Share how fresh the steaks were..."
              className="w-full px-3 py-2 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRatingOrderId(null)}
                className="px-4 py-2 rounded-xl border border-sky-200/15 text-slate-200 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-teal-400 text-[#04111f] text-xs font-extrabold cursor-pointer"
              >
                Submit Rating
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Complaint Modal */}
      {complaintOrderId && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form onSubmit={handleSubmitComplaint} className="glass-panel rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-display text-lg font-extrabold text-white">
              Report Quality Issue (30-Minute Window)
            </h3>
            <select
              value={cReason}
              onChange={(e) => setCReason(e.target.value as ComplaintReason)}
              className="w-full px-3 py-2.5 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
            >
              <option value="poor_freshness" className="bg-[#061A2E]">Poor freshness</option>
              <option value="incorrect_weight" className="bg-[#061A2E]">Incorrect weight</option>
              <option value="wrong_fish" className="bg-[#061A2E]">Wrong fish received</option>
              <option value="damaged_packaging" className="bg-[#061A2E]">Damaged packaging</option>
              <option value="missing_pieces" className="bg-[#061A2E]">Missing steak pieces</option>
            </select>
            <div className="grid grid-cols-2 gap-2">
              {(['refund', 'replacement'] as const).map((act) => (
                <button
                  key={act}
                  type="button"
                  onClick={() => setCAction(act)}
                  className={`py-2 rounded-xl border text-xs font-bold uppercase cursor-pointer ${
                    cAction === act
                      ? 'bg-teal-400 text-[#04111f] border-teal-400'
                      : 'border-sky-200/15 text-slate-300'
                  }`}
                >
                  Request {act}
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              required
              value={cDesc}
              onChange={(e) => setCDesc(e.target.value)}
              placeholder="Describe the issue clearly for our Mangalore support team..."
              className="w-full px-3 py-2 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setComplaintOrderId(null)}
                className="px-4 py-2 rounded-xl border border-sky-200/15 text-slate-200 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-rose-500 text-white text-xs font-bold cursor-pointer"
              >
                Submit Quality Claim
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
