import type { Metadata } from "next";
import { FollowMyVote } from "../../components/follow/FollowMyVote";
import { availableChannels, readFollowConfig } from "../../lib/followmyvote/followConfig";
import { hasOperatorDetails } from "../../lib/site";

export const metadata: Metadata = {
  title: "Follow My Vote | VoteLens",
  description:
    "Get ready for the 16 January 2027 elections, then check that your polling unit's result on INEC's IReV portal matches the one announced at your unit.",
};

export default function FollowPage() {
  // Read on the server (at build time for this static page), so secrets stay
  // here and only the list of working channels reaches the browser.
  // Redeploy after changing reminder env vars.
  const config = readFollowConfig();
  const channels = availableChannels(config, hasOperatorDetails);
  return <FollowMyVote reminderChannels={channels} photoReading={config.nearAi !== null} />;
}
