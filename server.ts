import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import type {
  CleaningOption,
  ComplaintReason,
  ComplaintResolution,
  CutMode,
  DeliveryMethod,
  FishPhotoVerificationMode,
  Profile,
  Seller,
  UserRole,
  VerificationStatus,
} from './src/shared/types.ts';
import { addSseClient } from './server/realtime.ts';
import {
  evaluateFreshness,
  evaluateNegotiationOffer,
  signPaymentWebhookPayload,
  verifyFishPhotoWithGemini,
  verifyPaymentWebhookSignature,
} from './server/services.ts';
import { DEMO_PASSWORD, store } from './server/store.ts';
import { syncOrderToSupabase } from './server/supabaseAdmin.ts';

interface AuthedRequest extends Request {
  auth?: {
    token: string;
    profile: Profile;
    seller: Seller | null;
  };
}

function extractBearerToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    for (const part of cookieHeader.split(';')) {
      const [k, ...rest] = part.trim().split('=');
      if (k === 'fishpick_sid') {
        return decodeURIComponent(rest.join('='));
      }
    }
  }
  return undefined;
}

function isHttpsRequest(req: Request): boolean {
  const proto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  return req.secure || proto === 'https';
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  const flags = isHttpsRequest(req)
    ? 'HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=86400'
    : 'HttpOnly; Path=/; SameSite=Lax; Max-Age=86400';
  res.setHeader('Set-Cookie', `fishpick_sid=${encodeURIComponent(token)}; ${flags}`);
}

function clearSessionCookie(req: Request, res: Response): void {
  const flags = isHttpsRequest(req)
    ? 'HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=0'
    : 'HttpOnly; Path=/; SameSite=Lax; Max-Age=0';
  res.setHeader('Set-Cookie', `fishpick_sid=; ${flags}`);
}

function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (token) {
    const sess = store.getSessionUser(token);
    if (sess) {
      req.auth = { token, ...sess };
    }
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  const sess = store.getSessionUser(token);
  if (!token || !sess) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  req.auth = { token, ...sess };
  next();
}

