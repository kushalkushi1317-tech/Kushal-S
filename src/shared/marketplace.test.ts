import test from 'node:test';
import assert from 'node:assert/strict';
import { haversineDistanceKm } from './geo';
import {
  computeFreshnessDecay,
  generateCalibratedFishPieces,
  isWithinComplaintWindow,
} from './pricing';
import {
  signPaymentWebhookPayload,
  verifyPaymentWebhookSignature,
} from '../../server/services';
import {
  BUYER_TRACKING_STEPS,
  getBuyerTrackingStepIndex,
  getOrderStatusLabel,
  isPendingOrderStatus,
  isValidSellerStatusTransition,
} from './orderStatus';
import { FishPickStore } from '../../server/store';

test('Haversine distance accurately calculates Mangalore coastal distances', () => {
  // Bunder Harbour to Kadri (~3.9 km)
  const d1 = haversineDistanceKm(12.8615, 74.8325, 12.8886, 74.856);
  assert.ok(d1 >= 3.2 && d1 <= 4.6, `Expected ~3.9 km, got ${d1}`);

  // Identical coordinates = 0 km
  assert.equal(haversineDistanceKm(12.87, 74.84, 12.87, 74.84), 0);
});

test('Big fish 3D piece weight estimation normalizes cleanly to seller confirmed scale weight across cut modes', () => {
  const curryPieces = generateCalibratedFishPieces({
    listingId: 'lst-1',
    species: 'kingfish',
    cutMode: 'curry_cut',
    lengthCm: 98,
    girthCm: 46,
    confirmedWeightKg: 8.0,
    pricePerKg: 880,
  });

  assert.equal(curryPieces.length, 10);
  const currySum = curryPieces.reduce((s, p) => s + p.estimatedWeightGrams, 0);
  assert.equal(currySum, 8000, 'Curry Cut weights must sum exactly to confirmed 8000g');

  // Middle steaks must have higher price-per-gram than head/tail due to multipliers
  const headPpg = curryPieces[0].priceInr / curryPieces[0].estimatedWeightGrams;
  const loinPpg = curryPieces[3].priceInr / curryPieces[3].estimatedWeightGrams;
  assert.ok(loinPpg > headPpg * 1.5, 'Middle prime steak multiplier must exceed head budget multiplier');

  const fryPieces = generateCalibratedFishPieces({
    listingId: 'lst-1',
    species: 'kingfish',
    cutMode: 'fry_cut',
    lengthCm: 98,
    girthCm: 46,
    confirmedWeightKg: 8.0,
    pricePerKg: 880,
  });
  assert.equal(fryPieces.length, 14, 'Fry Cut should produce 14 thinner slices');
  assert.equal(
    fryPieces.reduce((s, p) => s + p.estimatedWeightGrams, 0),
    8000,
  );
});

test('Freshness decay lowers price over time but never breaches seller minimum price floor', () => {
  const now = Date.now();
  const fiveHalfHoursAgo = new Date(now - 5.5 * 3600_000).toISOString();
  const halfHourLater = new Date(now + 0.5 * 3600_000).toISOString();

  const decaying = computeFreshnessDecay({
    basePricePerKg: 900,
    minimumPricePerKg: 820,
    freshnessGrade: 'B',
    catchTimeIso: fiveHalfHoursAgo,
    freshnessWindowEndIso: halfHourLater,
    nowMs: now,
  });

  assert.equal(decaying.isExpired, false);
  assert.ok(decaying.currentPricePerKg >= 820, 'Price must never fall below seller minimum floor');
  assert.ok(decaying.currentPricePerKg <= 900);

  const expired = computeFreshnessDecay({
    basePricePerKg: 900,
    minimumPricePerKg: 700,
    freshnessGrade: 'A',
    catchTimeIso: new Date(now - 7 * 3600_000).toISOString(),
    freshnessWindowEndIso: new Date(now - 1 * 3600_000).toISOString(),
    nowMs: now,
  });
  assert.equal(expired.isExpired, true);
});

