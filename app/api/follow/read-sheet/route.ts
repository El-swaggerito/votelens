import { NextResponse } from "next/server";
import { readFollowConfig } from "../../../../lib/followmyvote/followConfig";
import { MAX_IMAGE_DATA_URL_CHARS, readSheet } from "../../../../lib/followmyvote/sheetReaderService";
import { createSupabaseStore } from "../../../../lib/followmyvote/subscriptionStore";
import { clientIpFrom } from "../../../../lib/followmyvote/server";

// Vision models can take a while on a full-page photo.
export const maxDuration = 60;

/**
 * POST /api/follow/read-sheet — body { image: "data:image/jpeg;base64,..." }.
 * Returns the figures the AI could read, for the voter to confirm.
 * The photo is not stored and never logged.
 */
export async function POST(request: Request) {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_IMAGE_DATA_URL_CHARS + 1_000) {
    return NextResponse.json({ error: "That photo is too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > MAX_IMAGE_DATA_URL_CHARS + 1_000) {
      return NextResponse.json({ error: "That photo is too large." }, { status: 413 });
    }
    body = JSON.parse(raw);
  } catch {
    body = undefined;
  }

  const config = readFollowConfig();
  const result = await readSheet(
    { config, store: config.supabase ? createSupabaseStore(config.supabase) : null },
    body,
    clientIpFrom(request.headers),
  );
  return NextResponse.json(result.body, { status: result.status });
}
