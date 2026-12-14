import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Lock,
  MapPin,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  Truck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiFetch } from '../lib/api';
import { MANGALORE_AREAS } from '../shared/geo';
import { formatInr, formatWeight } from '../shared/pricing';
import type { DeliveryMethod, OrderWithDetails } from '../shared/types';

export function CartCheckoutPage() {
  const { profile, cartItems, refreshCart, notify } = useApp();
  const navigate = useNavigate();

  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('home_delivery');
  const [buyerName, setBuyerName] = useState(profile?.fullName ?? '');
  const [buyerPhone, setBuyerPhone] = useState(profile?.phone ?? '');
  const [deliveryArea, setDeliveryArea] = useState(profile?.savedAddresses?.[0]?.area ?? 'Kadri');
  const [deliveryAddress, setDeliveryAddress] = useState(
    profile?.savedAddresses?.[0]?.address ?? 'Flat 402, Palm Grove Apartments, Kadri Temple Road',
  );
  const [deliveryLandmark, setDeliveryLandmark] = useState(
    profile?.savedAddresses?.[0]?.landmark ?? 'Near Kadri Park Gate',
  );
  const [deliveryInstructions, setDeliveryInstructions] = useState('Pack chilled with crushed ice');
  const [placingOrder, setPlacingOrder] = useState(false);
  const submittingRef = useRef(false);
  const [paymentStage, setPaymentStage] = useState<'idle' | 'initiated' | 'held'>('idle');
  const [createdOrders, setCreatedOrders] = useState<OrderWithDetails[] | null>(null);

  // Stable idempotency key per cart snapshot prevents duplicate orders on rapid multi-clicks or retries
  const cartFingerprint = useMemo(
    () =>
      cartItems
        .map((i) => `${i.id}:${i.quantityGrams}:${i.pieceIds.join(',')}:${i.cleaningOption}`)
        .join('|'),
    [cartItems],
  );
  const idempotencyKeyRef = useRef<string>('');
  const lastFingerprintRef = useRef<string>('');
  if (lastFingerprintRef.current !== cartFingerprint || !idempotencyKeyRef.current) {
    lastFingerprintRef.current = cartFingerprint;
    idempotencyKeyRef.current = `chk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }

  useEffect(() => {
    if (!profile) return;
    setBuyerName((prev) => prev || profile.fullName);
    setBuyerPhone((prev) => prev || profile.phone);
    const saved = profile.savedAddresses?.[0];
    if (saved) {
      setDeliveryArea((prev) => prev || saved.area);
      setDeliveryAddress((prev) => prev || saved.address);
      setDeliveryLandmark((prev) => prev || saved.landmark);
    }
  }, [profile]);

  const subtotal = cartItems.reduce((sum, item) => sum + item.totalPriceInr, 0);
  const uniqueSellers = new Set(cartItems.map((c) => c.listing.sellerId)).size;
  const deliveryFee = deliveryMethod === 'home_delivery' ? 40 * Math.max(1, uniqueSellers) : 0;
  const grandTotal = subtotal + deliveryFee;

  const handleRemove = async (itemId: string) => {
    try {
      await apiFetch(`/api/cart/${itemId}`, { method: 'DELETE' });
      await refreshCart();
      notify('Removed item and released any piece reservation.', 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not remove item.', 'error');
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || placingOrder) return;
    if (!profile) {
      navigate('/auth');
      return;
    }
    if (cartItems.length === 0) {
      notify('Your cart is empty.', 'error');
      return;
    }
    submittingRef.current = true;
    setPlacingOrder(true);
    setPaymentStage('initiated');
    try {
      const res = await apiFetch<{ orders: OrderWithDetails[] }>('/api/checkout', {
        method: 'POST',
        body: JSON.stringify({
          buyerName: buyerName || profile.fullName,
          buyerPhone: buyerPhone || profile.phone,
          deliveryMethod,
          deliveryAddress,
          deliveryArea,
          deliveryLandmark,
          deliveryInstructions,
          idempotencyKey: idempotencyKeyRef.current,
        }),
      });
      setPaymentStage('held');
      setCreatedOrders(res.orders);
      await refreshCart();
      notify(`Order placed! Code ${res.orders[0]?.orderCode} sent live to your fisherman.`, 'success');
    } catch (err) {
      setPaymentStage('idle');
      notify(err instanceof Error ? err.message : 'Checkout failed.', 'error');
    } finally {
      submittingRef.current = false;
      setPlacingOrder(false);
    }
  };

  if (createdOrders && createdOrders.length > 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 w-full">
        <div
          className="rounded-2xl glass-panel border border-teal-400/35 p-8 text-center space-y-6"
          data-testid="order-confirmation-card"
        >
          <CheckCircle2 className="w-14 h-14 text-teal-300 mx-auto" />
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-widest text-teal-300">
              Order Confirmed · Webhook-Verified Test-Mode Payment Held
            </p>
            <h1 className="font-display text-3xl font-extrabold text-white">
              Thank You for Your Fresh Catch Order
            </h1>
          </div>

          <div className="space-y-3 text-left max-w-xl mx-auto">
            {createdOrders.map((ord) => (
              <div
                key={ord.id}
                data-testid={`confirmed-order-${ord.orderCode}`}
                className="rounded-xl bg-[#04111f]/80 border border-sky-200/15 p-4 space-y-2.5 text-sm"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {ord.fishImageUrl && (
                      <img
                        src={ord.fishImageUrl}
                        alt={ord.fishName || 'Fresh fish'}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-lg object-cover border border-sky-200/15 shrink-0"
                      />
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tabular font-bold text-white">{ord.orderCode}</span>
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-400/15 text-amber-300 border border-amber-400/30">
                          Order Placed · Pending
                        </span>
                      </div>
                      <div className="text-xs text-slate-300 font-semibold mt-0.5">
                        {ord.fishName} · {formatWeight(ord.estimatedTotalGrams)}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-tabular font-extrabold text-teal-300 shrink-0">
                    {formatInr(ord.totalAmountInr)}
                  </span>
                </div>
                <div className="text-xs text-slate-300 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>
                    Fisherman: <strong className="text-white">{ord.sellerName}</strong>
                  </span>
                  <span>
                    Payment State:{' '}
                    <strong className="uppercase text-teal-300">{ord.paymentStatus}</strong>
                  </span>
                  {ord.paymentRecord?.transactionRef && (
                    <span className="font-mono-tabular text-slate-400">
                      Ref: {ord.paymentRecord.transactionRef}
                    </span>
                  )}
                </div>
                {ord.selectedZones && ord.selectedZones.length > 0 && (
                  <div className="text-xs text-slate-300">
                    Selected: <span className="text-white font-medium">{ord.selectedZones.join(', ')}</span>
                  </div>
                )}
                {ord.paymentRecord?.webhookVerified && (
                  <div className="inline-flex items-center gap-1.5 text-[11px] text-emerald-300 font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5" /> Verified by server-side HMAC-SHA256 payment webhook
                  </div>
                )}
                <div className="text-xs text-slate-400">
                  Sent live to your fisherman. Track real-time acceptance, cutting, weighing, and delivery for{' '}
                  <strong className="text-white">{ord.orderCode}</strong>.
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/orders"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#04111f] font-bold text-sm transition-colors"
            >
              Track Order Live <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/marketplace"
              className="px-6 py-3 rounded-xl bg-white/8 hover:bg-white/15 border border-sky-200/15 text-slate-100 font-semibold text-sm transition-colors"
            >
              Continue Browsing
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="rounded-2xl glass-panel p-10 space-y-4">
          <ShoppingCart className="w-12 h-12 text-teal-300/70 mx-auto" />
          <h1 className="font-display text-2xl font-extrabold text-white">
            Sign In to View Your Cart & Checkout
          </h1>
          <p className="text-sm text-slate-300">
            Your reserved 3D fish steaks and fresh catch cart are saved securely to your FISHPICK account.
          </p>
          <Link
            to="/auth"
            className="inline-block px-6 py-3 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#04111f] font-bold text-sm"
          >
            Sign In or Use Demo Buyer Account
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-teal-300">
          Reserved Fresh Catch & Checkout
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-1">
          Your Seafood Cart ({cartItems.length})
        </h1>
      </div>

      {cartItems.length === 0 ? (
        <div className="rounded-2xl glass-panel p-12 text-center space-y-4">
          <ShoppingCart className="w-11 h-11 text-teal-300/60 mx-auto" />
          <h2 className="font-display text-xl font-bold text-white">Your cart is empty</h2>
          <p className="text-sm text-slate-300 max-w-md mx-auto">
            Select exact 3D steaks from a Mangalore Kingfish or order fresh sardines and mackerel by weight.
          </p>
          <Link
            to="/marketplace"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#04111f] font-bold text-sm"
          >
            Browse Mangalore Catch <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 7 Cols: Cart Items */}
          <div className="lg:col-span-7 space-y-4">
            {cartItems.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl glass-panel p-4 sm:p-5 flex flex-col sm:flex-row gap-4 justify-between"
              >
                <div className="flex gap-4">
                  <img
                    src={item.listing.imageUrl}
                    alt={item.listing.fishName}
                    referrerPolicy="no-referrer"
                    className="w-24 h-20 rounded-xl object-cover bg-[#04111f] border border-sky-200/15 shrink-0"
                  />
                  <div className="space-y-1">
                    <Link
                      to={`/fish/${item.listingId}`}
                      className="font-display font-bold text-base text-white hover:text-teal-300 transition-colors"
                    >
                      {item.listing.fishName}
                    </Link>
                    <p className="text-xs text-slate-400">
                      {item.seller.businessName} · {item.seller.area}
                    </p>
                    <p className="text-xs text-slate-200 font-medium">
                      {item.pieces.length > 0 ? (
                        <>
                          3D Steaks:{' '}
                          {item.pieces.map((p) => `#${p.pieceNumber} ${p.zoneName}`).join(', ')}
                        </>
                      ) : (
                        <>Fresh Weight: {formatWeight(item.quantityGrams)}</>
                      )}
                    </p>
                    <p className="text-[11px] text-teal-300">
                      Prep: {item.cleaningOption.replace(/_/g, ' ')} · Est. {formatWeight(item.quantityGrams)}
                    </p>
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                  <div className="font-mono-tabular font-extrabold text-lg text-white">
                    {formatInr(item.totalPriceInr)}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemove(item.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-rose-400 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Right 5 Cols: Checkout Form & Webhook-Verified Payment */}
          <form
            onSubmit={handlePlaceOrder}
            className="lg:col-span-5 rounded-2xl glass-panel p-6 space-y-5"
          >
            <h2 className="font-display text-lg font-extrabold text-white">
              Delivery & Checkout Details
            </h2>

            {/* Delivery Method */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setDeliveryMethod('home_delivery')}
                className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                  deliveryMethod === 'home_delivery'
                    ? 'border-teal-400 bg-teal-400/15 text-white'
                    : 'border-sky-200/15 bg-white/4 text-slate-300 hover:bg-white/8'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <Truck className="w-4 h-4 text-teal-300" /> Home Delivery
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">₹40 / seller chilled ride</div>
              </button>
              <button
                type="button"
                onClick={() => setDeliveryMethod('seller_pickup')}
                className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                  deliveryMethod === 'seller_pickup'
                    ? 'border-teal-400 bg-teal-400/15 text-white'
                    : 'border-sky-200/15 bg-white/4 text-slate-300 hover:bg-white/8'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <MapPin className="w-4 h-4 text-teal-300" /> Seller Pickup
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">₹0 · Collect at harbour</div>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Buyer Name</label>
                <input
                  type="text"
                  required
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm focus:outline-none focus:border-teal-400"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Phone Number</label>
                <input
                  type="tel"
                  required
                  value={buyerPhone}
                  onChange={(e) => setBuyerPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm focus:outline-none focus:border-teal-400"
                />
              </div>
            </div>

            {deliveryMethod === 'home_delivery' && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Mangalore Area</label>
                    <select
                      value={deliveryArea}
                      onChange={(e) => setDeliveryArea(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm focus:outline-none focus:border-teal-400"
                    >
                      {MANGALORE_AREAS.map((a) => (
                        <option key={a.name} value={a.name} className="bg-[#061A2E] text-white">
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Landmark</label>
                    <input
                      type="text"
                      value={deliveryLandmark}
                      onChange={(e) => setDeliveryLandmark(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm focus:outline-none focus:border-teal-400"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Street / Flat Address</label>
                  <input
                    type="text"
                    required
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm focus:outline-none focus:border-teal-400"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Cutting / Packing Instructions
              </label>
              <input
                type="text"
                value={deliveryInstructions}
                onChange={(e) => setDeliveryInstructions(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#04111f]/80 border border-sky-200/15 text-white text-sm focus:outline-none focus:border-teal-400"
              />
            </div>

            {/* Totals */}
            <div className="pt-3 border-t border-sky-200/12 space-y-2 text-sm">
              <div className="flex justify-between text-slate-300">
                <span>Fish Subtotal</span>
                <span className="font-mono-tabular font-semibold text-white">{formatInr(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Delivery Fee</span>
                <span className="font-mono-tabular font-semibold text-white">{formatInr(deliveryFee)}</span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-white pt-2 border-t border-sky-200/12">
                <span>Total (Test-Mode Hold)</span>
                <span className="font-mono-tabular text-xl text-teal-300">{formatInr(grandTotal)}</span>
              </div>
            </div>

            <div className="rounded-xl bg-[#04111f]/80 border border-teal-400/20 p-3 text-[11px] text-slate-300 flex items-start gap-2">
              <Lock className="w-4 h-4 text-teal-300 shrink-0 mt-0.5" />
              <span>
                <strong className="text-white">Zero Card Storage · Server Webhook Verified:</strong>{' '}
                FISHPICK never collects or stores card numbers. Payment transitions from Initiated → Held strictly through HMAC-SHA256 backend webhook verification (test mode).
              </span>
            </div>

            <button
              type="submit"
              disabled={placingOrder}
              data-testid="place-order-btn"
              className="w-full py-3.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-[#04111f] font-extrabold text-sm cursor-pointer disabled:opacity-60 transition-colors"
            >
              {placingOrder
                ? paymentStage === 'initiated'
                  ? 'Verifying Payment Webhook...'
                  : 'Confirming Order...'
                : `Pay ${formatInr(grandTotal)} (Test Mode) & Place Order`}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
