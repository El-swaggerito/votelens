/**
 * The voter's own checklist, from "am I on the register" to
 * "did my polling unit's result arrive intact".
 *
 * Every link points to an official INEC address. Keep it that way: fake
 * "INEC portals" circulate on WhatsApp every cycle.
 */
export const INEC_LINKS = {
  voterVerification: "https://cvr.inecnigeria.org/vvs",
  cvrPortal: "https://cvr.inecnigeria.org",
  resultViewingPortal: "https://www.inecelectionresults.ng",
  website: "https://www.inecnigeria.org",
} as const;

export type ReadinessPhase = "before" | "election-day" | "after";

export type ReadinessStep = {
  id: string;
  phase: ReadinessPhase;
  title: string;
  detail: string;
  link?: { label: string; href: string };
};

export const READINESS_STEPS: readonly ReadinessStep[] = [
  {
    id: "on-register",
    phase: "before",
    title: "Confirm you are on the register",
    detail:
      "Search with your VIN, or your name and date of birth. Check again after INEC publishes the certified register on 15 December, since names can move or drop between the preliminary and final lists.",
    link: { label: "INEC voter verification", href: INEC_LINKS.voterVerification },
  },
  {
    id: "know-unit",
    phase: "before",
    title: "Write down your polling unit code",
    detail:
      "The verification result shows your polling unit and its code. Enter that code here so VoteLens can follow your unit.",
  },
  {
    id: "pvc-in-hand",
    phase: "before",
    title: "Have your PVC in hand",
    detail:
      "If you have not collected it, check its status on INEC's portal and collect it from the centre it names before collection closes in your state.",
    link: { label: "INEC CVR portal", href: INEC_LINKS.cvrPortal },
  },
  {
    id: "plan-day",
    phase: "before",
    title: "Plan your election day",
    detail:
      "Check the polling hours in INEC's notice of poll (due 29 December), know how you will get to your unit, and expect restricted movement on the day.",
  },
  {
    id: "see-count",
    phase: "election-day",
    title: "See the result announced at your unit",
    detail:
      "After counting, the result is announced and a copy of Form EC8A is posted at the unit. If it is safe, note or photograph the figures. Do not argue with officials or obstruct anyone.",
  },
  {
    id: "compare-irev",
    phase: "after",
    title: "Compare it with what INEC uploaded",
    detail:
      "Find your unit's Form EC8A on INEC's result viewing portal (IReV) and enter both sets of figures below. VoteLens checks that they match and that the sheet adds up.",
    link: { label: "INEC result viewing portal (IReV)", href: INEC_LINKS.resultViewingPortal },
  },
];
