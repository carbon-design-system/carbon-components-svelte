import { render, screen } from "@testing-library/svelte";
import { treeItemById } from "../utils/tree-item-by-id";
import { user } from "../utils/user";
import TreeViewLazyLoad from "./TreeView.lazyLoad.test.svelte";
import { getToggleButton } from "./helpers";

// The root row's `aria-owns`-referenced subtree contains the `children` slot
// content once expanded, which pollutes accessible-name computation in jsdom
// (no real stylesheet applies `.bx--tree-node--hidden`). Look it up by id
// instead, matching this suite's existing convention for parent rows.
describe("TreeView lazy loading (hasChildren + children slot)", () => {
  it("renders the children slot while unresolved, then swaps in loaded children", async () => {
    const { component } = render(TreeViewLazyLoad);

    const root = treeItemById("root");
    expect(root).toHaveAttribute("aria-expanded", "false");

    await user.click(getToggleButton(root));

    expect(root).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText(/Loading Root/)).toBeInTheDocument();
    expect(
      screen.queryByRole("treeitem", { name: "Child" }),
    ).not.toBeInTheDocument();

    component.resolveLoad();
    await screen.findByRole("treeitem", { name: "Child" });

    expect(screen.queryByText(/Loading Root/)).not.toBeInTheDocument();
  });
});
