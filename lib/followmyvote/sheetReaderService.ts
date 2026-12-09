import type { FollowConfig } from "./followConfig";
import {
  isImageDataUrl,
  readResultSheet,
  SheetReaderError,
  type SheetReading,
} from "./sheetReader";
import type { SubscriptionStore } from "./subscriptionStore";
import { rateLimitKey } from "./tokens";

/**
 * POST /api/follow/read-sheet logic: checks, rate limit, then one AI call.
 * Photos are passed straight to NEAR AI and never stored or logged here.
 */
export type ReadSheetResult = {
  status: number;
  body: { ok: true; reading: SheetReading } | { error: string; code?: string };
};

export type ReadSheetDeps = {
  config: FollowConfig;
  store: SubscriptionStore | null;
  fetchImpl?: typeof fetch;
  log?: (message: string) => void;
};

/** About 3 MB of base64, under Vercel's 4.5 MB request limit. */
export const MAX_IMAGE_DATA_URL_CHARS = 3_000_000;

/** Each reading costs AI credits, so keep the limits tight. */
export const READ_SHEET_LIMIT = { windowSeconds: 60 * 60, maxHits: 20 } as const;

/**
 * Fallback when Supabase isn't configured: counts per server instance only, so
 * it is weaker on serverless hosts, but it still stops a single tight loop.
 */
const memoryHits = new Map<string, { windowStart: number; hits: number }>();

function hitMemoryLimit(key: string, now = Date.now()) {
  const windowMs = READ_SHEET_LIMIT.windowSeconds * 1000;
  const windowStart = Math.floor(now / windowMs) * windowMs;
  const current = memoryHits.get(key);
  const hits = current && current.windowStart === windowStart ? current.hits + 1 : 1;
  memoryHits.set(key, { windowStart, hits });
  if (memoryHits.size > 10_000) {
    for (const [entryKey, entry] of memoryHits) {
      if (entry.windowStart !== windowStart) memoryHits.delete(entryKey);
    }
  }
  return hits <= READ_SHEET_LIMIT.maxHits;
}

/** For tests. */
export function resetMemoryLimit() {
  memoryHits.clear();
}

export async function readSheet(
  deps: ReadSheetDeps,
  body: unknown,
  clientIp: string,
): Promise<ReadSheetResult> {
  const log = deps.log ?? ((message: string) => console.error(message));
  const nearAi = deps.config.nearAi;
  if (!nearAi) {
    return { status: 503, body: { error: "Photo reading isn't switched on.", code: "unavailable" } };
  }

  const image = (body as { image?: unknown } | null | undefined)?.image;
  if (!isImageDataUrl(image, MAX_IMAGE_DATA_URL_CHARS)) {
    return {
      status: 400,
      body: { error: "Send a JPEG, PNG or WebP photo under 2 MB.", code: "invalid_image" },
    };
  }

  try {
    const allowed =
      deps.store && deps.config.tokenSecret
        ? await deps.store.hitRateLimit(
            rateLimitKey("ip", `read-sheet:${clientIp}`, deps.config.tokenSecret),
            READ_SHEET_LIMIT.windowSeconds,
            READ_SHEET_LIMIT.maxHits,
          )
        : hitMemoryLimit(clientIp);
    if (!allowed) {
      return {
        status: 429,
        body: { error: "Too many photos for now. Type the figures in, or try again later.", code: "rate_limited" },
      };
    }
  } catch (error) {
    log(`read-sheet rate limit failed: ${error instanceof Error ? error.message : "unknown error"}`);
    return { status: 500, body: { error: "We couldn't read that just now. Please try again." } };
  }

  try {
    const reading = await readResultSheet(nearAi, image, deps.fetchImpl);
    return { status: 200, body: { ok: true, reading } };
  } catch (error) {
    if (error instanceof SheetReaderError && error.kind === "not-a-sheet") {
      return {
        status: 422,
        body: {
          error: "That photo doesn't look like a result sheet. Try a clearer photo of the whole form.",
          code: "not_a_sheet",
        },
      };
    }
    if (error instanceof SheetReaderError && error.kind === "unparseable") {
      return {
        status: 422,
        body: {
          error: "We couldn't read the figures from that photo. Try a sharper, straight-on photo, or type them in.",
          code: "unreadable",
        },
      };
    }
    log(`read-sheet failed: ${error instanceof Error ? error.message : "unknown error"}`);
    return {
      status: 502,
      body: { error: "Photo reading isn't working right now. Type the figures in instead." },
    };
  }
}
