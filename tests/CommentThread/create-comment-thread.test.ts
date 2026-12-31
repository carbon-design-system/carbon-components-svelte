import { render, screen } from "@testing-library/svelte";
import { get } from "svelte/store";
import type { CommentThreadOptions } from "../../src/CommentThread/create-comment-thread.js";
import { createCommentThread } from "../../src/CommentThread/create-comment-thread.js";
import { user } from "../utils/user";
import CommentThreadStore from "./CommentThreadStore.test.svelte";

const amina = { id: "ad", name: "Amina Diallo" };
const tobias = { id: "tk", name: "Tobias Kern" };
const comment = (id: string, author = tobias) => ({
  id,
  author,
  date: "2026-12-29T09:12:00Z",
  text: `Text ${id}`,
});

/** A request that the test answers. */
function request() {
  const answers: Array<{
    resolve: (value?: { id: string }) => void;
    reject: (error: Error) => void;
  }> = [];
  const handler = vi.fn(
    (_request?: unknown) =>
      new Promise<{ id: string } | undefined>((resolve, reject) => {
        answers.push({ resolve, reject });
      }),
  );
  return { handler, answers };
}

const settled = () => new Promise((resolve) => setTimeout(resolve));

function setup(options: Partial<CommentThreadOptions> = {}) {
  const thread = createCommentThread({ user: amina, ...options });
  return {
    thread,
    /** What shows: the text, or who is gone, with its state. */
    shown: () =>
      get(thread).comments.map(({ text, state, deleted }) =>
        [deleted ? "deleted" : text, state].filter(Boolean).join(" "),
      ),
  };
}

const reply = (text: string) => ({ detail: { text, mentions: [] } });

