import { render, screen, waitFor } from "@testing-library/svelte";
import { treeItemById } from "../utils/tree-item-by-id";
import { user } from "../utils/user";
import TreeViewRootId from "./TreeView.rootId.test.svelte";

const visibleRows = () =>
  screen
    .getAllByRole("treeitem")
    .filter((row) => !row.closest(".bx--tree-node--hidden"))
    .map((row) => row.getAttribute("data-tree-row-id"));

describe.each([
  ["recursive", undefined],
  ["virtualized", true as const],
])("TreeView rootId (%s)", (_, virtualize) => {
  it("shows one branch as the first level, and the whole tree again", async () => {
    const { component } = render(TreeViewRootId, {
      expandedIds: ["prod"],
      selectedIds: ["staging"],
      virtualize,
    });
    await user.tab();
    await user.keyboard("{Home}{ArrowDown}");
    expect(treeItemById("workers")).toHaveFocus();

    component.rootId = "workers";
    await waitFor(() =>
      expect(visibleRows()).toEqual(["workers", "worker-1", "worker-2"]),
    );
    expect(treeItemById("workers")).toHaveAttribute("aria-level", "1");
    expect(treeItemById("workers")).toHaveAttribute("aria-setsize", "1");
    await waitFor(() => expect(treeItemById("workers")).toHaveFocus());
    expect(treeItemById("workers")).toHaveAttribute("tabindex", "0");

    await user.keyboard("{ArrowDown}{End}");
    component.rootId = null;
    // Back on the branch that was shown on its own.
    await waitFor(() => expect(treeItemById("workers")).toHaveFocus());
    expect(visibleRows()).toEqual([
      "prod",
      "workers",
      "worker-1",
      "worker-2",
      "gateway",
      "staging",
    ]);
    expect(component.selectedIds).toEqual(["staging"]);
  });

  it("shows the whole tree when showNode asks for a node outside", async () => {
    const { component } = render(TreeViewRootId, {
      rootId: "workers",
      expandedIds: ["prod", "workers"],
      virtualize,
    });
    component.showNode("worker-2");
    await waitFor(() => expect(treeItemById("worker-2")).toHaveFocus());
    expect(component.rootId).toBe("workers");

    component.showNode("staging");
    await waitFor(() => expect(treeItemById("staging")).toHaveFocus());
    expect(component.rootId).toBeNull();
  });

  it("keeps the checks of the nodes it leaves out", async () => {
    const { component } = render(TreeViewRootId, {
      rootId: "workers",
      expandedIds: ["workers"],
      checkedIds: ["staging", "gateway"],
      selectionMode: "checkbox",
      virtualize,
    });
    await user.click(
      treeItemById("worker-1").querySelector(".bx--checkbox-label") as Element,
    );
    expect(new Set(component.checkedIds)).toEqual(
      new Set(["staging", "gateway", "worker-1"]),
    );
  });
});

it("shows the whole tree for an id it doesn't have", () => {
  render(TreeViewRootId, { rootId: "gone" });
  expect(visibleRows()).toEqual(["prod", "staging"]);
});
