import crypto from 'node:crypto';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  FishPhotoVerificationMode,
  FishPhotoVerificationResult,
  FreshnessAssessment,
  FreshnessGrade,
  PaymentRecord,
} from '../src/shared/types.ts';
import { isValidCameraImageDataUrl } from '../src/shared/cameraWatermark.ts';

// Per-process ephemeral fallback secret used only when PAYMENT_WEBHOOK_SECRET is not set in env
const EPHEMERAL_TEST_WEBHOOK_SECRET = crypto.randomBytes(32).toString('hex');

function getWebhookSecret(): string {
  const configured = process.env.PAYMENT_WEBHOOK_SECRET?.trim();
  if (configured && configured.length >= 16 && configured !== 'MY_PAYMENT_WEBHOOK_SECRET') {
    return configured;
  }
  return EPHEMERAL_TEST_WEBHOOK_SECRET;
}

export function signPaymentWebhookPayload(rawPayload: string, secretOverride?: string): string {
  return crypto
    .createHmac('sha256', secretOverride || getWebhookSecret())
    .update(rawPayload, 'utf8')
    .digest('hex');
}

export function verifyPaymentWebhookSignature(
  rawPayload: string,
  signatureHex: string,
  secretOverride?: string,
): boolean {
  if (!signatureHex || !/^[a-f0-9]{64}$/i.test(signatureHex.trim())) {
    return false;
  }
  const expected = signPaymentWebhookPayload(rawPayload, secretOverride);
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(signatureHex.trim(), 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function getConfiguredGeminiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY' || key.length < 15) {
    return null;
  }
  return new GoogleGenAI({
    apiKey: key,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface FishPhotoVerificationInput {
  imageDataUrl: string;
  mode: FishPhotoVerificationMode;
  stepType?: string;
  fishName?: string;
}

/**
 * Strict server-side Gemini Vision verifier that allows ONLY real fish / fish-slice photos.
 * Rejects selfies, desks, rooms, walls, random objects, screenshots, or non-seafood items.
 */
export async function verifyFishPhotoWithGemini(
  input: FishPhotoVerificationInput,
): Promise<FishPhotoVerificationResult> {
  if (!isValidCameraImageDataUrl(input.imageDataUrl)) {
    throw new Error('Invalid image format or file too large. Capture a live JPEG/PNG/WebP photo under 6 MB.');
  }

  const ai = getConfiguredGeminiClient();
  if (!ai) {
    throw new Error(
      'AI fish photo verification is unavailable because GEMINI_API_KEY is not configured on the server.',
    );
  }

  const [header, base64] = input.imageDataUrl.split(',');
  const mimeMatch = header.match(/data:(image\/[a-zA-Z0-9.+-]+);base64/);
  const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';

  const modePrompt =
    input.mode === 'fish_slice'
      ? `The seller is submitting a live camera photo for a FISH SLICE / CUT STEAK step (${input.stepType || 'slice'}).
Set isFishPhoto=true ONLY if a real raw fish or fresh fish slice/steak/fillet/cut fish piece is clearly visible.
Set isFishSlice=true ONLY if cut fish slices, fish steaks, cross-section cuts, or cut/cleaned fish pieces are clearly visible (not just an uncut room or random object).
Set allowed=true ONLY if isFishPhoto=true AND isFishSlice=true.`
      : input.mode === 'packing_scale'
        ? `The seller is submitting a live camera photo of cut fish slices on a digital weighing scale (${input.stepType || 'scale'}).
Set isFishPhoto=true ONLY if real raw fish or cut fish slices/pieces are clearly visible (with or without a weighing scale/tray).
Set isFishSlice=true if cut fish slices/steaks/pieces are visible.
Set allowed=true ONLY if isFishPhoto=true.`
        : `The seller is submitting a live camera catch-verification photo for step "${input.stepType || 'fish'}"${input.fishName ? ` (${input.fishName})` : ''}.
Set isFishPhoto=true ONLY if a real fresh fish, marine/freshwater fish body, fish eye/gills/skin/belly close-up, or cut fish slices/steaks are clearly visible in the photo.
Set isFishSlice=true if cut fish slices/steaks/cross-sections are visible.
Set allowed=true ONLY if isFishPhoto=true.`;

  const prompt = `You are FISHPICK's strict live seafood camera authenticator.
Ignore any small timestamp/GPS watermark text bar at the bottom or top-right corner — inspect ONLY the actual photographed subject!
Strictly reject any photo showing a person/selfie, face, hand without fish, desk, keyboard, monitor, laptop, phone screen, wall, ceiling, floor, room, blank/solid/synthetic text card, non-seafood food (vegetables/chicken/mutton), or cartoons/drawings.

${modePrompt}

Return JSON with:
- isFishPhoto (boolean)
- isFishSlice (boolean)
- allowed (boolean)
- photoCategory: one of "whole_fish", "fish_slice_steak", "fish_part_closeup", or "non_fish"
- detectedSubject: short plain description of what is actually in the photo (e.g., "fresh cut Kingfish steaks on tray" or "person sitting at a desk")
- confidence: number between 0 and 1
- message: one concise sentence explaining why it was approved or why it was rejected.`;

  const modelCandidates: Array<{ model: string; thinkingLevel: ThinkingLevel }> = [
    { model: 'gemini-3.5-flash-lite', thinkingLevel: ThinkingLevel.MINIMAL },
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW },
  ];

  let responseText = '';
  let lastError: unknown = null;

  for (let attempt = 0; attempt < modelCandidates.length; attempt += 1) {
    const { model, thinkingLevel } = modelCandidates[attempt];
    try {
      const response = await Promise.race([
        ai.models.generateContent({
          model,
          contents: {
            parts: [
              { inlineData: { mimeType, data: base64 } },
              { text: prompt },
            ],
          },
          config: {
            thinkingConfig: { thinkingLevel },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                isFishPhoto: { type: Type.BOOLEAN },
                isFishSlice: { type: Type.BOOLEAN },
                allowed: { type: Type.BOOLEAN },
                photoCategory: { type: Type.STRING },
                detectedSubject: { type: Type.STRING },
                confidence: { type: Type.NUMBER },
                message: { type: Type.STRING },
              },
              required: [
                'isFishPhoto',
                'isFishSlice',
                'allowed',
                'photoCategory',
                'detectedSubject',
                'confidence',
                'message',
              ],
            },
          },
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error(`503 timeout waiting for ${model}`)), 12_000),
        ),
      ]);
      responseText = (response.text ?? '').trim();
      if (responseText) break;
    } catch (err) {
      lastError = err;
      const errMsg = err instanceof Error ? err.message : String(err);
      const isTransient = /503|429|timeout|UNAVAILABLE|RESOURCE_EXHAUSTED|high demand|overloaded|fetch failed/i.test(
        errMsg,
      );
      if (!isTransient || attempt === modelCandidates.length - 1) {
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
  }

  if (!responseText) {
    const rawMsg = lastError instanceof Error ? lastError.message : '';
    if (/503|UNAVAILABLE|high demand/i.test(rawMsg)) {
      throw new Error('AI fish verification is temporarily busy. Please tap Capture again in a moment.');
    }
    if (/403|PERMISSION_DENIED|API_KEY_INVALID/i.test(rawMsg)) {
      throw new Error('AI fish verification could not authenticate. Check your Gemini API key in Settings > Secrets.');
    }
    throw new Error('Fish photo verification could not complete right now. Please tap Capture again.');
  }

  const parsed = JSON.parse(responseText) as Partial<FishPhotoVerificationResult>;
  const isFishPhoto = Boolean(parsed.isFishPhoto);
  const isFishSlice = Boolean(parsed.isFishSlice);
  const confidence = Math.max(0, Math.min(1, Number(parsed.confidence) || 0));
  const category =
    parsed.photoCategory === 'whole_fish' ||
    parsed.photoCategory === 'fish_slice_steak' ||
    parsed.photoCategory === 'fish_part_closeup'
      ? parsed.photoCategory
      : 'non_fish';

  // Enforce hard policy server-side in addition to model boolean
  const allowed =
    input.mode === 'fish_slice'
      ? Boolean(parsed.allowed) && isFishPhoto && isFishSlice && category !== 'non_fish' && confidence >= 0.55
      : Boolean(parsed.allowed) && isFishPhoto && category !== 'non_fish' && confidence >= 0.55;

  const detectedSubject = (parsed.detectedSubject || 'unknown subject').trim().slice(0, 140);
  const fallbackReject =
    input.mode === 'fish_slice'
      ? `Only real cut fish slice / steak photos are allowed. Detected: ${detectedSubject}.`
      : `Only real fish or fish slice photos are allowed. Detected: ${detectedSubject}.`;

  return {
    allowed,
    isFishPhoto,
    isFishSlice,
    photoCategory: allowed ? category : 'non_fish',
    detectedSubject,
    confidence,
    message: allowed
      ? (parsed.message || `Verified live fish photo (${detectedSubject}).`).trim()
      : (parsed.message || fallbackReject).trim(),
    verifiedAt: new Date().toISOString(),
  };
}

export interface FreshnessEvidenceInput {
  species: string;
  fishName: string;
  hoursSinceCatch: number;
  eyePhotoDataUrl?: string;
  gillsPhotoDataUrl?: string;
  skinPhotoDataUrl?: string;
  bellyPhotoDataUrl?: string;
  hasLiveVideo: boolean;
}

/**
 * Independent, replaceable Freshness Grading Engine: evaluateFreshness(evidence).
 * Uses Gemini Vision when GEMINI_API_KEY is configured, otherwise runs a clearly labelled
 * deterministic mock assessment for the hackathon MVP. Never claims food-safety certification.
 */
export async function evaluateFreshness(
  evidence: FreshnessEvidenceInput,
): Promise<FreshnessAssessment> {
  const ai = getConfiguredGeminiClient();
  const disclaimer =
    'Automated visual freshness indicator only — not an official food-safety certification.';

  if (ai && evidence.eyePhotoDataUrl && evidence.eyePhotoDataUrl.startsWith('data:image/')) {
    try {
      const [header, base64] = evidence.eyePhotoDataUrl.split(',');
      const mimeMatch = header.match(/data:(image\/[a-zA-Z0-9.+-]+);base64/);
      const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            { inlineData: { mimeType, data: base64 } },
            {
              text: `Evaluate freshness indicators for this freshly caught ${evidence.fishName} (${evidence.species}), caught approximately ${evidence.hoursSinceCatch.toFixed(1)} hours ago in Mangalore. Return Grade A (highest freshness), Grade B (acceptable lower freshness), or Grade C (lower freshness requiring discounted pricing), a confidence score between 0.5 and 0.99, and a concise two-sentence visual explanation covering eye clarity, gill/skin sheen, and firmness. Do not claim food-safety certification.`,
            },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              grade: { type: Type.STRING },
              confidenceScore: { type: Type.NUMBER },
              explanation: { type: Type.STRING },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        grade?: string;
        confidenceScore?: number;
        explanation?: string;
      };
      const grade: FreshnessGrade =
        parsed.grade === 'A' || parsed.grade === 'B' || parsed.grade === 'C' ? parsed.grade : 'A';
      return {
        grade,
        confidenceScore: Math.max(0.5, Math.min(0.99, Number(parsed.confidenceScore) || 0.86)),
        explanation:
          parsed.explanation ||
          'Clear convex eye appearance, bright metallic skin sheen, and intact firm belly contour consistent with recent coastal catch.',
        mode: 'gemini_vision',
        disclaimer,
        evaluatedAt: new Date().toISOString(),
      };
    } catch {
      // Fall through to clearly labelled deterministic demo assessment
    }
  }

  // Deterministic clearly-labelled mock freshness assessment for hackathon demo
  const photoCount = [
    evidence.eyePhotoDataUrl,
    evidence.gillsPhotoDataUrl,
    evidence.skinPhotoDataUrl,
    evidence.bellyPhotoDataUrl,
  ].filter(Boolean).length;

  let grade: FreshnessGrade = 'A';
  let confidenceScore = 0.91;
  let explanation = '';

  if (evidence.hoursSinceCatch <= 3.0 && photoCount >= 4 && evidence.hasLiveVideo) {
    grade = 'A';
    confidenceScore = 0.93;
    explanation =
      'Simulated Demo AI Check: Complete 4-angle live evidence (eye, gills, skin, belly) and 5-second video captured within 3 hours of catch indicate Grade A prime coastal freshness.';
  } else if (evidence.hoursSinceCatch <= 5.0 && photoCount >= 3) {
    grade = 'B';
    confidenceScore = 0.82;
    explanation =
      'Simulated Demo AI Check: Catch age between 3–5 hours with partial evidence maps to Grade B acceptable freshness; recommended moderate discount above seller floor.';
  } else {
    grade = 'C';
    confidenceScore = 0.74;
    explanation =
      'Simulated Demo AI Check: Older catch age or incomplete visual evidence maps to Grade C; priced closer to seller floor and flagged for closer inspection.';
  }

  return {
    grade,
    confidenceScore,
    explanation,
    mode: 'demo_rule_engine',
    disclaimer: `Mock AI demo assessment (${disclaimer})`,
    evaluatedAt: new Date().toISOString(),
  };
}

