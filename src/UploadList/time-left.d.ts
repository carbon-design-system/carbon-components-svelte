/** Estimate how long an upload still takes from how much of it is sent. */
export function createTimeLeft(now?: () => number): {
  /** In seconds. `undefined` while there is too little to go by. */
  update: (sent: number, total: number) => number | undefined;
  reset: () => void;
};

/** The time in words, rounded, such as "about 3 minutes left". */
export function timeLeftText(seconds: number, locale?: string): string;
