import type { Response } from 'express';
import type { UserRole } from '../src/shared/types.ts';

export type RealtimeEventType =
  | 'listing_updated'
  | 'pieces_updated'
  | 'order_created'
  | 'order_updated'
  | 'verification_updated'
  | 'complaint_updated'
  | 'notification';

export interface SseClientAuth {
  userId: string | null;
  role: UserRole | null;
  sellerId: string | null;
}

export interface BroadcastAudience {
  userIds?: string[];
  sellerIds?: string[];
  includeAdmins?: boolean;
}

interface SseClient {
  id: string;
  res: Response;
  auth: SseClientAuth;
}

const clients = new Map<string, SseClient>();
let clientCounter = 0;

export function addSseClient(res: Response, auth: SseClientAuth): string {
  const id = `sse-${++clientCounter}-${Date.now()}`;
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders?.();
  res.write(
    `event: connected\ndata: ${JSON.stringify({
      clientId: id,
      authenticated: Boolean(auth.userId),
      role: auth.role,
      sellerId: auth.sellerId,
      serverTime: new Date().toISOString(),
    })}\n\n`,
  );

  clients.set(id, { id, res, auth });
  const heartbeat = setInterval(() => {
    try {
      res.write(`: heartbeat ${Date.now()}\n\n`);
    } catch {
      clearInterval(heartbeat);
      clients.delete(id);
    }
  }, 20_000);

  res.on('close', () => {
    clearInterval(heartbeat);
    clients.delete(id);
  });

  return id;
}

function shouldReceiveEvent(client: SseClient, audience?: BroadcastAudience): boolean {
  if (!audience) return true;
  if (audience.includeAdmins && client.auth.role === 'admin') return true;
  if (audience.userIds && client.auth.userId && audience.userIds.includes(client.auth.userId)) {
    return true;
  }
  if (audience.sellerIds && client.auth.sellerId && audience.sellerIds.includes(client.auth.sellerId)) {
    return true;
  }
  return false;
}

export function broadcastEvent(
  type: RealtimeEventType,
  payload: Record<string, unknown>,
  audience?: BroadcastAudience,
): void {
  const data = JSON.stringify({
    type,
    payload,
    timestamp: new Date().toISOString(),
  });
  for (const [id, client] of clients.entries()) {
    if (!shouldReceiveEvent(client, audience)) continue;
    try {
      // Emit standard 'update' event (caught by EventSource addEventListener('update', ...))
      client.res.write(`event: update\ndata: ${data}\n\n`);
    } catch {
      clients.delete(id);
    }
  }
}

export function getActiveSseClientCount(): number {
  return clients.size;
}
