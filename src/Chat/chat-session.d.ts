import type { Readable } from "svelte/store";
import type { ChatChunk, ChatSource } from "./chat-adapters.js";

/** One message, as `$chat.all` holds it. Save these to restore a conversation. */
export interface ChatSessionItem {
  id: string;
  /**
   * The id of the message before it, or `null` for the first. Messages with
   * the same parent are versions of each other.
   */
  parent: string | null;
  role: "user" | "assistant";
  /** The text. For a reply, all that has arrived. */
  content: string;
  /** What a user message was sent with, such as the files of `PromptInput`. */
  attachments: ReadonlyArray<any>;
  /** What a reply cites. */
  sources: ReadonlyArray<ChatSource>;
  /** What a reply is busy with while it arrives, such as "Searching the docs". */
  statusText: string;
  state: "done" | "streaming" | "stopped" | "failed";
  /** What was thrown, when `state` is `"failed"`. */
  error?: unknown;
}

/** One message of the conversation that is shown. */
export interface ChatSessionMessage extends ChatSessionItem {
  /** Which version this is, from 1. */
  version: number;
  /** How many versions there are. */
  versions: number;
}

/**
 * A message to start with. Without `parent` it follows the one before it in
 * the list.
 */
export type ChatSessionInput = Partial<ChatSessionItem> &
  Pick<ChatSessionItem, "role">;

export interface ChatSessionState {
  /** The conversation that is shown: one version of each message. */
  messages: ChatSessionMessage[];
  /** Every version of every message, in the order they were made. */
  all: ChatSessionItem[];
  /**
   * `"submitted"` while waiting for the first piece of a reply, and
   * `"streaming"` while the rest arrives. Fits the `status` of `PromptInput`.
   */
  status: "ready" | "submitted" | "streaming";
}

export interface ChatRequest {
  /** The text of the message to answer. */
  text: string;
  attachments: ReadonlyArray<any>;
  /**
   * What the reply already says, when `resume()` asks for the rest of it.
   * Otherwise an empty string.
   */
  partial: string;
  /** Aborts when the reply is stopped or replaced. Pass it to `fetch`. */
  signal: AbortSignal;
  /** The conversation up to and including the message to answer. */
  messages: ReadonlyArray<ChatSessionMessage>;
}

export type ChatReply = AsyncIterable<ChatChunk> | ReadableStream<ChatChunk>;

export interface ChatSessionStart {
  /** The conversation to start with, such as a saved `$chat.all`. */
  messages?: ReadonlyArray<ChatSessionInput>;
  /**
   * The id of the last message to show, when there are versions.
   * Defaults to the last in `messages`.
   */
  current?: string;
}

export interface ChatSessionOptions extends ChatSessionStart {
  /** Return the reply. Throw to mark it as failed. */
  onSend: (request: ChatRequest) => ChatReply | Promise<ChatReply>;
  /**
   * `"frame"` joins the pieces that arrive within a frame into one update.
   * `"sync"` updates for each piece.
   * @default "frame"
   */
  update?: "frame" | "sync";
}

export interface ChatSession extends Readable<ChatSessionState> {
  /**
   * Add a message and read the reply. Returns `false`, and does nothing,
   * while a reply is arriving.
   */
  send(message: { text: string; attachments?: ReadonlyArray<any> }): boolean;
  /**
   * Stop the reply that is arriving. What it says so far stays, up to the
   * last whole word.
   */
  stop(): void;
  /**
   * Ask for another version of a reply, by default the last one shown. The
   * old version stays, unless it stopped or failed before it said anything.
   * Pass the id of a user message to answer that.
   */
  regenerate(id?: string): boolean;
  /**
   * Go on with the last reply, after it was stopped or failed. `onSend` gets
   * what it says so far as `partial`, and what it returns is added to it.
   */
  resume(): boolean;
  /**
   * Add another version of a user message and read a reply to it. The old
   * version and all that followed it stay. Keeps the attachments, unless
   * others are given.
   */
  edit(
    id: string,
    message: { text: string; attachments?: ReadonlyArray<any> },
  ): boolean;
  /**
   * Show another version of a message, from 1, and what followed it.
   * Returns `false` when there is no such version.
   */
  showVersion(id: string, version: number): boolean;
  /** Replace the conversation, by default with an empty one. */
  reset(start?: ChatSessionStart): void;
}

/**
 * The state of a conversation with an assistant, as a store: its messages,
 * their versions, and the reply that is arriving.
 */
export function createChatSession(options: ChatSessionOptions): ChatSession;
