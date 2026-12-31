import { render, screen, waitFor, within } from "@testing-library/svelte";
import type { ActivityFeedItem } from "carbon-components-svelte/ActivityFeed/ActivityFeed.svelte";
import { user } from "../utils/user";
import ActivityFeed from "./ActivityFeed.test.svelte";

const AMINA = { id: "ad", name: "Amina Diallo" };
const TOBIAS = { id: "tk", name: "Tobias Kern" };

/**
 * One entry each minute from 10:00: `a` is a comment by the user, `t` one by
 * somebody else, `e` an event of somebody else.
 */
function feed(kinds: string): ActivityFeedItem[] {
  return [...kinds].map((kind, index) => {
    const entry = {
      id: `i${index}`,
      author: kind === "a" ? AMINA : TOBIAS,
      date: `2026-12-29T10:0${index}:00Z`,
      text: `${kind === "e" ? "did" : "said"} ${index}`,
    };
    return kind === "e" ? { ...entry, kind: "event" } : entry;
  });
}

const button = (name: string) => screen.getByRole("button", { name });

/** The lines of the list: the number of each entry, and "New". */
const lines = () =>
  screen
    .getAllByRole("listitem")
    .map((item) => /(?:did|said) (\d)|New/.exec(item.textContent ?? ""))
    .map((match) => match?.[1] ?? match?.[0]);

/** Gives the list 1000px of content in 200px, which jsdom can't measure. */
function makeScrollable() {
  vi.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(1000);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(200);
}

function scrollList(top: number) {
  const list = screen.getByRole("group", { name: "Activity" });
  list.scrollTop = top;
  list.dispatchEvent(new Event("scroll"));
}

describe("ActivityFeed", () => {
  afterEach(() => vi.restoreAllMocks());

  it("draws the line before the first entry by somebody else since the last visit", async () => {
    const { rerender } = render(ActivityFeed, {
      items: feed("etaetat"),
      lastVisit: "2026-12-29T10:01:30Z",
    });
    expect(lines()).toEqual(["0", "1", "2", "New", "3", "4", "5", "6"]);

    await rerender({ onlyComments: true });
    expect(lines()).toEqual(["1", "2", "New", "4", "5", "6"]);
  });

  it("keeps the line when the entry below it is deleted", async () => {
    const items = feed("ttt");
    const { rerender } = render(ActivityFeed, {
      items,
      lastVisit: "2026-12-29T10:00:30Z",
    });
    expect(lines()).toEqual(["0", "New", "1", "2"]);

    await rerender({ items: [items[0], items[2]] });
    expect(lines()).toEqual(["0", "New", "2"]);
  });

  it("counts what others add while the user reads further up", async () => {
    makeScrollable();
    const items = feed("tteat");
    const { rerender } = render(ActivityFeed, { items: items.slice(0, 2) });
    scrollList(0);

    await rerender({ items });
    expect(button("2 new")).toBeInTheDocument();
    expect(lines()).toEqual(["0", "1", "New", "2", "3", "4"]);

    await rerender({ onlyComments: true });
    expect(button("1 new")).toBeInTheDocument();

    scrollList(800);
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "1 new" })).toBeNull(),
    );
  });

  it("doesn't count earlier entries as new", async () => {
    makeScrollable();
    const items = feed("eet");
    const { rerender } = render(ActivityFeed, { items: items.slice(2) });
    scrollList(0);

    await rerender({ items });

    expect(lines()).toEqual(["0", "1", "2"]);
    expect(screen.queryByRole("button", { name: /new/ })).toBeNull();
  });

  it("says that there is nothing, or nothing with the filter", async () => {
    render(ActivityFeed, { items: feed("e") });
    expect(screen.queryByText("Nothing yet")).toBeNull();

    await user.click(screen.getByRole("checkbox", { name: "Only comments" }));
    expect(screen.getByText("No comments")).toBeInTheDocument();
  });

  it("announces a comment by somebody else, and no event", async () => {
    const items = feed("tea");
    const { rerender } = render(ActivityFeed, { items: items.slice(0, 1) });

    await rerender({ items: [...items, { ...items[0], id: "later" }] });

    await waitFor(() =>
      expect(screen.getAllByText("New comment by Tobias Kern")).toHaveLength(1),
    );
  });

  it("clears the field once a comment is taken", async () => {
    const onEvent = vi.fn();
    const { rerender } = render(ActivityFeed, { onEvent, refuse: true });
    const field = screen.getByRole("textbox", { name: "Comment" });
    await user.type(field, "Go");
    await user.click(button("Send"));
    expect(onEvent).toHaveBeenCalledWith("comment", {
      text: "Go",
      mentions: [],
    });
    expect(field).toHaveValue("Go");

    await rerender({ refuse: false });
    await user.click(button("Send"));
    expect(field).toHaveValue("");
  });

  it("changes and deletes the user's own comments, with the focus", async () => {
    const onEvent = vi.fn();
    const items = feed("taa");
    render(ActivityFeed, { items, onEvent });
    const menus = () => screen.getAllByRole("button", { name: "Actions" });
    expect(menus()).toHaveLength(2);

    await user.click(menus()[0]);
    await user.click(screen.getByRole("menuitem", { name: "Edit" }));
    const field = screen.getByRole("textbox", { name: "Edit comment" });
    expect(field).toHaveFocus();
    await user.type(field, "!");
    await user.click(button("Save"));
    expect(onEvent).toHaveBeenCalledWith("edit", {
      comment: items[1],
      text: "said 1!",
      mentions: [],
    });
    await waitFor(() => expect(menus()[0]).toHaveFocus());

    await user.click(menus()[0]);
    await user.click(screen.getByRole("menuitem", { name: "Delete" }));
    expect(lines()).toEqual(["0", "2"]);
    await waitFor(() => expect(menus()[0]).toHaveFocus());
  });

  it("sends a comment that failed again", async () => {
    const onEvent = vi.fn();
    const failed: ActivityFeedItem = {
      id: "i0",
      author: AMINA,
      date: "2026-12-29T10:00:00Z",
      text: "Go",
      state: "failed",
    };
    render(ActivityFeed, { items: [failed], onEvent });

    await user.click(button("Try again"));

    expect(onEvent).toHaveBeenCalledWith("retry", {
      comment: expect.objectContaining({ id: "i0" }),
    });
  });

  it("goes on in the field when the earlier entries are all there", async () => {
    const onEvent = vi.fn();
    const { rerender } = render(ActivityFeed, {
      items: feed("t"),
      earlier: 3,
      onEvent,
    });
    await user.click(button("Show 3 earlier"));
    expect(onEvent).toHaveBeenCalledWith("earlier", null);

    await rerender({ earlier: 0 });
    // Nothing scrolls in jsdom, so the list takes no focus.
    await waitFor(() =>
      expect(screen.getByRole("textbox", { name: "Comment" })).toHaveFocus(),
    );
  });

  it("shows no line and no name for an event without them", () => {
    render(ActivityFeed, {
      items: [
        { id: 1, kind: "event", date: "2026-12-29T10:00:00Z", text: "Closed" },
      ],
    });

    const [item] = screen.getAllByRole("listitem");
    expect(within(item).getByText("10:00")).toBeInTheDocument();
    expect(item).toHaveTextContent("Closed 10:00");
  });
});
