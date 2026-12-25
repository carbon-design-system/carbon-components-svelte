/** The pitch of a value in hertz, even steps by ear. */
export function pitchOf(value: number, range: [number, number]): number;

/** Play values one after another. Returns a function that stops the sound. */
export function playValues(
  values: ReadonlyArray<number>,
  options: {
    range: [number, number];
    seconds?: number;
    onStep?: (index: number) => void;
    onEnd?: () => void;
  },
): () => void;
