/**
 * Portable Supabase configuration helper.
 * Reads ONLY client-safe VITE_* environment variables (never private service keys).
 * When Supabase keys are not configured, FISHPICK seamlessly runs against its built-in
 * full-stack Express API + SSE realtime store with identical relational contracts.
 */

export interface SupabaseRuntimeStatus {
  configured: boolean;
  url: string | null;
  realtimeTransport: 'supabase_realtime' | 'sse_realtime';
}

export function getSupabaseRuntimeStatus(): SupabaseRuntimeStatus {
  const url = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || '';

  const isPlaceholder =
    !url ||
    !anonKey ||
    url.includes('YOUR_PROJECT_REF') ||
    anonKey.includes('YOUR_SUPABASE_ANON_KEY');

  if (isPlaceholder) {
    return {
      configured: false,
      url: null,
      realtimeTransport: 'sse_realtime',
    };
  }

  return {
    configured: true,
    url,
    realtimeTransport: 'supabase_realtime',
  };
}
