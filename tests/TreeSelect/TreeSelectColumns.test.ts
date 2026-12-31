import { render, screen, within } from "@testing-library/svelte";
import { tick } from "svelte";
import { user } from "../utils/user";
import TreeSelect from "./TreeSelect.test.svelte";
import { openWithKeyboard } from "./helpers";
import { tree } from "./nodes";

type EventDetail = {
  node: { id: string };
  expanded: boolean;
  selectedNode: unknown;
};
type Lazy = { id: string; text: string; hasChildren?: boolean };

/** The rows of each column, from the top of the tree. */
function columns() {
  return [screen.getByRole("tree"), ...screen.queryAllByRole("group")].map(
    (column, depth) => {
      const rows = within(column)
        .getAllByRole("treeitem")
        .filter((row) => row.getAttribute("aria-level") === String(depth + 1));
      return rows.map((row) => row.textContent?.trim());
    },
  );
}

function highlighted() {
  const id = screen.getByRole("combobox").getAttribute("aria-activedescendant");
  return id ? document.getElementById(id)?.textContent?.trim() : null;
}

const row = (name: string) => screen.getByRole("treeitem", { name });

function setup(props: Record<string, unknown> = {}) {
  const events: Array<[string, EventDetail]> = [];
  const { component } = render(TreeSelect, {
    nodes: tree,
    layout: "columns",
    onEvent: (name: string, detail: unknown) =>
      events.push([name, detail as EventDetail]),
    ...props,
  });
  const named = (name: string) =>
    events.filter(([event]) => event === name).map(([, detail]) => detail);
  return { component, named };
}

describe("TreeSelect columns", () => {
  test("opens on the selected node, one column per level", async () => {
    const { component } = setup({
      selectable: "leaf",
      selectedId: "munich",
      expandedIds: ["na"],
    });
    await openWithKeyboard();

    expect(columns()).toEqual([
      ["Europe", "North America", "Antarctica"],
      ["Germany", "France"],
      ["Berlin", "Munich"],
    ]);
    expect(highlighted()).toBe("Munich");
    expect(component.expandedIds).toEqual(["eu", "de"]);
  });

  test("a click opens a branch in place of the open one and keeps the value", async () => {
    const { component, named } = setup({
      selectedId: "munich",
      selectable: "any",
    });
    await user.click(screen.getByRole("combobox"));
    await user.click(row("North America"));

    expect(columns()).toEqual([
      ["Europe", "North America", "Antarctica"],
      ["North America (all)", "United States", "Canada"],
    ]);
    expect(component.expandedIds).toEqual(["na"]);
    expect(component.selectedId).toBe("munich");
    expect(named("select")).toEqual([]);
    expect(
      named("toggle").map(({ node, expanded }) => [node.id, expanded]),
    ).toEqual([
      ["eu", false],
      ["na", true],
    ]);
  });

  test("the first row of a column selects the branch", async () => {
    const { component, named } = setup({ selectable: "any" });
    await openWithKeyboard();
    await user.keyboard("{Enter}");
    expect(highlighted()).toBe("Europe (all)");
    expect(row("Europe (all)")).toHaveAttribute("aria-setsize", "3");
    expect(row("Germany")).toHaveAttribute("aria-posinset", "2");

    await user.keyboard("{Enter}");
    expect(component.selectedId).toBe("eu");
    expect(named("select")[0].selectedNode).toBe(tree[0]);
    expect(screen.queryByRole("tree")).not.toBeInTheDocument();
    expect(screen.getByRole("combobox")).toHaveTextContent(/^Europe/);
    expect(screen.getByRole("combobox")).not.toHaveTextContent("(all)");

    await openWithKeyboard();
    expect(row("Europe (all)")).toHaveAttribute("aria-selected", "true");
    expect(row("Europe")).toHaveAttribute("aria-selected", "false");
  });

  test("the arrow keys stay in a column, or go to the next and back", async () => {
    setup({ selectable: "leaf" });
    await openWithKeyboard();
    await user.keyboard("{End}{ArrowDown}");
    expect(highlighted()).toBe("Antarctica");
    await user.keyboard("{ArrowRight}");
    expect(highlighted()).toBe("Antarctica");

    await user.keyboard("{Home}{ArrowRight}");
    expect(highlighted()).toBe("Germany");
    await user.keyboard("{ArrowUp}");
    expect(highlighted()).toBe("Germany");
    await user.keyboard("{End}");
    expect(highlighted()).toBe("France");
    await user.keyboard("g");
    expect(highlighted()).toBe("Germany");

    await user.keyboard("{ArrowLeft}");
    expect(highlighted()).toBe("Europe");
    expect(columns()).toHaveLength(2);
  });

  test("a disabled branch doesn't open", async () => {
    const { component } = setup({
      nodes: [{ ...tree[0], disabled: true }, tree[1]],
    });
    await openWithKeyboard();
    expect(highlighted()).toBe("Europe");
    await user.keyboard("{ArrowRight}{Enter}");
    await user.click(row("Europe"));
    expect(component.expandedIds).toEqual([]);
  });

  test("each column belongs to the row that opened it", async () => {
    setup({ selectedId: "munich", selectable: "leaf" });
    await openWithKeyboard();
    const group = screen.getByRole("group", { name: "Germany" });
    expect(row("Germany")).toHaveAttribute("aria-owns", group.id);
    expect(row("France")).not.toHaveAttribute("aria-owns");
    expect(row("Munich")).toHaveAttribute("aria-level", "3");
  });

  test("shows the branch on the way to the selected node, or the first", async () => {
    const { component } = setup({ open: true, expandedIds: ["na", "eu"] });
    await tick();
    expect(columns()[1]).toContain("Germany");
    component.selectedId = "us";
    await tick();
    expect(columns()[1]).toContain("United States");
    expect(component.expandedIds).toEqual(["na", "eu"]);
  });

  test("the field names the whole path", async () => {
    const { component } = setup({ selectedId: "munich", name: "place" });
    const field = screen.getByRole("combobox");
    expect(field).toHaveTextContent("Europe / Germany / Munich");
    expect(screen.getByTitle("Europe / Germany / Munich")).toBeInTheDocument();

    component.selectedId = "gone";
    await tick();
    expect(field).not.toHaveTextContent("Europe");
  });

  test("a search field keeps the name as its value and describes the path", async () => {
    const { component } = setup({
      selectedId: "munich",
      selectable: "leaf",
      filterable: true,
    });
    const field = screen.getByRole("combobox");
    expect(field).toHaveValue("Munich");
    expect(field).toHaveAccessibleDescription("Europe / Germany / Munich");

    await user.clear(field);
    await user.type(field, "ber");
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    expect(field).not.toHaveAccessibleDescription(/Munich/);
    await user.click(screen.getByRole("option"));
    expect(component.value).toBe("Berlin");
    expect(field).toHaveAccessibleDescription("Europe / Germany / Berlin");
  });
});

