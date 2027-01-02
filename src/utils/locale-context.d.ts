import type { Readable } from "svelte/store";

/** What `setLocaleContext` sets. A value that is left out changes nothing. */
export interface LocaleContext {
  /** BCP 47 language tag, such as `"de-CH"`. */
  locale?: string;
  /** IANA time zone, such as `"Europe/Zurich"`. */
  timeZone?: string;
  /** 0 is Sunday and 6 is Saturday. */
  firstDayOfWeek?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
}

/**
 * Set the language, the time zone and the first day of the week for every
 * component in this component and below it that takes a `locale`,
 * `timeZone` or `firstDayOfWeek` prop. A component's own prop takes
 * precedence. A nested call changes only the values it names. Pass a store
 * to change them later. Call during component initialization, such as in
 * the app's root layout.
 */
export function setLocaleContext(
  settings: LocaleContext | Readable<LocaleContext>,
): void;

/**
 * A store of the values set by the nearest `setLocaleContext`, empty
 * without one. Call during component initialization.
 */
export function getLocaleContext(): Readable<LocaleContext>;
