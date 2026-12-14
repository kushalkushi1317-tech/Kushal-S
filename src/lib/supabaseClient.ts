import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseRuntimeStatus } from './supabaseConfig';

let browserClient: SupabaseClient | null | undefined;

/**
 * Returns a configured Supabase browser client when VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY
 * are present, or null when operating via the built-in server-authoritative SSE realtime backend.
 */
export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (browserClient !== undefined) return browserClient;
  const status = getSupabaseRuntimeStatus();
  if (!status.configured || !status.url) {
    browserClient = null;
    return null;
  }
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY.trim();
  browserClient = createClient(status.url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  });
  return browserClient;
}

export interface SupabaseOrderRowPayload {
  id: string;
  buyer_id: string;
  seller_id: string;
  order_code?: string;
  order_status?: string;
  payment_status?: string;
  total_amount?: number;
  total_amount_inr?: number;
  updated_at?: string;
}

/**
 * Subscribes to Supabase Realtime postgres_changes strictly scoped to a single seller_id.
 * Returns a cleanup function that removes the channel on unmount.
 */
export function subscribeSupabaseSellerOrders(params: {
  sellerId: string;
  onInsert: (row: SupabaseOrderRowPayload) => void;
  onUpdate: (row: SupabaseOrderRowPayload) => void;
  onStatus?: (state: 'subscribed' | 'reconnecting' | 'error') => void;
}): () => void {
  const client = getSupabaseBrowserClient();
  if (!client || !params.sellerId) return () => {};

  const channel: RealtimeChannel = client
    .channel(`fishpick-seller-orders-${params.sellerId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'orders',
        filter: `seller_id=eq.${params.sellerId}`,
      },
      (payload) => {
        if (payload.new) {
          params.onInsert(payload.new as SupabaseOrderRowPayload);
        }
      },
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'orders',
        filter: `seller_id=eq.${params.sellerId}`,
      },
      (payload) => {
        if (payload.new) {
          params.onUpdate(payload.new as SupabaseOrderRowPayload);
        }
      },
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        params.onStatus?.('subscribed');
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        params.onStatus?.('error');
      } else {
        params.onStatus?.('reconnecting');
      }
    });

  return () => {
    void client.removeChannel(channel);
  };
}

/**
 * Subscribes to Supabase Realtime postgres_changes strictly scoped to a single buyer_id.
 * Returns a cleanup function that removes the channel on unmount.
 */
export function subscribeSupabaseBuyerOrders(params: {
  buyerId: string;
  onChange: (row: SupabaseOrderRowPayload) => void;
  onStatus?: (state: 'subscribed' | 'reconnecting' | 'error') => void;
}): () => void {
  const client = getSupabaseBrowserClient();
  if (!client || !params.buyerId) return () => {};

  const channel: RealtimeChannel = client
    .channel(`fishpick-buyer-orders-${params.buyerId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'orders',
        filter: `buyer_id=eq.${params.buyerId}`,
      },
      (payload) => {
        if (payload.new) {
          params.onChange(payload.new as SupabaseOrderRowPayload);
        }
      },
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        params.onStatus?.('subscribed');
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        params.onStatus?.('error');
      } else {
        params.onStatus?.('reconnecting');
      }
    });

  return () => {
    void client.removeChannel(channel);
  };
}