test('30-minute complaint policy window validates delivery timestamps accurately', () => {
  const now = Date.now();
  assert.equal(isWithinComplaintWindow(new Date(now - 10 * 60_000).toISOString(), now), true);
  assert.equal(isWithinComplaintWindow(new Date(now - 35 * 60_000).toISOString(), now), false);
  assert.equal(isWithinComplaintWindow(null, now), false);
});

test('Payment webhook HMAC-SHA256 verification accepts valid signatures and rejects tampered payloads', () => {
  const testSecret = 'fishpick-unit-test-webhook-secret-9999';
  const payload = JSON.stringify({
    orderId: 'ord-123',
    transactionRef: 'FP-INTENT-ABCD1234',
    amountInr: 1450,
    status: 'held',
  });
  const sig = signPaymentWebhookPayload(payload, testSecret);
  assert.equal(sig.length, 64);
  assert.equal(verifyPaymentWebhookSignature(payload, sig, testSecret), true);

  // Tampered amount must fail verification
  const tampered = payload.replace('1450', '14');
  assert.equal(verifyPaymentWebhookSignature(tampered, sig, testSecret), false);
  assert.equal(verifyPaymentWebhookSignature(payload, '0'.repeat(64), testSecret), false);
  assert.equal(verifyPaymentWebhookSignature(payload, 'not-hex', testSecret), false);
});

test('9-step buyer live tracking labels and seller status transitions behave consistently', () => {
  assert.equal(BUYER_TRACKING_STEPS.length, 9);
  assert.equal(BUYER_TRACKING_STEPS[0].label, 'Order Placed');
  assert.equal(BUYER_TRACKING_STEPS[1].label, 'Seller Accepted');
  assert.equal(BUYER_TRACKING_STEPS[2].label, 'Preparing Fish');
  assert.equal(BUYER_TRACKING_STEPS[3].label, 'Fish Packed');
  assert.equal(BUYER_TRACKING_STEPS[4].label, 'Ready for Pickup');
  assert.equal(BUYER_TRACKING_STEPS[5].label, 'Rider Assigned');
  assert.equal(BUYER_TRACKING_STEPS[6].label, 'Out for Delivery');
  assert.equal(BUYER_TRACKING_STEPS[7].label, 'Delivered');
  assert.equal(BUYER_TRACKING_STEPS[8].label, 'Completed');

  assert.equal(isPendingOrderStatus('pending'), true);
  assert.equal(isPendingOrderStatus('accepted'), false);
  assert.equal(getBuyerTrackingStepIndex('pending'), 0);
  assert.equal(getBuyerTrackingStepIndex('accepted'), 1);
  assert.equal(getBuyerTrackingStepIndex('ready_for_pickup', false), 4);
  assert.equal(getBuyerTrackingStepIndex('ready_for_pickup', true), 5);
  assert.equal(getOrderStatusLabel('accepted'), 'Seller Accepted');
  assert.equal(getOrderStatusLabel('ready_for_pickup', true), 'Rider Assigned');

  assert.equal(isValidSellerStatusTransition('pending', 'accepted'), true);
  assert.equal(isValidSellerStatusTransition('pending', 'rejected'), true);
  assert.equal(isValidSellerStatusTransition('pending', 'packed'), false);
  assert.equal(isValidSellerStatusTransition('accepted', 'preparing'), true);
  assert.equal(isValidSellerStatusTransition('preparing', 'packed'), true);
  assert.equal(isValidSellerStatusTransition('packed', 'ready_for_pickup'), true);
  assert.equal(isValidSellerStatusTransition('rejected', 'accepted'), false);
});

