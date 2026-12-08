import type { Metadata } from "next";
import Link from "next/link";
import { CONSENT_VERSION } from "../../lib/followmyvote/subscription";
import { SITE_OPERATOR, hasOperatorDetails } from "../../lib/site";

export const metadata: Metadata = {
  title: "Privacy | VoteLens",
  description: "What VoteLens collects, why, and how to have it deleted.",
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-8 px-4 py-10 sm:px-6 sm:py-16">
      <Link href="/" className="font-display text-xl font-black text-primary">
        VoteLens
      </Link>

      <header className="space-y-2">
        <h1 className="font-display text-3xl font-black tracking-tight sm:text-4xl">Privacy notice</h1>
        <p className="text-sm text-on-surface-variant">Version {CONSENT_VERSION}</p>
      </header>

      <Section title="Who we are">
        {hasOperatorDetails ? (
          <p>
            VoteLens is run by {SITE_OPERATOR.name}. Write to{" "}
            <a className="font-semibold text-primary underline" href={`mailto:${SITE_OPERATOR.contactEmail}`}>
              {SITE_OPERATOR.contactEmail}
            </a>{" "}
            about anything on this page.
          </p>
        ) : (
          <p className="rounded-xl bg-red-50 p-4 font-semibold text-red-800">
            Operator details have not been published yet. Do not sign up for reminders until they are.
          </p>
        )}
        <p>VoteLens is an independent civic project. It is not part of, or endorsed by, INEC.</p>
      </Section>

      <Section title="What we collect">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Without reminders:</strong> nothing. Your polling unit code, checklist ticks and any
            result figures you type stay in your own browser.
          </li>
          <li>
            <strong>With reminders:</strong> your polling unit code, the WhatsApp number or email address you
            give us, and when you agreed to this notice.
          </li>
        </ul>
        <p>We never ask for your VIN, your PVC, your date of birth, or how you voted.</p>
      </Section>

      <Section title="Why, and on what basis">
        <p>
          We use your contact only to send reminders about election dates and your polling unit&apos;s
          result, because you asked us to. Your consent is the legal basis, and you can withdraw it at any time.
        </p>
        <p>We do not sell your data, share it with political parties or campaigns, or use it for advertising.</p>
      </Section>

      <Section title="Who handles it for us">
        <p>
          The site is hosted on Vercel. Reminder sign-ups are stored in a Supabase database. Messages will be
          sent through a WhatsApp or email provider, which we will name here before the first reminder goes out.
        </p>
      </Section>

      <Section title="How long we keep it">
        <p>
          We delete reminder contacts once the 2027 general elections are over, and no later than 30 June 2027,
          or sooner if you ask.
        </p>
      </Section>

      <Section title="Your rights">
        <p>
          Under the Nigeria Data Protection Act 2023 you can ask to see, correct or delete your data, and you
          can withdraw consent. You can also complain to the Nigeria Data Protection Commission.
        </p>
      </Section>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 leading-relaxed">
      <h2 className="font-display text-xl font-bold">{title}</h2>
      {children}
    </section>
  );
}
