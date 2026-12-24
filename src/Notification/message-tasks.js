// @ts-check

/**
 * @typedef {import("./messages.d.ts").Message} Message
 * @typedef {import("./messages.d.ts").MessageData} MessageData
 * @typedef {import("./messages.d.ts").MessageText} MessageText
 * @typedef {import("./messages.d.ts").Messages} Messages
 */

// What the last state of a message leaves behind.
const cleared = {
  subtitle: undefined,
  action: undefined,
  needsAction: false,
  progress: undefined,
};

/**
 * @template T
 * @param {MessageText | ((value: T) => MessageText) | undefined} text
 * @param {T} value
 * @returns {Partial<MessageData>}
 */
function toData(text, value) {
  const data = typeof text === "function" ? text(value) : text;
  return typeof data === "string" ? { title: data } : { ...data };
}

/**
 * The parts of a list of messages that follow a promise.
 * @param {Pick<Messages, "add" | "update" | "remove">} messages
 * @returns {Pick<Messages, "promise" | "undoable">}
 */
export function createMessageTasks({ add, update, remove }) {
  /** @type {Map<string, Promise<unknown>>} */
  const running = new Map();

  /**
   * Show a message again with a new toast, also after it was removed.
   * @param {MessageData & { id: string }} data
   */
  function replace(data) {
    remove(data.id);
    add(data);
  }

  return {
    promise(task, { loading, success, error }) {
      /** @type {MessageData} */
      const start = {
        ...cleared,
        title: "",
        kind: "info",
        progress: {},
        ...toData(loading, undefined),
      };
      const id =
        start.id !== undefined && update(start.id, start)
          ? start.id
          : add(start);
      running.set(id, task);

      /** The message belongs to the job that started last. */
      const isLast = () => running.get(id) === task && running.delete(id);

      task.then(
        (value) => {
          if (!isLast()) return;
          const text = toData(success, value);
          update(id, { ...cleared, kind: "success", ...text });
        },
        (reason) => {
          if (!isLast()) return;
          /** @type {Partial<MessageData>} */
          const patch = {
            ...cleared,
            kind: "error",
            ...toData(error, reason),
          };
          if (!update(id, patch)) add({ ...start, ...patch, id });
        },
      );
      return task;
    },

    undoable({
      commit,
      undo,
      undoText = "Undo",
      error,
      undoError,
      ...message
    }) {
      let undone = false;
      // Runs `commit` at once, and rejects also with what it throws.
      const committed = new Promise((resolve) => {
        resolve(commit());
      });

      async function handleUndo() {
        undone = true;
        remove(id);
        try {
          await committed;
        } catch {
          return;
        }
        try {
          await undo();
        } catch (reason) {
          undone = false;
          const text = toData(undoError, reason);
          replace({ ...data, kind: "error", ...text, id });
        }
      }

      /** @type {MessageData} */
      const data = {
        ...message,
        action: { label: undoText, onClick: () => void handleUndo() },
      };
      const id = add(data);

      committed.catch((reason) => {
        if (undone) return;
        if (error === undefined) {
          remove(id);
          return;
        }
        const text = toData(error, reason);
        replace({ ...data, ...cleared, kind: "error", ...text, id });
      });
      return committed;
    },
  };
}
