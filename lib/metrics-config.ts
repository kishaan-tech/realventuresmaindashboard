/** Transactions above $0 and at or below this amount count as low-ticket. */
export const LOW_TICKET_MAX_AMOUNT = 80;

/** Airtable field names checked when resolving lead qualification outcome. */
export const QUALIFICATION_FIELD_CANDIDATES = [
  "Qualified?",
  "Qualification",
  "Lead Status",
] as const;

/** Marks that a lead completed the qualification step (denominator for qualified %). */
export const QUALIFICATION_STEP_FIELD_CANDIDATES = [
  "Qualification Step Completed?",
  "Completed Qualification?",
  "Qualification Completed?",
  "Went Through Qualification",
] as const;

/** Source value when a lead completed both free opt-in and the quiz. */
export const FULL_FUNNEL_SOURCE = "full";

/**
 * Source values that count as free opt-in (funnel denominator).
 * Includes "full" since those leads also completed free opt-in.
 */
export const FREE_OPT_IN_SOURCE_VALUES = [
  "full",
  "free training form",
  "free training",
  "opt-in",
  "opt in",
  "optin",
  "free",
  "free opt-in",
  "free opt in",
  "training",
  "partial",
] as const;
