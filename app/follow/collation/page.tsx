import type { Metadata } from "next";
import { CollationCheckPage } from "../../../components/follow/CollationCheck";
import { readFollowConfig } from "../../../lib/followmyvote/followConfig";

export const metadata: Metadata = {
  title: "Check your ward's total | VoteLens",
  description:
    "Add up the polling-unit results for your ward from INEC's IReV portal and compare them with the totals announced at the ward collation centre.",
};

export default function CollationPage() {
  // Read on the server at build time, like /follow: only a yes/no reaches the browser.
  const photoReading = readFollowConfig().nearAi !== null;
  return <CollationCheckPage photoReading={photoReading} />;
}
