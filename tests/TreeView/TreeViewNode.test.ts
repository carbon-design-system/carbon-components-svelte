import { computeTreeLeafDepth } from "carbon-components-svelte/TreeView/TreeViewNode.svelte";

describe("computeTreeLeafDepth", () => {
  it("should return 1 for root-level node", () => {
    const tree = document.createElement("ul");
    tree.setAttribute("role", "tree");

    const li = document.createElement("li");
    tree.appendChild(li);

    const depth = computeTreeLeafDepth(li);
    expect(depth).toBe(1);
  });

  it("should handle null node gracefully", () => {
    const depth = computeTreeLeafDepth(null);
    expect(depth).toBe(0);
  });

  it("should return 1 for a node outside a tree", () => {
    expect(computeTreeLeafDepth(document.createElement("li"))).toBe(1);
  });

  it("should correctly count all LI ancestors", () => {
    const tree = document.createElement("ul");
    tree.setAttribute("role", "tree");
    const open = '<li><ul role="group">';
    tree.innerHTML = `${open.repeat(3)}<li id="leaf"></li>`;

    expect(computeTreeLeafDepth(tree.querySelector("#leaf"))).toBe(4);
  });
});
