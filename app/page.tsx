"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { Navbar } from "../components/layout/Navbar";
import { Footer } from "../components/layout/Footer";

// Senior-level Animation Constants
 const EASING: [number, number, number, number] = [0.16, 1, 0.3, 1]; // Custom cubic-bezier for professional feel
 const DURATION = 0.8;
 
 const fadeInUp = {
   initial: { opacity: 0, y: 20 },
   animate: { opacity: 1, y: 0 },
   transition: { duration: DURATION, ease: EASING },
 };

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const featureCards = [
  {
    title: "Your Election Calendar",
    description:
      "Your personal view of upcoming elections, the offices on your ballot, and what to do before each date.",
    accent: "DA",
    className: "md:col-span-4 lg:col-span-3 bg-surface-container-lowest",
    bodyClassName: "text-on-surface",
  },
  {
    title: "PVC Status Tracker",
    description:
      "Step-by-step guidance and direct links to INEC's official portal to confirm your registration and PVC status.",
    accent: "ID",
    className: "md:col-span-2 lg:col-span-3 bg-primary text-on-primary",
    bodyClassName: "text-on-primary",
    footer: (
      <Link
        href="/follow"
        className="mt-8 inline-block rounded-full bg-on-primary px-6 py-2 text-sm font-bold text-primary"
      >
        Check Status
      </Link>
    ),
  },
  {
    title: "AI Civic Assistant",
    description:
      "Ask any question about electoral laws, polling processes, or candidate manifestos in plain language.",
    accent: "AI",
    className: "md:col-span-3 lg:col-span-2 bg-secondary text-white",
    bodyClassName: "text-white/80",
  },
  {
    title: "Polling Unit Finder",
    description:
      "Enter your polling unit code once to see the ward and LGA it collates into and what is on your ballot.",
    accent: "PU",
    className: "md:col-span-3 lg:col-span-2 bg-surface-container-lowest",
    bodyClassName: "text-on-surface-variant",
  },
  {
    title: "Follow My Vote",
    description:
      "After the count, check that your polling unit's result on INEC's IReV portal matches the sheet posted at your unit.",
    accent: "FV",
    className: "md:col-span-6 lg:col-span-2 bg-surface-container-lowest",
    bodyClassName: "text-on-surface-variant",
  },
];

const trustPoints = [
  {
    title: "Checkable, not just trusted",
    description:
      "Every check shows its working and links to the official INEC record, so you can confirm it yourself.",
    accent: "CK",
  },
  {
    title: "Minimal data",
    description:
      "Follow My Vote works without an account. Your polling unit code stays in your browser unless you ask for reminders.",
    accent: "MD",
  },
];

