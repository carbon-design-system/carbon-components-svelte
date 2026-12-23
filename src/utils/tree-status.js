// @ts-check
/**
 * The `status` of tree nodes: what a closed branch shows of the nodes inside
 * it, and where F8 goes.
 */

/** The kinds a closed branch shows, from the worst. */
const RISING = /** @type {const} */ ([
  "failed",
  "caution-major",
  "caution-minor",
  "in-progress",
]);

const KINDS = new Set([
  ...RISING,
  "undefined",
  "succeeded",
  "normal",
  "incomplete",
  "not-started",
  "pending",
  "unknown",
  "informative",
]);

/**
 * Whether a node's `status` is a kind of `IconIndicator`. Pages had their own
 * `status` fields before the tree read it.
 * @param {any} status
 */
export function isStatus(status) {
  return KINDS.has(status);
}

/** The kinds F8 stops at. */
const PROBLEMS = new Set(["failed", "caution-major", "caution-minor"]);

/**
 * @typedef {string | number} Id
 * @typedef {{ id: Id, nodes?: any[], status?: any, holds?: Record<string, number>, disabled?: boolean }} StatusNode
 */

/** @param {StatusNode} node */
function isLoaded(node) {
  return Array.isArray(node.nodes) && node.nodes.length > 0;
}

/**
 * @param {any} status
 * @returns {number} 0 for the worst, `Infinity` for a kind that doesn't rise
 */
export function statusRank(status) {
  const rank = RISING.findIndex((kind) => kind === status);
  return rank < 0 ? Number.POSITIVE_INFINITY : rank;
}

/**
 * @param {Record<string, number> | undefined} counts
 * @returns {Array<[string, number]>} The kinds inside a branch, worst first
 */
export function risingStatuses(counts) {
  /** @type {Array<[string, number]>} */
  const list = [];
  for (const kind of RISING) {
    const count = counts?.[kind] ?? 0;
    if (count > 0) list.push([kind, count]);
  }
  return list;
}

/**
 * Counts the statuses inside each branch, without its own. A branch whose
 * children aren't loaded, or not all of them, has them from `holds`.
 *
 * @param {ReadonlyMap<Id, StatusNode>} nodeMap In the order of the tree
 * @param {ReadonlyMap<Id, any>} parentIdById
 * @param {ReadonlyMap<any, { total: number }>} [views] The branches that load
 * @returns {Map<Id, Record<string, number>>}
 */
export function countStatuses(nodeMap, parentIdById, views) {
  /** @type {Map<Id, Record<string, number>>} */
  const inside = new Map();
  const nodes = [...nodeMap.values()];

  /** @param {Id} id @param {string} kind @param {number} count */
  function add(id, kind, count) {
    let counts = inside.get(id);
    if (!counts) {
      counts = {};
      inside.set(id, counts);
    }
    counts[kind] = (counts[kind] ?? 0) + count;
  }

  // From the end, so a branch comes after everything inside it.
  for (let i = nodes.length - 1; i >= 0; i--) {
    const node = nodes[i];
    const total = views?.get(node.id)?.total ?? 0;
    if (node.holds && (node.nodes?.length ?? 0) < Math.max(total, 1)) {
      for (const [kind, count] of risingStatuses(node.holds)) {
        const known = inside.get(node.id)?.[kind] ?? 0;
        if (count > known) add(node.id, kind, count - known);
      }
    }
    const parentId = parentIdById.get(node.id);
    if (!nodeMap.has(parentId)) continue;
    for (const [kind, count] of risingStatuses(inside.get(node.id))) {
      add(parentId, kind, count);
    }
    if (node.status && statusRank(node.status) < RISING.length) {
      add(parentId, node.status, 1);
    }
  }
  return inside;
}

/**
 * The next node with a problem.
 *
 * @param {object} options
 * @param {ReadonlyMap<Id, StatusNode>} options.nodeMap In the order of the tree
 * @param {ReadonlyMap<Id, any>} options.parentIdById
 * @param {Id | undefined} options.from
 * @param {1 | -1} options.step
 * @param {string | undefined} [options.inside] The kind a closed branch
 * `from` shows: the first node in that state inside it comes first.
 * @returns {Id | undefined}
 */
export function findProblem({ nodeMap, parentIdById, from, step, inside }) {
  const nodes = [...nodeMap.values()];
  const start = nodes.findIndex((node) => node.id === from);

  if (inside && step > 0 && from !== undefined) {
    const branch = new Set([from]);
    for (let i = start + 1; i < nodes.length; i++) {
      const node = nodes[i];
      if (!branch.has(parentIdById.get(node.id))) break;
      branch.add(node.id);
      if (node.disabled) continue;
      if (node.status === inside) return node.id;
      if (!isLoaded(node) && node.holds?.[inside]) return node.id;
    }
  }

  const first = start < 0 && step < 0 ? 0 : start;
  for (let offset = 1; offset <= nodes.length; offset++) {
    const index = (first + step * offset + nodes.length * 2) % nodes.length;
    const node = nodes[index];
    if (node.disabled) continue;
    if (node.status && PROBLEMS.has(node.status)) return node.id;
    if (isLoaded(node)) continue;
    if (risingStatuses(node.holds).some(([kind]) => PROBLEMS.has(kind))) {
      return node.id;
    }
  }
  return undefined;
}
