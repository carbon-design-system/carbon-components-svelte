// Pure-logic benchmark: no jsdom, no Svelte, run directly via bun (`bunx ostia bench bench/<this file>.bench.ts`, optionally filtered — see contributing/performance.md).
// resolveCheckboxState walks the whole tree on every checkedIds change (see its
// docstring), so it's the hottest path for a large TreeView with checkboxes.
import { group, range, task } from "ostia";
import {
  resolveCheckboxState,
  toggleCheckboxNode,
} from "../src/utils/tree-checkbox-state.js";
import { buildTree } from "./fixtures/tree";

// ~1/3 of nodes checked, spread through the tree so resolve exercises a mix
// of fully-checked, indeterminate, and unchecked branches.
function pickCheckedIds(totalNodes: number): number[] {
  const ids: number[] = [];
  for (let id = 1; id <= totalNodes; id++) {
    if (id % 3 === 0) ids.push(id);
  }
  return ids;
}

group("resolveCheckboxState (cascade)", () => {
  for (const size of range(100, 10_000)) {
    const nodes = buildTree(size);
    const checkedIds = pickCheckedIds(size);
    task(`${size} nodes`, () => resolveCheckboxState(nodes, checkedIds));
  }
});

group("resolveCheckboxState (no cascade)", () => {
  for (const size of range(100, 10_000)) {
    const nodes = buildTree(size);
    const checkedIds = pickCheckedIds(size);
    task(`${size} nodes`, () =>
      resolveCheckboxState(nodes, checkedIds, { cascade: false }),
    );
  }
});

group("toggleCheckboxNode (cascade check)", () => {
  for (const size of range(100, 10_000)) {
    const nodes = buildTree(size);
    const checkedIds = pickCheckedIds(size);
    const targetId = Math.floor(size / 2);
    task(`${size} nodes`, () =>
      toggleCheckboxNode(nodes, checkedIds, targetId, true),
    );
  }
});

// Unchecking walks the target's subtree plus every ancestor (a different
// code path than checking — see toggleCheckboxNode's docstring), so it gets
// its own case rather than assuming symmetric cost with the check above.
group("toggleCheckboxNode (cascade uncheck)", () => {
  for (const size of range(100, 10_000)) {
    const nodes = buildTree(size);
    const checkedIds = pickCheckedIds(size);
    const targetId = Math.floor(size / 2);
    task(`${size} nodes`, () =>
      toggleCheckboxNode(nodes, checkedIds, targetId, false),
    );
  }
});

// Every case above uses a bushy tree (branching=4). walk/findPath/cascadableIds/
// subtreeIds are all recursive, so cost could in principle track *depth* rather
// than node count — a shape the bushy tree never stresses. These two shapes
// isolate that: a chain (branching=1, depth == node count) and a flat tree
// (branching == node count, depth 2). Confirmed safe to 20k depth with no
// stack overflow (see stack-check probe) before picking this range.
group("resolveCheckboxState (cascade) — deep/narrow (chain)", () => {
  for (const size of range(100, 10_000)) {
    const nodes = buildTree(size, 1);
    const checkedIds = pickCheckedIds(size);
    task(`${size} nodes`, () => resolveCheckboxState(nodes, checkedIds));
  }
});

group("resolveCheckboxState (cascade) — wide/shallow (flat)", () => {
  for (const size of range(100, 10_000)) {
    const nodes = buildTree(size, size);
    const checkedIds = pickCheckedIds(size);
    task(`${size} nodes`, () => resolveCheckboxState(nodes, checkedIds));
  }
});

// findPath walks root-to-target, so a chain forces it to scan the full depth
// to reach a mid-chain target — the shape most likely to expose a cost
// difference from the bushy case's shallow findPath.
group("toggleCheckboxNode (cascade check) — deep/narrow (chain)", () => {
  for (const size of range(100, 10_000)) {
    const nodes = buildTree(size, 1);
    const checkedIds = pickCheckedIds(size);
    const targetId = Math.floor(size / 2);
    task(`${size} nodes`, () =>
      toggleCheckboxNode(nodes, checkedIds, targetId, true),
    );
  }
});