export default function Home() {
  return (
    <div className="flex-1 bg-surface text-on-surface">
      <Navbar
        branding={{ name: "VoteLens" }}
        showSearch={false}
        rightContent={
          <Link
            className="rounded-full bg-surface-container-low px-4 py-2 text-sm font-semibold text-primary transition-colors hover:bg-surface-container-high"
            href="/follow"
          >
            Follow My Vote
          </Link>
        }
      />
      <main>
        <section className="relative overflow-hidden px-6 pb-20 pt-12 sm:px-8 lg:pb-32 lg:pt-24">
          <div className="absolute inset-0 bg-[linear-gradient(135deg,rgb(0_107_63_/_0.05),transparent_45%,rgb(40_135_49_/_0.05))]" />
          <div className="relative mx-auto grid max-w-[1600px] grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-16 xl:gap-24">
            <motion.div 
              initial="initial"
              animate="animate"
              variants={staggerContainer}
              className="flex flex-col items-center text-center space-y-8 lg:items-start lg:text-left"
            >
              <motion.div 
                variants={fadeInUp}
                className="inline-flex items-center gap-2 rounded-md bg-secondary-container px-4 py-2 text-sm font-medium text-on-secondary-fixed-variant"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-tertiary-container text-xs font-bold text-on-tertiary-container">
                  ✓
                </span>
                Independent civic project
              </motion.div>

              <div className="space-y-6">
                <motion.h1 
                  variants={fadeInUp}
                  className="font-display text-4xl font-black leading-[1.1] tracking-[-0.05em] text-on-surface xs:text-5xl sm:text-6xl lg:text-7xl xl:text-8xl"
                >
                  Your Vote,
                  <br />
                  <span className="text-primary">Your Voice,</span>
                  <br />
                  Your Future
                </motion.h1>

                <motion.p 
                  variants={fadeInUp}
                  className="max-w-xl text-base leading-relaxed text-on-surface-variant sm:text-lg sm:leading-8 lg:text-xl"
                >
                  Get ready for the 16 January elections, then check that your
                  polling unit&apos;s result reached INEC intact. No account
                  needed.
                </motion.p>
              </div>

              <motion.div 
                variants={fadeInUp}
                className="flex flex-col w-full xs:flex-row xs:w-auto gap-4 pt-2"
              >
                <Link
                  className="primary-button flex items-center justify-center gap-2 px-8 py-4 text-lg font-bold w-full xs:w-auto"
                  href="/follow"
                >
                  Follow your vote
                  <span aria-hidden>→</span>
                </Link>
                <Link
                  className="ghost-button px-8 py-4 text-center text-lg font-bold w-full xs:w-auto"
                  href="/privacy"
                >
                  What we collect
                </Link>
              </motion.div>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1, ease: EASING, delay: 0.2 }}
              className="relative w-full max-w-2xl mx-auto lg:max-w-none"
            >
              <div className="absolute -inset-4 rounded-[2rem] bg-[linear-gradient(45deg,rgb(0_107_63_/_0.2),rgb(92_120_101_/_0.1))] blur-3xl" />
              <div className="relative rounded-[1.5rem] bg-surface-container-lowest p-4 shadow-[0_24px_48px_rgb(0_33_16_/_0.08)] sm:p-8">
                <motion.div
                  whileHover={{ scale: 1.01 }}
                  transition={{ duration: 0.4, ease: EASING }}
                >
                  <Image
                    alt="VoteLens UI Preview"
                    className="mb-6 w-full rounded-[1rem] object-cover aspect-[4/3] lg:aspect-auto"
                    height={900}
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuBvu88wqHRWoOIbZGsurfgXerGzD_kIUc3NsmoI8wDD9HvvI1MILOcR9Y4hkl6ECqqy146JCi4NXrQlRfXiqWrdF6P8FOAkIYr9-ha10_QYvnJl1Ug7zOeBQn7ZzohQY401GNnmiU75I37GqI6SX9-YphS-bpKWmVgl7FJqhxskxmFOOF6XphQaT_YN1UuAItGNcJvWbP11NNbhsIAyYkpT3WGDve9yuAW5ilKblLeQq5P-xOszGqCHDHN-KYk3e1DSavRNkU08wxQ"
                    width={1200}
                    priority
                  />
                </motion.div>
                <div className="grid grid-cols-1 xs:grid-cols-3 gap-3 sm:gap-4">
                  {[
                    // Sources: INEC (register of 103M+ after the 2025-26 CVR;
                    // 176,846 polling units; 16 Jan 2027 presidential poll).
                    ["103M+", "Registered voters"],
                    ["176,846", "Polling units"],
                    ["16 Jan", "Election day"],
                  ].map(([value, label], index) => (
                    <motion.div
                      key={label}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.6 + (index * 0.1), duration: 0.5, ease: EASING }}
                      className="rounded-[1rem] bg-surface-container-low px-4 py-4 text-center"
                    >
                      <span className="font-display block text-xl sm:text-2xl font-black text-primary">
                        {value}
                      </span>
                      <span className="mt-1 block text-[10px] sm:text-xs font-semibold uppercase tracking-[0.12em] sm:tracking-[0.18em] text-on-surface-variant">
                        {label}
                      </span>
                    </motion.div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        <section className="bg-surface-container-low px-6 py-20 sm:px-8 lg:py-32 overflow-hidden">
          <div className="mx-auto max-w-[1600px]">
            <motion.div 
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.8, ease: EASING }}
              className="mb-12 text-center lg:text-left lg:mb-16"
            >
              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black tracking-[-0.04em] text-on-surface">
                Democratic Toolset
              </h2>
              <p className="mt-4 text-base sm:text-lg text-on-surface-variant max-w-2xl mx-auto lg:mx-0">
                Curated digital instruments for every citizen architect.
              </p>
            </motion.div>

            <motion.div 
              initial="initial"
              whileInView="animate"
              viewport={{ once: true, margin: "-50px" }}
              variants={staggerContainer}
              className="grid grid-cols-1 gap-6 md:grid-cols-4 lg:grid-cols-6"
            >
              {featureCards.map((card) => (
                <motion.div
                  key={card.title}
                  variants={fadeInUp}
                  whileHover={{ y: -8, boxShadow: "0 25px 50px -12px rgba(0, 33, 16, 0.1)" }}
                  className={`${card.className} rounded-[1.5rem] p-6 sm:p-8 shadow-[0_12px_28px_rgb(0_33_16_/_0.05)] transition-all`}
                >
                  <div
                    className={`mb-6 flex h-12 w-12 items-center justify-center rounded-[1rem] text-sm font-black tracking-[0.14em] ${
                      card.className.includes("bg-primary")
                        ? "bg-white/12 text-on-primary"
                        : card.className.includes("bg-secondary")
                          ? "bg-white/12 text-primary-fixed"
                          : "bg-primary/10 text-primary"
                    }`}
                  >
                    {card.accent}
                  </div>

                  <h3 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.03em]">
                    {card.title}
                  </h3>
                  <p className={`mt-3 text-sm leading-relaxed sm:leading-7 ${card.bodyClassName}`}>
                    {card.description}
                  </p>
                  {card.footer}
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        <section className="bg-surface px-6 py-20 sm:px-8 lg:py-32 overflow-hidden">
          <div className="mx-auto grid max-w-[1600px] grid-cols-1 items-center gap-12 md:grid-cols-2 lg:gap-24">
            <motion.div 
              initial={{ opacity: 0, x: -40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 1, ease: EASING }}
              className="relative order-2 md:order-1 max-w-2xl mx-auto md:max-w-none"
            >
              <div className="absolute -left-10 -top-10 h-48 w-48 rounded-full bg-primary/5 blur-3xl" />
              <motion.div
                whileHover={{ scale: 1.02 }}
                transition={{ duration: 0.5, ease: EASING }}
              >
                <Image
                  alt="Verification Process"
                  className="relative z-10 rounded-[2rem] shadow-[0_24px_48px_rgb(0_33_16_/_0.08)] w-full"
                  height={900}
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuBgxA_HT6c1AnRrkJNpCpmZiaN6oY3sJR47jk-CsRmHA-NpCjJIUKFfAKo48bR7XsciDhdzEaUTfeRzsw0R7aFOB4zNppTMZx6pzg1WCKZKES9QqIgkHiN_uthlvJ33xLShXlyYF3Pc6gDq27E1aE-HbQZP0Mr8aBje1-xD_SmfvXR17fqfxyVlOUoGFV4DIBvESViiUhFzIbCqgiQyLpso2_KgcvyX1AYi5DIklFBH1YNFF9AO0rXoxs-M9f1zotJP8flhopRzxTU"
                  width={1200}
                />
              </motion.div>
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.5, duration: 0.6, ease: EASING }}
                className="absolute -bottom-6 right-4 sm:-right-6 z-20 rounded-[1.25rem] bg-surface-container-lowest p-4 sm:p-6 shadow-[0_16px_36px_rgb(0_33_16_/_0.08)]"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-tertiary-container font-bold text-on-tertiary-container">
                    ✓
                  </div>
                  <div>
                    <span className="block font-bold text-sm sm:text-base text-on-surface">
                      Data Integrity
                    </span>
                    <span className="text-[10px] sm:text-xs text-on-surface-variant">
                      Checked against IReV
                    </span>
                  </div>
                </div>
              </motion.div>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, x: 40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 1, ease: EASING }}
              className="space-y-8 order-1 md:order-2 text-center md:text-left"
            >
              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black tracking-[-0.04em] text-on-surface">
                Built on Pillars of <span className="text-primary">Truth</span>
              </h2>
              <p className="text-base sm:text-lg leading-relaxed sm:leading-8 text-on-surface-variant">
                We don&apos;t ask you to take our word for it. VoteLens points you
                to the official record at every step, and shows exactly how each
                result check was worked out.
              </p>

              <div className="space-y-6 text-left">
                {trustPoints.map((point, index) => (
                  <motion.div 
                    key={point.title}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.2 + (index * 0.1), duration: 0.5, ease: EASING }}
                    className="flex items-start gap-4 max-w-xl mx-auto md:mx-0"
                  >
                    <div className="mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-[1rem] bg-secondary-container text-sm font-bold tracking-[0.12em] text-primary">
                      {point.accent}
                    </div>
                    <div>
                      <h4 className="font-display text-lg font-bold text-on-surface">
                        {point.title}
                      </h4>
                      <p className="mt-1 text-sm leading-relaxed sm:leading-7 text-on-surface-variant">
                        {point.description}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

      </main>

      <Footer
        branding={{ name: "VoteLens", tagline: "Nigeria" }}
        links={[
          { label: "Follow My Vote", href: "/follow", highlight: true },
          { label: "Privacy", href: "/privacy" },
          { label: "INEC (official site)", href: "https://www.inecnigeria.org" },
        ]}
        copyright="© 2026 VoteLens. Independent civic project, not affiliated with INEC."
      />
    </div>
  );
}
