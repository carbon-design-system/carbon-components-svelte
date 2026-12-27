import type { Readable } from "svelte/store";

/**
 * - `waiting`: not sent. It goes out in turn.
 * - `held`: `hold` gave a reason. It waits for `release`.
 * - `sending`: on its way.
 * - `unknown`: the request broke off. It may have worked.
 * - `rejected`: the server refused it.
 * - `done`: the server accepted it.
 */
export type OutboxState =
  "waiting" | "held" | "sending" | "unknown" | "rejected" | "done";

/** Plain data, so `save` can store it as it is. */
export type OutboxItem<Value = unknown> = {
  /** The same for every try, so that a server can count the item once. */
  key: string;
  value: Value;
  state: OutboxState;
  /** Why it is held or was rejected. */
  reason: string | undefined;
  /** When it was added, in milliseconds. */
  addedAt: number;
  /** When it came to its state, in milliseconds. */
  changedAt: number;
};

/** What a server knows about an item. */
export type OutboxAnswer = "done" | "missing" | "rejected";

export type OutboxOptions<Value = unknown> = {
  /**
   * Ask the server what happened to a request that broke off. With
   * `"missing"`, the item goes out again under the same key. Return nothing,
   * or throw, while there is no answer: it is asked again later.
   */
  check?: (
    key: string,
    value: Value,
  ) => OutboxAnswer | undefined | Promise<OutboxAnswer | undefined>;
  /**
   * Whether the server refused the item. A text is the reason to show;
   * `true` takes the message of the error. Any other error means that there
   * was no answer.
   */
  isRejected?: (error: unknown) => boolean | string;
  /** Return a reason to keep an item here until somebody releases it. */
  hold?: (value: Value) => string | false | undefined | null;
  /**
   * Read the stored items. With `save`, it runs before every change, as
   * another tab can have changed them.
   */
  load?: () =>
    | ReadonlyArray<OutboxItem<Value>>
    | undefined
    | null
    | Promise<ReadonlyArray<OutboxItem<Value>> | undefined | null>;
  /** Store the items. Nothing goes out before it is stored. */
  save?: (items: ReadonlyArray<OutboxItem<Value>>) => unknown;
  /**
   * The name of the storage, if a page has more than one outbox. Tabs with
   * the same name take turns.
   * @default "outbox"
   */
  name?: string;
  /**
   * Ask before the page closes while items would be lost, or one is on its
   * way.
   * @default true
   */
  beforeUnload?: boolean;
  /**
   * Follow the browser's `online` and `offline` events. Set `false` to drive
   * it with `setOnline`.
   * @default true
   */
  offline?: boolean;
};

export type OutboxView<Value = unknown> = {
  /** Oldest first. */
  items: ReadonlyArray<OutboxItem<Value>>;
  /** How many items are in each state. */
  counts: Readonly<Record<OutboxState, number>>;
  /** Whether the stored items were read. */
  ready: boolean;
  online: boolean;
  /** Why the items couldn't be read or stored. Nothing goes out until `retry`. */
  error: unknown;
};

export type Outbox<Value = unknown> = Readable<OutboxView<Value>> & {
  /** Add an item to the end. Returns its key. */
  add: (value: Value) => string;
  /** Let a held item go out. It does nothing in any other state. */
  release: (key: string) => void;
  /** Say what happened to an item whose state is `unknown`. */
  settle: (key: string, answer: OutboxAnswer, reason?: string) => void;
  /** Remove an item. One that may have gone out stays until it is settled. */
  remove: (key: string) => void;
  /** Try again now, without waiting. */
  retry: () => void;
  /** Tell it the network is up or down. */
  setOnline: (online: boolean) => void;
  /** Stop after the item that is on its way. */
  destroy: () => void;
};

/**
 * Sends actions that each count, such as payments or orders: one by one, in
 * order, and never twice by itself. A request that breaks off may have
 * worked, so its item waits for an answer and stops the line until then.
 */
export function createOutbox<Value = unknown>(
  send: (value: Value, context: { key: string }) => unknown,
  options?: OutboxOptions<Value>,
): Outbox<Value>;
