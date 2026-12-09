"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { parsePollingUnitCode, type ParsedPollingUnit } from "../../lib/followmyvote/pollingUnit";
import { readStored, removeStored, writeStored } from "./browserStorage";
import { ElectionCountdown } from "./ElectionCountdown";
import { PollingUnitStep } from "./PollingUnitStep";
import { ReadinessChecklist } from "./ReadinessChecklist";
import { ResultCheck } from "./ResultCheck";
import { AlertSignup } from "./AlertSignup";
import type { SubscriptionChannel } from "../../lib/followmyvote/subscription";

const LEGACY_AUTH_KEYS = ["votelens.local-auth.users", "votelens.local-auth.session"];

const UNIT_STORAGE_KEY = "votelens.follow.unit";

type ValidUnit = Extract<ParsedPollingUnit, { ok: true }>;

/**
 * Follow My Vote: one voter, one polling unit, from "am I on the register"
 * to "did my unit's result reach INEC intact".
 *
 * Deliberately no sign-in and no framer-motion here: most visitors arrive on a
 * phone from a shared WhatsApp link, often on slow data, and the only thing we
 * keep is the polling-unit code in this browser.
 */
type Props = {
  reminderChannels: SubscriptionChannel[];
  /** AI reading of result-sheet photos is switched on. */
  photoReading: boolean;
};

export function FollowMyVote({ reminderChannels, photoReading }: Props) {
  const [unit, setUnit] = useState<ValidUnit | null>(null);

  useEffect(() => {
    // The old local sign-in (removed Dec 2026) kept passwords in plain text in
    // these keys. Clear them for anyone who used it.
    LEGACY_AUTH_KEYS.forEach(removeStored);

    const saved = readStored<string | null>(UNIT_STORAGE_KEY, null);
    if (!saved) return;
    const parsed = parsePollingUnitCode(saved);
    if (parsed.ok) {
      // Restoring from storage has to happen after hydration.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setUnit(parsed);
    }
  }, []);

  function handleUnitChange(next: ValidUnit | null) {
    setUnit(next);
    if (next) {
      writeStored(UNIT_STORAGE_KEY, next.normalized);
    } else {
      removeStored(UNIT_STORAGE_KEY);
    }
  }

  return (
    <div className="flex-1 bg-surface text-on-surface">
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md shadow-civilized">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="font-display text-xl font-black text-primary">
            VoteLens
          </Link>
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-on-surface-variant">
            Follow My Vote
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
        <section className="space-y-4">
          <p className="editorial-kicker">2027 general elections</p>
          <h1 className="font-display text-3xl font-black leading-tight tracking-[-0.03em] sm:text-5xl">
            Follow your vote from the register to the result.
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-on-surface-variant sm:text-lg">
            Get ready for election day, then check that the result INEC uploads for your
            polling unit matches the one announced at your unit. No account needed.
          </p>
          <ElectionCountdown />
        </section>

        <PollingUnitStep unit={unit} onChange={handleUnitChange} />
        <ReadinessChecklist />
        <ResultCheck unitCode={unit?.normalized ?? null} photoReading={photoReading} />
        {/* Keyed by unit so a "signed up" status never carries over to a different unit. */}
        <AlertSignup
          key={unit?.normalized ?? "no-unit"}
          unitCode={unit?.normalized ?? null}
          channels={reminderChannels}
        />

        <p className="text-xs leading-relaxed text-on-surface-variant">
          VoteLens is an independent civic project and is not affiliated with INEC. Official
          information comes from INEC; use the INEC links on this page to confirm anything
          important.
        </p>
      </main>
    </div>
  );
}
