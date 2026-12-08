import type { Metadata } from "next";
import { TokenAction } from "../../../components/follow/TokenAction";

export const metadata: Metadata = {
  title: "Stop reminders | VoteLens",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { token } = await searchParams;

  return (
    <TokenAction token={typeof token === "string" ? token : null} action="unsubscribe" />
  );
}
