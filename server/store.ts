import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  computeFreshnessDecay,
  generateCalibratedFishPieces,
  isWithinComplaintWindow,
} from '../src/shared/pricing.ts';
import {
  isPendingOrderStatus,
  isValidSellerStatusTransition,
} from '../src/shared/orderStatus.ts';
import type {
  CartItem,
  CartItemExpanded,
  CleaningOption,
  Complaint,
  ComplaintReason,
  ComplaintResolution,
  CutMode,
  DeliveryMethod,
  FishPiece,
  FishSizeType,
  FreshnessAssessment,
  Listing,
  ListingMedia,
  ListingWithDetails,
  NegotiationMessage,
  NotificationItem,
  Order,
  OrderItem,
  OrderStatus,
  OrderWithDetails,
  PackingProof,
  PaymentRecord,
  PieceReservation,
  Profile,
  Rating,
  RiderAssignment,
  RiderProfile,
  SavedAddress,
  Seller,
  SellerVerification,
  SpeciesTemplate,
  UserRole,
  VerificationStatus,
} from '../src/shared/types.ts';
import { broadcastEvent } from './realtime.ts';
import { paymentGatewayAdapter } from './services.ts';

interface StoredProfile extends Profile {
  passwordHash: string;
  passwordSalt: string;
}

interface DatabaseState {
  profiles: StoredProfile[];
  sellers: Seller[];
  riderProfiles: RiderProfile[];
  listings: Listing[];
  listingMedia: ListingMedia[];
  fishPieces: FishPiece[];
  orders: Order[];
  orderItems: OrderItem[];
  cartItems: CartItem[];
  sellerVerifications: SellerVerification[];
  ratings: Rating[];
  complaints: Complaint[];
  packingProofs: PackingProof[];
  riderAssignments: RiderAssignment[];
  negotiations: NegotiationMessage[];
  paymentRecords: PaymentRecord[];
  pieceReservations: PieceReservation[];
  notifications: NotificationItem[];
}

interface SessionRecord {
  token: string;
  userId: string;
  createdAt: number;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'fishpick-db.json');
const RESERVATION_TTL_MS = 15 * 60 * 1000;

export const DEMO_PASSWORD = 'fishpick123';

