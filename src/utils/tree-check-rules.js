// @ts-check
import { ROOT_BRANCH } from "./tree-branches.js";

/** @typedef {import("./tree-check-rules.d.ts").TreeCheckRules} TreeCheckRules */
/** @typedef {import("./tree-check-rules.d.ts").CheckRulesNode} CheckRulesNode */
/** @typedef {import("./tree-check-rules.d.ts").CheckTally} CheckTally */

/** @typedef {import("./tree-check-rules.d.ts").CheckRulesViews} CheckRulesViews */

/** @param {CheckRulesNode} node */
const isBranch = (node) => Array.isArray(node.nodes) || !!node.hasChildren;

/**
 * An id such as `constructor` is on every object, so only a boolean is a rule.
 * @param {TreeCheckRules} rules
 * @param {string | number} id
 * @param {boolean} inherited
 */
export function ruleFor(rules, id, inherited) {
  const rule = rules[id];
  return typeof rule === "boolean" ? rule : inherited;
}

/**
 * Children of `node` that aren't loaded.
 * @param {CheckRulesNode} node
 * @param {CheckRulesViews} [views]
 * @returns {number | undefined} `undefined` when their number isn't known
 */
function unloadedCount(node, views) {
  if (!node.hasChildren) return 0;
  const loaded = node.nodes?.length ?? 0;
  const view = views?.get(node.id);
  if (view?.rows[0]?.branchRow === "empty") return 0;
  const total = view?.total || node.count;
  if (total !== undefined) return Math.max(0, total - loaded);
  return loaded > 0 ? 0 : undefined;
}

/**
 * Top-level nodes that aren't loaded.
 * @param {ReadonlyArray<CheckRulesNode>} nodes
 * @param {CheckRulesViews} [views]
 */
function unloadedRoots(nodes, views) {
  return Math.max(0, (views?.get(ROOT_BRANCH)?.total ?? 0) - nodes.length);
}

/**
 * Checks or clears a node with everything in it. A disabled node inside keeps
 * the check it has, so it gets a rule of its own.
 * @param {ReadonlyArray<CheckRulesNode>} nodes
 * @param {TreeCheckRules} rules
 * @param {string | number} id
 * @param {boolean} checked
 * @returns {TreeCheckRules}
 */
export function setCheckRule(nodes, rules, id, checked) {
  const next = { ...rules };

  /**
   * @param {CheckRulesNode} node
   * @param {boolean} was
   */
  function settle(node, was) {
    delete next[node.id];
    for (const child of node.nodes ?? []) {
      const childWas = ruleFor(rules, child.id, was);
      if (!child.disabled) settle(child, childWas);
      else if (childWas === checked) delete next[child.id];
      else next[child.id] = childWas;
    }
  }

  /**
   * @param {ReadonlyArray<CheckRulesNode>} list
   * @param {boolean} inherited
   * @returns {boolean}
   */
  function find(list, inherited) {
    for (const node of list) {
      const own = ruleFor(rules, node.id, inherited);
      if (node.id === id) {
        settle(node, own);
        if (inherited !== checked) next[node.id] = checked;
        return true;
      }
      if (node.nodes && find(node.nodes, own)) return true;
    }
    return false;
  }

  return find(nodes, false) ? next : rules;
}

/**
 * After `id` is checked or cleared, the rules for nodes that aren't loaded
 * may be for nodes inside it, and then they no longer count. Without another
 * branch that could hold them they go at once. Otherwise `unsure` keeps the
 * branches they'd be in, for `dropUnsureRules`.
 * @param {ReadonlyArray<CheckRulesNode>} nodes
 * @param {TreeCheckRules} rules
 * @param {string | number} id
 * @param {Map<string, Set<string>>} unsure
 * @param {CheckRulesViews} [views]
 * @returns {TreeCheckRules}
 */
export function settleUnloadedRules(nodes, rules, id, unsure, views) {
  const unknown = new Set(Object.keys(rules));
  /** @type {string[]} */
  const inside = [];
  let outside = unloadedRoots(nodes, views) > 0;

  /**
   * @param {CheckRulesNode} node
   * @param {boolean} isInside
   */
  function walk(node, isInside) {
    unknown.delete(String(node.id));
    const within = isInside || node.id === id;
    if (unloadedCount(node, views) !== 0) {
      if (within) inside.push(String(node.id));
      else outside = true;
    }
    for (const child of node.nodes ?? []) walk(child, within);
  }
  for (const node of nodes) walk(node, false);
  if (unknown.size === 0 || inside.length === 0) return rules;

  if (!outside) {
    const next = { ...rules };
    for (const key of unknown) delete next[key];
    return next;
  }
  for (const key of unknown) {
    unsure.set(key, new Set([...(unsure.get(key) ?? []), ...inside]));
  }
  return rules;
}

