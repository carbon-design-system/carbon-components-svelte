// @ts-check

import { derived, get, writable } from "svelte/store";
import { createMessageTasks } from "./message-tasks.js";

/**
 * @typedef {import("./messages.d.ts").Message} Message
 * @typedef {import("./messages.d.ts").MessageData} MessageData
 * @typedef {import("./messages.d.ts").MessagePatch} MessagePatch
 * @typedef {import("./messages.d.ts").Messages} Messages
 */

/**
 * A time that can't be read is now: formatting `NaN` throws.
 * @param {Date | number | string} time
 */
function toTime(time) {
  const ms = new Date(time).getTime();
  return Number.isNaN(ms) ? Date.now() : ms;
}

/**
 * @param {MessageData["title"]} title
 * @param {string[]} items
 */
const toTitle = (title, items) =>
  typeof title === "function" ? title(items) : title;

/** @param {Message} message */
const isOpen = (message) =>
  message.needsAction || !!message.progress || !message.read;

/** @param {Message} message */
const isNews = (message) =>
  !message.read && !message.needsAction && !message.progress;

/**
 * The newest first. Of two at the same time, the one that is earlier in
 * `list` stays first.
 * @param {Message[]} list
 */
const byTime = (list) => list.sort((a, b) => b.timestamp - a.timestamp);

/**
 * One list of messages, which toasts, a bell and its panel read from. A plain
 * store: it touches no DOM and saves nothing.
 *
 * @param {ReadonlyArray<MessageData>} [initial]
 * @returns {Messages}
 */
export function createMessages(initial = []) {
  let count = 0;

  /**
   * @param {MessageData} data
   * @returns {Message}
   */
  function create({ item, items, title, timestamp, id, ...data }) {
    const names = items ?? (item === undefined ? [] : [item]);
    return {
      kind: "info",
      needsAction: false,
      priority: 0,
      read: false,
      silent: false,
      ...data,
      id: id ?? `message-${count++}`,
      items: names,
      title: toTitle(title, names),
      timestamp: timestamp === undefined ? Date.now() : toTime(timestamp),
      toast: false,
    };
  }

  /** @type {import("svelte/store").Writable<Message[]>} */
  const store = writable(byTime(initial.map(create)));

  /** @param {string} id */
  const find = (id) => get(store).find((message) => message.id === id);

  /** @param {Message} next */
  function replace(next) {
    store.update((list) =>
      byTime(list.map((message) => (message.id === next.id ? next : message))),
    );
  }

  /**
   * Bring a message back to the top, as news.
   * @param {Message} message
   * @param {MessagePatch} [patch]
   */
  function renew(message, patch = {}) {
    replace({
      ...message,
      read: patch.read ?? false,
      timestamp: toTime(patch.timestamp ?? Date.now()),
      toast: !message.silent,
    });
  }

  /**
   * @param {Message} message
   * @param {MessagePatch} patch
   * @returns {Message}
   */
  function merge(message, { title, timestamp, ...patch }) {
    const items = patch.items ?? message.items;
    return {
      ...message,
      // It names the icon of the old kind.
      ...(patch.kind && { statusIconDescription: undefined }),
      ...patch,
      id: message.id,
      items,
      title: title === undefined ? message.title : toTitle(title, items),
      timestamp:
        timestamp === undefined ? message.timestamp : toTime(timestamp),
    };
  }

  /** @type {Messages["add"]} */
  function add(data) {
    const { item, items = item === undefined ? [] : [item], ...patch } = data;
    if (data.id !== undefined && find(data.id)) return data.id;

    const same =
      data.key === undefined
        ? undefined
        : get(store).find(
            (message) =>
              message.key === data.key && !message.resolved && isOpen(message),
          );
    if (same) {
      const names = [...new Set([...same.items, ...items])];
      renew(merge(same, { ...patch, items: names }), patch);
      return same.id;
    }

    const message = create(data);
    message.toast = !message.silent;
    store.update((list) => byTime([message, ...list]));
    return message.id;
  }

  /** @type {Messages["update"]} */
  function update(id, patch) {
    const message = find(id);
    if (!message) return false;

    const next = merge(message, patch);
    const needsNow = next.needsAction && !message.needsAction;
    if (next.needsAction || next.progress) next.resolved = undefined;
    if (needsNow || !!next.progress !== !!message.progress) {
      renew(next, patch);
    } else {
      replace(next);
    }
    return true;
  }

  /** @type {Messages["resolve"]} */
  function resolve(id, { by, ...patch } = {}) {
    const message = find(id);
    if (!message) return false;

    renew(
      {
        ...merge(message, {
          kind: "success",
          action: undefined,
          progress: undefined,
          ...patch,
        }),
        needsAction: false,
        resolved: { by, timestamp: toTime(patch.timestamp ?? Date.now()) },
      },
      patch,
    );
    return true;
  }

  /** @type {Messages["remove"]} */
  function remove(id) {
    const message = find(id);
    store.update((list) => list.filter((entry) => entry.id !== id));
    return () => {
      if (!message || find(id)) return;
      store.update((list) => byTime([{ ...message, toast: false }, ...list]));
    };
  }

  /** @type {Messages["set"]} */
  function set(messages) {
    const toasts = new Set(
      get(store).flatMap((message) => (message.toast ? [message.id] : [])),
    );
    store.set(
      byTime(
        messages.map((data) => {
          const message = create(data);
          return { ...message, toast: toasts.has(message.id) };
        }),
      ),
    );
  }

  return {
    subscribe: store.subscribe,
    attention: derived(
      store,
      (list) => list.filter((message) => message.needsAction).length,
    ),
    unread: derived(store, (list) => list.filter(isNews).length),
    add,
    update,
    resolve,
    remove,
    ...createMessageTasks({ add, update, remove }),
    set,
    markRead(id, read = true) {
      const message = find(id);
      if (message && message.read !== read) replace({ ...message, read });
    },
    markAllRead() {
      store.update((list) =>
        list.map((message) =>
          message.read ? message : { ...message, read: true },
        ),
      );
    },
    closeToast(id) {
      const message = find(id);
      if (message?.toast) replace({ ...message, toast: false });
    },
  };
}
