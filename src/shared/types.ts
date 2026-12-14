export type UserRole = 'buyer' | 'seller' | 'rider' | 'admin';

export type FishSizeType = 'big' | 'medium' | 'small';

export type SpeciesTemplate =
  | 'kingfish'
  | 'seer'
  | 'tuna'
  | 'rohu'
  | 'sardine'
  | 'mackerel'
  | 'pomfret'
  | 'lady_fish'
  | 'prawns';

export type CutMode = 'curry_cut' | 'fry_cut' | 'boneless_fillet';

export type CleaningOption = 'whole' | 'cleaned' | 'curry_cut' | 'fry_cut' | 'boneless_fillet';

export type FreshnessGrade = 'A' | 'B' | 'C';

export type ListingStatus = 'active' | 'day_old' | 'sold_out' | 'expired' | 'closed';

export type PieceAvailabilityStatus = 'available' | 'reserved' | 'sold';

export type EvidenceType = 'eye' | 'gills' | 'skin' | 'belly' | 'slice' | 'live_video';

export type FishPhotoVerificationMode = 'catch_fish' | 'fish_slice' | 'packing_scale';

export interface FishPhotoVerificationResult {
  allowed: boolean;
  isFishPhoto: boolean;
  isFishSlice: boolean;
  photoCategory: 'whole_fish' | 'fish_slice_steak' | 'fish_part_closeup' | 'non_fish';
  detectedSubject: string;
  confidence: number;
  message: string;
  verifiedAt: string;
}

export type VerificationStatus = 'pending' | 'approved' | 'rejected' | 'more_info_requested';

export type DeliveryMethod = 'home_delivery' | 'seller_pickup';

export type OrderStatus =
  | 'pending'
  | 'placed'
  | 'accepted'
  | 'preparing'
  | 'weighed'
  | 'packed'
  | 'ready_for_pickup'
  | 'rider_assigned'
  | 'picked_up'
  | 'out_for_delivery'
  | 'delivered'
  | 'confirmed'
  | 'completed'
  | 'cancelled'
  | 'rejected'
  | 'disputed'
  | 'refunded'
  | 'replacement_requested';

export type PaymentStatus =
  | 'initiated'
  | 'held'
  | 'released'
  | 'refunded'
  | 'failed';

export type ComplaintReason =
  | 'poor_freshness'
  | 'incorrect_weight'
  | 'wrong_fish'
  | 'damaged_packaging'
  | 'missing_pieces';

export type ComplaintResolution = 'pending' | 'refund_approved' | 'replacement_approved' | 'rejected';

export interface Profile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  suspended: boolean;
  savedAddresses: SavedAddress[];
  savedSellerIds: string[];
  createdAt: string;
}

export interface SavedAddress {
  id: string;
  label: string;
  address: string;
  area: string;
  landmark: string;
  lat: number;
  lng: number;
}

export interface Seller {
  id: string;
  userId: string;
  verified: boolean;
  verificationStatus: VerificationStatus;
  businessName: string;
  fishermanDetails: string;
  boatRegistration: string;
  locationLat: number;
  locationLng: number;
  area: string;
  address: string;
  rating: number;
  ratingCount: number;
  createdAt: string;
}

export interface SellerVerification {
  id: string;
  sellerId: string;
  userId: string;
  businessName: string;
  phone: string;
  address: string;
  area: string;
  fishermanDetails: string;
  documentSummary: string;
  status: VerificationStatus;
  adminNote: string;
  isDemoData: boolean;
  submittedAt: string;
  reviewedAt?: string;
}

export interface RiderProfile {
  id: string;
  userId: string;
  fullName: string;
  phone: string;
  vehicleNumber: string;
  area: string;
  active: boolean;
  createdAt: string;
}

export interface FreshnessAssessment {
  grade: FreshnessGrade;
  confidenceScore: number; // 0..1
  explanation: string;
  mode: 'gemini_vision' | 'demo_rule_engine';
  disclaimer: string;
  evaluatedAt: string;
}

export interface ListingMedia {
  id: string;
  listingId: string;
  evidenceType: EvidenceType;
  storagePath: string;
  capturedAt: string;
  latitude: number | null;
  longitude: number | null;
  sellerId: string;
  isDemoCapture: boolean;
}

export interface FishPiece {
  id: string;
  listingId: string;
  pieceNumber: number;
  zoneName: string;
  zoneCategory: 'head' | 'collar' | 'middle_steak' | 'belly' | 'tail' | 'fillet';
  cutMode: CutMode;
  meshName: string;
  uStart: number;
  uEnd: number;
  thicknessMm?: number;
  estimatedWeightGrams: number;
  actualWeightGrams: number | null;
  zoneMultiplier: number;
  priceInr: number;
  availabilityStatus: PieceAvailabilityStatus;
  reservedByUserId: string | null;
  reservedByName: string | null;
  reservationExpiresAt: string | null;
  orderId: string | null;
}

