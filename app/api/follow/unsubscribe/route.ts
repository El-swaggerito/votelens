import { NextResponse } from "next/server";
import { unsubscribe } from "../../../../lib/followmyvote/signupService";
import { getSignupDeps, readSmallJson } from "../../../../lib/followmyvote/server";

/**
 * POST /api/follow/unsubscribe — deletes a sign-up.
 * Token from the query string (so email "one-click unsubscribe", RFC 8058,
 * can POST straight to the link) or from a JSON body { token }.
 */
export async function POST(request: Request) {
  const fromQuery = new URL(request.url).searchParams.get("token");
  const token =
    fromQuery ?? ((await readSmallJson(request)) as { token?: unknown } | undefined)?.token;
  const result = await unsubscribe(getSignupDeps(), token);
  return NextResponse.json(result.body, { status: result.status });
}
