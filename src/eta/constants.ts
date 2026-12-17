export const M_PER_MILE = 1609.344;
/** Pace assumed until real positions say otherwise (miles per hour); the Dec 16 drive averaged 5 mph. */
export const ASSUMED_MPH = 5;
export const mphToMps = (mph: number): number => (mph * M_PER_MILE) / 3600;
export const ASSUMED_PACE_MPS = mphToMps(ASSUMED_MPH);

/** The arrival window: width, how much of it comes before the estimate, and the rounding step (minutes). */
export const WINDOW_MIN = 30;
export const WINDOW_EARLY_SHARE = 1 / 3;
export const WINDOW_ROUND_MIN = 5;

/** A night is over this long after it starts when no finish is reported. */
export const NIGHT_MAX_MS = 4 * 60 * 60 * 1000;

/** Distance covered (m) by real fixes before the measured pace is fully trusted over the assumed one. */
export const PACE_TRUST_M = 1500;

/** Bump when the explainer's wording changes enough that everyone should see it again. */
export const EXPLAINER_VERSION = 1;

/** Runs shorter than this (m) are folded into a neighbor in the upcoming-streets list. */
export const MIN_RUN_M = 100;

/** How many upcoming runs the list shows by default. */
export const LIST_AHEAD = 5;