/**
 * Drops the rules in `unsure` whose nodes have loaded in one of the branches
 * they were in doubt for.
 * @param {ReadonlyArray<CheckRulesNode>} nodes
 * @param {TreeCheckRules} rules
 * @param {Map<string, Set<string>>} unsure
 * @returns {TreeCheckRules}
 */
export function dropUnsureRules(nodes, rules, unsure) {
  /** @type {Record<string, boolean> | undefined} */
  let next;
  /** @type {string[]} */
  const path = [];

  /** @param {CheckRulesNode} node */
  function walk(node) {
    const key = String(node.id);
    const branches = unsure.get(key);
    if (branches) {
      unsure.delete(key);
      if (path.some((ancestor) => branches.has(ancestor))) {
        next ??= { ...rules };
        delete next[key];
      }
    }
    path.push(key);
    for (const child of node.nodes ?? []) walk(child);
    path.pop();
  }
  for (const node of nodes) walk(node);
  return next ?? rules;
}

/**
 * How much of each node is checked. It counts nodes with no children, and
 * those that aren't loaded from the branch's total or `count`.
 * @param {ReadonlyArray<CheckRulesNode>} nodes
 * @param {(node: CheckRulesNode, inherited: boolean) => boolean} isChecked - Whether the node's own check is on
 * @param {CheckRulesViews} [views]
 * @returns {{ byId: Map<string | number, CheckTally>; sum: Pick<CheckTally, "checked" | "total" | "known"> }}
 */
export function tallyChecks(nodes, isChecked, views) {
  /** @type {Map<string | number, CheckTally>} */
  const byId = new Map();

  /**
   * @param {CheckRulesNode} node
   * @param {boolean} inherited
   * @returns {CheckTally}
   */
  function walk(node, inherited) {
    const own = isChecked(node, inherited);
    /** @type {CheckTally} */
    const tally = {
      checked: 0,
      total: 0,
      known: true,
      state: own,
    };
    if (!isBranch(node)) {
      tally.checked = own ? 1 : 0;
      tally.total = 1;
      byId.set(node.id, tally);
      return tally;
    }

    let all = true;
    let some = false;
    let follows = false;
    for (const child of node.nodes ?? []) {
      const inner = walk(child, own);
      tally.checked += inner.checked;
      tally.total += inner.total;
      if (!inner.known) tally.known = false;
      // A disabled node can't change, so its parent doesn't wait for it.
      if (child.disabled) continue;
      follows = true;
      if (inner.state !== false) some = true;
      if (inner.state !== true) all = false;
    }

    const left = unloadedCount(node, views);
    if (left === undefined) tally.known = false;
    if (left !== 0) {
      follows = true;
      if (own) some = true;
      else all = false;
    }
    tally.total += left ?? 0;
    if (own) tally.checked += left ?? 0;
    if (follows) tally.state = all ? true : some ? "mixed" : false;
    byId.set(node.id, tally);
    return tally;
  }

  const sum = { checked: 0, total: unloadedRoots(nodes, views), known: true };
  for (const node of nodes) {
    const { checked, total, known } = walk(node, false);
    sum.checked += checked;
    sum.total += total;
    if (!known) sum.known = false;
  }
  return { byId, sum };
}

/**
 * The tree with only the nodes in `ids`, and their parents. A node with
 * nothing left out keeps its identity.
 * @template {CheckRulesNode} T
 * @param {ReadonlyArray<T>} nodes
 * @param {ReadonlySet<string | number>} ids
 * @returns {ReadonlyArray<T>}
 */
export function onlyNodes(nodes, ids) {
  let changed = false;
  /** @type {T[]} */
  const kept = [];
  for (const node of nodes) {
    const children = node.nodes && onlyNodes(node.nodes, ids);
    if (!ids.has(node.id) && !children?.length) {
      changed = true;
      continue;
    }
    if (children === node.nodes) {
      kept.push(node);
    } else {
      changed = true;
      kept.push({ ...node, nodes: children });
    }
  }
  return changed ? kept : nodes;
}

/**
 * Whether a badge says the same number as the "5 of 24" before it.
 * @param {import("./tree-check-rules.js").CheckTally | undefined} tally
 * @param {{ badge?: string | number; badgeDescription?: string }} node
 */
export function repeatsTotal(tally, { badge, badgeDescription }) {
  return (
    tally?.known === true &&
    badgeDescription === undefined &&
    String(badge) === String(tally.total)
  );
}
