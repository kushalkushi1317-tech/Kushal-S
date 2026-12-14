import { MANGALORE_AREAS, haversineDistanceKm } from './geo.ts';

export interface LiveWatermarkMetadata {
  label: string;
  capturedAtIso: string;
  latitude: number | null;
  longitude: number | null;
  locationLabel: string;
  accuracyMeters?: number | null;
  orderCode?: string | null;
}

const IMAGE_DATA_URL_REGEX = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/;
const MAX_IMAGE_BYTES = 6 * 1024 * 1024; // 6 MB decoded limit

export function isValidCameraImageDataUrl(dataUrl: unknown): dataUrl is string {
  if (typeof dataUrl !== 'string') return false;
  const trimmed = dataUrl.trim();
  const match = trimmed.match(IMAGE_DATA_URL_REGEX);
  if (!match) return false;
  const base64Body = match[2];
  const estimatedBytes = Math.floor((base64Body.length * 3) / 4);
  return estimatedBytes > 32 && estimatedBytes <= MAX_IMAGE_BYTES;
}

export function formatLiveCaptureTimestamp(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) {
    return new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });
  }
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

export function formatGpsCoordinates(lat: number | null, lng: number | null): string {
  if (typeof lat !== 'number' || typeof lng !== 'number' || Number.isNaN(lat) || Number.isNaN(lng)) {
    return 'GPS Unavailable';
  }
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(5)}° ${latDir}, ${Math.abs(lng).toFixed(5)}° ${lngDir}`;
}

export function resolveCoastalLocationLabel(
  lat: number | null,
  lng: number | null,
  fallbackArea = 'Mangalore Coast',
): string {
  if (typeof lat !== 'number' || typeof lng !== 'number' || Number.isNaN(lat) || Number.isNaN(lng)) {
    return `${fallbackArea} (GPS Pending)`;
  }

  let closestName: string | null = null;
  let closestKm = Number.POSITIVE_INFINITY;
  for (const area of MANGALORE_AREAS) {
    const km = haversineDistanceKm(lat, lng, area.lat, area.lng);
    if (km < closestKm) {
      closestKm = km;
      closestName = area.name;
    }
  }

  if (closestName && closestKm <= 25) {
    return `${closestName}, Mangalore`;
  }

  return `Live GPS Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
}

/**
 * Permanently burns a translucent live timestamp + GPS location stamp onto a captured camera canvas.
 */
export function burnLiveWatermarkOntoCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  meta: LiveWatermarkMetadata,
): void {
  const pad = Math.max(12, Math.round(width * 0.02));
  const barHeight = Math.max(76, Math.round(height * 0.17));
  const barY = height - barHeight;

  // Top-right LIVE stamp pill
  const topPillH = Math.max(24, Math.round(height * 0.055));
  const topPillW = Math.max(150, Math.round(width * 0.28));
  ctx.save();
  ctx.fillStyle = 'rgba(4, 17, 31, 0.78)';
  ctx.fillRect(width - topPillW - pad, pad, topPillW, topPillH);
  ctx.strokeStyle = 'rgba(45, 212, 191, 0.75)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(width - topPillW - pad, pad, topPillW, topPillH);

  // Live indicator dot
  ctx.fillStyle = '#2dd4bf';
  ctx.beginPath();
  ctx.arc(width - topPillW - pad + 14, pad + topPillH / 2, 4.5, 0, Math.PI * 2);
  ctx.fill();

  const badgeFontSize = Math.max(11, Math.round(topPillH * 0.44));
  ctx.font = `700 ${badgeFontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.fillStyle = '#e2f8f5';
  ctx.textBaseline = 'middle';
  ctx.fillText('FISHPICK LIVE CAM', width - topPillW - pad + 26, pad + topPillH / 2);

  // Bottom translucent telemetry strip
  const grad = ctx.createLinearGradient(0, barY - 12, 0, height);
  grad.addColorStop(0, 'rgba(4, 17, 31, 0.0)');
  grad.addColorStop(0.25, 'rgba(4, 17, 31, 0.84)');
  grad.addColorStop(1, 'rgba(4, 17, 31, 0.94)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, barY - 12, width, barHeight + 12);

  // Accent bar on left of bottom strip
  ctx.fillStyle = '#2dd4bf';
  ctx.fillRect(pad, barY + 8, 4, barHeight - 16);

  const titleSize = Math.max(13, Math.round(width * 0.02));
  const subSize = Math.max(11, Math.round(width * 0.0165));
  const textX = pad + 14;

  // Line 1: Step label + optional order code
  ctx.textBaseline = 'top';
  ctx.font = `700 ${titleSize}px system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = '#ffffff';
  const heading = meta.orderCode ? `${meta.label} · ${meta.orderCode}` : meta.label;
  ctx.fillText(heading, textX, barY + 10, width - textX - pad);

  // Line 2: Live timestamp
  const tsFormatted = formatLiveCaptureTimestamp(meta.capturedAtIso);
  ctx.font = `600 ${subSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.fillStyle = '#5eead4';
  ctx.fillText(`TIME: ${tsFormatted}`, textX, barY + 14 + titleSize + 4, width - textX - pad);

  // Line 3: Live GPS location & coordinates
  const coords = formatGpsCoordinates(meta.latitude, meta.longitude);
  const accStr =
    typeof meta.accuracyMeters === 'number' && Number.isFinite(meta.accuracyMeters)
      ? ` (±${Math.round(meta.accuracyMeters)}m)`
      : '';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(
    `LOC: ${meta.locationLabel} · ${coords}${accStr}`,
    textX,
    barY + 14 + titleSize + subSize + 10,
    width - textX - pad,
  );

  ctx.restore();
}
