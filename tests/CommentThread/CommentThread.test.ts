import { render, screen, waitFor, within } from "@testing-library/svelte";
import type { CommentThreadComment } from "carbon-components-svelte/CommentThread/CommentThread.svelte";
import { user } from "../utils/user";
import CommentThread from "./CommentThread.test.svelte";

const AMINA = { id: "ad", name: "Amina Diallo" };
const TOBIAS = { id: "tk", name: "Tobias Kern" };

/** `a` is by the user, `t` by somebody else. */
function thread(authors: string): CommentThreadComment[] {
  return [...authors].map((author, index) => ({
    id: `c${index + 1}`,
    author: author === "a" ? AMINA : TOBIAS,
    date: `2026-12-29T09:0${index}:00Z`,
    text: `Text ${index + 1}`,
  }));
}

const button = (name: string) => screen.getByRole("button", { name });
const field = () => screen.getByRole("textbox", { name: "Reply" });
const item = (text: string) => {
  const found = screen.getByText(text).closest("li");
  if (!found) throw new Error(`no comment "${text}"`);
  return found;
};
const menu = (text: string) =>
  within(item(text)).getByRole("button", { name: "Actions" });
const texts = () =>
  screen
    .getAllByRole("listitem")
    .map(
      (entry) => /Text \d|\d+ more replies/.exec(entry.textContent ?? "")?.[0],
    );

async function choose(text: string, action: string) {
  await user.click(menu(text));
  await user.click(screen.getByRole("menuitem", { name: action }));
}

