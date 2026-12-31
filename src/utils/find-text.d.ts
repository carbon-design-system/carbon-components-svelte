/** `text` in lower case and without accents, to compare it. */
export function toPlain(text: string): string;

/**
 * Where `query` is in `text`, from start to end. Case and accents don't
 * matter.
 */
export function findAllText(
  text: string,
  query: string,
  limit?: number,
): Array<[start: number, end: number]>;
