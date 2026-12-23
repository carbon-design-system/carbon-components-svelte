// @ts-check
/**
 * Branches a TreeView loads through `loadChildren`, and the row each one
 * adds after its children while it loads, fails, has more, or is empty.
 */

/** Key of the top level when TreeView loads that too. */
export const ROOT_BRANCH = Symbol("tree-view-root-branch");

/** @typedef {string | number | typeof ROOT_BRANCH} BranchId */

/**
 * @typedef {object} Branch
 * @property {"loading" | "failed" | "loaded"} status
 * @property {ReadonlyArray<any>} nodes - Children loaded so far, kept while the next page loads or fails.
 * @property {number} total - Children on the server; `0` until the first page arrives.
 * @property {boolean} [retry] - The first page is asked for again from the branch's own row, which keeps focus.
 */

/** @typedef {"placeholder" | "loading" | "failed" | "more" | "empty"} BranchRowKind */

/**
 * A row that isn't a node. It carries `id` and `disabled` so that the code
 * that walks visible rows can treat it as one.
 * @typedef {object} BranchRow
 * @property {string} id
 * @property {BranchRowKind} branchRow
 * @property {boolean} disabled - Arrow keys skip the row.
 * @property {any} branch - The node the row belongs to; `null` at the top level.
 * @property {number} count - Children the next page holds.
 * @property {number} left - Children not loaded yet.
 */

/**
 * @typedef {object} BranchView
 * @property {ReadonlyArray<BranchRow>} rows
 * @property {boolean} busy
 * @property {number} total
 */

/**
 * @param {{ nodes?: ReadonlyArray<any>; hasChildren?: boolean }} node
 * @returns {boolean}
 */
export function isUnloadedBranch(node) {
  return (
    node.hasChildren === true &&
    !(Array.isArray(node.nodes) && node.nodes.length > 0)
  );
}

/**
 * Add a page to a branch. A node that is already there is not added twice,
 * and an empty page ends the branch whatever `total` says.
 * @param {ReadonlyArray<any>} nodes
 * @param {{ nodes?: ReadonlyArray<any>; total?: number } | null | undefined} page
 * @returns {Branch}
 */
export function appendPage(nodes, page) {
  const known = new Set(nodes.map((node) => node.id));
  const added = (page?.nodes ?? []).filter((node) => !known.has(node.id));
  const all = [...nodes, ...added];
  const total = added.length > 0 ? (page?.total ?? all.length) : all.length;
  return { status: "loaded", nodes: all, total: Math.max(total, all.length) };
}

/**
 * Rows to keep free while the first page loads, so that nothing below moves
 * when it arrives. With no count that's one, which an empty or failed branch
 * needs too.
 * @param {number | undefined} count
 * @param {number} pageSize
 */
function roomFor(count, pageSize) {
  if (!count || count < 1) return 1;
  return count > pageSize ? pageSize + 1 : count;
}

/**
 * One id for every kind of row but placeholders, so the row element, and
 * focus on it, survives "Show more" turning into "Loading".
 * @param {BranchId} id
 * @returns {string}
 */
export function branchRowId(id) {
  return id === ROOT_BRANCH ? "carbon:branch" : `carbon:branch:${String(id)}`;
}

/**
 * @param {any} branch - The node, or `null` at the top level.
 * @param {Branch | undefined} state - `undefined` before the first request.
 * @param {number} pageSize
 * @returns {ReadonlyArray<BranchRow>}
 */
export function branchRows(branch, state, pageSize) {
  const id = branchRowId(branch === null ? ROOT_BRANCH : branch.id);
  const loaded = state?.nodes.length ?? 0;
  const left = Math.max(0, (state?.total ?? 0) - loaded);

  /**
   * @param {BranchRowKind} branchRow
   * @returns {BranchRow[]}
   */
  const row = (branchRow) => [
    {
      id,
      branchRow,
      disabled: branchRow === "empty",
      branch,
      count: Math.min(left, pageSize),
      left,
    },
  ];

  if (state?.status === "failed") return row("failed");
  if (state?.status === "loaded") {
    if (left > 0) return row("more");
    return loaded === 0 ? row("empty") : [];
  }
  if (loaded > 0 || state?.retry) return row("loading");

  const room = roomFor(state?.total || branch?.count, pageSize);
  return Array.from({ length: room }, (_, index) => ({
    id: `${id}:${index}`,
    branchRow: "placeholder",
    disabled: true,
    branch,
    count: 0,
    left: 0,
  }));
}

/**
 * The tree with every loaded branch's children in place, and the extra rows
 * by branch. A node that comes with its own `nodes` keeps them. Nodes with
 * nothing loaded under them keep their identity.
 * @template {{ id: string | number; nodes?: any[]; hasChildren?: boolean }} T
 * @param {ReadonlyArray<T>} nodes
 * @param {ReadonlyMap<BranchId, Branch>} branches
 * @param {number} pageSize
 * @param {boolean} [loadsChildren] - Whether nodes with `hasChildren` load, or only the top level.
 * @returns {{ nodes: ReadonlyArray<T>; views: Map<BranchId, BranchView> }}
 */
export function mergeBranches(nodes, branches, pageSize, loadsChildren = true) {
  /** @type {Map<BranchId, BranchView>} */
  const views = new Map();

  /**
   * @param {any} branch
   * @param {BranchId} id
   * @returns {ReadonlyArray<any>}
   */
  function open(branch, id) {
    const state = branches.get(id);
    const rows = branchRows(branch, state, pageSize);
    views.set(id, {
      rows,
      busy: state === undefined || state.status === "loading",
      total: state?.total ?? 0,
    });
    return state?.nodes ?? [];
  }

  /**
   * @param {ReadonlyArray<any>} list
   * @returns {ReadonlyArray<any>}
   */
  function fill(list) {
    let changed = false;
    const next = list.map((node) => {
      const own =
        loadsChildren && isUnloadedBranch(node)
          ? open(node, node.id)
          : node.nodes;
      if (!Array.isArray(own) || own.length === 0) return node;
      const children = fill(own);
      if (children === node.nodes) return node;
      changed = true;
      return { ...node, nodes: children };
    });
    return changed ? next : list;
  }

  const top = branches.has(ROOT_BRANCH) ? open(null, ROOT_BRANCH) : nodes;
  return { nodes: fill(top), views };
}
