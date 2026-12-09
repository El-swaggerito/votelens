import { NextResponse } from "next/server";
import { readFollowConfig } from "../../../../lib/followmyvote/followConfig";
import { runReminders } from "../../../../lib/followmyvote/reminderService";
import { getReminderDeps, hasBearerSecret } from "../../../../lib/followmyvote/server";

/**
 * GET /api/follow/reminders — the daily reminder job (schedule in vercel.json).
 * Vercel's scheduler calls it with `Authorization: Bearer $CRON_SECRET`;
 * any other caller gets 401. Returns counts only.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  const { cronSecret } = readFollowConfig();
  if (!cronSecret) {
    return NextResponse.json({ error: "The reminder job is not switched on." }, { status: 503 });
  }
  if (!hasBearerSecret(request.headers, cronSecret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await runReminders(getReminderDeps());
  return NextResponse.json(result.body, { status: result.status });
}
