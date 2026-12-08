import type { Metadata } from "next";
import { TokenAction } from "../../../components/follow/TokenAction";

export const metadata: Metadata = {
  title: "Confirm reminders | VoteLens",
  // The token in this URL must not leak to other sites or search engines.
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default async function ConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { token } = await searchParams;

  return (
    <TokenAction token={typeof token === "string" ? token : null} action="confirm" />
  );
}
