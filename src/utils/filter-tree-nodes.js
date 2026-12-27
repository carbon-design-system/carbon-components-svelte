// @ts-check
/**
 * @typedef {Object} TreeNode
 * @property {string | number} id
 * @property {string} [text]
 * @property {TreeNode[]} [nodes]
 */

/**
 * @typedef {Object} FilterOptions
 * @property {boolean} [includeChildren]
 * @property {boolean} [includeAncestors]
 */

/**
 * Filter tree nodes by a predicate function.
 * Returns a new tree containing only matching nodes and their ancestors.
 * @param {TreeNode[]} tree - Hierarchical tree structure to filter
 * @param {(node: TreeNode) => boolean} predicate - Function to test each node
 * @param {FilterOptions} [options] - Filtering options
 * @returns {TreeNode[]} Filtered tree structure
 */
export function filterTreeNodes(tree, predicate, options = {}) {
  const { includeChildren = false, includeAncestors = true } = options;

  /** @param {TreeNode} node */
  function cloneNode(node) {
    const cloned = { ...node };
    if (Array.isArray(node.nodes)) {
      cloned.nodes = node.nodes.map(cloneNode);
    }
    return cloned;
  }

  /**
   * @param {TreeNode[]} nodes
   * @returns {TreeNode[]}
   */
  function filterNodes(nodes) {
    return nodes.map(filterNode).filter((node) => node !== null);
  }

  /**
   * @param {TreeNode} node
   * @returns {TreeNode | null}
   */
  function filterNode(node) {
    const matches = predicate(node);
    const children = Array.isArray(node.nodes) ? filterNodes(node.nodes) : [];

    if (matches && includeChildren) return cloneNode(node);
    if (matches || (includeAncestors && children.length > 0)) {
      return { ...node, nodes: children.length > 0 ? children : undefined };
    }
    return null;
  }

  return filterNodes(tree);
}

/**
 * Filter tree nodes by node ID
 * @param {TreeNode[]} tree - Hierarchical tree structure to filter
 * @param {string | number | (string | number)[]} id - Single ID or array of IDs to match
 * @param {FilterOptions} [options] - Filtering options
 * @returns {TreeNode[]} Filtered tree structure
 */
export function filterTreeById(tree, id, options) {
  const ids = Array.isArray(id) ? new Set(id) : new Set([id]);
  return filterTreeNodes(tree, (node) => ids.has(node.id), options);
}

/**
 * Filter tree nodes by text/name (case-insensitive substring match)
 * @param {TreeNode[]} tree - Hierarchical tree structure to filter
 * @param {string} text - Text to search for (case-insensitive)
 * @param {FilterOptions} [options] - Filtering options
 * @returns {TreeNode[]} Filtered tree structure
 */
export function filterTreeByText(tree, text, options) {
  const searchText = text.toLowerCase();
  return filterTreeNodes(
    tree,
    (node) => {
      const nodeText = node.text || "";
      return (
        typeof nodeText === "string" &&
        nodeText.toLowerCase().includes(searchText)
      );
    },
    options,
  );
}
