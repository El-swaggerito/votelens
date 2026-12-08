import { NextResponse } from "next/server";
import { validateSubscription } from "../../../lib/followmyvote/subscription";
import {
  StoreNotConfiguredError,
  getSubscriptionStore,
} from "../../../lib/followmyvote/subscriptionStore";
import { hasOperatorDetails } from "../../../lib/site";

const MAX_BODY_BYTES = 2_000;

/**
 * POST /api/follow — sign up for reminders about one polling unit.
 * Body: { unitCode, channel: "whatsapp" | "email", contact, consent: true }
 *
 * Responses: 201 saved, 400 invalid input, 413 too large, 503 not switched on
 * (no operator details or no storage configured), 500 store failure.
 * Contacts are personal data: never log them.
 */
export async function POST(request: Request) {
  // Don't collect contacts until the privacy notice names who holds them.
  if (!hasOperatorDetails) {
    return NextResponse.json({ error: "Reminders are not switched on yet." }, { status: 503 });
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Request too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Send the sign-up as JSON." }, { status: 400 });
  }

  const result = validateSubscription(body);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  try {
    await getSubscriptionStore().save(result.subscription);
  } catch (error) {
    if (error instanceof StoreNotConfiguredError) {
      return NextResponse.json({ error: "Reminders are not switched on yet." }, { status: 503 });
    }
    console.error("follow subscription save failed:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "We couldn't save that just now. Please try again." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, unitCode: result.subscription.unitCode }, { status: 201 });
}
