import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { OrderWithDetails } from '../src/shared/types.ts';

let cachedAdminClient: SupabaseClient | null | undefined;

export function getSupabaseAdminClient(): SupabaseClient | null {
  if (cachedAdminClient !== undefined) return cachedAdminClient;

  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  if (
    !url ||
    !serviceKey ||
    url.includes('YOUR_PROJECT_REF') ||
    serviceKey.includes('YOUR_SUPABASE_SERVICE_ROLE_KEY')
  ) {
    cachedAdminClient = null;
    return null;
  }

  cachedAdminClient = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cachedAdminClient;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mirrors an authoritative server order create/update into Supabase PostgreSQL
 * whenever Supabase credentials are configured, triggering Supabase Realtime broadcasts
 * to all subscribed seller & buyer dashboards across devices.
 */
export async function syncOrderToSupabase(order: OrderWithDetails): Promise<void> {
  const client = getSupabaseAdminClient();
  if (!client) return;

  // Only attempt UUID-keyed Supabase upsert when IDs conform to Supabase UUID schema
  if (!UUID_RE.test(order.id) || !UUID_RE.test(order.buyerId) || !UUID_RE.test(order.sellerId)) {
    return;
  }

  try {
    await client.from('orders').upsert(
      {
        id: order.id,
        buyer_id: order.buyerId,
        seller_id: order.sellerId,
        listing_id: order.listingId && UUID_RE.test(order.listingId) ? order.listingId : null,
        order_code: order.orderCode,
        quantity: order.quantityKg ?? Number((order.estimatedTotalGrams / 1000).toFixed(2)),
        selected_zones: order.selectedZones ?? order.items.map((i) => i.pieceLabel || i.fishName),
        cut_type: order.cutType ?? order.items[0]?.cleaningOption ?? 'curry_cut',
        subtotal_inr: order.subtotalInr,
        delivery_fee_inr: order.deliveryFeeInr,
        total_amount: order.totalAmountInr,
        total_amount_inr: order.totalAmountInr,
        delivery_address: order.deliveryAddress,
        delivery_area: order.deliveryArea,
        delivery_landmark: order.deliveryLandmark,
        delivery_instructions: order.deliveryInstructions,
        delivery_method: order.deliveryMethod,
        order_status: order.orderStatus,
        payment_status: order.paymentStatus,
        estimated_total_grams: order.estimatedTotalGrams,
        actual_total_grams: order.actualTotalGrams,
        idempotency_key: order.idempotencyKey ?? null,
        delivered_at: order.deliveredAt,
        delivery_confirmed_at: order.deliveryConfirmedAt,
        created_at: order.createdAt,
        updated_at: order.updatedAt,
      },
      { onConflict: 'id' },
    );
  } catch (err) {
    console.error('Supabase order sync warning:', err instanceof Error ? err.message : err);
  }
}
