// @vitest-environment node
import { renderSSR } from "../utils/ssr";
import TreeViewLoadChildren from "./TreeView.loadChildren.test.svelte";
import TreeViewSsr from "./TreeViewSsr.test.svelte";

describe("TreeView server render", () => {
  it("gives the first row the tab stop before hydration", () => {
    const { document } = renderSSR(TreeViewSsr);
    const rows = [...document.querySelectorAll("[role='treeitem']")];

    expect(rows[0]).toHaveAttribute("tabindex", "0");
    for (const row of rows.slice(1)) {
      expect(row).toHaveAttribute("tabindex", "-1");
    }
  });

  it("skips a disabled first row", () => {
    const { document } = renderSSR(TreeViewSsr, { firstDisabled: true });
    const stops = [...document.querySelectorAll("[role='treeitem']")].filter(
      (row) => row.getAttribute("tabindex") === "0",
    );

    expect(stops).toHaveLength(1);
    expect(stops[0]).toHaveAttribute("data-tree-row-id", "b");
  });

  it.each([
    ["the selected row", { selectedIds: ["c"] }, "c"],
    ["the active row", { activeId: "c", selectedIds: ["b", "c"] }, "c"],
    [
      "the first row, for a selected one in a closed branch",
      { selectedIds: ["b1"] },
      "a",
    ],
  ])("gives the tab stop to %s", (_, props, id) => {
    const { document } = renderSSR(TreeViewSsr, props);
    const stops = [
      ...document.querySelectorAll("[role='treeitem'][tabindex='0']"),
    ];

    expect(stops.map((row) => row.getAttribute("data-tree-row-id"))).toEqual([
      id,
    ]);
  });

  it("renders an open branch as loading, without asking for it", () => {
    const loadChildren = vi.fn();
    const { document } = renderSSR(TreeViewLoadChildren, {
      loadChildren,
      expandedIds: ["logs"],
    });

    expect(loadChildren).not.toHaveBeenCalled();
    expect(
      document.querySelectorAll(".bx--tree-node--placeholder"),
    ).toHaveLength(1);
  });
});
