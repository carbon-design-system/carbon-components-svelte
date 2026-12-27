import { render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { treeItemById } from "../utils/tree-item-by-id";
import { user } from "../utils/user";
import TreeViewTabStop from "./TreeView.tabStop.test.svelte";

const before = () => screen.getByRole("button", { name: "Before" });

/** The row Tab goes to from the button before the tree. */
async function tabIn() {
  before().focus();
  await user.tab();
  const row = document.activeElement?.getAttribute("data-tree-row-id");
  await user.tab();
  expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
  return row;
}

describe.each([
  ["recursive", undefined],
  ["virtualized", true as const],
])("TreeView tab stop (%s)", (_, virtualize) => {
  it.each([
    [
      "the selected row",
      { activeId: "consignee", selectedIds: ["consignee"] },
      "consignee",
    ],
    [
      "the first of several",
      { selectedIds: ["footer", "consignee"], selectionMode: "multiselect" },
      "consignee",
    ],
    ["the first row, for a disabled one", { selectedIds: ["line"] }, "sender"],
    [
      "the first row, for one in a closed branch",
      { selectedIds: ["fragile"] },
      "sender",
    ],
    [
      "the first row, for a checked one",
      { checkedIds: ["consignee"], selectionMode: "checkbox" },
      "sender",
    ],
  ] as const)("Tab goes to %s", async (_, props, id) => {
    render(TreeViewTabStop, { ...props, virtualize } as never);
    expect(await tabIn()).toBe(id);
  });

  it("follows a selection made from outside, and the branches around it", async () => {
    const { rerender } = render(TreeViewTabStop, { virtualize });
    const stops = async (props: Record<string, unknown>) => {
      await rerender(props);
      await tick();
      return [...document.querySelectorAll("[role=treeitem][tabindex='0']")]
        .filter((row) => !row.closest(".bx--tree-node--hidden"))
        .map((row) => row.getAttribute("data-tree-row-id"));
    };

    expect(await stops({ selectedIds: ["consignee"] })).toEqual(["consignee"]);
    expect(await stops({ selectedIds: ["fragile"] })).toHaveLength(1);
    expect(await stops({ expandedIds: ["marks"] })).toEqual(["fragile"]);
    expect(await stops({ expandedIds: [] })).toEqual(["sender"]);
  });

  it("leaves a branch that closes by a change to the same array", async () => {
    const expandedIds = ["marks"];
    const { rerender } = render(TreeViewTabStop, {
      selectedIds: ["fragile"],
      expandedIds,
      virtualize,
    });
    await tick();

    expandedIds.pop();
    await rerender({ expandedIds });

    expect(await tabIn()).toBe("sender");
  });

  it("stays on the row the arrow keys went to", async () => {
    render(TreeViewTabStop, { selectedIds: ["consignee"], virtualize });
    before().focus();
    await user.tab();
    await user.keyboard("{ArrowDown}");
    expect(treeItemById("footer")).toHaveFocus();
    expect(await tabIn()).toBe("footer");
  });

  it("goes to a clicked row", async () => {
    render(TreeViewTabStop, { selectedIds: ["consignee"], virtualize });
    await user.click(treeItemById("footer"));
    expect(await tabIn()).toBe("footer");
  });
});