function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 32).toString('hex');
  return { hash: derived, salt: actualSalt };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 32);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(5).toString('hex')}`;
}

export function sanitizeProfile(p: StoredProfile): Profile {
  const { passwordHash: _h, passwordSalt: _s, ...pub } = p;
  return pub;
}

export function validateMediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith('/src/assets/images/')) return trimmed;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) return trimmed;
  if (/^data:video\/(webm|mp4);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) return trimmed;
  return null;
}

export function validateModelUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (/^(\/|https:\/\/)[^\s"'<>]+\.(glb|gltf)(\?[^\s"'<>]*)?$/i.test(trimmed)) {
    return trimmed;
  }
  return null;
}

function createInitialSeedState(): DatabaseState {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3_600_000).toISOString();
  const hoursFromNow = (h: number) => new Date(now + h * 3_600_000).toISOString();

  const mkUser = (
    id: string,
    fullName: string,
    email: string,
    phone: string,
    role: UserRole,
    savedAddresses: SavedAddress[] = [],
  ): StoredProfile => {
    const { hash, salt } = hashPassword(DEMO_PASSWORD);
    return {
      id,
      fullName,
      email,
      phone,
      role,
      suspended: false,
      savedAddresses,
      savedSellerIds: role === 'buyer' ? ['seller-1'] : [],
      createdAt: hoursAgo(48),
      passwordHash: hash,
      passwordSalt: salt,
    };
  };

  const profiles: StoredProfile[] = [
    mkUser('user-buyer-1', 'Ananya Rao', 'buyer@fishpick.in', '+91 98450 22101', 'buyer', [
      {
        id: 'addr-1',
        label: 'Home (Kadri)',
        address: 'Flat 302, Coral Residency, Kadri Temple Road',
        area: 'Kadri',
        landmark: 'Near Kadri Park Gate',
        lat: 12.8886,
        lng: 74.856,
      },
    ]),
    mkUser('user-buyer-2', 'Rohan Shetty', 'buyer2@fishpick.in', '+91 98450 33202', 'buyer', [
      {
        id: 'addr-2',
        label: 'Home (Bejai)',
        address: '14-2-91, Bejai Kapikad Cross Road',
        area: 'Bejai',
        landmark: 'Opposite Bejai Church',
        lat: 12.8878,
        lng: 74.8412,
      },
    ]),
    mkUser('user-seller-1', 'Harish Mogaveera', 'seller@fishpick.in', '+91 94481 55110', 'seller'),
    mkUser('user-seller-2', 'Prashanth Kotian', 'seller2@fishpick.in', '+91 94481 66220', 'seller'),
    mkUser('user-rider-1', 'Karthik Poojary', 'rider@fishpick.in', '+91 97412 88900', 'rider'),
    mkUser('user-admin-1', 'Divya Naik', 'admin@fishpick.in', '+91 824 2420100', 'admin'),
  ];

  const sellers: Seller[] = [
    {
      id: 'seller-1',
      userId: 'user-seller-1',
      verified: true,
      verificationStatus: 'approved',
      businessName: 'Mogaveera Fresh Catch · Bunder',
      fishermanDetails: '3rd-generation coastal purse-seine & hook-and-line crew operating out of Old Port Bunder, Mangalore.',
      boatRegistration: 'KA-01-MM-4821 (Demo)',
      locationLat: 12.8615,
      locationLng: 74.8325,
      area: 'Bunder Harbour',
      address: 'Jetty 3, Bunder Fishing Harbour, Mangalore 575001',
      rating: 4.9,
      ratingCount: 48,
      createdAt: hoursAgo(120),
    },
    {
      id: 'seller-2',
      userId: 'user-seller-2',
      verified: true,
      verificationStatus: 'approved',
      businessName: 'Panambur Dawn Boat Catch',
      fishermanDetails: 'Small-boat day fishermen landing hook-caught Kingfish, Tuna and Pomfret every morning at 5:30 AM.',
      boatRegistration: 'KA-01-MM-7194 (Demo)',
      locationLat: 12.9502,
      locationLng: 74.8058,
      area: 'Panambur Harbour',
      address: 'North Wharf Stall 7, Panambur, Mangalore 575010',
      rating: 4.7,
      ratingCount: 29,
      createdAt: hoursAgo(96),
    },
  ];

  const sellerVerifications: SellerVerification[] = [
    {
      id: 'verif-1',
      sellerId: 'seller-1',
      userId: 'user-seller-1',
      businessName: 'Mogaveera Fresh Catch · Bunder',
      phone: '+91 94481 55110',
      address: 'Jetty 3, Bunder Fishing Harbour, Mangalore',
      area: 'Bunder Harbour',
      fishermanDetails: 'Licensed coastal fisherman · Karnataka Fisheries ID (Demo)',
      documentSummary: 'Demo Fisheries Co-op Card + Harbour Pass verified',
      status: 'approved',
      adminNote: 'Approved for hackathon demo.',
      isDemoData: true,
      submittedAt: hoursAgo(110),
      reviewedAt: hoursAgo(105),
    },
    {
      id: 'verif-2',
      sellerId: 'seller-2',
      userId: 'user-seller-2',
      businessName: 'Panambur Dawn Boat Catch',
      phone: '+91 94481 66220',
      address: 'North Wharf Stall 7, Panambur, Mangalore',
      area: 'Panambur Harbour',
      fishermanDetails: 'Renewal verification submitted for deep-sea Tuna boat permit (Demo)',
      documentSummary: 'Boat Registration KA-01-MM-7194 + Ice-Box Hygiene Photo (Demo)',
      status: 'pending',
      adminNote: '',
      isDemoData: true,
      submittedAt: hoursAgo(4),
    },
  ];

  const riderProfiles: RiderProfile[] = [
    {
      id: 'rider-1',
      userId: 'user-rider-1',
      fullName: 'Karthik Poojary',
      phone: '+91 97412 88900',
      vehicleNumber: 'KA-19-HE-4412',
      area: 'Bunder – Kadri – Bejai Corridor',
      active: true,
      createdAt: hoursAgo(72),
    },
  ];

  const mkAssessment = (grade: 'A' | 'B' | 'C', note: string): FreshnessAssessment => ({
    grade,
    confidenceScore: grade === 'A' ? 0.94 : grade === 'B' ? 0.85 : 0.74,
    explanation: note,
    mode: 'demo_rule_engine',
    disclaimer: 'Mock AI demo freshness assessment — not an official food-safety certification.',
    evaluatedAt: hoursAgo(1.2),
  });

  const listings: Listing[] = [
    {
      id: 'listing-kingfish-1',
      sellerId: 'seller-1',
      species: 'kingfish',
      fishName: 'Wild Indian Kingfish (Surmai)',
      localName: 'Anjal / Surmai',
      sizeType: 'big',
      totalWeightKg: 8.0,
      confirmedWeightKg: 8.0,
      availableWeightKg: 6.3,
      lengthCm: 98,
      girthCm: 46,
      basePricePerKg: 880,
      currentPricePerKg: 880,
      minimumPricePerKg: 740,
      freshnessGrade: 'A',
      freshnessAssessment: mkAssessment(
        'A',
        'Simulated Demo AI Check: Crystal-clear convex eye, deep crimson gills, tight metallic silver scales, and firm elastic belly captured 1.5 hours post-landing.',
      ),
      catchTime: hoursAgo(1.5),
      freshnessWindowHours: 6,
      freshnessWindowEnd: hoursFromNow(4.5),
      expiryAction: 'close',
      listingStatus: 'active',
      defaultCutMode: 'curry_cut',
      supportedCutModes: ['curry_cut', 'fry_cut', 'boneless_fillet'],
      imageUrl: '/src/assets/images/fish_kingfish_surmai_1797225829608.jpg',
      catchLocation: 'Arabian Sea · 14 nm off Bunder, Mangalore',
      description:
        'Line-caught morning 8 kg Mangalore Anjal (Kingfish). Pick your exact horizontal cross-section darne steaks in 3D — cut and cleaned strictly after your order arrives.',
      isDemoPrice: true,
      createdAt: hoursAgo(1.4),
    },
    {
      id: 'listing-seer-2',
      sellerId: 'seller-1',
      species: 'seer',
      fishName: 'Mangalore Seer Fish (Vanjaram)',
      localName: 'Anjal / Neymeen',
      sizeType: 'big',
      totalWeightKg: 6.0,
      confirmedWeightKg: 6.0,
      availableWeightKg: 6.0,
      lengthCm: 86,
      girthCm: 41,
      basePricePerKg: 920,
      currentPricePerKg: 920,
      minimumPricePerKg: 780,
      freshnessGrade: 'A',
      freshnessAssessment: mkAssessment(
        'A',
        'Simulated Demo AI Check: Bright glossy skin, clean translucent eye lens, and pristine gill filaments verified via live harbour capture.',
      ),
      catchTime: hoursAgo(1.8),
      freshnessWindowHours: 6,
      freshnessWindowEnd: hoursFromNow(4.2),
      expiryAction: 'close',
      listingStatus: 'active',
      defaultCutMode: 'fry_cut',
      supportedCutModes: ['curry_cut', 'fry_cut', 'boneless_fillet'],
      imageUrl: '/src/assets/images/fish_seer_vanjaram_1797225829904.jpg',
      catchLocation: 'Ullal–Bunder Coastal Reef, Mangalore',
      description:
        'Prime 6 kg Vanjaram / Seer Fish ideal for crispy Mangalore Rava Tawa Fry or Mangalorean Curry. Choose thin fry slices or thick curry darne steaks directly on the 3D fish.',
      isDemoPrice: true,
      createdAt: hoursAgo(1.6),
    },
    {
      id: 'listing-tuna-3',
      sellerId: 'seller-2',
      species: 'tuna',
      fishName: 'Yellowfin Tuna (Kera)',
      localName: 'Kera / Gedde',
      sizeType: 'big',
      totalWeightKg: 12.0,
      confirmedWeightKg: 12.0,
      availableWeightKg: 12.0,
      lengthCm: 112,
      girthCm: 58,
      basePricePerKg: 640,
      currentPricePerKg: 640,
      minimumPricePerKg: 520,
      freshnessGrade: 'A',
      freshnessAssessment: mkAssessment(
        'A',
        'Simulated Demo AI Check: Rich iridescent cobalt dorsal sheen, intact golden finlets, and firm chilled core temperature.',
      ),
      catchTime: hoursAgo(2.0),
      freshnessWindowHours: 6,
      freshnessWindowEnd: hoursFromNow(4.0),
      expiryAction: 'day_old',
      listingStatus: 'active',
      defaultCutMode: 'curry_cut',
      supportedCutModes: ['curry_cut', 'fry_cut', 'boneless_fillet'],
      imageUrl: '/src/assets/images/fish_yellowfin_tuna_1797225831952.jpg',
      catchLocation: 'Deep Sea · Off Panambur Harbour, Mangalore',
      description:
        'Whole 12 kg hook-caught Yellowfin Tuna with rich ruby-red meaty loins. Share this giant catch with Mangalore neighbours by claiming only the exact 3D steaks you need.',
      isDemoPrice: true,
      createdAt: hoursAgo(1.8),
    },
    {
      id: 'listing-sardine-4',
      sellerId: 'seller-1',
      species: 'sardine',
      fishName: 'Mangalore Oil Sardines (Bhootai)',
      localName: 'Bhootai / Mathi',
      sizeType: 'small',
      totalWeightKg: 2.0,
      confirmedWeightKg: 2.0,
      availableWeightKg: 2.0,
      lengthCm: 17,
      girthCm: 9,
      basePricePerKg: 240,
      currentPricePerKg: 240,
      minimumPricePerKg: 190,
      freshnessGrade: 'A',
      freshnessAssessment: mkAssessment(
        'A',
        'Simulated Demo AI Check: Shimmering blue-green oil-rich backs, unbroken silver scales, and firm bellies from early morning haul.',
      ),
      catchTime: hoursAgo(1.2),
      freshnessWindowHours: 6,
      freshnessWindowEnd: hoursFromNow(4.8),
      expiryAction: 'close',
      listingStatus: 'active',
      defaultCutMode: 'curry_cut',
      supportedCutModes: ['curry_cut'],
      imageUrl: '/src/assets/images/fish_oil_sardine_1797225830723.jpg',
      catchLocation: 'Bunder Coastal Nets, Mangalore',
      description:
        'Authentic silver-bellied Mangalore Bhootai (Oil Sardines) packed fresh on crushed ice. Order 500g, 1kg, 2kg or custom weight, whole or cleaned.',
      isDemoPrice: true,
      createdAt: hoursAgo(1.1),
    },
    {
      id: 'listing-mackerel-5',
      sellerId: 'seller-1',
      species: 'mackerel',
      fishName: 'Indian Mackerel (Bangude)',
      localName: 'Bangude / Ayala',
      sizeType: 'medium',
      totalWeightKg: 4.0,
      confirmedWeightKg: 4.0,
      availableWeightKg: 4.0,
      lengthCm: 24,
      girthCm: 14,
      basePricePerKg: 360,
      currentPricePerKg: 360,
      minimumPricePerKg: 290,
      freshnessGrade: 'A',
      freshnessAssessment: mkAssessment(
        'A',
        'Simulated Demo AI Check: Crisp dark dorsal striping, bright red gills, and taut glossy skin verified at landing.',
      ),
      catchTime: hoursAgo(2.2),
      freshnessWindowHours: 6,
      freshnessWindowEnd: hoursFromNow(3.8),
      expiryAction: 'close',
      listingStatus: 'active',
      defaultCutMode: 'curry_cut',
      supportedCutModes: ['curry_cut', 'fry_cut'],
      imageUrl: '/src/assets/images/fish_indian_mackerel_1797225832245.jpg',
      catchLocation: 'Bunder Harbour Boats, Mangalore',
      description:
        'Plump, glossy Mangalore Bangude perfect for Pulimunchi curry or stuffed Tawa masala fry. Cleaned to order right before rider pickup.',
      isDemoPrice: true,
      createdAt: hoursAgo(2.0),
    },
    {
      id: 'listing-pomfret-6',
      sellerId: 'seller-2',
      species: 'pomfret',
      fishName: 'Silver Pomfret (Manji)',
      localName: 'Manji / Paplet',
      sizeType: 'medium',
      totalWeightKg: 3.0,
      confirmedWeightKg: 3.0,
      availableWeightKg: 3.0,
      lengthCm: 28,
      girthCm: 22,
      basePricePerKg: 1150,
      currentPricePerKg: 1093,
      minimumPricePerKg: 980,
      freshnessGrade: 'B',
      freshnessAssessment: mkAssessment(
        'B',
        'Simulated Demo AI Check: Clean pearlescent silver skin and mild catch age (3.4h) qualify as Grade B with automatic freshness-adjusted pricing.',
      ),
      catchTime: hoursAgo(3.4),
      freshnessWindowHours: 6,
      freshnessWindowEnd: hoursFromNow(2.6),
      expiryAction: 'day_old',
      listingStatus: 'active',
      defaultCutMode: 'curry_cut',
      supportedCutModes: ['curry_cut', 'fry_cut'],
      imageUrl: '/src/assets/images/fish_silver_pomfret_1797225832010.jpg',
      catchLocation: 'Panambur Coastal Waters, Mangalore',
      description:
        'Delicate diamond-shaped Silver Pomfret prized across coastal Karnataka. Available whole-cleaned for tandoor/rava fry or sliced for curry.',
      isDemoPrice: true,
      createdAt: hoursAgo(3.2),
    },
    {
      id: 'listing-ladyfish-7',
      sellerId: 'seller-2',
      species: 'lady_fish',
      fishName: 'Mangalore Lady Fish (Kane)',
      localName: 'Kane / Nogale',
      sizeType: 'medium',
      totalWeightKg: 2.4,
      confirmedWeightKg: 2.4,
      availableWeightKg: 2.4,
      lengthCm: 32,
      girthCm: 13,
      basePricePerKg: 760,
      currentPricePerKg: 760,
      minimumPricePerKg: 650,
      freshnessGrade: 'A',
      freshnessAssessment: mkAssessment(
        'A',
        'Simulated Demo AI Check: Translucent pearlescent cream-silver body, crystal clear eyes, and crisp coastal sweetness verified at Panambur landing.',
      ),
      catchTime: hoursAgo(1.4),
      freshnessWindowHours: 6,
      freshnessWindowEnd: hoursFromNow(4.6),
      expiryAction: 'close',
      listingStatus: 'active',
      defaultCutMode: 'curry_cut',
      supportedCutModes: ['curry_cut', 'fry_cut'],
      imageUrl: '/src/assets/images/fish_kingfish_surmai_1797225829608.jpg',
      catchLocation: 'Panambur Shallow Sandbanks, Mangalore',
      description:
        'Prized coastal Mangalore Kane (Lady Fish) famous for crisp rava fry. Inspect and slice individual cross-sections in 3D or order by weight.',
      isDemoPrice: true,
      createdAt: hoursAgo(1.3),
    },
  ];

  // Generate 3D calibrated cross-section pieces for ALL marketplace fish listings
  const fishPieces: FishPiece[] = [];
  for (const lst of listings) {
    const pieces = generateCalibratedFishPieces({
      listingId: lst.id,
      species: lst.species,
      cutMode: lst.defaultCutMode,
      lengthCm: lst.lengthCm,
      girthCm: lst.girthCm,
      confirmedWeightKg: lst.confirmedWeightKg,
      pricePerKg: lst.currentPricePerKg,
    });
    fishPieces.push(...pieces);
  }

  // Mark Pieces 4 & 5 on Kingfish as sold to Buyer 2 (Rohan Shetty) to showcase live multi-buyer group sharing
  const demoOrderId = 'ord-demo-1001';
  const kingfishPieces = fishPieces.filter((p) => p.listingId === 'listing-kingfish-1');
  const soldPieces = [kingfishPieces[3], kingfishPieces[4]].filter(Boolean);
  for (const p of soldPieces) {
    p.availabilityStatus = 'sold';
    p.reservedByUserId = 'user-buyer-2';
    p.reservedByName = 'Rohan Shetty';
    p.orderId = demoOrderId;
  }
  const soldGrams = soldPieces.reduce((sum, p) => sum + p.estimatedWeightGrams, 0);
  const soldPrice = soldPieces.reduce((sum, p) => sum + p.priceInr, 0);
  listings[0].availableWeightKg = Math.max(0, Number(((8000 - soldGrams) / 1000).toFixed(2)));

  // Seed live capture evidence metadata for all 6 listings
  const listingMedia: ListingMedia[] = [];
  for (const lst of listings) {
    const types: ListingMedia['evidenceType'][] = ['eye', 'gills', 'skin', 'belly', 'live_video'];
    for (const evType of types) {
      listingMedia.push({
        id: `med-${lst.id}-${evType}`,
        listingId: lst.id,
        evidenceType: evType,
        storagePath: lst.imageUrl,
        capturedAt: lst.catchTime,
        latitude: lst.sellerId === 'seller-1' ? 12.8615 : 12.9502,
        longitude: lst.sellerId === 'seller-1' ? 74.8325 : 74.8058,
        sellerId: lst.sellerId,
        isDemoCapture: true,
      });
    }
  }

  const orders: Order[] = [
    {
      id: demoOrderId,
      buyerId: 'user-buyer-2',
      buyerName: 'Rohan Shetty',
      buyerPhone: '+91 98450 33202',
      sellerId: 'seller-1',
      sellerName: 'Mogaveera Fresh Catch · Bunder',
      orderCode: 'FP-MNG-1001',
      subtotalInr: soldPrice,
      deliveryFeeInr: 40,
      totalAmountInr: soldPrice + 40,
      deliveryAddress: '14-2-91, Bejai Kapikad Cross Road',
      deliveryArea: 'Bejai',
      deliveryLandmark: 'Opposite Bejai Church',
      deliveryInstructions: 'Keep chilled with crushed ice pack',
      deliveryMethod: 'home_delivery',
      orderStatus: 'ready_for_pickup',
      paymentStatus: 'held',
      estimatedTotalGrams: soldGrams,
      actualTotalGrams: soldGrams + 25,
      deliveredAt: null,
      deliveryConfirmedAt: null,
      createdAt: hoursAgo(0.8),
      updatedAt: hoursAgo(0.25),
    },
  ];

  const orderItems: OrderItem[] = soldPieces.map((p, i) => ({
    id: `oi-demo-${i + 1}`,
    orderId: demoOrderId,
    listingId: 'listing-kingfish-1',
    fishName: 'Wild Indian Kingfish (Surmai)',
    species: 'kingfish',
    sizeType: 'big',
    pieceId: p.id,
    pieceLabel: `Piece #${p.pieceNumber} · ${p.zoneName}`,
    quantityGrams: p.estimatedWeightGrams,
    cleaningOption: 'curry_cut',
    priceInr: p.priceInr,
  }));

  const packingProofs: PackingProof[] = [
    {
      id: 'pack-demo-1',
      orderId: demoOrderId,
      sellerId: 'seller-1',
      scalePhotoUrl: '/src/assets/images/fish_seer_vanjaram_1797225829904.jpg',
      piecesPhotoUrl: '/src/assets/images/fish_kingfish_surmai_1797225829608.jpg',
      packingVideoUrl: null,
      actualWeightGrams: soldGrams + 25,
      estimatedWeightGrams: soldGrams,
      orderCodeVisible: true,
      notes: 'Cut fresh to 68mm darne thickness, scaled and ice-packed with order slip FP-MNG-1001.',
      createdAt: hoursAgo(0.3),
    },
  ];

  const riderAssignments: RiderAssignment[] = [
    {
      id: 'ra-demo-1',
      orderId: demoOrderId,
      riderId: 'rider-1',
      riderName: 'Karthik Poojary',
      riderPhone: '+91 97412 88900',
      pickupAddress: 'Jetty 3, Bunder Fishing Harbour, Mangalore 575001',
      deliveryAddress: '14-2-91, Bejai Kapikad Cross Road, Bejai (Opp. Bejai Church)',
      status: 'assigned',
      deliveryProofNote: null,
      deliveryProofPhotoUrl: null,
      pickedUpAt: null,
      deliveredAt: null,
      createdAt: hoursAgo(0.25),
    },
  ];

  const paymentRecords: PaymentRecord[] = [
    paymentGatewayAdapter.createHeldPayment({
      id: 'pay-demo-1',
      orderId: demoOrderId,
      buyerId: 'user-buyer-2',
      sellerId: 'seller-1',
      amountInr: soldPrice + 40,
    }),
  ];

  const ratings: Rating[] = [
    {
      id: 'rat-demo-1',
      orderId: 'ord-hist-990',
      buyerId: 'user-buyer-1',
      buyerName: 'Ananya Rao',
      sellerId: 'seller-1',
      freshnessScore: 5,
      weightAccuracyScore: 5,
      packagingScore: 5,
      sellerExperienceScore: 5,
      overallScore: 5,
      comment: 'Picked center steaks #4 and #5 on the 3D Kingfish — arrived ice-cold from Bunder Harbour within 40 minutes!',
      createdAt: hoursAgo(26),
    },
    {
      id: 'rat-demo-2',
      orderId: 'ord-hist-991',
      buyerId: 'user-buyer-2',
      buyerName: 'Rohan Shetty',
      sellerId: 'seller-2',
      freshnessScore: 5,
      weightAccuracyScore: 4,
      packagingScore: 5,
      sellerExperienceScore: 5,
      overallScore: 4.8,
      comment: 'Loved seeing the scale photo with our order slip before delivery. Zero middlemen and genuinely fresh Mangalore catch.',
      createdAt: hoursAgo(18),
    },
  ];

  const complaints: Complaint[] = [
    {
      id: 'cmp-demo-1',
      orderId: 'ord-hist-985',
      orderCode: 'FP-MNG-0985',
      buyerId: 'user-buyer-1',
      buyerName: 'Ananya Rao',
      sellerId: 'seller-2',
      reason: 'damaged_packaging',
      description: 'Outer ice sleeve had a small tear during monsoon transit; fish quality itself was fine.',
      requestedAction: 'refund',
      evidenceUrl: null,
      status: 'open',
      resolution: 'pending',
      adminNotes: '',
      createdAt: hoursAgo(3),
      resolvedAt: null,
    },
  ];

  return {
    profiles,
    sellers,
    riderProfiles,
    listings,
    listingMedia,
    fishPieces,
    orders,
    orderItems,
    cartItems: [],
    sellerVerifications,
    ratings,
    complaints,
    packingProofs,
    riderAssignments,
    negotiations: [],
    paymentRecords,
    pieceReservations: [],
    notifications: [],
  };
}

