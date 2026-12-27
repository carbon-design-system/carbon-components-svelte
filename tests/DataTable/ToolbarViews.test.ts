import { render, screen, within } from "@testing-library/svelte";
import { tick } from "svelte";
import { get, writable } from "svelte/store";
import { user } from "../utils/user";
import ToolbarViews from "./ToolbarViews.test.svelte";

type State = { search: string; pageSize: number; page?: number };

const store = (state: Partial<State> = {}) =>
  writable<State>({ search: "", pageSize: 10, page: 3, ...state });

const field = () => screen.getByRole("combobox", { name: "View" });
const names = () =>
  screen.getAllByRole("option").map((option) => option.textContent?.trim());

async function choose(name: string) {
  await user.click(field());
  await user.click(screen.getByRole("option", { name }));
}

async function act(name: string) {
  await user.click(screen.getByRole("button", { name: "View actions" }));
  await user.click(screen.getByRole("menuitem", { name }));
}

describe("ToolbarViews", () => {
  it("shows a view in the table from its first page", async () => {
    const table = store();
    const onselect = vi.fn();
    render(ToolbarViews, { props: { table, onselect } });
    await choose("Oslo");
    expect(get(table)).toEqual({ search: "Oslo", pageSize: 10, page: 1 });
    expect(onselect).toHaveBeenCalledWith({ id: "oslo" });
    expect(screen.queryByText("Changed")).not.toBeInTheDocument();
  });

  it("isn't changed by the page, or by a key that no view has", async () => {
    const table = writable({ search: "", pageSize: 10, page: 3, tags: ["a"] });
    render(ToolbarViews, { props: { table } });
    expect(screen.queryByText("Changed")).not.toBeInTheDocument();
    table.update((state) => ({ ...state, pageSize: 25 }));
    await tick();
    expect(screen.getByText("Changed")).toBeInTheDocument();
  });

  it("saves changes over the view and moves focus to the actions", async () => {
    const table = store({ search: "Oslo east" });
    const onchange = vi.fn();
    render(ToolbarViews, { props: { table, selectedId: "oslo", onchange } });
    await user.click(screen.getByRole("button", { name: "Save" }));
    const state = { search: "Oslo east", pageSize: 10 };
    expect(onchange).toHaveBeenCalledWith({
      type: "save",
      view: { id: "oslo", name: "Oslo", shared: false, state },
      views: expect.arrayContaining([expect.objectContaining({ state })]),
    });
    expect(screen.queryByText("Changed")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View actions" })).toHaveFocus();
  });

  it("keeps changes in their view while another one is in use", async () => {
    const table = store({ search: "Oslo east" });
    render(ToolbarViews, { props: { table, selectedId: "oslo" } });
    await choose("Late");
    expect(get(table).search).toBe("late");
    await user.click(field());
    expect(names()).toEqual(["All orders", "Oslo Changed", "Late"]);
    await user.click(screen.getByRole("option", { name: /Oslo/ }));
    expect(get(table).search).toBe("Oslo east");

    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(get(table)).toEqual({ search: "Oslo", pageSize: 10, page: 1 });
    await user.click(field());
    expect(names()).toEqual(["All orders", "Oslo", "Late"]);
  });

  it("only resets a locked view, or saves it as a new one", async () => {
    render(ToolbarViews, { props: { table: store({ search: "Bergen" }) } });
    expect(
      screen.queryByRole("button", { name: "Save" }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "View actions" }));
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent?.trim()),
    ).toEqual(["Save as new view…", "Reset"]);
  });

  it("names a new view and shares it", async () => {
    const onchange = vi.fn();
    render(ToolbarViews, {
      props: {
        table: store({ search: "Bergen" }),
        shareText: "Share with Finance",
        onchange,
      },
    });
    await act("Save as new view…");
    const dialog = screen.getByRole("dialog", { name: "Save as new view" });
    const name = within(dialog).getByRole("textbox", { name: "Name" });
    const save = within(dialog).getByRole("button", { name: "Save" });

    await user.click(save);
    expect(name).toHaveAccessibleErrorMessage("Enter a name");
    await user.type(name, "oslo");
    await user.click(save);
    expect(name).toHaveAccessibleErrorMessage(
      "There is already a view named oslo",
    );
    expect(onchange).not.toHaveBeenCalled();

    await user.clear(name);
    await user.type(name, " Bergen ");
    await user.click(screen.getByLabelText("Share with Finance"));
    await user.click(save);
    expect(onchange).toHaveBeenCalledTimes(1);
    expect(onchange.mock.calls[0][0]).toMatchObject({
      type: "create",
      view: {
        name: "Bergen",
        shared: true,
        state: { search: "Bergen", pageSize: 10 },
      },
    });
    expect(field()).toHaveTextContent("Bergen");
    expect(screen.queryByText("Changed")).not.toBeInTheDocument();
  });

  it("renames a view, also to its own name in other letters", async () => {
    const onchange = vi.fn();
    render(ToolbarViews, {
      props: { table: store({ search: "Oslo" }), selectedId: "oslo", onchange },
    });
    await act("Rename…");
    const name = screen.getByRole("textbox", { name: "Name" });
    expect(name).toHaveValue("Oslo");
    await user.clear(name);
    await user.type(name, "OSLO{Enter}");
    expect(onchange.mock.calls[0][0]).toMatchObject({
      type: "rename",
      view: { id: "oslo", name: "OSLO" },
    });
  });

  it("deletes a view and goes back to the first one", async () => {
    const table = store({ search: "late" });
    const onchange = vi.fn();
    render(ToolbarViews, { props: { table, selectedId: "late", onchange } });
    await act("Delete…");
    const dialog = screen.getByRole("dialog", { name: "Delete Late?" });
    expect(dialog).toHaveTextContent("Others lose this view too.");
    await user.click(within(dialog).getByRole("button", { name: "Delete" }));
    expect(onchange.mock.calls[0][0]).toMatchObject({
      type: "delete",
      view: { id: "late" },
      views: [{ id: "all" }, { id: "oslo" }],
    });
    expect(field()).toHaveTextContent("All orders");
    expect(get(table)).toEqual({ search: "", pageSize: 10, page: 1 });
  });

  it("copies a link with the changes", async () => {
    const writeText = vi.spyOn(navigator.clipboard, "writeText");
    render(ToolbarViews, {
      props: {
        table: store({ search: "Bergen" }),
        linkTo: (state, view) => `/orders?view=${view?.id}&q=${state.search}`,
      },
    });
    await act("Copy link");
    // In the toolbar, and for screen readers.
    expect(await screen.findAllByText("Link copied")).toHaveLength(2);
    expect(writeText).toHaveBeenCalledWith("/orders?view=all&q=Bergen");
  });

  it("starts without views", async () => {
    const onchange = vi.fn();
    render(ToolbarViews, { props: { table: store(), views: [], onchange } });
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    await act("Save as new view…");
    await user.type(screen.getByRole("textbox"), "Mine{Enter}");
    expect(onchange).toHaveBeenCalledTimes(1);
    expect(field()).toHaveTextContent("Mine");
  });

  it("keeps a saved view apart from a table that changes in place", async () => {
    type Nested = { search: string; filters: { status: string } };
    const table = writable<Nested>({ search: "", filters: { status: "" } });
    const views = [
      {
        id: "all",
        name: "All orders",
        state: { search: "", filters: { status: "" } },
      },
      { id: "open", name: "Open", state: { filters: { status: "open" } } },
    ];
    render(ToolbarViews, { props: { table, views } as object });
    await choose("Open");
    table.update((state) => {
      state.filters.status = "closed";
      return state;
    });
    await tick();
    expect(views[1].state.filters.status).toBe("open");
    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(get(table).filters.status).toBe("open");
  });

  it.each(["Rename…", "Delete…"])(
    "%s closes when the view goes, and leaves the others",
    async (action) => {
      const onchange = vi.fn();
      const table = store({ search: "late" });
      const views = [
        { id: "all", name: "All orders", locked: true, state: { search: "" } },
        { id: "late", name: "Late", state: { search: "late" } },
      ];
      const { rerender } = render(ToolbarViews, {
        props: { table, views, selectedId: "late", onchange },
      });
      await act(action);
      const open = () => document.querySelector(".bx--modal.is-visible");
      expect(open()).not.toBeNull();
      await rerender({ views: views.slice(0, 1) });
      expect(open()).toBeNull();
      expect(onchange).not.toHaveBeenCalled();
    },
  );
});