describe("createCommentThread", () => {
  it("shows a comment at once and takes its id from the server", async () => {
    const { handler, answers } = request();
    const { thread, shown } = setup({
      comments: [comment("1")],
      onReply: handler,
    });

    thread.reply(reply("New"));
    expect(shown()).toEqual(["Text 1", "New sending"]);
    expect(handler).toHaveBeenCalledWith({
      comment: expect.objectContaining({ author: amina, text: "New" }),
      reopens: false,
    });

    answers[0].resolve({ id: "2" });
    await settled();
    expect(shown()).toEqual(["Text 1", "New"]);
    expect(get(thread).comments[1].id).toBe("2");
  });

  it("keeps a comment that failed, over an update, and sends it again", async () => {
    const { handler, answers } = request();
    const onError = vi.fn();
    const { thread, shown } = setup({ onReply: handler, onError });

    thread.reply(reply("New"));
    answers[0].reject(new Error("offline"));
    await settled();
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ action: "reply", error: new Error("offline") }),
    );

    thread.update({ comments: [comment("1")] });
    expect(shown()).toEqual(["Text 1", "New failed"]);

    thread.retry({ detail: { comment: get(thread).comments[1] } });
    expect(shown()).toEqual(["Text 1", "New sending"]);
    answers[1].resolve();
    await settled();
    expect(shown()).toEqual(["Text 1", "New"]);
  });

  it("doesn't show a comment twice when an update has it before the answer", async () => {
    const { handler, answers } = request();
    const { thread, shown } = setup({ onReply: handler });

    thread.reply(reply("New"));
    thread.update({ comments: [{ ...comment("2", amina), text: "New" }] });
    answers[0].resolve({ id: "2" });
    await settled();

    expect(shown()).toEqual(["New"]);
  });

  it("doesn't bring back a comment that an update had when its answer is lost", async () => {
    const { handler, answers } = request();
    const { thread, shown } = setup({ onReply: handler });

    thread.reply(reply("New"));
    const [{ id }] = get(thread).comments;
    thread.update({ comments: [{ ...comment(String(id), amina) }] });
    answers[0].reject(new Error("timeout"));
    await settled();

    expect(shown()).toEqual([`Text ${id}`]);
  });

  it("keeps the field of a change open until it is saved", async () => {
    const { handler, answers } = request();
    const own = comment("1", amina);
    const { thread, shown } = setup({ comments: [own], onEdit: handler });
    const preventDefault = vi.fn();
    const change = {
      detail: { comment: own, text: "Better", mentions: [] },
      preventDefault,
    };
    thread.editingId.set("1");

    thread.edit(change);
    expect(preventDefault).toHaveBeenCalled();
    expect(shown()).toEqual(["Text 1 sending"]);
    answers[0].reject(new Error("offline"));
    await settled();
    expect(shown()).toEqual(["Text 1 failed"]);
    expect(get(thread.editingId)).toBe("1");

    thread.edit(change);
    answers[1].resolve();
    await settled();
    expect(shown()).toEqual(["Better"]);
    expect(get(thread).comments[0].editedAt).toBeInstanceOf(Date);
    expect(get(thread.editingId)).toBeNull();
  });

  it("gives up a change that failed when the user cancels it", async () => {
    const { handler, answers } = request();
    const own = comment("1", amina);
    const { thread, shown } = setup({ comments: [own], onEdit: handler });
    thread.editingId.set("1");
    thread.edit({ detail: { comment: own, text: "Better", mentions: [] } });
    answers[0].reject(new Error("offline"));
    await settled();

    thread.editingId.set(null);

    expect(shown()).toEqual(["Text 1"]);
  });

  it("sends a comment that failed with its new text", async () => {
    const { handler, answers } = request();
    const { thread, shown } = setup({ onReply: handler });
    thread.reply(reply("New"));
    answers[0].reject(new Error("offline"));
    await settled();

    const [failed] = get(thread).comments;
    thread.edit({ detail: { comment: failed, text: "Newer", mentions: [] } });

    expect(shown()).toEqual(["Newer sending"]);
    expect(handler).toHaveBeenLastCalledWith(
      expect.objectContaining({
        comment: expect.objectContaining({ text: "Newer" }),
      }),
    );
  });

  it("takes a comment away at once and brings it back when that fails", async () => {
    const { handler, answers } = request();
    const own = comment("2", amina);
    const { thread, shown } = setup({
      comments: [comment("1"), own],
      onDelete: handler,
    });

    thread.delete({ detail: { comment: own } });
    expect(shown()).toEqual(["Text 1"]);
    answers[0].reject(new Error("offline"));
    await settled();
    expect(shown()).toEqual(["Text 1", "Text 2"]);
  });

  it("leaves a line for a first comment with replies, and drops one that never left", async () => {
    const { handler, answers } = request();
    const own = comment("1", amina);
    const { thread, shown } = setup({
      comments: [own, comment("2")],
      onReply: handler,
    });
    thread.delete({ detail: { comment: own } });
    await settled();
    expect(shown()).toEqual(["deleted", "Text 2"]);

    thread.reply(reply("New"));
    answers[0].reject(new Error("offline"));
    await settled();
    thread.delete({ detail: { comment: get(thread).comments[2] } });
    expect(shown()).toEqual(["deleted", "Text 2"]);
  });

  it("is done at once, and open again when that fails", async () => {
    const { handler, answers } = request();
    const { thread } = setup({ onDone: handler });

    thread.done();
    expect(get(thread).done?.name).toBe("Amina Diallo");
    answers[0].reject(new Error("offline"));
    await settled();
    expect(get(thread).done).toBeNull();
  });

  it("stays open with an answer that failed, and is done again without it", async () => {
    const { handler, answers } = request();
    const done = { name: "Tobias Kern", date: "2026-12-29T10:20:00Z" };
    const { thread } = setup({
      comments: [comment("1")],
      done,
      onReply: handler,
    });

    thread.reply(reply("Wait"));
    expect(handler).toHaveBeenCalledWith(
      expect.objectContaining({ reopens: true }),
    );
    answers[0].reject(new Error("offline"));
    await settled();
    expect(get(thread).done).toBeNull();

    thread.delete({ detail: { comment: get(thread).comments[1] } });
    expect(get(thread).done).toEqual(done);

    thread.reply(reply("Wait"));
    answers[1].resolve();
    await settled();
    expect(get(thread).done).toBeNull();
  });

  it("can be done with an answer that failed", async () => {
    const { handler, answers } = request();
    const { thread } = setup({
      done: { name: "Tobias Kern", date: "2026-12-29T10:20:00Z" },
      onReply: handler,
    });
    thread.reply(reply("Wait"));
    answers[0].reject(new Error("offline"));
    await settled();

    thread.done();

    expect(get(thread).done?.name).toBe("Amina Diallo");
  });

  it("keeps the order in which comments were written", async () => {
    const { handler, answers } = request();
    const { thread, shown } = setup({ onReply: handler });
    thread.reply(reply("A"));
    thread.reply(reply("B"));

    answers[1].resolve({ id: "b" });
    await settled();
    expect(shown()).toEqual(["A sending", "B"]);
    thread.update({ comments: [{ ...comment("b"), text: "B" }] });
    answers[0].resolve({ id: "a" });
    await settled();
    expect(shown()).toEqual(["A", "B"]);
  });

  it("puts a comment that is sent again at the end, with a new time", async () => {
    const { handler, answers } = request();
    const { thread, shown } = setup({ onReply: handler });
    vi.useFakeTimers({ now: 0, toFake: ["Date"] });
    try {
      thread.reply(reply("A"));
      thread.reply(reply("B"));
      answers[0].reject(new Error("offline"));
      answers[1].resolve();
      await settled();

      vi.setSystemTime(60_000);
      const [failed] = get(thread).comments;
      thread.retry({ detail: { comment: failed } });

      expect(shown()).toEqual(["B", "A sending"]);
      expect(get(thread).comments[1].date).toEqual(new Date(60_000));
    } finally {
      vi.useRealTimers();
    }
  });

  it("ends up as the user's last action left it, whichever is answered last", async () => {
    const done = request();
    const reopen = request();
    const { thread } = setup({
      onDone: done.handler,
      onReopen: reopen.handler,
    });
    thread.done();
    thread.reopen();

    reopen.answers[0].resolve();
    await settled();
    expect(get(thread).done).toBeNull();
    done.answers[0].resolve();
    await settled();
    expect(get(thread).done).toBeNull();
  });

  it("is done again at once when a later reopening fails", async () => {
    const reopen = request();
    const { thread } = setup({
      onDone: request().handler,
      onReopen: reopen.handler,
    });
    thread.done();
    thread.reopen();

    reopen.answers[0].reject(new Error("offline"));
    await settled();

    expect(get(thread).done?.name).toBe("Amina Diallo");
  });

  it("stays done when an answer from before is saved after it", async () => {
    const replies = request();
    const { thread } = setup({
      done: { name: "Tobias Kern", date: "2026-12-29T10:20:00Z" },
      onReply: replies.handler,
    });
    thread.reply(reply("Wait"));
    thread.done();
    await settled();

    replies.answers[0].resolve();
    await settled();

    expect(get(thread).done?.name).toBe("Amina Diallo");
  });

  it("doesn't reopen with an answer while it is being reopened", () => {
    const onReply = vi.fn();
    const { thread } = setup({
      done: { name: "Tobias Kern", date: "2026-12-29T10:20:00Z" },
      onReopen: request().handler,
      onReply,
    });
    thread.reopen();
    thread.reply(reply("Wait"));

    expect(onReply).toHaveBeenCalledWith(
      expect.objectContaining({ reopens: false }),
    );
  });

  it("keeps a changed text in the open field until it is saved", async () => {
    const { handler, answers } = request();
    const { thread } = setup({
      comments: [comment("1", amina)],
      onEdit: handler,
    });
    render(CommentThreadStore, { thread });
    const field = () => screen.getByRole("textbox", { name: "Edit comment" });
    const press = (name: string) =>
      user.click(screen.getByRole("button", { name }));
    const openEdit = async () => {
      await press("Actions");
      await user.click(screen.getByRole("menuitem", { name: "Edit" }));
    };

    await openEdit();
    await user.type(field(), " and more");
    await press("Save");
    answers[0].reject(new Error("offline"));
    await screen.findAllByText("Not sent");
    expect(field()).toHaveValue("Text 1 and more");

    await press("Save");
    answers[1].resolve();
    await screen.findByText("Text 1 and more");
    expect(screen.queryByRole("textbox", { name: "Edit comment" })).toBeNull();

    await openEdit();
    expect(field()).toHaveValue("Text 1 and more");
  });
});