test('Checkout idempotency prevents duplicate orders and enforces seller ownership on status updates', () => {
  const testStore = new FishPickStore({ persistToDisk: false });
  const buyerLogin = testStore.login('buyer@fishpick.in', 'fishpick123');
  const seller1Login = testStore.login('seller@fishpick.in', 'fishpick123');
  const seller2Login = testStore.login('seller2@fishpick.in', 'fishpick123');
  assert.ok(buyerLogin && seller1Login && seller2Login);

  const kingfish = testStore.getListingById('listing-kingfish-1');
  assert.ok(kingfish && kingfish.pieces.length >= 2);
  const availablePieces = kingfish.pieces.filter((p) => p.availabilityStatus === 'available').slice(0, 2);
  assert.equal(availablePieces.length, 2);

  testStore.reservePiecesAtomic({
    userId: buyerLogin.profile.id,
    listingId: kingfish.id,
    pieceIds: availablePieces.map((p) => p.id),
    cutMode: 'curry_cut',
    cleaningOption: 'curry_cut',
  });

  const checkoutPayload = {
    buyerName: 'Ananya Rao',
    buyerPhone: '+91 98451 22334',
    deliveryAddress: 'Flat 304, Ocean Breeze, Kadri, Mangalore',
    deliveryArea: 'Kadri',
    deliveryLandmark: 'Near Kadri Park',
    deliveryInstructions: 'Keep chilled',
    deliveryMethod: 'home_delivery' as const,
    idempotencyKey: 'idem-unit-test-kingfish-1001',
  };

  const firstOrders = testStore.checkoutCart(buyerLogin.profile.id, checkoutPayload);
  assert.equal(firstOrders.length, 1);
  assert.equal(firstOrders[0].orderStatus, 'pending');
  assert.equal(firstOrders[0].listingId, kingfish.id);
  assert.equal(firstOrders[0].selectedZones?.length, 2);

  // Repeating the same checkout request with the same idempotency key must NOT create a duplicate
  const duplicateOrders = testStore.checkoutCart(buyerLogin.profile.id, checkoutPayload);
  assert.equal(duplicateOrders.length, 1);
  assert.equal(duplicateOrders[0].id, firstOrders[0].id);
  assert.equal(duplicateOrders[0].orderCode, firstOrders[0].orderCode);

  // Seller 2 does NOT own listing-kingfish-1 -> must be rejected with an ownership error
  assert.throws(
    () => testStore.updateOrderStatusBySeller(seller2Login.profile.id, firstOrders[0].id, 'accepted'),
    /unauthorized/i,
  );

  // Seller 1 (owner) can accept -> prepare -> pack -> ready_for_pickup
  const accepted = testStore.updateOrderStatusBySeller(seller1Login.profile.id, firstOrders[0].id, 'accepted');
  assert.equal(accepted.orderStatus, 'accepted');

  const preparing = testStore.updateOrderStatusBySeller(seller1Login.profile.id, firstOrders[0].id, 'preparing');
  assert.equal(preparing.orderStatus, 'preparing');

  const packed = testStore.updateOrderStatusBySeller(seller1Login.profile.id, firstOrders[0].id, 'packed');
  assert.equal(packed.orderStatus, 'packed');

  const ready = testStore.updateOrderStatusBySeller(seller1Login.profile.id, firstOrders[0].id, 'ready_for_pickup');
  assert.equal(ready.orderStatus, 'ready_for_pickup');
});

test('Live camera watermark helpers format GPS coordinates, resolve coastal areas, and validate image payloads', async () => {
  const {
    formatGpsCoordinates,
    formatLiveCaptureTimestamp,
    isValidCameraImageDataUrl,
    resolveCoastalLocationLabel,
  } = await import('./cameraWatermark');

  assert.equal(formatGpsCoordinates(12.8615, 74.8325), '12.86150° N, 74.83250° E');
  assert.equal(formatGpsCoordinates(null, null), 'GPS Unavailable');

  assert.equal(resolveCoastalLocationLabel(12.8615, 74.8325), 'Bunder Harbour, Mangalore');
  assert.equal(resolveCoastalLocationLabel(null, null, 'Panambur Jetty'), 'Panambur Jetty (GPS Pending)');

  const ts = formatLiveCaptureTimestamp('2026-12-14T08:30:45.000Z');
  assert.ok(ts.length > 8 && /\d{4}/.test(ts));

  // Reject invalid / dangerous / tiny data URLs
  assert.equal(isValidCameraImageDataUrl('javascript:alert(1)'), false);
  assert.equal(isValidCameraImageDataUrl('data:text/html;base64,PHNjcmlwdD4='), false);
  assert.equal(isValidCameraImageDataUrl('data:image/jpeg;base64,AAAA'), false);
  // Accept valid base64 JPEG payload
  const validPayload = `data:image/jpeg;base64,${'A'.repeat(128)}`;
  assert.equal(isValidCameraImageDataUrl(validPayload), true);
});

