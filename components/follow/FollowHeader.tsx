"use client";

import Link from "next/link";
import { LanguagePicker } from "./language";

/** Top bar shared by the Follow My Vote pages. */
export function FollowHeader() {
  return (
    <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md shadow-civilized">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="font-display text-xl font-black text-primary">
          VoteLens
        </Link>
        <div className="flex items-center gap-3">
          <Link
            href="/follow"
            className="hidden text-xs font-semibold uppercase tracking-[0.14em] text-on-surface-variant sm:inline"
          >
            Follow My Vote
          </Link>
          <LanguagePicker />
        </div>
      </div>
    </header>
  );
}