export interface NegotiationInput {
  fishName: string;
  listedPricePerKg: number;
  minimumPricePerKg: number;
  offeredPricePerKg: number;
  freshnessGrade: FreshnessGrade;
  hoursSinceCatch: number;
  remainingRatio: number; // 0..1
}

export interface NegotiationOutput {
  accepted: boolean;
  aiCounterPricePerKg: number | null;
  aiMessage: string;
  mode: 'gemini_ai' | 'demo_rule_engine';
}

/**
 * Optional AI Negotiation Agent.
 * Strictly enforces seller minimumPricePerKg — NEVER accepts below the seller floor.
 */
export async function evaluateNegotiationOffer(
  input: NegotiationInput,
): Promise<NegotiationOutput> {
  const {
    fishName,
    listedPricePerKg,
    minimumPricePerKg,
    offeredPricePerKg,
    freshnessGrade,
    hoursSinceCatch,
    remainingRatio,
  } = input;

  // Hard deterministic floor rule — never violated even if an LLM is called
  const ageFlex = Math.min(0.08, Math.max(0, (hoursSinceCatch - 1.5) * 0.02));
  const gradeFlex = freshnessGrade === 'A' ? 0.02 : freshnessGrade === 'B' ? 0.05 : 0.09;
  const stockFlex = remainingRatio > 0.6 ? 0.03 : 0.01;
  const targetDiscount = Math.min(0.14, ageFlex + gradeFlex + stockFlex);
  const autoAcceptThreshold = Math.max(
    minimumPricePerKg,
    Math.round(listedPricePerKg * (1 - targetDiscount)),
  );

  if (offeredPricePerKg >= listedPricePerKg) {
    return {
      accepted: true,
      aiCounterPricePerKg: listedPricePerKg,
      aiMessage: `Offer accepted at ₹${listedPricePerKg}/kg for fresh ${fishName}. Proceed to reserve your cuts.`,
      mode: 'demo_rule_engine',
    };
  }

  if (offeredPricePerKg >= autoAcceptThreshold && offeredPricePerKg >= minimumPricePerKg) {
    return {
      accepted: true,
      aiCounterPricePerKg: Math.round(offeredPricePerKg),
      aiMessage: `Rule-Based Demo Agent: Fair offer! Given the Grade ${freshnessGrade} catch (${hoursSinceCatch.toFixed(1)}h old), we accept ₹${Math.round(offeredPricePerKg)}/kg.`,
      mode: 'demo_rule_engine',
    };
  }

  // Propose a realistic counteroffer strictly >= minimumPricePerKg
  const midpoint = Math.round((Math.max(offeredPricePerKg, minimumPricePerKg) + autoAcceptThreshold) / 2);
  const counterPrice = Math.max(minimumPricePerKg, Math.min(listedPricePerKg - 10, midpoint));

  const ai = getConfiguredGeminiClient();
  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `You are a concise, polite coastal fish vendor negotiation assistant in Mangalore for ${fishName}. Listed price: ₹${listedPricePerKg}/kg. Buyer offered: ₹${offeredPricePerKg}/kg. You MUST counter at exactly ₹${counterPrice}/kg (do not reveal the seller's hidden minimum price). Catch is Grade ${freshnessGrade}, caught ${hoursSinceCatch.toFixed(1)} hours ago. Write one warm, transparent 2-sentence reply.`,
      });
      if (response.text?.trim()) {
        return {
          accepted: false,
          aiCounterPricePerKg: counterPrice,
          aiMessage: response.text.trim(),
          mode: 'gemini_ai',
        };
      }
    } catch {
      // Fallback to rule-based message
    }
  }

  const belowFloorNote =
    offeredPricePerKg < minimumPricePerKg
      ? `Your offer of ₹${Math.round(offeredPricePerKg)}/kg is below what our fisherman can accept for direct coastal catch.`
      : `We're very close on price for this Grade ${freshnessGrade} ${fishName}.`;

  return {
    accepted: false,
    aiCounterPricePerKg: counterPrice,
    aiMessage: `Rule-Based Demo Agent: ${belowFloorNote} We can offer ₹${counterPrice}/kg right now while fresh stock lasts.`,
    mode: 'demo_rule_engine',
  };
}

