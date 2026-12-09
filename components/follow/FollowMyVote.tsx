"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { parsePollingUnitCode, type ParsedPollingUnit } from "../../lib/followmyvote/pollingUnit";
import { UNIT_STORAGE_KEY, readStored, removeStored, writeStored } from "./browserStorage";
import { FollowHeader } from "./FollowHeader";
import { DraftNotice, EnglishOnlyNote, LanguageProvider, useLanguage } from "./language";
import { ElectionCountdown } from "./ElectionCountdown";
import { PollingUnitStep } from "./PollingUnitStep";
import { ReadinessChecklist } from "./ReadinessChecklist";
import { ResultCheck } from "./ResultCheck";
import { AlertSignup } from "./AlertSignup";
import type { SubscriptionChannel } from "../../lib/followmyvote/subscription";

const LEGACY_AUTH_KEYS = ["votelens.local-auth.users", "votelens.local-auth.session"];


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

export function FollowMyVote(props: Props) {
  return (
    <LanguageProvider>
      <FollowMyVotePage {...props} />
    </LanguageProvider>
  );
}

function FollowMyVotePage({ reminderChannels, photoReading }: Props) {
  const { text } = useLanguage();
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
      <FollowHeader />

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
        <DraftNotice />
        <section className="space-y-4">
          <p className="editorial-kicker">{text.hero.kicker}</p>
          <h1 className="font-display text-3xl font-black leading-tight tracking-[-0.03em] sm:text-5xl">
            {text.hero.title}
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-on-surface-variant sm:text-lg">
            {text.hero.intro}
          </p>
          <ElectionCountdown />
        </section>

        <PollingUnitStep unit={unit} onChange={handleUnitChange} />
        <ReadinessChecklist />
        <div className="space-y-3">
          <EnglishOnlyNote />
          <ResultCheck unitCode={unit?.normalized ?? null} photoReading={photoReading} />
        </div>
        <section
          className="dashboard-card shadow-civilized space-y-3 p-5 sm:p-8"
          aria-labelledby="collation-heading"
        >
          <p className="metric-label">{text.collationCard.step}</p>
          <h2 id="collation-heading" className="font-display text-2xl font-black tracking-tight">
            {text.collationCard.title}
          </h2>
          <p className="text-sm leading-relaxed text-on-surface-variant">{text.collationCard.body}</p>
          <EnglishOnlyNote message={text.collationCard.englishOnlyPage} />
          <Link href="/follow/collation" className="primary-button inline-flex px-6 py-3 font-bold">
            {text.collationCard.cta}
          </Link>
        </section>
        {/* Keyed by unit so a "signed up" status never carries over to a different unit. */}
        <AlertSignup
          key={unit?.normalized ?? "no-unit"}
          unitCode={unit?.normalized ?? null}
          channels={reminderChannels}
        />

        <p className="text-xs leading-relaxed text-on-surface-variant">{text.footer}</p>
      </main>
    </div>
  );
}
