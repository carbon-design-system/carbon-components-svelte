export type NumberMarks = {
  /** What may stand around the number: its signs, codes and unit names. */
  words: string[];
  /** The marks of the field's locale, for "1.234", which can be both. */
  group: string;
  decimal: string;
  /** The most decimals an amount can have. More of them make it invalid. */
  digits?: number;
  /** Read "26" as 0.26. */
  percent?: boolean;
};

/**
 * Read a number as people copy it, also from another locale: "1,234.56",
 * "1.234,56 €", "EUR 1 234,56", "(12.50)". `null` when it is no number or
 * has other words around it.
 */
export function readNumber(text: string, marks: NumberMarks): number | null;
