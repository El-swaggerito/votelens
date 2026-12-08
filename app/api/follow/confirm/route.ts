import { NextResponse } from "next/server";
import { confirmSignup } from "../../../../lib/followmyvote/signupService";
import { getSignupDeps, readSmallJson } from "../../../../lib/followmyvote/server";

/**
 * POST /api/follow/confirm — body { token }. Activates a pending sign-up.
 * POST, not GET: email scanners open links automatically, and a GET that
 * confirmed would let them confirm on the person's behalf.
 */
export async function POST(request: Request) {
  const result = await confirmSignup(getSignupDeps(), await readSmallJson(request));
  return NextResponse.json(result.body, { status: result.status });
}
