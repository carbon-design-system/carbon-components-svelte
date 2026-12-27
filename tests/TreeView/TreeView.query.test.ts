import { render, screen, waitFor } from "@testing-library/svelte";
import TreeView from "carbon-components-svelte/TreeView/TreeView.svelte";
import { tick } from "svelte";
import { flushMacrotask } from "../utils/flush-macrotask";
import { findRowById } from "../utils/tree-item-by-id";
import TreeViewShowNode from "./TreeView.showNode.test.svelte";
import { levelNodes } from "./fixtures";

describe("TreeView.getNode / getNodes", () => {
  it("returns the matching node for a nested id", () => {
    const { component } = render(TreeView, { nodes: levelNodes() });

    expect(component.getNode(3)).toEqual(
      expect.objectContaining({ id: 3, text: "Level 3 - Target" }),
    );
  });

  it("returns null for an id with no matching node", () => {
    const { component } = render(TreeView, { nodes: levelNodes() });

    expect(component.getNode(999)).toBeNull();
  });

  it("finds a node that only exists after nodes is replaced", async () => {
    const { component, rerender } = render(TreeView, { nodes: levelNodes() });

    await rerender({
      nodes: [...levelNodes(), { id: "late", text: "Loaded later" }],
    });

    expect(component.getNode("late")).toEqual(
      expect.objectContaining({ id: "late", text: "Loaded later" }),
    );
  });

  it("resolves multiple ids and omits ids with no matching node", () => {
    const { component } = render(TreeView, { nodes: levelNodes() });

    expect(component.getNodes([3, 999, 0])).toEqual([
      expect.objectContaining({ id: 3 }),
      expect.objectContaining({ id: 0 }),
    ]);
  });
});

describe("TreeView.showNode with options", () => {
  const getExpandedCount = () => {
    return screen.queryAllByRole("treeitem", { expanded: true }).length;
  };

  const getSelectedItem = () => {
    return screen.queryByRole("treeitem", { selected: true });
  };

  let component: TreeViewShowNode;

  beforeEach(() => {
    ({ component } = render(TreeViewShowNode));
  });

  it("shows node with default behavior (expand, select, focus)", async () => {
    component.showNode(3);
    await tick();

    expect(getExpandedCount()).toBe(2);
    expect(getSelectedItem()).toHaveTextContent("Level 3 - Target");
    expect(
      screen.getByRole("treeitem", { name: "Level 3 - Target" }),
    ).toHaveFocus();
    expect(component.activeId).toBe(3);
    expect(component.selectedIds).toEqual([3]);
    expect(component.expandedIds?.toSorted()).toEqual([1, 2]);
  });

  it("expands node without selecting (expand: true, select: false, focus: false)", async () => {
    component.showNode(3, { select: false, focus: false });
    await flushMacrotask();

    expect(getExpandedCount()).toBe(2);
    expect(getSelectedItem()).not.toBeInTheDocument();
    expect(component.activeId).toBe("");
    expect(component.selectedIds).toEqual([]);
    expect(document.body).toHaveFocus();
  });

  it("selects node without expanding or focusing (expand: false, select: true, focus: false)", async () => {
    component.showNode(3, { expand: false, focus: false });
    await tick();

    expect(getExpandedCount()).toBe(0);
    expect(findRowById(3)).toBeNull();
    expect(screen.queryByRole("treeitem", { selected: true })).toBeNull();
    expect(component.activeId).toBe(3);
    expect(component.selectedIds).toEqual([3]);
  });
});

describe("TreeView.showNode id selector escaping", () => {
  it("focuses a node whose string id contains characters that must be CSS-escaped", async () => {
    const id = 'node-with-"-char';
    const { component } = render(TreeView, {
      nodes: [{ id: "folder", text: "Folder", nodes: [{ id, text: "Leaf" }] }],
    });

    component.showNode(id);
    await tick();

    const target = screen.getByRole("treeitem", { name: /^Leaf$/ });
    await waitFor(() => {
      expect(target).toHaveFocus();
    });
    expect(target).toHaveAttribute("aria-selected", "true");
  });
});
