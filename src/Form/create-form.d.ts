import type { Readable, Writable } from "svelte/store";

/** What a rule gets as its third argument. */
export interface FormRuleContext {
  /** The name of the field, such as `phones.0.number`. */
  path: string;
  /** The object the field is in: the values beside it. */
  parent: any;
}

export interface FormCheckContext<Values> extends FormRuleContext {
  values: Values;
  /** Aborted when the value changes again, or the form resets. */
  signal: AbortSignal;
}

/** Return a message when the value is wrong, else nothing. */
export type FormRule<Value, Values> = (
  value: Value,
  values: Values,
  context: FormRuleContext,
) => string | false | null | undefined;

/** Ask a server about a value. Resolve a message when it is wrong. */
export type FormCheck<Value, Values> = (
  value: Value,
  context: FormCheckContext<Values>,
) => Promise<string | null | undefined>;

/** The message for an empty field, or a function that returns one. */
export type FormRequired<Values> =
  | string
  | ((
      values: Values,
      context: FormRuleContext,
    ) => string | false | null | undefined);

/** Return `false` to leave a field out of the form. */
export type FormCondition<Values> = (
  values: Values,
  context: FormRuleContext,
) => boolean;

/**
 * Settings by field name. A field in a group or a row is named by its path:
 * `address.city`, and `phones.*.number` for the field in every row.
 */
export type ByFieldName<Values, Setting> = {
  [Name in keyof Values & string]?: Setting;
} & { [path: `${string}.${string}`]: Setting };

export interface CreateFormOptions<Values extends object> {
  /** The saved values, and what the fields start with. */
  initialValues: Values;
  /** Rules that run in the browser. They also get empty values. */
  rules?: {
    [Name in keyof Values & string]?: FormRule<Values[Name], Values>;
  } & {
    [path: `${string}.${string}`]: FormRule<any, Values>;
  };
  /** The fields that need a value, with the message for an empty one. */
  required?: ByFieldName<Values, FormRequired<Values>>;
  /**
   * Rules that ask a server. They run 400 ms after the last change, once
   * the field's other rules pass, and not for the saved value.
   */
  checks?: {
    [Name in keyof Values & string]?: FormCheck<Values[Name], Values>;
  } & {
    [path: `${string}.${string}`]: FormCheck<any, Values>;
  };
  /**
   * When a field is part of the form. While its function returns `false`,
   * its rules don't run and its value isn't submitted. It keeps its value.
   */
  when?: ByFieldName<Values, FormCondition<Values>>;
  /**
   * Send the values. Return `{ errors }`, messages by field name, when the
   * server refuses them. Throw when the request fails. Without it, a valid
   * form is sent by the browser.
   */
  submit?: (
    values: Values,
    context: { signal: AbortSignal },
  ) => Promise<FormSubmitResult | void> | FormSubmitResult | void;
  /** The prefix of the ids of the fields. */
  id?: string;
}

export type FormSubmitResult = { errors?: Record<string, string> } | null;

/**
 * - `idle`: nothing was sent, or it was refused
 * - `sending`, and `slow` after 5 seconds
 * - `sent`, until the next change
 * - `failed`, until the next submit: `submit` threw
 */
export type FormStatus = "idle" | "sending" | "slow" | "sent" | "failed";

export interface FormFieldState<Value> {
  value: Value;
  /** The saved value. */
  saved: Value;
  /** The value differs from the saved one. */
  changed: boolean;
  /** The message to show, or an empty string. */
  error: string;
  /** The messages that show in a group, by the path inside it. */
  errors: Record<string, string>;
  /** A server check is running. */
  checking: boolean;
  /** `false` while `when` leaves the field out. */
  visible: boolean;
  required: boolean;
  /** Spread these on the field. */
  props: {
    id: string;
    invalid: boolean;
    invalidText: string;
    required: boolean;
  };
}

export interface FormError {
  name: string;
  /** The id of the field, as `ErrorSummary` takes it. */
  fieldId: string;
  message: string;
}

export interface FormChange {
  name: string;
  saved: unknown;
  value: unknown;
}

export interface FormStore<Values extends object> {
  /** The prefix of the ids of the fields. */
  id: string;
  /**
   * Action for the `<form>`. It shows a field's error when the user leaves
   * it, and handles the submit and reset events that the page doesn't.
   */
  node: (node: HTMLElement) => { destroy: () => void };
  /**
   * A store of one field. Write to it with `bind:value={$name.value}`. Only
   * this field's changes notify it.
   */
  field: {
    <Name extends keyof Values & string>(
      name: Name,
    ): Writable<FormFieldState<Values[Name]>>;
    (path: string): Writable<FormFieldState<any>>;
  };
  /** A store of an id for each row of an array, to key an `{#each}` by. */
  rows: (path: string) => Readable<string[]>;
  values: Readable<Values>;
  /** The messages that show, by field name. */
  errors: Readable<Record<string, string>>;
  /**
   * What the last submit or `validate()` found and is still wrong, in the
   * order of the page. Pass it to `ErrorSummary`.
   */
  errorList: Readable<FormError[]>;
  /**
   * The fields that differ from the saved values. A value typed back is no
   * change. An array is one change.
   */
  changes: Readable<FormChange[]>;
  /** Whether there are changes. */
  dirty: Readable<boolean>;
  status: Readable<FormStatus>;
  /** What `submit` threw, while the status is `failed`. */
  submitError: Readable<unknown>;
  setValue: (path: string, value: unknown) => void;
  /** Show messages from a server, by field name. */
  setErrors: (messages: Record<string, string>) => void;
  /**
   * Check the form, or only the named fields and what is in them, and show
   * their errors. Resolves to whether all are right.
   */
  validate: (names?: ReadonlyArray<string>) => Promise<boolean>;
  /**
   * Move to the `ErrorSummary` when the last check found two or more
   * errors, else to the field. `submit()` does this by itself.
   */
  focusError: () => Promise<void>;
  /**
   * Check the form and send it. Resolves to `true` once it is saved. Does
   * nothing while another submit runs.
   */
  submit: () => Promise<boolean>;
  /** Go back to the saved values, or start over with new ones. */
  reset: (values?: Values) => void;
  /** Put one field back to its saved value. */
  undo: (path: string) => void;
  /** Make the current values, or the given ones, the saved ones. */
  accept: (values?: Values) => void;
  /**
   * Take values that somebody else saved. A field the user didn't change
   * gets the new value. Returns the names both sides changed: they keep the
   * user's value.
   */
  merge: (theirs: Partial<Values>) => string[];
  /** Add a row, at the end or at `index`. Returns its index. */
  add: (path: string, row: unknown, index?: number) => number;
  remove: (path: string, index: number) => void;
  move: (path: string, from: number, to: number) => void;
}

/**
 * Keep the values, errors and changes of a form in one place. Call it while
 * a component initializes, so its ids match on the server and in the browser.
 */
export function createForm<Values extends object>(
  options: CreateFormOptions<Values>,
): FormStore<Values>;
