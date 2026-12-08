let source: () => number = () => Date.now();

/** The app's "now" (epoch ms). Everything time-dependent reads this so the demo replay and tests can drive it. */
export const now = (): number => source();

/** Replaces the clock; pass nothing to restore the wall clock. */
export const setClock = (next?: () => number): void => {
  source = next ?? (() => Date.now());
};
