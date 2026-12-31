import type { NumberMarks } from "./read-number.d.ts";

/** What a currency needs in a field, and what it takes to read one back. */
export type Money = {
  /** The sign as displayed: "€", "kr." */
  sign: string;
  /** Whether the locale puts the sign before the number. */
  isBefore: boolean;
  /** For `readNumber`. */
  marks: NumberMarks;
  /** The number as the currency shows it, without the sign. */
  format: (value: number) => string;
};

/** Derive the parts from a formatter of the style "currency". */
export function toMoney(formatter: Intl.NumberFormat): Money;
