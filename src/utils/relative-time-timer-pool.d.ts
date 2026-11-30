/**
 * Call `callback` once the time `nextChange` returns has come, then ask
 * `nextChange` again. `nextChange` receives the current time and returns
 * the epoch milliseconds at which the consumer's text can next change.
 * Every subscriber shares one `setTimeout`, set for the soonest of them.
 */
export function subscribeRelativeTimeTick(
  nextChange: (now: number) => number,
  callback: () => void,
): () => void;
