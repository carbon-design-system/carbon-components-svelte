// @ts-check
import { get, writable } from "svelte/store";

/**
 * @typedef {import("./CommentThread.svelte").CommentThreadComment} Comment
 * @typedef {import("./CommentThread.svelte").CommentThreadDone} Done
 * @typedef {import("./create-comment-thread.js").CommentThreadFailure} Failure
 */

let counter = 0;
const newId = () =>
  `comment-${++counter}-${Math.random().toString(36).slice(2, 8)}`;

/**
 * @param {import("./create-comment-thread.js").CommentThreadOptions} options
 * @returns {import("./create-comment-thread.js").CommentThreadStore}
 */
export function createCommentThread({
  user,
  comments = [],
  done = null,
  onReply,
  onEdit,
  onDelete,
  onDone,
  onReopen,
  onError,
}) {
  /** What the server has. */
  let saved = { comments: [...comments], done };
  // Answers can come in another order than the requests, so what the user did
  // has a number.
  let count = 0;
  /** The last action that `saved.done` comes from. */
  let doneOrder = 0;
  /**
   * When the user wrote each of the comments that were sent from here.
   * @type {Map<Comment["id"], number>}
   */
  const orders = new Map();
  /**
   * New comments that aren't saved, and whether each reopens the thread.
   * @type {Map<Comment["id"], { comment: Comment; reopens: boolean; order: number }>}
   */
  const unsent = new Map();
  /** @type {Map<Comment["id"], "sending" | "failed">} */
  const edits = new Map();
  /** @type {Set<Comment["id"]>} */
  const deleting = new Set();
  /**
   * What "Done" and "Reopen" make of `done`, until each is saved.
   * @type {Map<number, Done | null>}
   */
  const pending = new Map();

  /**
   * A first comment leaves a line, so that the replies still make sense.
   * @param {Comment[]} list
   * @param {(comment: Comment) => boolean} isGone
   */
  const without = (list, isGone) =>
    list.flatMap((comment, index) => {
      if (!isGone(comment)) return [comment];
      const hasReplies = list.some((other) => !other.deleted && !isGone(other));
      return index === 0 && hasReplies ? [{ ...comment, deleted: true }] : [];
    });

  /**
   * Puts a comment before the ones that the user wrote after it.
   * @param {Comment[]} list
   * @param {Comment} comment
   * @param {number} order
   */
  const place = (list, comment, order) => {
    const next = list.findIndex(({ id }) => (orders.get(id) ?? 0) > order);
    return next === -1
      ? [...list, comment]
      : [...list.slice(0, next), comment, ...list.slice(next)];
  };

  /** @param {boolean} [withReplies] - Whether a reply can have reopened it */
  function lastDone(withReplies = false) {
    let last = doneOrder;
    let value = saved.done;
    for (const [order, change] of pending) {
      if (order > last) {
        last = order;
        value = change;
      }
    }
    const isReopened =
      withReplies &&
      [...unsent.values()].some(
        ({ reopens, order }) => reopens && order > last,
      );
    return isReopened ? null : value;
  }

  /**
   * @param {Done | null} value
   * @param {number} order
   */
  function saveDone(value, order) {
    if (order < doneOrder) return;
    doneOrder = order;
    saved.done = value;
  }

  function state() {
    let shown = saved.comments.map((comment) => {
      const editState = edits.get(comment.id);
      return editState ? { ...comment, state: editState } : comment;
    });
    for (const { comment, order } of unsent.values())
      shown = place(shown, comment, order);
    return {
      comments: without(shown, ({ id }) => deleting.has(id)),
      done: lastDone(true),
    };
  }

  const store = writable(state());
  const editingId = writable(
    /** @type {Comment["id"] | null | undefined} */ (null),
  );
  const publish = () => store.set(state());

  /**
   * @param {Failure["action"]} action
   * @param {(() => unknown) | undefined} request
   * @param {(result: any) => void} succeed
   * @param {() => void} fail
   * @param {Comment} [comment]
   */
  async function run(action, request, succeed, fail, comment) {
    /** @type {unknown} */
    let result;
    try {
      result = await request?.();
    } catch (error) {
      fail();
      publish();
      onError?.(comment ? { action, error, comment } : { action, error });
      return;
    }
    succeed(result);
    publish();
  }

  /** @param {Omit<Comment, "date">} unsentComment */
  function send({ state: _, ...written }) {
    const { id } = written;
    const comment = { ...written, date: new Date() };
    const reopens = lastDone() !== null;
    const order = ++count;
    orders.set(id, order);
    // One that is sent again goes to the end.
    unsent.delete(id);
    unsent.set(id, {
      comment: { ...comment, state: "sending" },
      reopens,
      order,
    });
    publish();
    run(
      "reply",
      onReply && (() => onReply({ comment, reopens })),
      (result) => {
        const next = { ...comment, ...result };
        unsent.delete(id);
        orders.set(next.id, order);
        // The server may have told about it already.
        if (!saved.comments.some((other) => other.id === next.id))
          saved.comments = place(saved.comments, next, order);
        if (reopens) saveDone(null, order);
      },
      () => {
        // An update can have brought it before the answer was lost.
        const entry = unsent.get(id);
        if (entry) entry.comment = { ...comment, state: "failed" };
      },
      comment,
    );
  }

  /**
   * @param {"done" | "reopen"} action
   * @param {Done | null} value
   * @param {(() => unknown) | undefined} request
   */
  function setDone(action, value, request) {
    const order = ++count;
    pending.set(order, value);
    publish();
    run(
      action,
      request,
      () => {
        pending.delete(order);
        saveDone(value, order);
      },
      () => pending.delete(order),
    );
  }

  // Whoever leaves the field gives up the text that couldn't be saved.
  editingId.subscribe((current) => {
    let isChanged = false;
    for (const [id, editState] of edits) {
      if (editState !== "failed" || id === current) continue;
      edits.delete(id);
      isChanged = true;
    }
    if (isChanged) publish();
  });

  return {
    subscribe: store.subscribe,
    editingId,
    reply({ detail }) {
      send({
        id: newId(),
        author: user,
        text: detail.text,
        mentions: detail.mentions ?? [],
      });
    },
    edit(event) {
      event.preventDefault?.();
      const { text, mentions } = event.detail;
      const { id } = event.detail.comment;
      const entry = unsent.get(id);
      if (entry) {
        if (entry.comment.state === "sending") return;
        // It never left, so it goes with its new text.
        editingId.set(null);
        send({ ...entry.comment, text, mentions });
        return;
      }
      const comment = saved.comments.find((other) => other.id === id);
      if (!comment || edits.get(id) === "sending") return;
      edits.set(id, "sending");
      publish();
      run(
        "edit",
        onEdit && (() => onEdit({ comment, text, mentions })),
        (result) => {
          edits.delete(id);
          saved.comments = saved.comments.map((other) =>
            other.id === id
              ? { ...other, text, mentions, editedAt: new Date(), ...result }
              : other,
          );
          editingId.update((current) => (current === id ? null : current));
        },
        () => {
          if (get(editingId) === id) edits.set(id, "failed");
          else edits.delete(id);
        },
        comment,
      );
    },
    delete({ detail: { comment } }) {
      const { id } = comment;
      if (unsent.delete(id)) {
        publish();
        return;
      }
      deleting.add(id);
      publish();
      run(
        "delete",
        onDelete && (() => onDelete({ comment })),
        () => {
          saved.comments = without(saved.comments, (other) => other.id === id);
          deleting.delete(id);
        },
        () => deleting.delete(id),
        comment,
      );
    },
    retry({ detail }) {
      const entry = unsent.get(detail.comment.id);
      if (entry?.comment.state === "failed") send(entry.comment);
    },
    done() {
      const value = { name: user.name, date: new Date() };
      setDone("done", value, onDone && (() => onDone({ done: value })));
    },
    reopen: () => setDone("reopen", null, onReopen),
    update(next) {
      if (next.comments) saved.comments = [...next.comments];
      if (next.done !== undefined) saved.done = next.done;
      const known = new Set(saved.comments.map(({ id }) => id));
      for (const id of unsent.keys()) if (known.has(id)) unsent.delete(id);
      publish();
    },
  };
}
