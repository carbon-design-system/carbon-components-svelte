import type { Writable } from "svelte/store";

export interface QueryParamOptions<T> {
  /**
   * Value used when the parameter is missing or invalid.
   * Setting the store to this value removes the parameter.
   */
  defaultValue: T;
  /**
   * Convert the raw parameter; return `undefined` to reject it.
   * Defaults to coercing by the type of `defaultValue`.
   */
  parse?: (raw: string) => T | undefined;
  /** Convert a value to the parameter string. Defaults to `String`. */
  serialize?: (value: T) => string;
  /**
   * Write the new URL. Defaults to `history.replaceState`;
   * pass a router's navigation API instead.
   */
  replace?: (href: string) => void;
  /**
   * Set to `true` to add a history entry when the value leaves
   * `defaultValue`, so the browser's Back returns to it. From one value to
   * another replaces the entry. Setting `defaultValue` goes back to the
   * entry before, or replaces when the rest of the URL has changed.
   * @default false
   */
  addHistory?: boolean;
  /**
   * Add a history entry with the new URL. Defaults to `history.pushState`;
   * pass a router's navigation API instead. Setting `defaultValue` then
   * replaces the entry, as the store can't know what the router added.
   */
  push?: (href: string) => void;
}

/** Options for a parameter that has no value until one is set. */
export interface NullableQueryParamOptions<
  T,
  D extends null | undefined,
> extends Omit<QueryParamOptions<T>, "defaultValue"> {
  /** Setting the store to `null` or `undefined` removes the parameter. */
  defaultValue: D;
}

/**
 * A writable store mirrored to a URL query parameter. The initial value is
 * read from the URL; each `set` replaces the current history entry.
 * Back/forward navigation re-reads the parameter while subscribed.
 * With `addHistory`, the browser's Back returns to the default value.
 */
export function queryParam<T = string, D extends null | undefined = null>(
  key: string,
  options: NullableQueryParamOptions<T, D>,
): Writable<T | D>;
export function queryParam<T>(
  key: string,
  options: QueryParamOptions<T>,
): Writable<T>;
