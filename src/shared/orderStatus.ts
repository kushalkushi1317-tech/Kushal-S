import type { OrderStatus } from './types.ts';

export interface BuyerTrackingStep {
  index: number;
  key: string;
  label: string;
}

/**
 * Canonical 9-step buyer live order tracking progression.
 */
export const BUYER_TRACKING_STEPS: readonly BuyerTrackingStep[] = [
  { index: 0, key: 'pending', label: 'Order Placed' },
  { index: 1, key: 'accepted', label: 'Seller Accepted' },
  { index: 2, key: 'preparing', label: 'Preparing Fish' },
  { index: 3, key: 'packed', label: 'Fish Packed' },
  { index: 4, key: 'ready_for_pickup', label: 'Ready for Pickup' },
  { index: 5, key: 'rider_assigned', label: 'Rider Assigned' },
  { index: 6, key: 'out_for_delivery', label: 'Out for Delivery' },
  { index: 7, key: 'delivered', label: 'Delivered' },
  { index: 8, key: 'completed', label: 'Completed' },
];

export function getOrderStatusLabel(
  status: OrderStatus,
  hasRiderAssigned = false,
): string {
  switch (status) {
    case 'pending':
    case 'placed':
      return 'Order Placed';
    case 'accepted':
      return 'Seller Accepted';
    case 'preparing':
    case 'weighed':
      return 'Preparing Fish';
    case 'packed':
      return 'Fish Packed';
    case 'ready_for_pickup':
      return hasRiderAssigned ? 'Rider Assigned' : 'Ready for Pickup';
    case 'rider_assigned':
      return 'Rider Assigned';
    case 'picked_up':
    case 'out_for_delivery':
      return 'Out for Delivery';
    case 'delivered':
      return 'Delivered';
    case 'confirmed':
    case 'completed':
      return 'Completed';
    case 'rejected':
      return 'Order Rejected';
    case 'cancelled':
      return 'Order Cancelled';
    case 'disputed':
      return 'Under Quality Review';
    case 'refunded':
      return 'Refunded';
    case 'replacement_requested':
      return 'Replacement Requested';
    default:
      return String(status).replace(/_/g, ' ');
  }
}

/**
 * Maps an OrderStatus (+ rider assignment presence) to the active step index (0..8),
 * or -1 for terminal non-fulfilled statuses (rejected/cancelled/refunded).
 */
export function getBuyerTrackingStepIndex(
  status: OrderStatus,
  hasRiderAssigned = false,
): number {
  switch (status) {
    case 'pending':
    case 'placed':
      return 0;
    case 'accepted':
      return 1;
    case 'preparing':
    case 'weighed':
      return 2;
    case 'packed':
      return 3;
    case 'ready_for_pickup':
      return hasRiderAssigned ? 5 : 4;
    case 'rider_assigned':
      return 5;
    case 'picked_up':
    case 'out_for_delivery':
      return 6;
    case 'delivered':
      return 7;
    case 'confirmed':
    case 'completed':
      return 8;
    default:
      return -1;
  }
}

export function isPendingOrderStatus(status: OrderStatus): boolean {
  return status === 'pending' || status === 'placed';
}

export type SellerAllowedStatus =
  | 'accepted'
  | 'rejected'
  | 'preparing'
  | 'weighed'
  | 'packed'
  | 'ready_for_pickup';

const ALLOWED_SELLER_TRANSITIONS: Record<string, readonly SellerAllowedStatus[]> = {
  pending: ['accepted', 'rejected'],
  placed: ['accepted', 'rejected'],
  accepted: ['preparing', 'packed', 'ready_for_pickup', 'rejected'],
  preparing: ['weighed', 'packed', 'ready_for_pickup'],
  weighed: ['packed', 'ready_for_pickup'],
  packed: ['ready_for_pickup'],
  ready_for_pickup: ['ready_for_pickup'],
};

export function isValidSellerStatusTransition(
  currentStatus: OrderStatus,
  nextStatus: string,
): nextStatus is SellerAllowedStatus {
  const allowed = ALLOWED_SELLER_TRANSITIONS[currentStatus];
  if (!allowed) return false;
  return allowed.includes(nextStatus as SellerAllowedStatus);
}
