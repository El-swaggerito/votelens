/**
 * Who runs VoteLens. Grant reviewers and voters both look for this, and the
 * privacy notice needs a real contact under the Nigeria Data Protection Act.
 *
 * TODO(owner): fill these in before deploying.
 */
export const SITE_OPERATOR = {
  /** Person or organisation responsible for VoteLens. */
  name: "",
  /** Address people can write to about their data. */
  contactEmail: "",
} as const;

export const hasOperatorDetails = Boolean(SITE_OPERATOR.name && SITE_OPERATOR.contactEmail);