describe("CommentThread", () => {
  it("folds two or more replies between the first and the last two", async () => {
    const { rerender } = render(CommentThread, { comments: thread("tttt") });
    expect(texts()).toEqual(["Text 1", "Text 2", "Text 3", "Text 4"]);

    await rerender({
      comments: thread("tttttt").map((comment) => ({
        ...comment,
        id: `other-${comment.id}`,
      })),
    });
    expect(texts()).toEqual(["Text 1", "3 more replies", "Text 5", "Text 6"]);

    await user.click(button("3 more replies"));
    expect(texts()).toHaveLength(6);
    expect(item("Text 2")).toHaveFocus();
  });

  it("shows a reply that isn't sent, and doesn't fold what was read already", async () => {
    const comments = thread("ttatttt");
    comments[2].state = "failed";
    const { rerender } = render(CommentThread, { comments });
    expect(texts()).toEqual([
      "Text 1",
      "3 more replies",
      "Text 3",
      "Text 6",
      "Text 7",
    ]);

    const other = thread("tttt").map((c) => ({ ...c, id: `other-${c.id}` }));
    await rerender({ comments: other });
    await rerender({
      comments: [...other, { ...thread("ttttt")[4], id: "other-c5" }],
    });
    expect(texts()).toHaveLength(5);
  });

  it("doesn't fold the comment that is being changed", () => {
    render(CommentThread, { comments: thread("ttattt"), editingId: "c3" });

    expect(screen.getByRole("textbox", { name: "Edit comment" })).toHaveValue(
      "Text 3",
    );
  });

  it("has a menu only at the user's own comments", () => {
    const comments = thread("taaa");
    comments[2].state = "sending";
    comments[3].state = "failed";
    render(CommentThread, { comments });

    expect(within(item("Text 1")).queryByRole("button")).toBeNull();
    expect(menu("Text 2")).toBeInTheDocument();
    expect(within(item("Text 3")).queryByRole("button")).toBeNull();
    expect(menu("Text 4")).toBeInTheDocument();
  });

  it("changes a comment in its place, with its mentions, and returns to its menu", async () => {
    const onEvent = vi.fn();
    const helperText = vi.fn(() => "");
    const comments = thread("ta");
    const mention = { trigger: "@", id: "jw", text: "Jana", start: 4, end: 9 };
    comments[1] = { ...comments[1], text: "Ask @Jana", mentions: [mention] };
    render(CommentThread, { comments, onEvent, helperText });

    await user.click(screen.getAllByRole("button", { name: "Actions" })[0]);
    await user.click(screen.getByRole("menuitem", { name: "Edit" }));
    const edit = screen.getByRole("textbox", { name: "Edit comment" });
    await waitFor(() => expect(edit).toHaveFocus());
    expect(helperText).toHaveBeenLastCalledWith({
      text: "Ask @Jana",
      mentions: [mention],
      comment: comments[1],
    });
    await user.keyboard(" today");
    await user.click(button("Save"));

    expect(onEvent.mock.calls).toEqual([
      [
        "edit",
        { comment: comments[1], text: "Ask @Jana today", mentions: [mention] },
      ],
    ]);
    expect(button("Actions")).toHaveFocus();
  });

  it("doesn't call an unchanged text a change", async () => {
    const onEvent = vi.fn();
    render(CommentThread, { comments: thread("a"), onEvent });

    await choose("Text 1", "Edit");
    await user.click(button("Save"));

    expect(onEvent).not.toHaveBeenCalled();
    expect(menu("Text 1")).toHaveFocus();
  });

  it("keeps the changed text open when the page refuses it", async () => {
    render(CommentThread, { comments: thread("a"), refuse: true });

    await choose("Text 1", "Edit");
    await user.keyboard(" more");
    await user.click(button("Save"));

    expect(screen.getByRole("textbox", { name: "Edit comment" })).toHaveValue(
      "Text 1 more",
    );
  });

  it("keeps a changed text when the user goes on to another comment", async () => {
    render(CommentThread, { comments: thread("aa") });

    await choose("Text 1", "Edit");
    await user.keyboard(" more");
    await choose("Text 2", "Edit");
    expect(screen.getByRole("textbox", { name: "Edit comment" })).toHaveValue(
      "Text 2",
    );
    await choose("Text 1", "Edit");
    expect(screen.getByRole("textbox", { name: "Edit comment" })).toHaveValue(
      "Text 1 more",
    );
  });

  it.each([{ asks: false }, { asks: true }])(
    "goes on to the next menu, then to the field, after a delete (asks: $asks)",
    async ({ asks }) => {
      render(CommentThread, { comments: thread("atat"), asks });
      const remove = async (text: string) => {
        await choose(text, "Delete");
        if (asks) {
          const dialog = await screen.findByRole("dialog");
          await user.click(
            within(dialog).getByRole("button", { name: /Delete/ }),
          );
        }
      };

      await remove("Text 1");
      await waitFor(() => expect(menu("Text 3")).toHaveFocus());
      await remove("Text 3");
      await waitFor(() => expect(field()).toHaveFocus());
    },
  );

  it("says who deleted a first comment while it has replies", async () => {
    const [first, second] = thread("tt");
    const { rerender } = render(CommentThread, {
      comments: [{ ...first, deleted: true }, second],
    });
    expect(screen.getByText("Deleted by Tobias Kern")).toBeInTheDocument();

    await rerender({ comments: [{ ...first, deleted: true }] });
    expect(screen.queryByText("Deleted by Tobias Kern")).toBeNull();
  });

  it("folds when it is done and opens again, with the focus", async () => {
    render(CommentThread, { comments: thread("tt") });

    await user.click(button("Done"));
    expect(button("Show 2")).toHaveFocus();
    expect(screen.queryByRole("textbox")).toBeNull();

    await user.click(button("Show 2"));
    expect(button("Hide")).toHaveFocus();
    await user.click(button("Reopen"));
    await waitFor(() => expect(field()).toHaveFocus());
    expect(button("Done")).toBeInTheDocument();
  });

  it("has nothing to end while there is no comment, but reopens", () => {
    const { unmount } = render(CommentThread, { comments: [] });
    expect(screen.queryByRole("button", { name: "Done" })).toBeNull();
    unmount();

    render(CommentThread, {
      comments: [],
      done: { name: "Tobias Kern", date: "2026-12-29T10:20:00Z" },
      expanded: true,
    });
    expect(button("Reopen")).toBeInTheDocument();
  });

  it("hides its field, but not one with text in it", async () => {
    const { rerender } = render(CommentThread, { comments: thread("ta") });
    await user.type(field(), "Wait");
    await rerender({ hideReply: true });
    expect(field()).toHaveValue("Wait");

    await user.clear(field());
    expect(field()).toHaveFocus();
    await rerender({ hideReply: false });
    await rerender({ hideReply: true });
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button", { name: "Done" })).toBeNull();
  });

  it("keeps the focus after a delete where no field or menu is left", async () => {
    const comments = thread("ta");
    const { rerender } = render(CommentThread, { comments, hideReply: true });
    await choose("Text 2", "Delete");
    await rerender({ comments: comments.slice(0, 1) });
    await waitFor(() => expect(item("Text 1")).toHaveFocus());
  });

  it("tells that a comment opens a thread that was done", async () => {
    const onEvent = vi.fn();
    render(CommentThread, {
      comments: thread("tt"),
      done: { name: "Tobias Kern", date: "2026-12-29T10:20:00Z" },
      expanded: true,
      onEvent,
    });
    expect(screen.getByText("Tobias Kern, 10:20")).toBeInTheDocument();

    await user.type(field(), "Only two left");
    await user.click(button("Send and reopen"));

    expect(onEvent).toHaveBeenCalledWith("reply", {
      text: "Only two left",
      mentions: [],
      reopens: true,
    });
    expect(field()).toHaveFocus();
  });

  it("stays open while the user writes and somebody else ends it", async () => {
    const { rerender } = render(CommentThread, { comments: thread("tt") });
    await user.type(field(), "Wait");
    await rerender({
      done: { name: "Tobias Kern", date: "2026-12-29T10:20:00Z" },
    });

    expect(button("Hide")).toBeInTheDocument();
    expect(field()).toHaveValue("Wait");
    expect(field()).toHaveFocus();
  });

  it("keeps the focus at a comment that is sent again", async () => {
    const comments = thread("ta");
    comments[1].state = "failed";
    render(CommentThread, { comments });

    await user.click(button("Try again"));

    expect(screen.getByText("Sending")).toBeInTheDocument();
    await waitFor(() => expect(item("Text 2")).toHaveFocus());
  });

  it("says what others add, what fails and what is done, once", async () => {
    const said = () =>
      [...document.querySelectorAll("[aria-live]")]
        .map((region) => region.textContent?.trim())
        .filter(Boolean)
        .join();
    const { rerender } = render(CommentThread, { comments: thread("t") });
    expect(said()).toBe("");

    await rerender({ comments: thread("tt") });
    await waitFor(() => expect(said()).toBe("New comment by Tobias Kern"));

    const own = thread("tta");
    own[2].state = "sending";
    await rerender({ comments: own });
    expect(said()).not.toContain("Amina");

    await rerender({
      comments: own.map((c) => (c.state ? { ...c, state: "failed" } : c)),
    });
    await waitFor(() => expect(said()).toBe("Not sent"));

    await rerender({ done: { name: "Tobias Kern", date: "2026-12-29" } });
    await waitFor(() => expect(said()).toBe("Done"));
  });

  it("writes the time for today, the day for this year and the year before it", () => {
    const dates = ["2025-12-28", "2026-03-04", "2026-12-29T09:12Z"];
    render(CommentThread, {
      comments: thread("ttt").map((comment, index) => ({
        ...comment,
        date: dates[index],
        editedAt: index === 2 ? "2026-12-29T09:20Z" : undefined,
      })),
    });

    expect(
      [...document.querySelectorAll("time")].map((time) => time.textContent),
    ).toEqual(["28 Dec 2025", "4 Mar", "09:12, edited"]);
  });

  it("marks the mentions and links the addresses of a text", () => {
    render(CommentThread, {
      comments: [
        {
          ...thread("t")[0],
          text: "@Jana see https://ibm.com and @Jana",
          mentions: [
            { trigger: "@", id: "jw", text: "Jana", start: 0, end: 5 },
            { trigger: "@", id: "jw", text: "Jana", start: 6, end: 11 },
          ],
        },
      ],
    });

    const strong = [...item("@Jana").querySelectorAll("div strong")];
    expect(strong.map((node) => node.textContent)).toEqual(["@Jana"]);
    expect(screen.getByRole("link", { name: "https://ibm.com" })).toBeVisible();
  });
});