export class FishPickStore {
  private state: DatabaseState;
  private sessions = new Map<string, SessionRecord>();
  private readonly persistToDisk: boolean;

  constructor(options?: { persistToDisk?: boolean }) {
    this.persistToDisk = options?.persistToDisk ?? true;
    this.state = this.loadOrSeed();
    this.reconcileFreshnessAndReservations();
  }

  private loadOrSeed(): DatabaseState {
    if (this.persistToDisk) {
      try {
        if (fs.existsSync(DB_FILE)) {
          const raw = fs.readFileSync(DB_FILE, 'utf-8');
          const parsed = JSON.parse(raw) as DatabaseState;
          if (parsed && Array.isArray(parsed.listings) && parsed.listings.length >= 6) {
            return parsed;
          }
        }
      } catch {
        // Corrupted or missing file -> re-seed cleanly
      }
    }
    const fresh = createInitialSeedState();
    this.persistState(fresh);
    return fresh;
  }

  private persistState(target: DatabaseState = this.state): void {
    if (!this.persistToDisk) return;
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const tmp = `${DB_FILE}.${process.pid}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(target, null, 2), 'utf-8');
      fs.renameSync(tmp, DB_FILE);
    } catch (err) {
      console.error('Persist error:', err);
    }
  }

  /**
   * Backend authoritative time check:
   * - Releases expired temporary piece reservations
   * - Updates freshness-decayed prices clamped to seller minimumPricePerKg
   * - Marks expired listings as 'expired' or 'day_old'
   */
  public reconcileFreshnessAndReservations(): void {
    const now = Date.now();
    let changed = false;

    // 1. Release expired temporary reservations
    const activeReservations: PieceReservation[] = [];
    for (const res of this.state.pieceReservations) {
      if (new Date(res.expiresAt).getTime() <= now) {
        const piece = this.state.fishPieces.find((p) => p.id === res.pieceId);
        if (piece && piece.availabilityStatus === 'reserved') {
          piece.availabilityStatus = 'available';
          piece.reservedByUserId = null;
          piece.reservedByName = null;
          piece.reservationExpiresAt = null;
          changed = true;
        }
      } else {
        activeReservations.push(res);
      }
    }
    if (activeReservations.length !== this.state.pieceReservations.length) {
      this.state.pieceReservations = activeReservations;
      changed = true;
    }

    // 2. Enforce server-time freshness window & dynamic price decay
    for (const lst of this.state.listings) {
      if (lst.listingStatus === 'sold_out' || lst.listingStatus === 'closed') continue;

      const decay = computeFreshnessDecay({
        basePricePerKg: lst.basePricePerKg,
        minimumPricePerKg: lst.minimumPricePerKg,
        freshnessGrade: lst.freshnessGrade,
        catchTimeIso: lst.catchTime,
        freshnessWindowEndIso: lst.freshnessWindowEnd,
        nowMs: now,
      });

      if (decay.isExpired && lst.listingStatus === 'active') {
        lst.listingStatus = lst.expiryAction === 'day_old' ? 'day_old' : 'expired';
        lst.currentPricePerKg = lst.minimumPricePerKg;
        changed = true;
      } else if (!decay.isExpired && lst.currentPricePerKg !== decay.currentPricePerKg) {
        lst.currentPricePerKg = decay.currentPricePerKg;
        // Re-sync available piece prices with updated currentPricePerKg
        for (const p of this.state.fishPieces) {
          if (p.listingId === lst.id && p.availabilityStatus === 'available') {
            p.priceInr = Math.round((p.estimatedWeightGrams / 1000) * lst.currentPricePerKg * p.zoneMultiplier);
          }
        }
        changed = true;
      }
    }

    if (changed) {
      this.persistState();
    }
  }

  // ---- AUTH & SESSIONS ----

  public getDemoAccounts(): Array<{ email: string; fullName: string; role: UserRole; label: string }> {
    return [
      { email: 'buyer@fishpick.in', fullName: 'Ananya Rao', role: 'buyer', label: 'Buyer 1 · Kadri' },
      { email: 'buyer2@fishpick.in', fullName: 'Rohan Shetty', role: 'buyer', label: 'Buyer 2 · Bejai' },
      { email: 'seller@fishpick.in', fullName: 'Harish Mogaveera', role: 'seller', label: 'Verified Fisherman · Bunder' },
      { email: 'seller2@fishpick.in', fullName: 'Prashanth Kotian', role: 'seller', label: 'Seller · Panambur' },
      { email: 'rider@fishpick.in', fullName: 'Karthik Poojary', role: 'rider', label: 'Cold-Chain Rider' },
      { email: 'admin@fishpick.in', fullName: 'Divya Naik', role: 'admin', label: 'Platform Admin' },
    ];
  }

  public login(email: string, password: string): { token: string; profile: Profile; seller: Seller | null } | null {
    const normalized = email.trim().toLowerCase();
    const user = this.state.profiles.find((p) => p.email.toLowerCase() === normalized);
    if (!user || user.suspended) return null;
    if (!verifyPassword(password, user.passwordSalt, user.passwordHash)) return null;

    const token = crypto.randomBytes(24).toString('hex');
    this.sessions.set(token, { token, userId: user.id, createdAt: Date.now() });
    const seller = this.state.sellers.find((s) => s.userId === user.id) ?? null;
    return { token, profile: sanitizeProfile(user), seller };
  }

  public register(params: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    role: 'buyer' | 'seller' | 'rider';
    businessName?: string;
    area?: string;
    address?: string;
    fishermanDetails?: string;
  }): { token: string; profile: Profile; seller: Seller | null } {
    const normalized = params.email.trim().toLowerCase();
    if (this.state.profiles.some((p) => p.email.toLowerCase() === normalized)) {
      throw new Error('An account with this email already exists.');
    }

    // Security: self-registration can NEVER create an admin role
    const safeRole: UserRole =
      params.role === 'seller' || params.role === 'rider' ? params.role : 'buyer';

    const { hash, salt } = hashPassword(params.password);
    const userId = makeId('user');
    const newProfile: StoredProfile = {
      id: userId,
      fullName: params.fullName.trim(),
      email: normalized,
      phone: params.phone.trim(),
      role: safeRole,
      suspended: false,
      savedAddresses: [],
      savedSellerIds: [],
      createdAt: new Date().toISOString(),
      passwordHash: hash,
      passwordSalt: salt,
    };
    this.state.profiles.push(newProfile);

    let seller: Seller | null = null;
    if (safeRole === 'seller') {
      seller = {
        id: makeId('seller'),
        userId,
        verified: false,
        verificationStatus: 'pending',
        businessName: (params.businessName || `${params.fullName}'s Coastal Catch`).trim(),
        fishermanDetails: (params.fishermanDetails || 'Local Mangalore fisherman').trim(),
        boatRegistration: 'Pending verification',
        locationLat: 12.8615,
        locationLng: 74.8325,
        area: params.area || 'Bunder Harbour',
        address: params.address || 'Bunder Harbour, Mangalore',
        rating: 5.0,
        ratingCount: 0,
        createdAt: new Date().toISOString(),
      };
      this.state.sellers.push(seller);

