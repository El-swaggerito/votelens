import Link from "next/link";

/** Top bar shared by the Follow My Vote pages. */
export function FollowHeader() {
  return (
    <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md shadow-civilized">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="font-display text-xl font-black text-primary">
          VoteLens
        </Link>
        <Link
          href="/follow"
          className="text-xs font-semibold uppercase tracking-[0.14em] text-on-surface-variant"
        >
          Follow My Vote
        </Link>
      </div>
    </header>
  );
}
