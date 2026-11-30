import type { Readable } from "svelte/store";

export interface ChangeSetOptions {
  /**
   * Whether two values of a key are the same. A value equal to its
   * original is not a change.
   * @default deepEqual
   */
  equal?: (a: unknown, b: unknown) => boolean;
}

export interface ChangeSetState<T extends Record<string, unknown>> {
  /** How many keys differ from the baseline. */
  count: number;
  /** The keys that differ from the baseline. */
  keys: ReadonlySet<keyof T & string>;
  /** The baseline: the values on create, or at the last `commit()`. */
  original: Readonly<T>;
  /** Every current value, changed or not. A new object after each change. */
  values: Readonly<T>;
  /** Only the changed keys, with their current values. Send it to save. */
  patch: Readonly<Partial<T>>;
}

export interface ChangeSet<T extends Record<string, unknown>> extends Readable<
  ChangeSetState<T>
> {
  /** Set one value. Setting a value equal to the current one does nothing. */
  set: <K extends keyof T & string>(key: K, value: T[K]) => void;
  /** Set several values at once, such as a whole form, in one update. */
  update: (values: Partial<T>) => void;
  /** Put one key, or every key, back to its original. */
  discard: (key?: keyof T & string) => void;
  /** Make the current values the baseline, such as after a save. */
  commit: () => void;
  /** Whether `key` differs from its original. */
  isChanged: (key: keyof T & string) => boolean;
  /** The baseline value of `key`. */
  originalOf: <K extends keyof T & string>(key: K) => T[K];
}

/**
 * Track which keys of a record differ from a baseline, such as the fields
 * of a form against the values it loaded with. Pure and SSR-safe.
 *
 * Bridge it to the unsaved-changes guard with
 * `use:trackUnsavedChanges={{ store, dirty: $changes.count > 0 }}` and
 * `store.onSaved(() => changes.commit())`, and to autosave with
 * `autosave.change($changes.values)`.
 */
export function createChangeSet<T extends Record<string, unknown>>(
  initial: T,
  options?: ChangeSetOptions,
): ChangeSet<T>;