describe("TreeSelect columns that load", () => {
  const roots: Lazy[] = [
    { id: "a", text: "Alpha", hasChildren: true },
    { id: "b", text: "Beta", hasChildren: true },
  ];

  function deferred() {
    const answers = new Map<string, PromiseWithResolvers<Lazy[]>>();
    const loadChildren = vi.fn((node: Lazy) => {
      const answer = Promise.withResolvers<Lazy[]>();
      answers.set(node.id, answer);
      return answer.promise;
    });
    const settle = async (id: string, nodes: Lazy[] | null) => {
      if (nodes) answers.get(id)?.resolve(nodes);
      else answers.get(id)?.reject(new Error("offline"));
      await new Promise((resolve) => setTimeout(resolve));
    };
    return { loadChildren, settle };
  }

  test("the keyboard goes on into a column once it has loaded", async () => {
    const { loadChildren, settle } = deferred();
    setup({ nodes: roots, loadChildren, selectable: "leaf" });
    await openWithKeyboard();
    await user.keyboard("{Enter}");
    expect(row("Alpha")).toHaveAttribute("aria-busy", "true");
    expect(screen.queryByRole("group")).not.toBeInTheDocument();

    await settle("a", [{ id: "a1", text: "Alpha 1" }]);
    expect(highlighted()).toBe("Alpha 1");
  });

  test("a late answer is kept and opens nothing", async () => {
    const { loadChildren, settle } = deferred();
    const { component } = setup({
      nodes: roots,
      loadChildren,
      selectable: "leaf",
    });
    await user.click(screen.getByRole("combobox"));
    await user.click(row("Alpha"));
    await user.click(row("Beta"));
    await settle("a", [{ id: "a1", text: "Alpha 1" }]);
    expect(columns()).toEqual([["Alpha", "Beta"]]);
    expect(component.expandedIds).toEqual(["b"]);

    await user.click(row("Alpha"));
    expect(columns()[1]).toEqual(["Alpha 1"]);
    expect(loadChildren).toHaveBeenCalledTimes(2);
  });

  test("a branch that failed can be selected, and loads again", async () => {
    const { loadChildren, settle } = deferred();
    const { component } = setup({ nodes: roots, loadChildren });
    await user.click(screen.getByRole("combobox"));
    await user.click(row("Alpha"));
    expect(columns()[1]).toEqual(["Alpha (all)"]);

    await settle("a", null);
    expect(columns()[1]).toEqual(["Alpha (all)"]);
    expect(row("Alpha")).toHaveAccessibleDescription(/Could not load Alpha/);

    await user.click(row("Alpha"));
    await settle("a", [{ id: "a1", text: "Alpha 1" }]);
    expect(columns()[1]).toEqual(["Alpha (all)", "Alpha 1"]);
    await user.click(row("Alpha (all)"));
    expect(component.selectedId).toBe("a");
  });

  test("a branch without children becomes a row to select", async () => {
    const { loadChildren, settle } = deferred();
    setup({ nodes: roots, loadChildren });
    await openWithKeyboard();
    await user.keyboard("{Enter}");
    expect(highlighted()).toBe("Alpha (all)");
    await settle("a", []);
    expect(highlighted()).toBe("Alpha");
    expect(row("Alpha")).not.toHaveAttribute("aria-expanded");
  });
});
