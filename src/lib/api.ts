// Typed API client holding Bearer token strictly in memory (never localStorage/sessionStorage)

let inMemoryAuthToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryAuthToken;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch<T>(
  url: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryAuthToken) {
    headers.set('Authorization', `Bearer ${inMemoryAuthToken}`);
  }

  const res = await fetch(url, {
    credentials: 'include',
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`,
      res.status,
    );
  }
  return data as T;
}

export interface SseEventMessage {
  type: string;
  payload: Record<string, unknown>;
  timestamp: string;
}

export interface RealtimeSubscriptionOptions {
  onEvent: (msg: SseEventMessage) => void;
  onStatusChange?: (connected: boolean) => void;
  onReconnect?: () => void;
}

/**
 * Authenticated Server-Sent Events subscription with automatic reconnect & state resync.
 * Properly listens to named SSE events ('update' and 'connected').
 */
export function subscribeRealtimeEvents(
  optionsOrCallback: RealtimeSubscriptionOptions | ((msg: SseEventMessage) => void),
): () => void {
  const opts: RealtimeSubscriptionOptions =
    typeof optionsOrCallback === 'function' ? { onEvent: optionsOrCallback } : optionsOrCallback;

  let es: EventSource | null = null;
  let closed = false;
  let hasConnectedOnce = false;
  let reconnectTimer: number | null = null;
  let retryDelayMs = 1500;

  const connect = () => {
    if (closed) return;
    try {
      es = new EventSource('/api/events', { withCredentials: true });
    } catch {
      scheduleReconnect();
      return;
    }

    const handleUpdate = (ev: Event) => {
      const msgEv = ev as MessageEvent<string>;
      try {
        const parsed = JSON.parse(msgEv.data) as SseEventMessage;
        opts.onEvent(parsed);
      } catch {
        // ignore heartbeat or malformed chunk
      }
    };

    const handleConnected = () => {
      retryDelayMs = 1500;
      opts.onStatusChange?.(true);
      if (hasConnectedOnce) {
        opts.onReconnect?.();
      }
      hasConnectedOnce = true;
    };

    es.addEventListener('connected', handleConnected);
    es.addEventListener('update', handleUpdate);
    es.onmessage = handleUpdate;

    es.onerror = () => {
      opts.onStatusChange?.(false);
      if (es) {
        es.close();
        es = null;
      }
      scheduleReconnect();
    };
  };

  const scheduleReconnect = () => {
    if (closed || reconnectTimer !== null) return;
    reconnectTimer = window.setTimeout(() => {
      reconnectTimer = null;
      retryDelayMs = Math.min(10_000, Math.round(retryDelayMs * 1.5));
      connect();
    }, retryDelayMs);
  };

  connect();

  return () => {
    closed = true;
    if (reconnectTimer !== null) {
      window.clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    if (es) {
      es.close();
      es = null;
    }
    opts.onStatusChange?.(false);
  };
}

export async function verifyFishPhoto(payload: {
  imageDataUrl: string;
  mode: 'catch_fish' | 'fish_slice' | 'packing_scale';
  stepType?: string;
  fishName?: string;
}) {
  return apiFetch<{
    verification: import('../shared/types').FishPhotoVerificationResult;
  }>('/api/camera/verify-fish-photo', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