      this.state.sellerVerifications.unshift({
        id: makeId('verif'),
        sellerId: seller.id,
        userId,
        businessName: seller.businessName,
        phone: newProfile.phone,
        address: seller.address,
        area: seller.area,
        fishermanDetails: seller.fishermanDetails,
        documentSummary: 'Submitted on registration — awaiting admin check',
        status: 'pending',
        adminNote: '',
        isDemoData: false,
        submittedAt: new Date().toISOString(),
      });
    } else if (safeRole === 'rider') {
      this.state.riderProfiles.push({
        id: makeId('rider'),
        userId,
        fullName: newProfile.fullName,
        phone: newProfile.phone,
        vehicleNumber: 'KA-19-DEMO',
        area: params.area || 'Mangalore City',
        active: true,
        createdAt: new Date().toISOString(),
      });
    }

    this.persistState();
    const token = crypto.randomBytes(24).toString('hex');
    this.sessions.set(token, { token, userId, createdAt: Date.now() });
    return { token, profile: sanitizeProfile(newProfile), seller };
  }

  public getSessionUser(token: string | undefined): { profile: Profile; seller: Seller | null } | null {
    if (!token) return null;
    const sess = this.sessions.get(token);
    if (!sess) return null;
    const user = this.state.profiles.find((p) => p.id === sess.userId);
    if (!user || user.suspended) return null;
    const seller = this.state.sellers.find((s) => s.userId === user.id) ?? null;
    return { profile: sanitizeProfile(user), seller };
  }

  public logout(token: string | undefined): void {
    if (token) this.sessions.delete(token);
  }

  // ---- LISTINGS & 3D PIECES ----

  private hydrateListing(lst: Listing): ListingWithDetails {
    const seller = this.state.sellers.find((s) => s.id === lst.sellerId)!;
    this.ensureCutModePieces(lst, lst.defaultCutMode);
    const pieces = this.state.fishPieces
      .filter((p) => p.listingId === lst.id && p.cutMode === lst.defaultCutMode)
      .sort((a, b) => a.pieceNumber - b.pieceNumber);
    const media = this.state.listingMedia.filter((m) => m.listingId === lst.id);

    const claimed = pieces.filter((p) => p.availabilityStatus !== 'available');
    const uniqueBuyers = new Set(claimed.map((p) => p.reservedByUserId).filter(Boolean));
    const groupStats: ListingWithDetails['groupStats'] = {
      totalPieces: pieces.length,
      claimedPieces: claimed.length,
      remainingPieces: pieces.length - claimed.length,
      buyerCount: uniqueBuyers.size,
    };

    return {
      ...lst,
      seller,
      pieces,
      media,
      groupStats,
    };
  }

  public getListings(): ListingWithDetails[] {
    this.reconcileFreshnessAndReservations();
    return this.state.listings.map((l) => this.hydrateListing(l));
  }

  public getListingById(id: string, cutModeOverride?: CutMode): ListingWithDetails | null {
    this.reconcileFreshnessAndReservations();
    const lst = this.state.listings.find((l) => l.id === id);
    if (!lst) return null;

    const effectiveCutMode =
      cutModeOverride && lst.supportedCutModes.includes(cutModeOverride)
        ? cutModeOverride
        : lst.defaultCutMode;

    // Ensure calibrated 3D steak pieces exist for every marketplace species
    this.ensureCutModePieces(lst, effectiveCutMode);

    const seller = this.state.sellers.find((s) => s.id === lst.sellerId)!;
    const pieces = this.state.fishPieces
      .filter((p) => p.listingId === lst.id && p.cutMode === effectiveCutMode)
      .sort((a, b) => a.pieceNumber - b.pieceNumber);
    const media = this.state.listingMedia.filter((m) => m.listingId === lst.id);

    const claimed = pieces.filter((p) => p.availabilityStatus !== 'available');
    const uniqueBuyers = new Set(claimed.map((p) => p.reservedByUserId).filter(Boolean));

    return {
      ...lst,
      defaultCutMode: effectiveCutMode,
      seller,
      pieces,
      media,
      groupStats: {
        totalPieces: pieces.length,
        claimedPieces: claimed.length,
        remainingPieces: pieces.length - claimed.length,
        buyerCount: uniqueBuyers.size,
      },
    };
  }

  /**
   * Generates pieces for an alternate cut mode while faithfully mapping already reserved/sold
   * anatomical u-ranges onto overlapping slices so reserved/sold regions can never be double-sold!
   */
  private ensureCutModePieces(lst: Listing, cutMode: CutMode): FishPiece[] {
    const existing = this.state.fishPieces.filter(
      (p) => p.listingId === lst.id && p.cutMode === cutMode,
    );
    if (existing.length > 0) return existing;

    const generated = generateCalibratedFishPieces({
      listingId: lst.id,
      species: lst.species,
      cutMode,
      lengthCm: lst.lengthCm,
      girthCm: lst.girthCm,
      confirmedWeightKg: lst.confirmedWeightKg,
      pricePerKg: lst.currentPricePerKg,
    });

    // Propagate any already sold/reserved anatomical spans from other cut modes on this fish
    const claimedOther = this.state.fishPieces.filter(
      (p) => p.listingId === lst.id && p.availabilityStatus !== 'available',
    );
    for (const p of generated) {
      const overlap = claimedOther.find(
        (other) => Math.min(p.uEnd, other.uEnd) - Math.max(p.uStart, other.uStart) > 0.02,
      );
      if (overlap) {
        p.availabilityStatus = overlap.availabilityStatus;
        p.reservedByUserId = overlap.reservedByUserId;
        p.reservedByName = overlap.reservedByName;
        p.reservationExpiresAt = overlap.reservationExpiresAt;
        p.orderId = overlap.orderId;
      }
    }

    this.state.fishPieces.push(...generated);
    this.persistState();
    return generated;
  }

  public createListing(
    sellerUserId: string,
    payload: {
      species: SpeciesTemplate;
      fishName: string;
      localName: string;
      sizeType: FishSizeType;
      totalWeightKg: number;
      lengthCm: number;
      girthCm: number;
      pricePerKg: number;
      minimumPricePerKg: number;
      catchTime: string;
      freshnessWindowHours: number;
      catchLocation: string;
      description: string;
      defaultCutMode: CutMode;
      modelUrl?: string | null;
      freshnessAssessment: FreshnessAssessment;
      media: Array<{
        evidenceType: ListingMedia['evidenceType'];
        storagePath: string;
        capturedAt: string;
        latitude: number | null;
        longitude: number | null;
        isDemoCapture: boolean;
      }>;
    },
  ): ListingWithDetails {
    const seller = this.state.sellers.find((s) => s.userId === sellerUserId);
    if (!seller) {
      throw new Error('Seller profile not found.');
    }

    const listingId = makeId('listing');
    const catchMs = new Date(payload.catchTime || Date.now()).getTime();
    const windowHours = Math.max(1, Math.min(24, Number(payload.freshnessWindowHours) || 6));
    const windowEnd = new Date(catchMs + windowHours * 3_600_000).toISOString();

    const defaultPhotos: Record<SpeciesTemplate, string> = {
      kingfish: '/src/assets/images/fish_kingfish_surmai_1797225829608.jpg',
      seer: '/src/assets/images/fish_seer_vanjaram_1797225829904.jpg',
      tuna: '/src/assets/images/fish_yellowfin_tuna_1797225831952.jpg',
      rohu: '/src/assets/images/fish_kingfish_surmai_1797225829608.jpg',
      sardine: '/src/assets/images/fish_oil_sardine_1797225830723.jpg',
      mackerel: '/src/assets/images/fish_indian_mackerel_1797225832245.jpg',
      pomfret: '/src/assets/images/fish_silver_pomfret_1797225832010.jpg',
      lady_fish: '/src/assets/images/fish_kingfish_surmai_1797225829608.jpg',
      prawns: '/src/assets/images/fish_silver_pomfret_1797225832010.jpg',
    };

    const validatedMedia: ListingMedia[] = [];
    for (const m of payload.media) {
      const safeUrl = validateMediaUrl(m.storagePath);
      if (safeUrl) {
        validatedMedia.push({
          id: makeId('med'),
          listingId,
          evidenceType: m.evidenceType,
          storagePath: safeUrl,
          capturedAt: m.capturedAt || new Date().toISOString(),
          latitude: m.latitude,
          longitude: m.longitude,
          sellerId: seller.id,
          isDemoCapture: Boolean(m.isDemoCapture),
        });
      }
    }

    const coverPhoto =
      validatedMedia.find((m) => m.evidenceType === 'slice')?.storagePath ||
      validatedMedia.find((m) => m.evidenceType === 'skin')?.storagePath ||
      validatedMedia.find((m) => m.storagePath.startsWith('data:image/'))?.storagePath;
    const basePrice = Math.max(50, Math.round(payload.pricePerKg));
    const minPrice = Math.max(50, Math.min(basePrice, Math.round(payload.minimumPricePerKg)));

    const newListing: Listing = {
      id: listingId,
      sellerId: seller.id,
      species: payload.species,
      fishName: payload.fishName.trim(),
      localName: payload.localName.trim() || payload.fishName.trim(),
      sizeType: payload.sizeType,
      totalWeightKg: Math.max(0.5, Number(payload.totalWeightKg)),
      confirmedWeightKg: Math.max(0.5, Number(payload.totalWeightKg)),
      availableWeightKg: Math.max(0.5, Number(payload.totalWeightKg)),
      lengthCm: Math.max(12, Number(payload.lengthCm) || 80),
      girthCm: Math.max(8, Number(payload.girthCm) || 38),
      basePricePerKg: basePrice,
      currentPricePerKg: basePrice,
      minimumPricePerKg: minPrice,
      freshnessGrade: payload.freshnessAssessment.grade,
      freshnessAssessment: payload.freshnessAssessment,
      catchTime: new Date(catchMs).toISOString(),
      freshnessWindowHours: windowHours,
      freshnessWindowEnd: windowEnd,
      expiryAction: 'close',
      listingStatus: 'active',
      defaultCutMode: payload.sizeType === 'big' ? payload.defaultCutMode || 'curry_cut' : 'curry_cut',
      supportedCutModes:
        payload.sizeType === 'big'
          ? ['curry_cut', 'fry_cut', 'boneless_fillet']
          : ['curry_cut', 'fry_cut'],
      imageUrl: coverPhoto || defaultPhotos[payload.species] || defaultPhotos.kingfish,
      modelUrl: validateModelUrl(payload.modelUrl),
      catchLocation: payload.catchLocation.trim() || `${seller.area}, Mangalore`,
      description: payload.description.trim() || 'Freshly landed Mangalore catch, cleaned and packed after order.',
      isDemoPrice: true,
      createdAt: new Date().toISOString(),
    };

    this.state.listings.unshift(newListing);
    this.state.listingMedia.push(...validatedMedia);

    const pieces = generateCalibratedFishPieces({
      listingId: newListing.id,
      species: newListing.species,
      cutMode: newListing.defaultCutMode,
      lengthCm: newListing.lengthCm,
      girthCm: newListing.girthCm,
      confirmedWeightKg: newListing.confirmedWeightKg,
      pricePerKg: newListing.currentPricePerKg,
    });
    this.state.fishPieces.push(...pieces);

    this.persistState();
    broadcastEvent('listing_updated', { listingId: newListing.id });
    return this.hydrateListing(newListing);
  }

  public updateListingStockOrPrice(
    sellerUserId: string,
    listingId: string,
    updates: { availableWeightKg?: number; basePricePerKg?: number; minimumPricePerKg?: number; listingStatus?: Listing['listingStatus'] },
  ): ListingWithDetails {
    const seller = this.state.sellers.find((s) => s.userId === sellerUserId);
    const lst = this.state.listings.find((l) => l.id === listingId);
    if (!seller || !lst || lst.sellerId !== seller.id) {
      throw new Error('You do not have permission to edit this listing.');
    }

    if (typeof updates.availableWeightKg === 'number' && updates.availableWeightKg >= 0) {
      lst.availableWeightKg = Math.round(updates.availableWeightKg * 100) / 100;
      if (lst.availableWeightKg <= 0) lst.listingStatus = 'sold_out';
    }
    if (typeof updates.minimumPricePerKg === 'number' && updates.minimumPricePerKg >= 50) {
      lst.minimumPricePerKg = Math.round(updates.minimumPricePerKg);
    }
    if (typeof updates.basePricePerKg === 'number' && updates.basePricePerKg >= lst.minimumPricePerKg) {
      lst.basePricePerKg = Math.round(updates.basePricePerKg);
      lst.currentPricePerKg = Math.max(lst.minimumPricePerKg, lst.basePricePerKg);
    }
    if (updates.listingStatus && ['active', 'closed'].includes(updates.listingStatus)) {
      lst.listingStatus = updates.listingStatus;
    }

    this.persistState();
    broadcastEvent('listing_updated', { listingId: lst.id });
    return this.hydrateListing(lst);
  }

  /**
   * ATOMIC PIECE RESERVATION TRANSACTION
   * Prevents any two buyers from reserving or purchasing the same fish piece or overlapping anatomical region.
   */
  public reservePiecesAtomic(params: {
    userId: string;
    listingId: string;
    pieceIds: string[];
    cutMode: CutMode;
    cleaningOption: CleaningOption;
  }): { reservedPieces: FishPiece[]; cartItem: CartItemExpanded } {
    this.reconcileFreshnessAndReservations();

    const user = this.state.profiles.find((p) => p.id === params.userId);
    const lst = this.state.listings.find((l) => l.id === params.listingId);
    if (!user || !lst) {
      throw new Error('Listing or user not found.');
    }
    if (lst.listingStatus !== 'active' && lst.listingStatus !== 'day_old') {
      throw new Error('This fish listing is no longer available or has expired.');
    }
    if (!params.pieceIds || params.pieceIds.length === 0) {
      throw new Error('Select at least one fish piece to reserve.');
    }

    this.ensureCutModePieces(lst, params.cutMode);
    const requested = params.pieceIds.map((pid) => {
      const piece = this.state.fishPieces.find((p) => p.id === pid && p.listingId === lst.id);
      if (!piece) throw new Error(`Piece ${pid} not found on this fish.`);
      return piece;
    });

    // Atomic conflict check across all requested pieces
    const conflicts = requested.filter(
      (p) =>
        p.availabilityStatus === 'sold' ||
        (p.availabilityStatus === 'reserved' && p.reservedByUserId !== user.id),
    );
    if (conflicts.length > 0) {
      const names = conflicts.map((c) => `#${c.pieceNumber} (${c.zoneName})`).join(', ');
      const err = new Error(
        `Already reserved or sold to another buyer: ${names}. The fish view has been refreshed.`,
      );
      (err as Error & { statusCode?: number }).statusCode = 409;
      throw err;
    }

    const expiresAt = new Date(Date.now() + RESERVATION_TTL_MS).toISOString();

    // Apply negotiated price discount if buyer has an accepted negotiation on this listing
    const acceptedNeg = [...this.state.negotiations]
      .reverse()
      .find((n) => n.listingId === lst.id && n.buyerId === user.id && n.accepted && n.aiCounterPricePerKg);
    const effectivePricePerKg = acceptedNeg?.aiCounterPricePerKg ?? lst.currentPricePerKg;

    // Reserve all requested pieces + propagate across other cut modes overlapping those anatomical spans
    for (const piece of requested) {
      piece.availabilityStatus = 'reserved';
      piece.reservedByUserId = user.id;
      piece.reservedByName = user.fullName;
      piece.reservationExpiresAt = expiresAt;
      piece.priceInr = Math.round(
        (piece.estimatedWeightGrams / 1000) * effectivePricePerKg * piece.zoneMultiplier,
      );

      // Keep piece_reservations ledger in sync
      this.state.pieceReservations = this.state.pieceReservations.filter((r) => r.pieceId !== piece.id);
      this.state.pieceReservations.push({
        id: makeId('res'),
        listingId: lst.id,
        pieceId: piece.id,
        userId: user.id,
        expiresAt,
        createdAt: new Date().toISOString(),
      });

      // Lock overlapping slices on alternate cut modes for this same fish
      for (const other of this.state.fishPieces) {
        if (other.listingId === lst.id && other.cutMode !== piece.cutMode) {
          const overlap = Math.min(other.uEnd, piece.uEnd) - Math.max(other.uStart, piece.uStart);
          if (overlap > 0.02 && other.availabilityStatus === 'available') {
            other.availabilityStatus = 'reserved';
            other.reservedByUserId = user.id;
            other.reservedByName = user.fullName;
            other.reservationExpiresAt = expiresAt;
          }
        }
      }
    }

    // Upsert cart item for this buyer + listing
    this.state.cartItems = this.state.cartItems.filter(
      (c) => !(c.userId === user.id && c.listingId === lst.id),
    );
    const totalGrams = requested.reduce((s, p) => s + p.estimatedWeightGrams, 0);
    const totalPrice = requested.reduce((s, p) => s + p.priceInr, 0);
    const baseTotal = requested.reduce(
      (s, p) => s + Math.round((p.estimatedWeightGrams / 1000) * lst.currentPricePerKg * p.zoneMultiplier),
      0,
    );

    const cartItem: CartItem = {
      id: makeId('cart'),
      userId: user.id,
      listingId: lst.id,
      pieceIds: requested.map((p) => p.id),
      cutMode: params.cutMode,
      quantityGrams: totalGrams,
      cleaningOption: params.cleaningOption,
      unitPricePerKg: effectivePricePerKg,
      totalPriceInr: totalPrice,
      negotiatedDiscountInr: Math.max(0, baseTotal - totalPrice),
      createdAt: new Date().toISOString(),
    };
    this.state.cartItems.push(cartItem);
    this.persistState();

    broadcastEvent('pieces_updated', {
      listingId: lst.id,
      cutMode: params.cutMode,
      reservedBy: user.fullName,
    });

    return {
      reservedPieces: requested,
      cartItem: this.expandCartItem(cartItem)!,
    };
  }

  // ---- CART (WEIGHT/COUNT FOR MEDIUM/SMALL + EXPANDED CART) ----

  public addWeightItemToCart(params: {
    userId: string;
    listingId: string;
    quantityGrams: number;
    cleaningOption: CleaningOption;
  }): CartItemExpanded {
    this.reconcileFreshnessAndReservations();
    const lst = this.state.listings.find((l) => l.id === params.listingId);
    if (!lst) throw new Error('Listing not found.');
    if (lst.listingStatus !== 'active' && lst.listingStatus !== 'day_old') {
      throw new Error('This fish listing has expired or sold out.');
    }
    if (lst.sizeType === 'big') {
      throw new Error('Use the 3D Fish Picker to select exact pieces for Big Fish.');
    }
    const grams = Math.round(params.quantityGrams);
    if (grams < 250 || grams > Math.round(lst.availableWeightKg * 1000)) {
      throw new Error(
        `Invalid quantity. Please select between 250 g and ${Math.round(lst.availableWeightKg * 1000)} g available stock.`,
      );
    }

    const acceptedNeg = [...this.state.negotiations]
      .reverse()
      .find((n) => n.listingId === lst.id && n.buyerId === params.userId && n.accepted && n.aiCounterPricePerKg);
    const effectivePricePerKg = acceptedNeg?.aiCounterPricePerKg ?? lst.currentPricePerKg;

    const totalPrice = Math.round((grams / 1000) * effectivePricePerKg);
    const baseTotal = Math.round((grams / 1000) * lst.currentPricePerKg);

    this.state.cartItems = this.state.cartItems.filter(
      (c) => !(c.userId === params.userId && c.listingId === lst.id),
    );
    const item: CartItem = {
      id: makeId('cart'),
      userId: params.userId,
      listingId: lst.id,
      pieceIds: [],
      cutMode: 'curry_cut',
      quantityGrams: grams,
      cleaningOption: params.cleaningOption,
      unitPricePerKg: effectivePricePerKg,
      totalPriceInr: totalPrice,
      negotiatedDiscountInr: Math.max(0, baseTotal - totalPrice),
      createdAt: new Date().toISOString(),
    };
    this.state.cartItems.push(item);
    this.persistState();
    return this.expandCartItem(item)!;
  }

  private expandCartItem(c: CartItem): CartItemExpanded | null {
    const listing = this.state.listings.find((l) => l.id === c.listingId);
    if (!listing) return null;
    const seller = this.state.sellers.find((s) => s.id === listing.sellerId)!;
    const pieces = this.state.fishPieces.filter((p) => c.pieceIds.includes(p.id));
    return { ...c, listing, seller, pieces };
  }

  public getCart(userId: string): CartItemExpanded[] {
    this.reconcileFreshnessAndReservations();
    return this.state.cartItems
      .filter((c) => c.userId === userId)
      .map((c) => this.expandCartItem(c))
      .filter((c): c is CartItemExpanded => c !== null);
  }

  public removeCartItem(userId: string, cartItemId: string): void {
    const item = this.state.cartItems.find((c) => c.id === cartItemId && c.userId === userId);
    if (!item) return;

    // Release buyer's temporary piece reservations if removing a Big Fish cart item
    if (item.pieceIds.length > 0) {
      for (const pid of item.pieceIds) {
        const piece = this.state.fishPieces.find((p) => p.id === pid);
        if (piece && piece.availabilityStatus === 'reserved' && piece.reservedByUserId === userId) {
          piece.availabilityStatus = 'available';
          piece.reservedByUserId = null;
          piece.reservedByName = null;
          piece.reservationExpiresAt = null;
        }
      }
      // Also release mirrored cross-cut locks held by this user on that listing
      for (const p of this.state.fishPieces) {
        if (p.listingId === item.listingId && p.availabilityStatus === 'reserved' && p.reservedByUserId === userId) {
          p.availabilityStatus = 'available';
          p.reservedByUserId = null;
          p.reservedByName = null;
          p.reservationExpiresAt = null;
        }
      }
      this.state.pieceReservations = this.state.pieceReservations.filter(
        (r) => !(r.userId === userId && r.listingId === item.listingId),
      );
      broadcastEvent('pieces_updated', { listingId: item.listingId });
    }

    this.state.cartItems = this.state.cartItems.filter((c) => c.id !== cartItemId);
    this.persistState();
  }

  // ---- CHECKOUT & ORDER FULFILMENT ----

  public checkoutCart(
    userId: string,
    payload: {
      buyerName: string;
      buyerPhone: string;
      deliveryAddress: string;
      deliveryArea: string;
      deliveryLandmark: string;
      deliveryInstructions: string;
      deliveryMethod: DeliveryMethod;
      idempotencyKey?: string;
    },
  ): OrderWithDetails[] {
    this.reconcileFreshnessAndReservations();

    // Duplicate order prevention: if buyer re-submits the same checkout idempotencyKey, return existing orders
    const cleanIdempotencyKey =
      typeof payload.idempotencyKey === 'string' && payload.idempotencyKey.trim().length >= 8
        ? payload.idempotencyKey.trim().slice(0, 128)
        : null;
    if (cleanIdempotencyKey) {
      const existing = this.state.orders.filter(
        (o) => o.buyerId === userId && o.idempotencyKey === cleanIdempotencyKey,
      );
      if (existing.length > 0) {
        return existing.map((o) => this.hydrateOrder(o));
      }
    }

    const cart = this.getCart(userId);
    if (cart.length === 0) {
      throw new Error('Your cart is empty.');
    }

    // Validate every item is active, un-expired, and available before committing
    for (const item of cart) {
      if (item.listing.listingStatus !== 'active' && item.listing.listingStatus !== 'day_old') {
        throw new Error(`"${item.listing.fishName}" has expired or sold out. Please remove it from cart.`);
      }
      if (item.pieceIds.length > 0 || item.listing.sizeType === 'big') {
        if (!item.pieces || item.pieces.length === 0) {
          throw new Error(`Please select at least one steak piece for ${item.listing.fishName}.`);
        }
        for (const p of item.pieces) {
          if (
            p.availabilityStatus === 'sold' ||
            (p.availabilityStatus === 'reserved' && p.reservedByUserId !== userId)
          ) {
            throw new Error(`Piece #${p.pieceNumber} of ${item.listing.fishName} is no longer available.`);
          }
        }
      } else {
        if (item.quantityGrams <= 0 || item.quantityGrams > Math.round(item.listing.availableWeightKg * 1000)) {
          throw new Error(`Insufficient stock remaining for ${item.listing.fishName}.`);
        }
      }
    }

    // Group cart items by seller so each fisherman receives their direct order (no central hub!)
    const bySeller = new Map<string, CartItemExpanded[]>();
    for (const item of cart) {
      const list = bySeller.get(item.seller.id) ?? [];
      list.push(item);
      bySeller.set(item.seller.id, list);
    }

    const createdOrders: OrderWithDetails[] = [];
    const now = new Date().toISOString();

    for (const [sellerId, sellerItems] of bySeller.entries()) {
      const seller = sellerItems[0].seller;
      const primaryItem = sellerItems[0];
      const orderId = makeId('ord');
      const orderCode = `FP-MNG-${Math.floor(1000 + Math.random() * 9000)}`;
      const subtotal = sellerItems.reduce((sum, i) => sum + i.totalPriceInr, 0);
      const deliveryFee = payload.deliveryMethod === 'home_delivery' ? 40 : 0;
      const totalAmount = subtotal + deliveryFee;
      const estGrams = sellerItems.reduce((sum, i) => sum + i.quantityGrams, 0);
      const selectedZones = sellerItems.flatMap((it) =>
        it.pieces.length > 0
          ? it.pieces.map((p) => `Piece #${p.pieceNumber} · ${p.zoneName}`)
          : [`${(it.quantityGrams / 1000).toFixed(2)} kg ${it.listing.fishName}`],
      );

      const newOrder: Order = {
        id: orderId,
        buyerId: userId,
        buyerName: payload.buyerName.trim(),
        buyerPhone: payload.buyerPhone.trim(),
        sellerId,
        sellerName: seller.businessName,
        listingId: primaryItem.listingId,
        fishName: primaryItem.listing.fishName,
        fishImageUrl: primaryItem.listing.imageUrl,
        selectedZones,
        cutType: primaryItem.cleaningOption,
        quantityKg: Number((estGrams / 1000).toFixed(2)),
        idempotencyKey: cleanIdempotencyKey,
        orderCode,
        subtotalInr: subtotal,
        deliveryFeeInr: deliveryFee,
        totalAmountInr: totalAmount,
        deliveryAddress: payload.deliveryAddress.trim(),
        deliveryArea: payload.deliveryArea.trim() || 'Mangalore',
        deliveryLandmark: payload.deliveryLandmark.trim(),
        deliveryInstructions: payload.deliveryInstructions.trim(),
        deliveryMethod: payload.deliveryMethod,
        orderStatus: 'pending',
        paymentStatus: 'initiated',
        estimatedTotalGrams: estGrams,
        actualTotalGrams: null,
        deliveredAt: null,
        deliveryConfirmedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      this.state.orders.unshift(newOrder);

      const paymentRecord = paymentGatewayAdapter.createPendingPaymentIntent({
        id: makeId('pay'),
        orderId,
        buyerId: userId,
        sellerId,
        amountInr: totalAmount,
      });
      this.state.paymentRecords.unshift(paymentRecord);

      for (const item of sellerItems) {
        const lst = this.state.listings.find((l) => l.id === item.listingId)!;
        if (item.pieceIds.length > 0 && item.pieces.length > 0) {
          for (const piece of item.pieces) {
            const dbPiece = this.state.fishPieces.find((p) => p.id === piece.id)!;
            dbPiece.availabilityStatus = 'sold';
            dbPiece.reservedByUserId = userId;
            dbPiece.reservedByName = payload.buyerName.trim();
            dbPiece.reservationExpiresAt = null;
            dbPiece.orderId = orderId;

            // Mark overlapping slices across alternate cut modes sold
            for (const other of this.state.fishPieces) {
              if (other.listingId === lst.id && other.cutMode !== dbPiece.cutMode) {
                const overlap = Math.min(other.uEnd, dbPiece.uEnd) - Math.max(other.uStart, dbPiece.uStart);
                if (overlap > 0.02) {
                  other.availabilityStatus = 'sold';
                  other.reservedByUserId = userId;
                  other.reservedByName = payload.buyerName.trim();
                  other.orderId = orderId;
                }
              }
            }

            this.state.orderItems.push({
              id: makeId('oi'),
              orderId,
              listingId: lst.id,
              fishName: lst.fishName,
              fishImageUrl: lst.imageUrl,
              species: lst.species,
              sizeType: lst.sizeType,
              pieceId: dbPiece.id,
              pieceLabel: `Piece #${dbPiece.pieceNumber} · ${dbPiece.zoneName}`,
              cutMode: dbPiece.cutMode,
              quantityGrams: dbPiece.estimatedWeightGrams,
              cleaningOption: item.cleaningOption,
              priceInr: dbPiece.priceInr,
            });
          }

          // Recompute remaining weight and auto-close listing if all pieces sold
          const modePieces = this.state.fishPieces.filter(
            (p) => p.listingId === lst.id && p.cutMode === lst.defaultCutMode,
          );
          const remGrams = modePieces
            .filter((p) => p.availabilityStatus === 'available')
            .reduce((s, p) => s + p.estimatedWeightGrams, 0);
          lst.availableWeightKg = Math.round((remGrams / 1000) * 100) / 100;
          if (modePieces.every((p) => p.availabilityStatus === 'sold')) {
            lst.listingStatus = 'sold_out';
          }
          broadcastEvent('pieces_updated', { listingId: lst.id });
        } else {
          lst.availableWeightKg = Math.max(
            0,
            Math.round((lst.availableWeightKg - item.quantityGrams / 1000) * 100) / 100,
          );
          if (lst.availableWeightKg <= 0) {
            lst.listingStatus = 'sold_out';
          }
          this.state.orderItems.push({
            id: makeId('oi'),
            orderId,
            listingId: lst.id,
            fishName: lst.fishName,
            fishImageUrl: lst.imageUrl,
            species: lst.species,
            sizeType: lst.sizeType,
            pieceId: null,
            pieceLabel: `${item.quantityGrams} g batch`,
            cutMode: item.cutMode,
            quantityGrams: item.quantityGrams,
            cleaningOption: item.cleaningOption,
            priceInr: item.totalPriceInr,
          });
          broadcastEvent('listing_updated', { listingId: lst.id });
        }
      }

      createdOrders.push(this.hydrateOrder(newOrder));
    }

    // Clear buyer's cart and temporary reservations
    this.state.cartItems = this.state.cartItems.filter((c) => c.userId !== userId);
    this.state.pieceReservations = this.state.pieceReservations.filter((r) => r.userId !== userId);
    this.persistState();

    return createdOrders;
  }

  /**
   * Transitions an order's payment from 'initiated' -> 'held' strictly after HMAC webhook verification.
   */
  public confirmPaymentFromVerifiedWebhook(params: {
    orderId: string;
    transactionRef: string;
    amountInr: number;
    status: 'held' | 'failed';
    emitCreatedEvent?: boolean;
  }): OrderWithDetails {
    const order = this.state.orders.find((o) => o.id === params.orderId);
    if (!order) {
      throw new Error('Order not found for payment webhook.');
    }
    const payment = this.state.paymentRecords.find((p) => p.orderId === order.id);
    if (!payment || payment.transactionRef !== params.transactionRef) {
      throw new Error('Payment intent reference mismatch.');
    }
    if (payment.amountInr !== params.amountInr) {
      throw new Error('Payment webhook amount mismatch.');
    }

    // Idempotent check if already confirmed in the same state
    const alreadyInState = order.paymentStatus === params.status && payment.status === params.status;

    const now = new Date().toISOString();
    payment.status = params.status;
    payment.webhookVerified = params.status === 'held';
    payment.updatedAt = now;
    order.paymentStatus = params.status;
    order.updatedAt = now;

    this.persistState();
    const hydrated = this.hydrateOrder(order);
    if (!alreadyInState) {
      broadcastEvent(
        params.emitCreatedEvent ? 'order_created' : 'order_updated',
        {
          orderId: order.id,
          orderCode: order.orderCode,
          buyerId: order.buyerId,
          sellerId: order.sellerId,
          status: order.orderStatus,
          paymentStatus: order.paymentStatus,
          order: hydrated,
        },
        {
          userIds: [order.buyerId],
          sellerIds: [order.sellerId],
          includeAdmins: true,
        },
      );
    }
    return hydrated;
  }

  private hydrateOrder(o: Order): OrderWithDetails {
    const rawItems = this.state.orderItems.filter((i) => i.orderId === o.id);
    const items = rawItems.map((it) => {
      if (it.fishImageUrl) return it;
      const lst = this.state.listings.find((l) => l.id === it.listingId);
      return {
        ...it,
        fishImageUrl: lst?.imageUrl || '/src/assets/images/fish_kingfish_surmai_1797225829608.jpg',
      };
    });
    const packingProof = this.state.packingProofs.find((p) => p.orderId === o.id) ?? null;
    const riderAssignment = this.state.riderAssignments.find((r) => r.orderId === o.id) ?? null;
    const paymentRecord = this.state.paymentRecords.find((p) => p.orderId === o.id) ?? null;
    const rating = this.state.ratings.find((r) => r.orderId === o.id) ?? null;
    const complaint = this.state.complaints.find((c) => c.orderId === o.id) ?? null;
    const firstItem = items[0];
    return {
      ...o,
      listingId: o.listingId ?? firstItem?.listingId ?? null,
      fishName: o.fishName ?? firstItem?.fishName ?? 'Fresh Mangalore Catch',
      fishImageUrl:
        o.fishImageUrl ??
        firstItem?.fishImageUrl ??
        '/src/assets/images/fish_kingfish_surmai_1797225829608.jpg',
      selectedZones:
        o.selectedZones && o.selectedZones.length > 0
          ? o.selectedZones
          : items.map((i) => i.pieceLabel || `${(i.quantityGrams / 1000).toFixed(2)} kg`),
      cutType: o.cutType ?? firstItem?.cleaningOption ?? 'curry_cut',
      quantityKg: o.quantityKg ?? Number((o.estimatedTotalGrams / 1000).toFixed(2)),
      items,
      packingProof,
      riderAssignment,
      paymentRecord,
      rating,
      complaint,
    };
  }

  public getOrdersForUser(profile: Profile): OrderWithDetails[] {
    if (profile.role === 'admin') {
      return this.state.orders.map((o) => this.hydrateOrder(o));
    }
    if (profile.role === 'seller') {
      const seller = this.state.sellers.find((s) => s.userId === profile.id);
      if (!seller) return [];
      return this.state.orders
        .filter((o) => o.sellerId === seller.id)
        .map((o) => this.hydrateOrder(o));
    }
    if (profile.role === 'rider') {
      const rider = this.state.riderProfiles.find((r) => r.userId === profile.id);
      if (!rider) return [];
      const orderIds = new Set(
        this.state.riderAssignments.filter((ra) => ra.riderId === rider.id).map((ra) => ra.orderId),
      );
      return this.state.orders
        .filter((o) => orderIds.has(o.id))
        .map((o) => this.hydrateOrder(o));
    }
    return this.state.orders
      .filter((o) => o.buyerId === profile.id)
      .map((o) => this.hydrateOrder(o));
  }

  public updateOrderStatusBySeller(
    sellerUserId: string,
    orderId: string,
    nextStatus: string,
    actualWeightGrams?: number,
  ): OrderWithDetails {
    const seller = this.state.sellers.find((s) => s.userId === sellerUserId);
    const order = this.state.orders.find((o) => o.id === orderId);
    if (!seller || !order || order.sellerId !== seller.id) {
      const err = new Error('Unauthorized seller order update.');
      (err as Error & { statusCode?: number }).statusCode = 403;
      throw err;
    }

    if (!isValidSellerStatusTransition(order.orderStatus, nextStatus)) {
      const err = new Error(
        `Cannot transition order ${order.orderCode} from "${order.orderStatus}" to "${nextStatus}".`,
      );
      (err as Error & { statusCode?: number }).statusCode = 400;
      throw err;
    }

    order.orderStatus = nextStatus;
    order.updatedAt = new Date().toISOString();

    if (typeof actualWeightGrams === 'number' && actualWeightGrams > 0) {
      order.actualTotalGrams = Math.round(actualWeightGrams);
    }

    // If seller rejects, release pieces/weight stock & refund simulated payment
    if (nextStatus === 'rejected') {
      const payment = this.state.paymentRecords.find((p) => p.orderId === order.id);
      if (payment) {
        payment.status = 'refunded';
        payment.updatedAt = new Date().toISOString();
      }
      order.paymentStatus = 'refunded';
      const restoredListings = new Set<string>();
      for (const p of this.state.fishPieces) {
        if (p.orderId === order.id) {
          p.availabilityStatus = 'available';
          p.reservedByUserId = null;
          p.reservedByName = null;
          p.orderId = null;
          restoredListings.add(p.listingId);
        }
      }
      const orderItemsForOrder = this.state.orderItems.filter((oi) => oi.orderId === order.id);
      for (const oi of orderItemsForOrder) {
        const lst = this.state.listings.find((l) => l.id === oi.listingId);
        if (!lst) continue;
        if (oi.pieceId) {
          const modePieces = this.state.fishPieces.filter(
            (p) => p.listingId === lst.id && p.cutMode === lst.defaultCutMode,
          );
          const remGrams = modePieces
            .filter((p) => p.availabilityStatus === 'available')
            .reduce((s, p) => s + p.estimatedWeightGrams, 0);
          lst.availableWeightKg = Math.round((remGrams / 1000) * 100) / 100;
          if (lst.listingStatus === 'sold_out' && lst.availableWeightKg > 0) {
            lst.listingStatus = 'active';
          }
        } else {
          lst.availableWeightKg = Math.min(
            lst.totalWeightKg,
            Math.round((lst.availableWeightKg + oi.quantityGrams / 1000) * 100) / 100,
          );
          if (lst.listingStatus === 'sold_out' && lst.availableWeightKg > 0) {
            lst.listingStatus = 'active';
          }
        }
        restoredListings.add(lst.id);
      }
      for (const lid of restoredListings) {
        broadcastEvent('pieces_updated', { listingId: lid });
      }
    }

    // Auto-assign Mangalore rider when ready for pickup for home delivery
    let assignedRiderUserId: string | null = null;
    if (nextStatus === 'ready_for_pickup' && order.deliveryMethod === 'home_delivery') {
      const existingAssign = this.state.riderAssignments.find((ra) => ra.orderId === order.id);
      if (!existingAssign) {
        const rider = this.state.riderProfiles[0];
        if (rider) {
          assignedRiderUserId = rider.userId;
          this.state.riderAssignments.unshift({
            id: makeId('ra'),
            orderId: order.id,
            riderId: rider.id,
            riderName: rider.fullName,
            riderPhone: rider.phone,
            pickupAddress: seller.address,
            deliveryAddress: `${order.deliveryAddress}, ${order.deliveryArea}`,
            status: 'assigned',
            deliveryProofNote: null,
            deliveryProofPhotoUrl: null,
            pickedUpAt: null,
            deliveredAt: null,
            createdAt: new Date().toISOString(),
          });
        }
      } else {
        const rider = this.state.riderProfiles.find((r) => r.id === existingAssign.riderId);
        assignedRiderUserId = rider?.userId ?? null;
      }
    }

    this.persistState();
    const hydrated = this.hydrateOrder(order);
    const targetUsers = assignedRiderUserId ? [order.buyerId, assignedRiderUserId] : [order.buyerId];
    broadcastEvent(
      'order_updated',
      {
        orderId: order.id,
        orderCode: order.orderCode,
        buyerId: order.buyerId,
        sellerId: order.sellerId,
        status: order.orderStatus,
        paymentStatus: order.paymentStatus,
        order: hydrated,
      },
      {
        userIds: targetUsers,
        sellerIds: [order.sellerId],
        includeAdmins: true,
      },
    );
    return hydrated;
  }

  public submitPackingProof(
    sellerUserId: string,
    orderId: string,
    payload: {
      scalePhotoUrl: string;
      piecesPhotoUrl: string;
      packingVideoUrl?: string | null;
      actualWeightGrams: number;
      orderCodeVisible: boolean;
      notes: string;
      markReadyForPickup?: boolean;
    },
  ): OrderWithDetails {
    const seller = this.state.sellers.find((s) => s.userId === sellerUserId);
    const order = this.state.orders.find((o) => o.id === orderId);
    if (!seller || !order || order.sellerId !== seller.id) {
      const err = new Error('Unauthorized packing proof upload.');
      (err as Error & { statusCode?: number }).statusCode = 403;
      throw err;
    }

    const safeScale =
      validateMediaUrl(payload.scalePhotoUrl) ||
      '/src/assets/images/fish_seer_vanjaram_1797225829904.jpg';
    const safePieces =
      validateMediaUrl(payload.piecesPhotoUrl) ||
      '/src/assets/images/fish_kingfish_surmai_1797225829608.jpg';
    const safeVideo = validateMediaUrl(payload.packingVideoUrl ?? null);

    this.state.packingProofs = this.state.packingProofs.filter((p) => p.orderId !== order.id);
    this.state.packingProofs.unshift({
      id: makeId('pack'),
      orderId: order.id,
      sellerId: seller.id,
      scalePhotoUrl: safeScale,
      piecesPhotoUrl: safePieces,
      packingVideoUrl: safeVideo,
      actualWeightGrams: Math.max(100, Math.round(payload.actualWeightGrams)),
      estimatedWeightGrams: order.estimatedTotalGrams,
      orderCodeVisible: Boolean(payload.orderCodeVisible),
      notes: payload.notes.trim(),
      createdAt: new Date().toISOString(),
    });

    const markReady = payload.markReadyForPickup !== false;
    order.actualTotalGrams = Math.max(100, Math.round(payload.actualWeightGrams));
    if (markReady) {
      order.orderStatus = 'ready_for_pickup';
    } else if (['pending', 'placed', 'accepted', 'preparing', 'weighed'].includes(order.orderStatus)) {
      order.orderStatus = 'packed';
    }
    order.updatedAt = new Date().toISOString();

    // Assign rider if home delivery & marked ready
    let assignedRiderUserId: string | null = null;
    if (order.orderStatus === 'ready_for_pickup' && order.deliveryMethod === 'home_delivery') {
      const existingAssign = this.state.riderAssignments.find((ra) => ra.orderId === order.id);
      if (!existingAssign && this.state.riderProfiles[0]) {
        const rider = this.state.riderProfiles[0];
        assignedRiderUserId = rider.userId;
        this.state.riderAssignments.unshift({
          id: makeId('ra'),
          orderId: order.id,
          riderId: rider.id,
          riderName: rider.fullName,
          riderPhone: rider.phone,
          pickupAddress: seller.address,
          deliveryAddress: `${order.deliveryAddress}, ${order.deliveryArea}`,
          status: 'assigned',
          deliveryProofNote: null,
          deliveryProofPhotoUrl: null,
          pickedUpAt: null,
          deliveredAt: null,
          createdAt: new Date().toISOString(),
        });
      }
    }

    this.persistState();
    const hydrated = this.hydrateOrder(order);
    const targetUsers = assignedRiderUserId ? [order.buyerId, assignedRiderUserId] : [order.buyerId];
    broadcastEvent(
      'order_updated',
      {
        orderId: order.id,
        orderCode: order.orderCode,
        buyerId: order.buyerId,
        sellerId: order.sellerId,
        status: order.orderStatus,
        paymentStatus: order.paymentStatus,
        order: hydrated,
      },
      {
        userIds: targetUsers,
        sellerIds: [order.sellerId],
        includeAdmins: true,
      },
    );
    return hydrated;
  }

  public updateRiderTask(
    riderUserId: string,
    orderId: string,
    action: 'picked_up' | 'out_for_delivery' | 'delivered',
    deliveryProofNote?: string,
    deliveryProofPhotoUrl?: string | null,
  ): OrderWithDetails {
    const rider = this.state.riderProfiles.find((r) => r.userId === riderUserId);
    const assignment = this.state.riderAssignments.find((ra) => ra.orderId === orderId);
    const order = this.state.orders.find((o) => o.id === orderId);
    if (!rider || !assignment || !order || assignment.riderId !== rider.id) {
      const err = new Error('Unauthorized rider task update.');
      (err as Error & { statusCode?: number }).statusCode = 403;
      throw err;
    }

    const now = new Date().toISOString();
    assignment.status = action;
    if (action === 'picked_up') {
      assignment.pickedUpAt = now;
      order.orderStatus = 'picked_up';
    } else if (action === 'out_for_delivery') {
      order.orderStatus = 'out_for_delivery';
    } else if (action === 'delivered') {
      assignment.deliveredAt = now;
      assignment.deliveryProofNote = (deliveryProofNote || 'Handed over chilled pack to customer').trim();
      assignment.deliveryProofPhotoUrl = validateMediaUrl(deliveryProofPhotoUrl ?? null);
      order.orderStatus = 'delivered';
      order.deliveredAt = now;
    }
    order.updatedAt = now;

    this.persistState();
    const hydrated = this.hydrateOrder(order);
    broadcastEvent(
      'order_updated',
      {
        orderId: order.id,
        orderCode: order.orderCode,
        buyerId: order.buyerId,
        sellerId: order.sellerId,
        status: order.orderStatus,
        paymentStatus: order.paymentStatus,
        order: hydrated,
      },
      {
        userIds: [order.buyerId, riderUserId],
        sellerIds: [order.sellerId],
        includeAdmins: true,
      },
    );
    return hydrated;
  }

  public confirmDeliveryByBuyer(buyerUserId: string, orderId: string): OrderWithDetails {
    const order = this.state.orders.find((o) => o.id === orderId && o.buyerId === buyerUserId);
    if (!order) {
      const err = new Error('Order not found.');
      (err as Error & { statusCode?: number }).statusCode = 404;
      throw err;
    }
    if (!['delivered', 'ready_for_pickup', 'out_for_delivery', 'confirmed'].includes(order.orderStatus)) {
      throw new Error('Order must be delivered or ready for pickup before confirming receipt.');
    }

    const now = new Date().toISOString();
    order.orderStatus = 'completed';
    order.deliveryConfirmedAt = now;
    if (!order.deliveredAt) order.deliveredAt = now;
    order.paymentStatus = 'released';
    order.updatedAt = now;

    const payment = this.state.paymentRecords.find((p) => p.orderId === order.id);
    if (payment) {
      payment.status = 'released';
      payment.updatedAt = now;
    }

    this.persistState();
    const hydrated = this.hydrateOrder(order);
    broadcastEvent(
      'order_updated',
      {
        orderId: order.id,
        orderCode: order.orderCode,
        buyerId: order.buyerId,
        sellerId: order.sellerId,
        status: 'completed',
        paymentStatus: 'released',
        order: hydrated,
      },
      {
        userIds: [order.buyerId],
        sellerIds: [order.sellerId],
        includeAdmins: true,
      },
    );
    return hydrated;
  }

  public submitRating(
    buyerUserId: string,
    orderId: string,
    payload: {
      freshnessScore: number;
      weightAccuracyScore: number;
      packagingScore: number;
      sellerExperienceScore: number;
      comment: string;
    },
  ): Rating {
    const order = this.state.orders.find((o) => o.id === orderId && o.buyerId === buyerUserId);
    if (!order) throw new Error('Order not found.');

    const clamp5 = (n: number) => Math.max(1, Math.min(5, Math.round(n)));
    const f = clamp5(payload.freshnessScore);
    const w = clamp5(payload.weightAccuracyScore);
    const p = clamp5(payload.packagingScore);
    const s = clamp5(payload.sellerExperienceScore);
    const overall = Math.round(((f + w + p + s) / 4) * 10) / 10;

    this.state.ratings = this.state.ratings.filter((r) => r.orderId !== order.id);
    const rating: Rating = {
      id: makeId('rat'),
      orderId: order.id,
      buyerId: buyerUserId,
      buyerName: order.buyerName,
      sellerId: order.sellerId,
      freshnessScore: f,
      weightAccuracyScore: w,
      packagingScore: p,
      sellerExperienceScore: s,
      overallScore: overall,
      comment: payload.comment.trim(),
      createdAt: new Date().toISOString(),
    };
    this.state.ratings.unshift(rating);

    // Recalculate seller aggregate rating
    const seller = this.state.sellers.find((sel) => sel.id === order.sellerId);
    if (seller) {
      const sellerRatings = this.state.ratings.filter((r) => r.sellerId === seller.id);
      const avg = sellerRatings.reduce((sum, r) => sum + r.overallScore, 0) / sellerRatings.length;
      seller.rating = Math.round(avg * 10) / 10;
      seller.ratingCount = sellerRatings.length;
    }

    this.persistState();
    return rating;
  }

  public submitComplaint(
    buyerUserId: string,
    orderId: string,
    payload: {
      reason: ComplaintReason;
      description: string;
      requestedAction: 'refund' | 'replacement';
      evidenceUrl?: string | null;
    },
  ): Complaint {
    const order = this.state.orders.find((o) => o.id === orderId && o.buyerId === buyerUserId);
    if (!order) throw new Error('Order not found.');

    const refTime = order.deliveryConfirmedAt || order.deliveredAt;
    if (refTime && !isWithinComplaintWindow(refTime)) {
      throw new Error('The 30-minute post-delivery complaint window has elapsed for this order.');
    }

    const complaint: Complaint = {
      id: makeId('cmp'),
      orderId: order.id,
      orderCode: order.orderCode,
      buyerId: buyerUserId,
      buyerName: order.buyerName,
      sellerId: order.sellerId,
      reason: payload.reason,
      description: payload.description.trim(),
      requestedAction: payload.requestedAction,
      evidenceUrl: validateMediaUrl(payload.evidenceUrl ?? null),
      status: 'open',
      resolution: 'pending',
      adminNotes: '',
      createdAt: new Date().toISOString(),
      resolvedAt: null,
    };

    this.state.complaints.unshift(complaint);
    order.orderStatus =
      payload.requestedAction === 'replacement' ? 'replacement_requested' : 'disputed';
    order.updatedAt = new Date().toISOString();

    this.persistState();
    broadcastEvent('complaint_updated', { complaintId: complaint.id, orderId: order.id });
    return complaint;
  }

  // ---- NEGOTIATIONS ----

  public addNegotiationRecord(record: Omit<NegotiationMessage, 'id' | 'createdAt'>): NegotiationMessage {
    const msg: NegotiationMessage = {
      ...record,
      id: makeId('neg'),
      createdAt: new Date().toISOString(),
    };
    this.state.negotiations.push(msg);
    this.persistState();
    return msg;
  }

  public getNegotiations(listingId: string, buyerId?: string): NegotiationMessage[] {
    return this.state.negotiations.filter(
      (n) => n.listingId === listingId && (!buyerId || n.buyerId === buyerId),
    );
  }

  // ---- SELLER VERIFICATION & DASHBOARD ----

  public submitSellerVerification(
    sellerUserId: string,
    payload: {
      businessName: string;
      phone: string;
      address: string;
      area: string;
      fishermanDetails: string;
      documentSummary: string;
    },
  ): SellerVerification {
    const seller = this.state.sellers.find((s) => s.userId === sellerUserId);
    if (!seller) throw new Error('Seller account not found.');

    seller.businessName = payload.businessName.trim();
    seller.address = payload.address.trim();
    seller.area = payload.area.trim();
    seller.fishermanDetails = payload.fishermanDetails.trim();
    seller.verificationStatus = 'pending';

    const verif: SellerVerification = {
      id: makeId('verif'),
      sellerId: seller.id,
      userId: sellerUserId,
      businessName: seller.businessName,
      phone: payload.phone.trim(),
      address: seller.address,
      area: seller.area,
      fishermanDetails: seller.fishermanDetails,
      documentSummary: payload.documentSummary.trim() || 'Fisherman registration details submitted',
      status: 'pending',
      adminNote: '',
      isDemoData: false,
      submittedAt: new Date().toISOString(),
    };
    this.state.sellerVerifications.unshift(verif);
    this.persistState();
    broadcastEvent('verification_updated', { verificationId: verif.id });
    return verif;
  }

  public getSellerDashboard(sellerUserId: string) {
    this.reconcileFreshnessAndReservations();
    const seller = this.state.sellers.find((s) => s.userId === sellerUserId);
    if (!seller) throw new Error('Seller profile not found.');

    const listings = this.state.listings
      .filter((l) => l.sellerId === seller.id)
      .map((l) => this.hydrateListing(l));
    const orders = this.state.orders
      .filter((o) => o.sellerId === seller.id)
      .map((o) => this.hydrateOrder(o));
    const verifications = this.state.sellerVerifications.filter((v) => v.sellerId === seller.id);
    const totalSalesInr = orders
      .filter((o) => !['cancelled', 'rejected', 'refunded'].includes(o.orderStatus))
      .reduce((sum, o) => sum + o.subtotalInr, 0);
    const releasedEarningsInr = orders
      .filter((o) => o.paymentStatus === 'released')
      .reduce((sum, o) => sum + o.subtotalInr, 0);

    return {
      seller,
      listings,
      orders,
      verifications,
      stats: {
        totalSalesInr,
        releasedEarningsInr,
        todayOrders: orders.length,
        pendingOrders: orders.filter((o) => isPendingOrderStatus(o.orderStatus)).length,
        activeListings: listings.filter((l) => l.listingStatus === 'active').length,
        totalStockKg: Math.round(listings.reduce((s, l) => s + l.availableWeightKg, 0) * 10) / 10,
        awaitingPrep: orders.filter((o) => ['pending', 'placed', 'accepted', 'preparing', 'weighed'].includes(o.orderStatus)).length,
        packedCount: orders.filter((o) => ['packed', 'ready_for_pickup', 'rider_assigned', 'picked_up', 'out_for_delivery'].includes(o.orderStatus)).length,
        completedCount: orders.filter((o) => ['delivered', 'confirmed', 'completed'].includes(o.orderStatus)).length,
      },
    };
  }

  // ---- BUYER DASHBOARD ----

  public getBuyerDashboard(buyerUserId: string) {
    const user = this.state.profiles.find((p) => p.id === buyerUserId);
    if (!user) throw new Error('Buyer not found.');
    const orders = this.state.orders
      .filter((o) => o.buyerId === buyerUserId)
      .map((o) => this.hydrateOrder(o));
    const payments = this.state.paymentRecords.filter((p) => p.buyerId === buyerUserId);
    const ratings = this.state.ratings.filter((r) => r.buyerId === buyerUserId);
    const complaints = this.state.complaints.filter((c) => c.buyerId === buyerUserId);
    const savedSellers = this.state.sellers.filter((s) => user.savedSellerIds.includes(s.id));

    return {
      profile: sanitizeProfile(user),
      orders,
      payments,
      ratings,
      complaints,
      savedSellers,
    };
  }

  public updateProfile(
    userId: string,
    updates: { fullName?: string; phone?: string },
  ): Profile {
    const user = this.state.profiles.find((p) => p.id === userId);
    if (!user) throw new Error('Account not found.');
    if (typeof updates.fullName === 'string' && updates.fullName.trim().length >= 2) {
      user.fullName = updates.fullName.trim().slice(0, 80);
    }
    if (typeof updates.phone === 'string' && updates.phone.trim().length >= 6) {
      user.phone = updates.phone.trim().slice(0, 24);
    }
    this.persistState();
    return sanitizeProfile(user);
  }

  public addSavedAddress(buyerUserId: string, addr: Omit<SavedAddress, 'id'>): SavedAddress[] {
    const user = this.state.profiles.find((p) => p.id === buyerUserId);
    if (!user) throw new Error('Buyer not found.');
    user.savedAddresses.push({ ...addr, id: makeId('addr') });
    this.persistState();
    return user.savedAddresses;
  }

  public toggleSavedSeller(buyerUserId: string, sellerId: string): string[] {
    const user = this.state.profiles.find((p) => p.id === buyerUserId);
    if (!user) throw new Error('Buyer not found.');
    if (user.savedSellerIds.includes(sellerId)) {
      user.savedSellerIds = user.savedSellerIds.filter((id) => id !== sellerId);
    } else {
      user.savedSellerIds.push(sellerId);
    }
    this.persistState();
    return user.savedSellerIds;
  }

  // ---- PUBLIC REVIEWS & VERIFIED SELLERS ----

  public getPublicHighlights() {
    return {
      sellers: this.state.sellers.filter((s) => s.verified),
      reviews: this.state.ratings.slice(0, 6),
    };
  }

  // ---- ADMIN OPERATIONS ----

  public getAdminOverview() {
    this.reconcileFreshnessAndReservations();
    const users = this.state.profiles.map(sanitizeProfile);
    const listings = this.state.listings.map((l) => this.hydrateListing(l));
    const orders = this.state.orders.map((o) => this.hydrateOrder(o));

    return {
      stats: {
        totalBuyers: users.filter((u) => u.role === 'buyer').length,
        registeredSellers: this.state.sellers.length,
        pendingVerifications: this.state.sellerVerifications.filter((v) => v.status === 'pending').length,
        activeListings: listings.filter((l) => l.listingStatus === 'active').length,
        expiredListings: listings.filter((l) => ['expired', 'day_old', 'closed'].includes(l.listingStatus)).length,
        totalOrders: orders.length,
        completedDeliveries: orders.filter((o) => ['delivered', 'confirmed', 'completed'].includes(o.orderStatus)).length,
        cancelledOrders: orders.filter((o) => ['cancelled', 'rejected', 'refunded'].includes(o.orderStatus)).length,
        openComplaints: this.state.complaints.filter((c) => c.status !== 'resolved').length,
        refundRequests: this.state.complaints.filter((c) => c.requestedAction === 'refund' && c.resolution === 'pending').length,
      },
      verifications: this.state.sellerVerifications,
      listings,
      orders,
      complaints: this.state.complaints,
      users,
      sellers: this.state.sellers,
    };
  }

  public reviewSellerVerification(
    verificationId: string,
    status: VerificationStatus,
    adminNote: string,
  ): SellerVerification {
    const verif = this.state.sellerVerifications.find((v) => v.id === verificationId);
    if (!verif) throw new Error('Verification record not found.');

    verif.status = status;
    verif.adminNote = adminNote.trim();
    verif.reviewedAt = new Date().toISOString();

    const seller = this.state.sellers.find((s) => s.id === verif.sellerId);
    if (seller) {
      seller.verificationStatus = status;
      seller.verified = status === 'approved';
    }

    this.persistState();
    broadcastEvent('verification_updated', { verificationId: verif.id, status });
    return verif;
  }

  public resolveComplaint(
    complaintId: string,
    resolution: ComplaintResolution,
    adminNotes: string,
  ): Complaint {
    const cmp = this.state.complaints.find((c) => c.id === complaintId);
    if (!cmp) throw new Error('Complaint not found.');

    cmp.resolution = resolution;
    cmp.adminNotes = adminNotes.trim();
    cmp.status = 'resolved';
    cmp.resolvedAt = new Date().toISOString();

    const order = this.state.orders.find((o) => o.id === cmp.orderId);
    if (order) {
      if (resolution === 'refund_approved') {
        order.orderStatus = 'refunded';
        order.paymentStatus = 'refunded';
        const payment = this.state.paymentRecords.find((p) => p.orderId === order.id);
        if (payment) {
          payment.status = 'refunded';
          payment.updatedAt = new Date().toISOString();
        }
      } else if (resolution === 'replacement_approved') {
        order.orderStatus = 'replacement_requested';
      }
      order.updatedAt = new Date().toISOString();
    }

    this.persistState();
    broadcastEvent('complaint_updated', { complaintId: cmp.id, resolution });
    return cmp;
  }

  public toggleSuspendUser(userId: string, suspended: boolean): Profile {
    const user = this.state.profiles.find((p) => p.id === userId);
    if (!user) throw new Error('User not found.');
    if (user.role === 'admin') throw new Error('Admin accounts cannot be suspended.');
    user.suspended = suspended;
    this.persistState();
    return sanitizeProfile(user);
  }
}

export const store = new FishPickStore();