function requireRole(...roles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!roles.includes(req.auth.profile.role)) {
      res.status(403).json({
        error: `Access restricted to ${roles.join(' or ')} accounts.`,
      });
      return;
    }
    next();
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '20mb' }));

  // ---- HEALTH CHECK ----
  app.get('/healthz', (_req, res) => {
    res.status(200).json({ ok: true });
  });
  app.get('/api/health', (_req, res) => {
    res.status(200).json({ ok: true });
  });

  // ---- REALTIME SSE (Authenticated per-user / per-seller channel scoping) ----
  app.get('/api/events', optionalAuth, (req: AuthedRequest, res) => {
    addSseClient(res, {
      userId: req.auth?.profile.id ?? null,
      role: req.auth?.profile.role ?? null,
      sellerId: req.auth?.seller?.id ?? null,
    });
  });

  // ---- AUTH ----
  app.get('/api/auth/demo-accounts', (_req, res) => {
    res.json({
      accounts: store.getDemoAccounts(),
      demoPassword: DEMO_PASSWORD,
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const result = store.login(email, password);
    if (!result) {
      res.status(401).json({ error: 'Invalid email or password, or account suspended.' });
      return;
    }
    setSessionCookie(req, res, result.token);
    res.json(result);
  });

  app.post('/api/auth/register', (req, res) => {
    try {
      const { fullName, email, phone, password, role, businessName, area, address, fishermanDetails } =
        req.body ?? {};
      if (!fullName || !email || !phone || !password || String(password).length < 6) {
        res.status(400).json({ error: 'Full name, email, phone, and a 6+ character password are required.' });
        return;
      }
      const result = store.register({
        fullName: String(fullName),
        email: String(email),
        phone: String(phone),
        password: String(password),
        role: role === 'seller' || role === 'rider' ? role : 'buyer',
        businessName,
        area,
        address,
        fishermanDetails,
      });
      setSessionCookie(req, res, result.token);
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Registration failed.' });
    }
  });

  app.get('/api/auth/me', optionalAuth, (req: AuthedRequest, res) => {
    res.json({
      profile: req.auth?.profile ?? null,
      seller: req.auth?.seller ?? null,
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    store.logout(extractBearerToken(req));
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.patch('/api/profile', requireAuth, (req: AuthedRequest, res) => {
    try {
      const { fullName, phone } = req.body ?? {};
      const updated = store.updateProfile(req.auth!.profile.id, { fullName, phone });
      res.json({ profile: updated });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Profile update failed.' });
    }
  });

  // ---- PUBLIC HIGHLIGHTS & LISTINGS ----
  app.get('/api/highlights', (_req, res) => {
    res.json(store.getPublicHighlights());
  });

  app.get('/api/listings', (_req, res) => {
    res.json({ listings: store.getListings() });
  });

  app.get('/api/listings/:id', (req, res) => {
    const cutModeParam = typeof req.query.cutMode === 'string' ? (req.query.cutMode as CutMode) : undefined;
    const listing = store.getListingById(req.params.id, cutModeParam);
    if (!listing) {
      res.status(404).json({ error: 'Fish listing not found.' });
      return;
    }
    res.json({ listing });
  });

  app.post('/api/camera/verify-fish-photo', requireAuth, requireRole('seller', 'admin'), async (req, res) => {
    try {
      const body = req.body ?? {};
      const imageDataUrl = typeof body.imageDataUrl === 'string' ? body.imageDataUrl : '';
      const rawMode = typeof body.mode === 'string' ? body.mode : 'catch_fish';
      const mode: FishPhotoVerificationMode =
        rawMode === 'fish_slice' || rawMode === 'packing_scale' ? rawMode : 'catch_fish';
      const stepType = typeof body.stepType === 'string' ? body.stepType.slice(0, 40) : undefined;
      const fishName = typeof body.fishName === 'string' ? body.fishName.slice(0, 80) : undefined;

      if (!imageDataUrl) {
        res.status(400).json({ error: 'A captured live camera photo is required for fish verification.' });
        return;
      }

      const verification = await verifyFishPhotoWithGemini({
        imageDataUrl,
        mode,
        stepType,
        fishName,
      });
      res.json({ verification });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Fish photo verification failed.';
      const status = /invalid image/i.test(msg) ? 400 : 502;
      res.status(status).json({ error: msg });
    }
  });

  app.post('/api/freshness/evaluate', requireAuth, requireRole('seller', 'admin'), async (req, res) => {
    try {
      const {
        species = 'kingfish',
        fishName = 'Fresh Fish',
        hoursSinceCatch = 1.5,
        eyePhotoDataUrl,
        gillsPhotoDataUrl,
        skinPhotoDataUrl,
        bellyPhotoDataUrl,
        hasLiveVideo = false,
      } = req.body ?? {};
      const assessment = await evaluateFreshness({
        species: String(species),
        fishName: String(fishName),
        hoursSinceCatch: Number(hoursSinceCatch) || 1.5,
        eyePhotoDataUrl,
        gillsPhotoDataUrl,
        skinPhotoDataUrl,
        bellyPhotoDataUrl,
        hasLiveVideo: Boolean(hasLiveVideo),
      });
      res.json({ assessment });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Freshness evaluation failed.' });
    }
  });

  app.post('/api/listings', requireAuth, requireRole('seller', 'admin'), async (req: AuthedRequest, res) => {
    try {
      const body = req.body ?? {};
      if (!body.fishName || !body.species || !body.totalWeightKg || !body.pricePerKg) {
        res.status(400).json({ error: 'Fish name, species, weight, and price per kg are required.' });
        return;
      }

      const catchMs = body.catchTime ? new Date(body.catchTime).getTime() : Date.now();
      const hoursSinceCatch = Math.max(0.1, (Date.now() - catchMs) / 3_600_000);
      const mediaArr = Array.isArray(body.media) ? body.media : [];
      const findMedia = (t: string) => mediaArr.find((m: { evidenceType?: string }) => m.evidenceType === t)?.storagePath;

      const assessment =
        body.freshnessAssessment ||
        (await evaluateFreshness({
          species: String(body.species),
          fishName: String(body.fishName),
          hoursSinceCatch,
          eyePhotoDataUrl: findMedia('eye'),
          gillsPhotoDataUrl: findMedia('gills'),
          skinPhotoDataUrl: findMedia('skin'),
          bellyPhotoDataUrl: findMedia('belly'),
          hasLiveVideo: Boolean(findMedia('live_video')),
        }));

      const created = store.createListing(req.auth!.profile.id, {
        species: body.species,
        fishName: String(body.fishName),
        localName: String(body.localName || body.fishName),
        sizeType: body.sizeType || 'big',
        totalWeightKg: Number(body.totalWeightKg),
        lengthCm: Number(body.lengthCm) || 85,
        girthCm: Number(body.girthCm) || 40,
        pricePerKg: Number(body.pricePerKg),
        minimumPricePerKg: Number(body.minimumPricePerKg) || Math.round(Number(body.pricePerKg) * 0.85),
        catchTime: body.catchTime || new Date().toISOString(),
        freshnessWindowHours: Number(body.freshnessWindowHours) || 6,
        catchLocation: String(body.catchLocation || 'Mangalore Coast'),
        description: String(body.description || ''),
        defaultCutMode: body.defaultCutMode || 'curry_cut',
        modelUrl: typeof body.modelUrl === 'string' ? body.modelUrl : null,
        freshnessAssessment: assessment,
        media: mediaArr,
      });
      res.status(201).json({ listing: created });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to create listing.' });
    }
  });

  app.patch('/api/listings/:id', requireAuth, requireRole('seller'), (req: AuthedRequest, res) => {
    try {
      const updated = store.updateListingStockOrPrice(req.auth!.profile.id, String(req.params.id), req.body ?? {});
      res.json({ listing: updated });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Update failed.' });
    }
  });

  // ---- ATOMIC 3D PIECE RESERVATION ----
  app.post('/api/listings/:id/reserve', requireAuth, (req: AuthedRequest, res) => {
    try {
      const { pieceIds, cutMode = 'curry_cut', cleaningOption = 'curry_cut' } = req.body ?? {};
      const result = store.reservePiecesAtomic({
        userId: req.auth!.profile.id,
        listingId: String(req.params.id),
        pieceIds: Array.isArray(pieceIds) ? pieceIds.map(String) : [],
        cutMode: cutMode as CutMode,
        cleaningOption: cleaningOption as CleaningOption,
      });
      res.json(result);
    } catch (err) {
      const status = (err as Error & { statusCode?: number }).statusCode || 400;
      res.status(status).json({ error: err instanceof Error ? err.message : 'Reservation failed.' });
    }
  });

  // ---- OPTIONAL AI NEGOTIATION ----
  app.get('/api/listings/:id/negotiations', optionalAuth, (req: AuthedRequest, res) => {
    const history = store.getNegotiations(String(req.params.id), req.auth?.profile.id);
    res.json({ negotiations: history });
  });

  app.post('/api/listings/:id/negotiate', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const listing = store.getListingById(String(req.params.id));
      if (!listing) {
        res.status(404).json({ error: 'Listing not found.' });
        return;
      }
      const offeredPricePerKg = Number(req.body?.offeredPricePerKg);
      if (!Number.isFinite(offeredPricePerKg) || offeredPricePerKg <= 0) {
        res.status(400).json({ error: 'Enter a valid offer price per kg.' });
        return;
      }

      const hoursSinceCatch = Math.max(
        0.1,
        (Date.now() - new Date(listing.catchTime).getTime()) / 3_600_000,
      );
      const remainingRatio =
        listing.totalWeightKg > 0 ? listing.availableWeightKg / listing.totalWeightKg : 0.5;

      const aiRes = await evaluateNegotiationOffer({
        fishName: listing.fishName,
        listedPricePerKg: listing.currentPricePerKg,
        minimumPricePerKg: listing.minimumPricePerKg,
        offeredPricePerKg,
        freshnessGrade: listing.freshnessGrade,
        hoursSinceCatch,
        remainingRatio,
      });

      const saved = store.addNegotiationRecord({
        listingId: listing.id,
        buyerId: req.auth!.profile.id,
        buyerName: req.auth!.profile.fullName,
        offeredPricePerKg: Math.round(offeredPricePerKg),
        aiCounterPricePerKg: aiRes.aiCounterPricePerKg,
        accepted: aiRes.accepted,
        aiMessage: aiRes.aiMessage,
        mode: aiRes.mode,
      });
      res.json({ negotiation: saved });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Negotiation error.' });
    }
  });

  // ---- CART ----
  app.get('/api/cart', requireAuth, (req: AuthedRequest, res) => {
    res.json({ items: store.getCart(req.auth!.profile.id) });
  });

  app.post('/api/cart', requireAuth, (req: AuthedRequest, res) => {
    try {
      const { listingId, quantityGrams, cleaningOption = 'cleaned' } = req.body ?? {};
      const item = store.addWeightItemToCart({
        userId: req.auth!.profile.id,
        listingId: String(listingId),
        quantityGrams: Number(quantityGrams),
        cleaningOption: cleaningOption as CleaningOption,
      });
      res.status(201).json({ item, items: store.getCart(req.auth!.profile.id) });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Could not add to cart.' });
    }
  });

  app.delete('/api/cart/:itemId', requireAuth, (req: AuthedRequest, res) => {
    store.removeCartItem(req.auth!.profile.id, String(req.params.itemId));
    res.json({ items: store.getCart(req.auth!.profile.id) });
  });

  // ---- CHECKOUT & ORDERS ----
  app.post('/api/checkout', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const body = req.body ?? {};
      if (!body.buyerName || !body.buyerPhone) {
        res.status(400).json({ error: 'Buyer name and phone number are required.' });
        return;
      }
      const deliveryMethod: DeliveryMethod =
        body.deliveryMethod === 'seller_pickup' ? 'seller_pickup' : 'home_delivery';
      if (deliveryMethod === 'home_delivery' && !body.deliveryAddress) {
        res.status(400).json({ error: 'Delivery address is required for home delivery.' });
        return;
      }

      const pendingOrders = store.checkoutCart(req.auth!.profile.id, {
        buyerName: String(body.buyerName),
        buyerPhone: String(body.buyerPhone),
        deliveryAddress: String(body.deliveryAddress || 'Seller Harbour Pickup'),
        deliveryArea: String(body.deliveryArea || 'Mangalore'),
        deliveryLandmark: String(body.deliveryLandmark || ''),
        deliveryInstructions: String(body.deliveryInstructions || ''),
        deliveryMethod,
        idempotencyKey: typeof body.idempotencyKey === 'string' ? body.idempotencyKey : undefined,
      });

      // Security: Payment transitions from 'initiated' -> 'held' ONLY via HMAC-SHA256 webhook verification.
      // Never trusts a frontend paid flag and never accepts/stores card numbers.
      const verifiedOrders = pendingOrders.map((ord) => {
        const pr = ord.paymentRecord;
        if (!pr) return ord;
        if (ord.paymentStatus === 'held' && pr.webhookVerified) return ord;
        const webhookPayload = JSON.stringify({
          orderId: ord.id,
          transactionRef: pr.transactionRef,
          amountInr: pr.amountInr,
          status: 'held' as const,
        });
        const sig = signPaymentWebhookPayload(webhookPayload);
        if (!verifyPaymentWebhookSignature(webhookPayload, sig)) {
          throw new Error('Payment webhook signature verification failed.');
        }
        return store.confirmPaymentFromVerifiedWebhook({
          orderId: ord.id,
          transactionRef: pr.transactionRef,
          amountInr: pr.amountInr,
          status: 'held',
          emitCreatedEvent: true,
        });
      });

      await Promise.all(verifiedOrders.map((o) => syncOrderToSupabase(o)));
      res.status(201).json({ orders: verifiedOrders });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Checkout failed.' });
    }
  });

  // External payment gateway webhook receiver (verifies HMAC-SHA256 x-fishpick-signature header)
  app.post('/api/payments/webhook', async (req, res) => {
    try {
      const signature = String(req.headers['x-fishpick-signature'] || '');
      const rawPayload = JSON.stringify(req.body ?? {});
      if (!verifyPaymentWebhookSignature(rawPayload, signature)) {
        res.status(401).json({ error: 'Invalid webhook signature.' });
        return;
      }
      const { orderId, transactionRef, amountInr, status } = req.body ?? {};
      if (!orderId || !transactionRef || !Number.isFinite(Number(amountInr))) {
        res.status(400).json({ error: 'Invalid payment webhook payload.' });
        return;
      }
      const updated = store.confirmPaymentFromVerifiedWebhook({
        orderId: String(orderId),
        transactionRef: String(transactionRef),
        amountInr: Number(amountInr),
        status: status === 'failed' ? 'failed' : 'held',
      });
      await syncOrderToSupabase(updated);
      res.json({ ok: true, order: updated });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Webhook processing failed.' });
    }
  });

  app.get('/api/orders', requireAuth, (req: AuthedRequest, res) => {
    res.json({ orders: store.getOrdersForUser(req.auth!.profile) });
  });

  app.patch('/api/orders/:id/status', requireAuth, requireRole('seller'), async (req: AuthedRequest, res) => {
    try {
      const { status, actualWeightGrams } = req.body ?? {};
      if (typeof status !== 'string') {
        res.status(400).json({ error: 'Order status is required.' });
        return;
      }
      const order = store.updateOrderStatusBySeller(
        req.auth!.profile.id,
        String(req.params.id),
        status,
        actualWeightGrams !== undefined ? Number(actualWeightGrams) : undefined,
      );
      await syncOrderToSupabase(order);
      res.json({ order });
    } catch (err) {
      const statusCode = (err as Error & { statusCode?: number }).statusCode || 400;
      res.status(statusCode).json({ error: err instanceof Error ? err.message : 'Status update failed.' });
    }
  });

  app.post('/api/orders/:id/packing-proof', requireAuth, requireRole('seller'), async (req: AuthedRequest, res) => {
    try {
      const body = req.body ?? {};
      const order = store.submitPackingProof(req.auth!.profile.id, String(req.params.id), {
        scalePhotoUrl: String(body.scalePhotoUrl || ''),
        piecesPhotoUrl: String(body.piecesPhotoUrl || ''),
        packingVideoUrl: body.packingVideoUrl || null,
        actualWeightGrams: Number(body.actualWeightGrams),
        orderCodeVisible: Boolean(body.orderCodeVisible),
        notes: String(body.notes || ''),
        markReadyForPickup: body.markReadyForPickup !== false,
      });
      await syncOrderToSupabase(order);
      res.json({ order });
    } catch (err) {
      const statusCode = (err as Error & { statusCode?: number }).statusCode || 400;
      res.status(statusCode).json({ error: err instanceof Error ? err.message : 'Packing proof failed.' });
    }
  });

  app.post('/api/orders/:id/confirm-delivery', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const order = store.confirmDeliveryByBuyer(req.auth!.profile.id, String(req.params.id));
      await syncOrderToSupabase(order);
      res.json({ order });
    } catch (err) {
      const statusCode = (err as Error & { statusCode?: number }).statusCode || 400;
      res.status(statusCode).json({ error: err instanceof Error ? err.message : 'Could not confirm delivery.' });
    }
  });

  app.post('/api/orders/:id/rating', requireAuth, (req: AuthedRequest, res) => {
    try {
      const body = req.body ?? {};
      const rating = store.submitRating(req.auth!.profile.id, String(req.params.id), {
        freshnessScore: Number(body.freshnessScore) || 5,
        weightAccuracyScore: Number(body.weightAccuracyScore) || 5,
        packagingScore: Number(body.packagingScore) || 5,
        sellerExperienceScore: Number(body.sellerExperienceScore) || 5,
        comment: String(body.comment || ''),
      });
      res.status(201).json({ rating });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Rating submission failed.' });
    }
  });

  app.post('/api/orders/:id/complaint', requireAuth, (req: AuthedRequest, res) => {
    try {
      const body = req.body ?? {};
      const complaint = store.submitComplaint(req.auth!.profile.id, String(req.params.id), {
        reason: (body.reason || 'poor_freshness') as ComplaintReason,
        description: String(body.description || ''),
        requestedAction: body.requestedAction === 'replacement' ? 'replacement' : 'refund',
        evidenceUrl: body.evidenceUrl || null,
      });
      res.status(201).json({ complaint });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Complaint submission failed.' });
    }
  });

  // ---- BUYER DASHBOARD ----
  app.get('/api/buyer/dashboard', requireAuth, (req: AuthedRequest, res) => {
    res.json(store.getBuyerDashboard(req.auth!.profile.id));
  });

  app.post('/api/buyer/addresses', requireAuth, (req: AuthedRequest, res) => {
    const body = req.body ?? {};
    const savedAddresses = store.addSavedAddress(req.auth!.profile.id, {
      label: String(body.label || 'Home'),
      address: String(body.address || ''),
      area: String(body.area || 'Kadri'),
      landmark: String(body.landmark || ''),
      lat: Number(body.lat) || 12.8886,
      lng: Number(body.lng) || 74.856,
    });
    res.status(201).json({ savedAddresses });
  });

  app.post('/api/buyer/saved-sellers/:sellerId', requireAuth, (req: AuthedRequest, res) => {
    const savedSellerIds = store.toggleSavedSeller(req.auth!.profile.id, String(req.params.sellerId));
    res.json({ savedSellerIds });
  });

  // ---- SELLER DASHBOARD & VERIFICATION ----
  app.get('/api/seller/dashboard', requireAuth, requireRole('seller'), (req: AuthedRequest, res) => {
    res.json(store.getSellerDashboard(req.auth!.profile.id));
  });

  app.post('/api/seller/verification', requireAuth, requireRole('seller'), (req: AuthedRequest, res) => {
    try {
      const body = req.body ?? {};
      const verif = store.submitSellerVerification(req.auth!.profile.id, {
        businessName: String(body.businessName || ''),
        phone: String(body.phone || ''),
        address: String(body.address || ''),
        area: String(body.area || 'Bunder Harbour'),
        fishermanDetails: String(body.fishermanDetails || ''),
        documentSummary: String(body.documentSummary || ''),
      });
      res.status(201).json({ verification: verif });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Verification failed.' });
    }
  });

  // ---- RIDER DASHBOARD ----
  app.get('/api/rider/tasks', requireAuth, requireRole('rider'), (req: AuthedRequest, res) => {
    res.json({ tasks: store.getOrdersForUser(req.auth!.profile) });
  });

  app.post('/api/rider/tasks/:orderId/update', requireAuth, requireRole('rider'), async (req: AuthedRequest, res) => {
    try {
      const { action, deliveryProofNote, deliveryProofPhotoUrl } = req.body ?? {};
      const order = store.updateRiderTask(
        req.auth!.profile.id,
        String(req.params.orderId),
        action,
        deliveryProofNote,
        deliveryProofPhotoUrl,
      );
      await syncOrderToSupabase(order);
      res.json({ order });
    } catch (err) {
      const statusCode = (err as Error & { statusCode?: number }).statusCode || 400;
      res.status(statusCode).json({ error: err instanceof Error ? err.message : 'Rider update failed.' });
    }
  });

  // ---- ADMIN DASHBOARD ----
  app.get('/api/admin/overview', requireAuth, requireRole('admin'), (_req, res) => {
    res.json(store.getAdminOverview());
  });

  app.post('/api/admin/verifications/:id/review', requireAuth, requireRole('admin'), (req, res) => {
    try {
      const { status, adminNote = '' } = req.body ?? {};
      const verif = store.reviewSellerVerification(
        String(req.params.id),
        status as VerificationStatus,
        String(adminNote),
      );
      res.json({ verification: verif });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Review failed.' });
    }
  });

  app.post('/api/admin/complaints/:id/resolve', requireAuth, requireRole('admin'), (req, res) => {
    try {
      const { resolution, adminNotes = '' } = req.body ?? {};
      const complaint = store.resolveComplaint(
        String(req.params.id),
        resolution as ComplaintResolution,
        String(adminNotes),
      );
      res.json({ complaint });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Resolution failed.' });
    }
  });

  app.post('/api/admin/users/:id/suspend', requireAuth, requireRole('admin'), (req, res) => {
    try {
      const user = store.toggleSuspendUser(String(req.params.id), Boolean(req.body?.suspended));
      res.json({ user });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Action failed.' });
    }
  });

  // ---- VITE DEV MIDDLEWARE OR PRODUCTION DIST ----
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    const assetsImagesPath = path.resolve(process.cwd(), 'src/assets/images');
    app.use('/src/assets/images', express.static(assetsImagesPath));
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`FISHPICK full-stack server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FISHPICK server:', err);
  process.exit(1);
});