export interface Listing {
  id: string;
  sellerId: string;
  species: SpeciesTemplate;
  fishName: string;
  localName: string;
  sizeType: FishSizeType;
  totalWeightKg: number;
  confirmedWeightKg: number;
  availableWeightKg: number;
  lengthCm: number;
  girthCm: number;
  basePricePerKg: number;
  currentPricePerKg: number;
  minimumPricePerKg: number;
  freshnessGrade: FreshnessGrade;
  freshnessAssessment: FreshnessAssessment;
  catchTime: string;
  freshnessWindowHours: number;
  freshnessWindowEnd: string;
  expiryAction: 'close' | 'day_old';
  listingStatus: ListingStatus;
  defaultCutMode: CutMode;
  supportedCutModes: CutMode[];
  imageUrl: string;
  modelUrl?: string | null;
  catchLocation: string;
  description: string;
  isDemoPrice: boolean;
  createdAt: string;
}

export interface ListingWithDetails extends Listing {
  seller: Seller;
  pieces: FishPiece[];
  media: ListingMedia[];
  groupStats?: {
    totalPieces: number;
    claimedPieces: number;
    remainingPieces: number;
    buyerCount: number;
  };
}

export interface CartItem {
  id: string;
  userId: string;
  listingId: string;
  pieceIds: string[];
  cutMode: CutMode;
  quantityGrams: number;
  cleaningOption: CleaningOption;
  unitPricePerKg: number;
  totalPriceInr: number;
  negotiatedDiscountInr: number;
  createdAt: string;
}

export interface CartItemExpanded extends CartItem {
  listing: Listing;
  seller: Seller;
  pieces: FishPiece[];
}

export interface OrderItem {
  id: string;
  orderId: string;
  listingId: string;
  fishName: string;
  fishImageUrl?: string;
  species: SpeciesTemplate;
  sizeType: FishSizeType;
  pieceId: string | null;
  pieceLabel: string | null;
  cutMode?: CutMode;
  quantityGrams: number;
  cleaningOption: CleaningOption;
  priceInr: number;
}

export interface PackingProof {
  id: string;
  orderId: string;
  sellerId: string;
  scalePhotoUrl: string;
  piecesPhotoUrl: string;
  packingVideoUrl: string | null;
  actualWeightGrams: number;
  estimatedWeightGrams: number;
  orderCodeVisible: boolean;
  notes: string;
  createdAt: string;
}

export interface RiderAssignment {
  id: string;
  orderId: string;
  riderId: string;
  riderName: string;
  riderPhone: string;
  pickupAddress: string;
  deliveryAddress: string;
  status: 'assigned' | 'picked_up' | 'out_for_delivery' | 'delivered';
  deliveryProofNote: string | null;
  deliveryProofPhotoUrl: string | null;
  pickedUpAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  buyerId: string;
  sellerId: string;
  amountInr: number;
  provider: 'simulated_fishpick_gateway';
  status: PaymentStatus;
  transactionRef: string;
  webhookVerified?: boolean;
  disclaimer: string;
  createdAt: string;
  updatedAt: string;
}

export interface Order {
  id: string;
  buyerId: string;
  buyerName: string;
  buyerPhone: string;
  sellerId: string;
  sellerName: string;
  listingId?: string | null;
  fishName?: string;
  fishImageUrl?: string;
  selectedZones?: string[];
  cutType?: string;
  quantityKg?: number;
  idempotencyKey?: string | null;
  orderCode: string;
  subtotalInr: number;
  deliveryFeeInr: number;
  totalAmountInr: number;
  deliveryAddress: string;
  deliveryArea: string;
  deliveryLandmark: string;
  deliveryInstructions: string;
  deliveryMethod: DeliveryMethod;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  estimatedTotalGrams: number;
  actualTotalGrams: number | null;
  deliveredAt: string | null;
  deliveryConfirmedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrderWithDetails extends Order {
  items: OrderItem[];
  packingProof: PackingProof | null;
  riderAssignment: RiderAssignment | null;
  paymentRecord: PaymentRecord | null;
  rating: Rating | null;
  complaint: Complaint | null;
}

export interface Rating {
  id: string;
  orderId: string;
  buyerId: string;
  buyerName: string;
  sellerId: string;
  freshnessScore: number;
  weightAccuracyScore: number;
  packagingScore: number;
  sellerExperienceScore: number;
  overallScore: number;
  comment: string;
  createdAt: string;
}

export interface Complaint {
  id: string;
  orderId: string;
  orderCode: string;
  buyerId: string;
  buyerName: string;
  sellerId: string;
  reason: ComplaintReason;
  description: string;
  requestedAction: 'refund' | 'replacement';
  evidenceUrl: string | null;
  status: 'open' | 'under_review' | 'resolved';
  resolution: ComplaintResolution;
  adminNotes: string;
  createdAt: string;
  resolvedAt: string | null;
}

export interface NegotiationMessage {
  id: string;
  listingId: string;
  buyerId: string;
  buyerName: string;
  offeredPricePerKg: number;
  aiCounterPricePerKg: number | null;
  accepted: boolean;
  aiMessage: string;
  mode: 'gemini_ai' | 'demo_rule_engine';
  createdAt: string;
}

export interface PieceReservation {
  id: string;
  listingId: string;
  pieceId: string;
  userId: string;
  expiresAt: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}
