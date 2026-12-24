// @ts-check
import { writable } from "svelte/store";
import { readStream } from "./read-stream.js";

/**
 * @typedef {import("./chat-adapters.js").ChatSource} ChatSource
 * @typedef {import("./chat-adapters.js").ChatChunk} ChatChunk
 * @typedef {import("./chat-session.js").ChatSessionInput} ChatSessionInput
 * @typedef {import("./chat-session.js").ChatSessionItem} ChatSessionItem
 * @typedef {import("./chat-session.js").ChatSessionMessage} ChatSessionMessage
 * @typedef {import("./chat-session.js").ChatSessionState} ChatSessionState
 */

const LAST_WORD = /\S+$/;
const ENDS_WHOLE = /[.,;:!?…)\]}"”’»]$/;
const NO_SPACES =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
const LEADING_SPACE = /^\s+/;
const TRAILING_SPACE = /\s$/;

let counter = 0;
const newId = () =>
  `chat-${++counter}-${Math.random().toString(36).slice(2, 8)}`;

/** @param {() => void} callback */
const nextFrame = (callback) =>
  typeof requestAnimationFrame === "function"
    ? requestAnimationFrame(callback)
    : setTimeout(callback, 16);

/**
 * Leaves out a last word that may be cut in half. A script written without
 * spaces has no word to find, so it stays as it is.
 * @param {string} text
 */
function wholeWords(text) {
  const word = LAST_WORD.exec(text);
  if (!word?.index || ENDS_WHOLE.test(text) || NO_SPACES.test(word[0])) {
    return text;
  }
  return text.slice(0, word.index);
}

/** @param {unknown} error */
const isAbort = (error) =>
  /** @type {{ name?: string } | null | undefined} */ (error)?.name ===
  "AbortError";

