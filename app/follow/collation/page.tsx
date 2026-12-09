import type { Metadata } from "next";
import { CollationCheck } from "../../../components/follow/CollationCheck";
import { FollowHeader } from "../../../components/follow/FollowHeader";
import { readFollowConfig } from "../../../lib/followmyvote/followConfig";

export const metadata: Metadata = {
  title: "Check your ward's total | VoteLens",
  description:
    "Add up the polling-unit results for your ward from INEC's IReV portal and compare them with the totals announced at the ward collation centre.",
};

export default function CollationPage() {
  // Read on the server at build time, like /follow: only a yes/no reaches the browser.
  const photoReading = readFollowConfig().nearAi !== null;
  return (
    <div className="flex-1 bg-surface text-on-surface">
      <FollowHeader />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <CollationCheck photoReading={photoReading} />
      </main>
    </div>
  );
}
