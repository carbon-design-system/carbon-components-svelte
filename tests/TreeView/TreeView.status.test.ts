import { render, screen, waitFor } from "@testing-library/svelte";
import { findRowById, treeItemById } from "../utils/tree-item-by-id";
import { user } from "../utils/user";
import TreeViewStatus from "./TreeView.status.test.svelte";

describe.each([
  ["recursive", undefined],
  ["virtualized", true as const],
])("TreeView status (%s)", (_, virtualize) => {
  it("keeps F8 in a branch on its own", async () => {
    render(TreeViewStatus, { virtualize, rootId: "frankfurt" });
    await user.tab();
    await user.keyboard("{F8}");
    await waitFor(() => expect(treeItemById("api")).toHaveFocus());
    await user.keyboard("{F8}");
    await waitFor(() => expect(treeItemById("worker")).toHaveFocus());
    // Around, not on to Tokyo.
    await user.keyboard("{F8}");
    await waitFor(() => expect(treeItemById("api")).toHaveFocus());
    expect(findRowById("tokyo")).toBeNull();
  });

  it("says the status of a row that has a menu", () => {
    render(TreeViewStatus, { virtualize });
    expect(treeItemById("worker")).toBe(
      screen.getByRole("treeitem", { name: "worker , Minor caution , 2h" }),
    );
  });
});
