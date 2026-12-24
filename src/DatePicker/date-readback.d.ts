/**
 * Whether `format` writes both the day and the month as numbers, with
 * neither a spelled month nor a leading year.
 */
export function hasNumericDayAndMonth(format: string): boolean;

/**
 * `date` with its day and month swapped, or `undefined` when no swap gives
 * another date.
 */
export function swapDayAndMonth(date: Date): Date | undefined;

/** `date` in words, in `locale`'s long date style. */
export function formatDateInWords(date: Date, locale: unknown): string;

/** The direction to lay the read-back text out in. */
export function readBackDirection(locale: unknown): "ltr" | "rtl" | undefined;

/**
 * Builds the check for one picker: the text to show for an input whose
 * `committed` text is the ambiguous date the user `typed`, or `""`.
 */
export function createReadBack(options: {
  dateFormat: string;
  locale: unknown;
  parseDate?: (text: string, format: string) => Date | undefined;
  text: (date: Date, locale: any) => string;
  isEnabled?: (date: Date) => boolean;
}): (typed: string, committed: string) => string;
