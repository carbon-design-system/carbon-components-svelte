// @ts-check
import { getContext, setContext } from "svelte";
import { derived, readable } from "svelte/store";
import { LOCALE_CONTEXT_KEY } from "../constants/context-keys.js";

/** @typedef {import("./locale-context.js").LocaleContext} LocaleContext */

/** @type {import("svelte/store").Readable<LocaleContext>} */
const NOT_SET = readable(Object.freeze({}));

/**
 * Set the language, the time zone and the first day of the week for every
 * component in this component and below it that takes a `locale`,
 * `timeZone` or `firstDayOfWeek` prop. A component's own prop takes
 * precedence. A nested call changes only the values it names. Pass a store
 * to change them later. Call during component initialization, such as in
 * the app's root layout.
 * @param {LocaleContext | import("svelte/store").Readable<LocaleContext>} settings
 * @example
 * setLocaleContext({ locale: "de-CH", timeZone: "Europe/Zurich" });
 */
export function setLocaleContext(settings) {
  const own = "subscribe" in settings ? settings : readable(settings);
  setContext(
    LOCALE_CONTEXT_KEY,
    derived([getLocaleContext(), own], ([outer, inner]) => ({
      locale: inner?.locale ?? outer.locale,
      timeZone: inner?.timeZone ?? outer.timeZone,
      firstDayOfWeek: inner?.firstDayOfWeek ?? outer.firstDayOfWeek,
    })),
  );
}

/**
 * A store of the values set by the nearest `setLocaleContext`, empty
 * without one. Call during component initialization.
 * @returns {import("svelte/store").Readable<LocaleContext>}
 */
export function getLocaleContext() {
  return getContext(LOCALE_CONTEXT_KEY) ?? NOT_SET;
}
