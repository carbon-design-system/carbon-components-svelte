import type { Readable } from "svelte/store";

export interface MessageAction {
  /** The text of the button that solves it. */
  label: string;
  /** Render the action as a link. */
  href?: string;
  onClick?: (event: MouseEvent) => void;
}

export interface MessageProgress {
  /** Leave it out for a job without a known end. */
  value?: number;
  /** @default 100 */
  max?: number;
  /** For example "12,400 of 20,000 rows, about 3 minutes left". */
  text?: string;
}

export interface MessageResolution {
  /** Who solved it. */
  by?: string;
  timestamp: number;
}

export interface MessageData {
  /** Generated when left out. A message with an id that is in the list is not added again. */
  id?: string;
  /**
   * Messages with the same key become one, until it is read or solved. One
   * that needs action or runs stays the same message for as long as it does.
   */
  key?: string;
  /** @default "info" */
  kind?:
    "error" | "info" | "info-square" | "success" | "warning" | "warning-alt";
  /** Names the status icon. Defaults to the English name of `kind`, such as "Warning". */
  statusIconDescription?: string;
  /**
   * The title. For messages that share a `key`, a function of the names
   * behind them: `(items) => items.length + " instances restarted"`.
   */
  title: string | ((items: string[]) => string);
  subtitle?: string;
  /** Where opening the message in a panel leads. */
  href?: string;
  /** Where it comes from, such as "Database backups". */
  source?: string;
  /** What it is about, such as "web-01". Collected when messages share a `key`. */
  item?: string;
  /** All the names, in place of `item`. */
  items?: string[];
  /** Somebody has to do something. It stays first until it is solved. */
  needsAction?: boolean;
  /**
   * In a panel, messages that need action are in order of this number, the
   * highest first, and then of time. Others ignore it.
   * @default 0
   */
  priority?: number;
  /** What solves it. */
  action?: MessageAction;
  /** The progress of a job that runs. Leave it out, or set it to `undefined`, when the job has ended. */
  progress?: MessageProgress;
  /** Defaults to now. */
  timestamp?: Date | number | string;
  read?: boolean;
  /** Set to `true` for news from somebody else. It never shows a toast. */
  silent?: boolean;
  resolved?: MessageResolution;
}

/** What a message has in the store. */
export interface Message extends Omit<MessageData, "item"> {
  id: string;
  kind: NonNullable<MessageData["kind"]>;
  title: string;
  items: string[];
  needsAction: boolean;
  priority: number;
  timestamp: number;
  read: boolean;
  silent: boolean;
  /** Whether its toast is open. */
  toast: boolean;
}

export type MessagePatch = Partial<Omit<MessageData, "id" | "item">>;

/** A title, or more of the message. */
export type MessageText = string | Partial<Omit<MessageData, "id" | "item">>;

export interface UndoableMessage extends Omit<
  MessageData,
  "key" | "action" | "progress"
> {
  /**
   * Do it, for example tell the server. It runs at once and not when the
   * toast is gone, so nothing is lost when the page closes.
   */
  commit: () => unknown;
  /** Take it back. It runs after `commit` has ended. */
  undo: () => unknown;
  /** @default "Undo" */
  undoText?: string;
  /** What the message says when `commit` fails. Without it, the message goes. */
  error?: MessageText | ((reason: unknown) => MessageText);
  /** What the message says when `undo` fails. It keeps its button, to try again. */
  undoError?: MessageText | ((reason: unknown) => MessageText);
}

export interface Messages extends Readable<Message[]> {
  /** How many need somebody. Reading a message doesn't change it, solving it does. For the red number on a bell. */
  attention: Readable<number>;
  /** How many others are unread. Jobs that run don't count. For the dot on a bell. */
  unread: Readable<number>;
  /**
   * Add a message and show its toast. Returns its id, or the id of the
   * message with the same `key` that it became part of.
   */
  add: (message: MessageData) => string;
  /**
   * Change a message in all places. Its toast shows again when it starts to
   * need action, and when its job starts or ends. Returns `false` when there
   * is no message with this id.
   */
  update: (id: string, patch: MessagePatch) => boolean;
  /**
   * Say that it is solved, and by whom. It becomes a success without an
   * action, unless you pass others. Returns `false` when there is no message
   * with this id.
   */
  resolve: (id: string, patch?: MessagePatch & { by?: string }) => boolean;
  /** Remove a message. Call what it returns to put the message back. */
  remove: (id: string) => () => void;
  /**
   * Follow a job from start to end in one message. Its toast shows for 5
   * seconds, and again when the job ends. Returns `task`.
   *
   * Give `loading` an `id` so that a job that runs again takes over the
   * message of the last time.
   */
  promise: <T>(
    task: Promise<T>,
    texts: {
      loading: string | Omit<MessageData, "item">;
      success?: MessageText | ((value: T) => MessageText);
      error?: MessageText | ((reason: unknown) => MessageText);
    },
  ) => Promise<T>;
  /**
   * Do something that can be taken back, and add a message with an Undo
   * button. The button stays in the list after the toast is gone. Returns
   * what `commit` does, so you can put things back when that fails.
   */
  undoable: (message: UndoableMessage) => Promise<unknown>;
  /**
   * Replace the whole list, for example with the one of your server. New
   * messages show no toast. Toasts that are open stay.
   */
  set: (messages: ReadonlyArray<MessageData>) => void;
  markRead: (id: string, read?: boolean) => void;
  markAllRead: () => void;
  /** Close the toast of a message. The message stays in the list. */
  closeToast: (id: string) => void;
}

/**
 * Create one list of messages, for `NotificationQueue` and your own bell or
 * page. SSR-safe. On a server, create it in a component and not in a
 * module, or users share it.
 */
export function createMessages(initial?: ReadonlyArray<MessageData>): Messages;
