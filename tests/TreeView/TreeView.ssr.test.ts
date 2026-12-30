// @vitest-environment node
import { renderSSR } from "../utils/ssr";
import TreeViewLoadChildren from "./TreeView.loadChildren.test.svelte";
import TreeViewSsr from "./TreeViewSsr.test.svelte";

describe("TreeView server render", () => {
  it.each([
    ["the first row", {}, "a"],
    [
      "the second row, when the first is disabled",
      { firstDisabled: true },
      "b",
    ],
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

  it("marks the match of a search", () => {
    const { document } = renderSSR(TreeViewSsr, { searchText: "arch" });
    expect(document.querySelector("mark")?.textContent).toBe("Arch");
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
