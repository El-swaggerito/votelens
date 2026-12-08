import { NextResponse } from "next/server";
import { startSignup } from "../../../lib/followmyvote/signupService";
import { clientIpFrom, getSignupDeps, readSmallJson } from "../../../lib/followmyvote/server";

/**
 * POST /api/follow — start a reminder sign-up for one polling unit.
 * Body: { unitCode, channel: "whatsapp" | "email", contact, consent: true }
 *
 * Nothing is active until the person confirms from the message we send
 * (see /follow/confirm), so no one can sign up someone else.
 * Responses: 202 confirmation sent, 400 invalid input, 429 rate limited,
 * 503 not switched on (or channel unavailable), 500 store/provider failure.
 */
export async function POST(request: Request) {
  const body = await readSmallJson(request);
  const result = await startSignup(getSignupDeps(), body, clientIpFrom(request.headers));
  return NextResponse.json(result.body, { status: result.status });
}
