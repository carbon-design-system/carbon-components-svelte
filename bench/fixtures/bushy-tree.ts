export type TreeNode = { id: number; text: string; nodes?: TreeNode[] };

/** One root with ten children per node, filled level by level. */
export function buildBushyTree(totalNodes: number): TreeNode[] {
  let nextId = 1;
  const root: TreeNode = { id: 0, text: "Node 0" };
  const queue: TreeNode[] = [root];

  while (nextId < totalNodes) {
    const parent = queue.shift();
    if (!parent) break;

    parent.nodes = [];
    for (let i = 0; i < 10 && nextId < totalNodes; i++) {
      const child: TreeNode = { id: nextId, text: `Node ${nextId}` };
      parent.nodes.push(child);
      queue.push(child);
      nextId++;
    }
  }

  return [root];
}
