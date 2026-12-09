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
            <strong>If you use a photo to fill in result figures:</strong> the photo is sent to our AI provider,
            which reads the figures and sends them back to your browser. VoteLens does not store the photo or the
            figures. Photograph only the result sheet, not people.
          </li>
          <li>
            <strong>With reminders:</strong> your polling unit code, the email address you give us, and when you
            agreed to this notice and confirmed it. We also note which of the five reminders we have sent you,
            so nobody gets one twice; that record is deleted with your contact.
          </li>
          <li>
            <strong>To stop abuse of the sign-up form:</strong> a one-way coded version of your IP address and
            contact, which can&apos;t be turned back into either. It only counts sign-up attempts and is deleted
            within 2 days.
          </li>
        </ul>
        <p>
          Reminders only start after you press the confirmation link we send you, so nobody can sign you up
          without your knowledge.
        </p>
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
          The site is hosted on Vercel. Reminder sign-ups are stored in a Supabase database. Emails are sent
          through Resend. Result-sheet photos are read by an AI model through NEAR AI. If we add WhatsApp reminders, we will name the provider here before any are sent.
        </p>
      </Section>

      <Section title="How long we keep it">
        <p>
          If you don&apos;t confirm a sign-up, we delete it after 7 days. If you stop reminders with the link in
          any message, we delete your contact straight away. Otherwise we delete reminder contacts once the 2027
          general elections are over, and no later than 30 June 2027, or sooner if you ask.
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