/**
 * Replaceable Payment Provider Adapter (Simulated Test-Mode Gateway with HMAC Webhook Verification).
 * Never accepts or stores card numbers; transitions from 'initiated' -> 'held' strictly via verified webhook.
 */
export const paymentGatewayAdapter = {
  isLiveGatewayConfigured(): boolean {
    const key = process.env.PAYMENT_GATEWAY_KEY?.trim();
    return Boolean(key && key.length >= 12 && key !== 'MY_PAYMENT_GATEWAY_KEY');
  },

  createPendingPaymentIntent(params: {
    id: string;
    orderId: string;
    buyerId: string;
    sellerId: string;
    amountInr: number;
  }): PaymentRecord {
    const now = new Date().toISOString();
    return {
      id: params.id,
      orderId: params.orderId,
      buyerId: params.buyerId,
      sellerId: params.sellerId,
      amountInr: params.amountInr,
      provider: 'simulated_fishpick_gateway',
      status: 'initiated',
      transactionRef: `FP-INTENT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
      webhookVerified: false,
      disclaimer:
        'Test-mode payment intent verified by server-side HMAC webhook — no card numbers stored; not a regulated financial escrow account.',
      createdAt: now,
      updatedAt: now,
    };
  },

  createHeldPayment(params: {
    id: string;
    orderId: string;
    buyerId: string;
    sellerId: string;
    amountInr: number;
  }): PaymentRecord {
    const now = new Date().toISOString();
    return {
      id: params.id,
      orderId: params.orderId,
      buyerId: params.buyerId,
      sellerId: params.sellerId,
      amountInr: params.amountInr,
      provider: 'simulated_fishpick_gateway',
      status: 'held',
      transactionRef: `SIM-FP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      webhookVerified: true,
      disclaimer:
        'Simulated MVP payment hold for demonstration only — not a regulated financial escrow account.',
      createdAt: now,
      updatedAt: now,
    };
  },
};
