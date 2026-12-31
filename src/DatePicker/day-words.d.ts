/** The day and month of `date` in `locale`: "January 4". */
export function dayInWords(date: Date, locale: unknown): string;

/** The days from `from` to `to` in `locale`: "Dec 18 – Jan 3". */
export function daysInWords(from: Date, to: Date, locale: unknown): string;

/**
 * What `date` starts, by the type of the picker: "January 4", "Jan 4 – Jan
 * 10" for a week, "March 2027", "Q1 2027" or "2027".
 */
export function freeInWords(date: Date, type: string, locale: unknown): string;

/** The same for a limit, with the year: "January 4, 2027". */
export function limitInWords(date: Date, type: string, locale: unknown): string;