/** @type {typeof import("./chat-session.js").createChatSession} */
export function createChatSession({
  onSend,
  messages = [],
  current,
  update = "frame",
}) {
  /**
   * Every message, in the order it was made.
   * @type {Map<string, ChatSessionItem>}
   */
  const items = new Map();
  /**
   * The ids of the messages that follow a message; `null` has the first.
   * @type {Map<string | null, string[]>}
   */
  const children = new Map();
  /**
   * The child shown under each message, when it isn't the newest.
   * @type {Map<string | null, string>}
   */
  const shown = new Map();
  /** @type {WeakMap<ChatSessionItem, ChatSessionMessage>} */
  const views = new WeakMap();

  /** @type {ChatSessionState["status"]} */
  let status = "ready";
  /** The id of the reply that is arriving. */
  let replyId = "";
  /** @type {AbortController | undefined} */
  let controller;
  /** A reply that was stopped or replaced ignores what still arrives. */
  let generation = 0;
  /** What has arrived and isn't in the store yet. */
  let pendingText = "";
  /** @type {ChatSource[]} */
  let pendingSources = [];
  let pendingStatus = "";
  let scheduled = false;

  /** @param {ChatSessionItem} item */
  function add(item) {
    items.set(item.id, item);
    const siblings = children.get(item.parent);
    if (siblings) siblings.push(item.id);
    else children.set(item.parent, [item.id]);
  }

  /** @param {ChatSessionItem} item */
  function remove(item) {
    items.delete(item.id);
    children.set(
      item.parent,
      siblingsOf(item).filter((id) => id !== item.id),
    );
  }

  /** @param {ChatSessionItem} item */
  const siblingsOf = (item) => children.get(item.parent) ?? [];

  /**
   * Show a message, and with it the messages before it.
   * @param {string | undefined} id
   */
  function show(id) {
    const seen = new Set();
    let item = id === undefined ? undefined : items.get(id);
    while (item && !seen.has(item.id)) {
      seen.add(item.id);
      shown.set(item.parent, item.id);
      item = item.parent === null ? undefined : items.get(item.parent);
    }
  }

  /**
   * @param {ChatSessionInput} message
   * @param {string | null} parent
   * @returns {ChatSessionItem}
   */
  const toItem = (message, parent) => ({
    id: message.id ?? newId(),
    parent,
    role: message.role,
    content: message.content ?? "",
    attachments: message.attachments ?? [],
    sources: message.sources ?? [],
    statusText: message.statusText ?? "",
    state: message.state ?? "done",
    error: message.error,
  });

  /**
   * @param {ReadonlyArray<ChatSessionInput>} list
   * @param {string | undefined} last
   */
  function load(list, last) {
    items.clear();
    children.clear();
    shown.clear();
    const ids = new Set(list.map((message) => message.id));
    /** @type {string | null} */
    let previous = null;
    for (const message of list) {
      const { parent } = message;
      const known = parent && ids.has(parent) ? parent : null;
      const item = toItem(message, parent === undefined ? previous : known);
      // Saved while it was arriving: nothing will finish it.
      if (item.state === "streaming") item.state = "stopped";
      add(item);
      previous = item.id;
    }
    show(last ?? previous ?? undefined);
  }

  /** @returns {ChatSessionMessage[]} */
  function path() {
    const list = [];
    /** @type {string | null} */
    let at = null;
    for (;;) {
      const ids = children.get(at);
      if (!ids?.length) return list;
      const id = /** @type {string} */ (shown.get(at) ?? ids[ids.length - 1]);
      const item = /** @type {ChatSessionItem} */ (items.get(id));
      const version = ids.indexOf(id) + 1;
      let view = views.get(item);
      if (view?.version !== version || view.versions !== ids.length) {
        view = { ...item, version, versions: ids.length };
        views.set(item, view);
      }
      list.push(view);
      at = id;
    }
  }

  const snapshot = () => ({
    messages: path(),
    all: [...items.values()],
    status,
  });

  load(messages, current);
  let state = snapshot();
  /** @type {import("svelte/store").Writable<ChatSessionState>} */
  const store = writable(state);

  function publish() {
    state = snapshot();
    store.set(state);
  }

  const busy = () => status !== "ready";

  /** @param {Partial<ChatSessionItem>} change */
  function changeReply(change) {
    const item = items.get(replyId);
    if (item) items.set(replyId, { ...item, ...change });
  }

  function clearPending() {
    pendingText = "";
    pendingSources = [];
    pendingStatus = "";
  }

  /** Move what has arrived into the reply. Returns whether there was any. */
  function takePending() {
    const item = items.get(replyId);
    if (!item || !(pendingText || pendingSources.length || pendingStatus)) {
      return false;
    }
    // A reply that goes on may start with the space it was cut at.
    const text = TRAILING_SPACE.test(item.content)
      ? pendingText.replace(LEADING_SPACE, "")
      : pendingText;
    changeReply({
      content: item.content + text,
      sources: [...item.sources, ...pendingSources],
      statusText: pendingStatus || item.statusText,
    });
    clearPending();
    return true;
  }

  function flush() {
    scheduled = false;
    if (takePending()) publish();
  }

  /** @param {ChatChunk} chunk */
  function receive(chunk) {
    status = "streaming";
    if (typeof chunk === "string") pendingText += chunk;
    else if (chunk?.type === "text") pendingText += chunk.text;
    else if (chunk?.type === "status") pendingStatus = chunk.text;
    else if (chunk?.type === "source") {
      const { type: _type, ...source } = chunk;
      pendingSources.push(source);
    }
    if (update === "sync") flush();
    else if (!scheduled) {
      scheduled = true;
      nextFrame(flush);
    }
  }

  /**
   * @param {ChatSessionItem["state"]} next
   * @param {unknown} [error]
   */
  function finish(next, error) {
    takePending();
    const content = items.get(replyId)?.content ?? "";
    changeReply({
      state: next,
      content: next === "done" ? content : wholeWords(content),
      statusText: "",
      error,
    });
    status = "ready";
    publish();
  }

  /**
   * Ask for the text of the reply `id`, which follows the message it answers.
   * @param {string} id
   */
  async function read(id) {
    const token = ++generation;
    replyId = id;
    controller = new AbortController();
    const { signal } = controller;
    clearPending();
    show(id);
    status = "submitted";
    changeReply({ state: "streaming", error: undefined });
    publish();

    const conversation = state.messages.slice(
      0,
      state.messages.findIndex((message) => message.id === id),
    );
    const prompt = conversation[conversation.length - 1];
    try {
      const source = await onSend({
        text: prompt.content,
        attachments: prompt.attachments,
        partial: items.get(id)?.content.trimEnd() ?? "",
        signal,
        // A model refuses an empty message.
        messages: conversation.filter(
          (message) => message.role === "user" || message.content !== "",
        ),
      });
      for await (const chunk of "getReader" in source
        ? readStream(source)
        : source) {
        if (token !== generation) return;
        receive(chunk);
      }
      if (token === generation) finish("done");
    } catch (error) {
      if (token !== generation) return;
      if (isAbort(error)) finish("stopped");
      else finish("failed", error);
    }
  }

  /** @param {string} parent */
  function reply(parent) {
    const item = toItem({ role: "assistant" }, parent);
    add(item);
    read(item.id);
  }

  /**
   * @param {string | null} parent
   * @param {string} content
   * @param {ReadonlyArray<unknown>} attachments
   */
  function ask(parent, content, attachments) {
    const prompt = toItem({ role: "user", content, attachments }, parent);
    add(prompt);
    reply(prompt.id);
  }

  function stop() {
    if (!busy()) return;
    generation++;
    controller?.abort();
    finish("stopped");
  }

  const lastShown = () => state.messages[state.messages.length - 1];

  return {
    subscribe: store.subscribe,
    stop,
    send({ text, attachments = [] }) {
      if (busy()) return false;
      ask(lastShown()?.id ?? null, text, attachments);
      return true;
    },
    regenerate(id = lastShown()?.id) {
      const item = items.get(id);
      if (!item) return false;
      stop();
      if (item.role === "user") {
        reply(item.id);
        return true;
      }
      if (item.parent === null) return false;
      const old = /** @type {ChatSessionItem} */ (items.get(id));
      // It says nothing, so it isn't a version to turn back to.
      if (old.state !== "done" && old.content === "" && !children.has(id)) {
        remove(old);
      }
      reply(item.parent);
      return true;
    },
    resume() {
      const last = lastShown();
      if (
        busy() ||
        last?.role !== "assistant" ||
        last.parent === null ||
        last.state === "done"
      ) {
        return false;
      }
      read(last.id);
      return true;
    },
    edit(id, { text, attachments }) {
      const item = items.get(id);
      if (item?.role !== "user") return false;
      stop();
      ask(item.parent, text, attachments ?? item.attachments);
      return true;
    },
    showVersion(id, version) {
      const item = items.get(id);
      const next = item && siblingsOf(item)[version - 1];
      if (!next) return false;
      shown.set(item.parent, next);
      publish();
      return true;
    },
    reset({ messages: next = [], current: last } = {}) {
      generation++;
      controller?.abort();
      clearPending();
      status = "ready";
      load(next, last);
      publish();
    },
  };
}
