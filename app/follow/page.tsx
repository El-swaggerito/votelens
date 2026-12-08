import type { Metadata } from "next";
import { FollowMyVote } from "../../components/follow/FollowMyVote";

export const metadata: Metadata = {
  title: "Follow My Vote | VoteLens",
  description:
    "Get ready for the 16 January 2027 elections, then check that your polling unit's result on INEC's IReV portal matches the one announced at your unit.",
};

export default function FollowPage() {
  return <FollowMyVote />;
}
