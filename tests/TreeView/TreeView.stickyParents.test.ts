import { fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { flushMacrotask } from "../utils/flush-macrotask";
import TreeViewStickyParents from "./TreeView.stickyParents.test.svelte";

it("shows on a parent at the top what its own row shows", async () => {
  const { container } = render(TreeViewStickyParents, { searchText: "count" });
  const tree = screen.getByRole("tree");
  const ids = () =>
    [...container.querySelectorAll("[id]")].map((element) => element.id);

  // The search scrolls to its match first.
  await flushMacrotask();
  tree.scrollTop = 40;
  await fireEvent.scroll(tree);
  await tick();
  const copy = container.querySelector(".bx--tree-sticky .bx--tree-node");
  assert(copy instanceof HTMLElement);
  expect(copy).toHaveTextContent("2 of 40");
  expect(copy.querySelector(".bx--tree-node__status")).toHaveTextContent(
    "Minor caution",
  );
  expect(copy.querySelector("mark")).toHaveTextContent("count");
  expect(ids()).toEqual([...new Set(ids())]);
});
