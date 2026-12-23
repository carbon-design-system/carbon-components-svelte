import type { BranchId, BranchView } from "./tree-branches.js";

/** What is checked: the nearest rule at or above a node decides. */
export type TreeCheckRules = Readonly<Record<string, boolean>>;

export type CheckRulesNode = {
  id: string | number;
  disabled?: boolean;
  hasChildren?: boolean;
  /** The number of children, for a branch that isn't loaded in full. */
  count?: number;
  nodes?: CheckRulesNode[];
};

/** What `loadChildren` loaded, for the totals the server gave. */
export type CheckRulesViews = ReadonlyMap<BranchId, BranchView>;

export type CheckTally = {
  checked: number;
  total: number;
  /** `false` when a branch with no `count` isn't loaded, so there is more. */
  known: boolean;
  state: boolean | "mixed";
};

/** Checks or clears a node with everything in it. */
export function setCheckRule(
  nodes: ReadonlyArray<CheckRulesNode>,
  rules: TreeCheckRules,
  id: string | number,
  checked: boolean,
): TreeCheckRules;

/** The rule for a node, or what it inherits. */
export function ruleFor(
  rules: TreeCheckRules,
  id: string | number,
  inherited: boolean,
): boolean;

/**
 * After a node is checked or cleared, drops the rules for nodes in it that
 * aren't loaded, or notes in `unsure` that they may be in it.
 */
export function settleUnloadedRules(
  nodes: ReadonlyArray<CheckRulesNode>,
  rules: TreeCheckRules,
  id: string | number,
  unsure: Map<string, Set<string>>,
  views?: CheckRulesViews,
): TreeCheckRules;

/** Drops the rules in `unsure` that turn out to be in a settled branch. */
export function dropUnsureRules(
  nodes: ReadonlyArray<CheckRulesNode>,
  rules: TreeCheckRules,
  unsure: Map<string, Set<string>>,
): TreeCheckRules;

/** How much of each node, and of the whole tree, is checked. */
export function tallyChecks(
  nodes: ReadonlyArray<CheckRulesNode>,
  isChecked: (node: CheckRulesNode, inherited: boolean) => boolean,
  views?: CheckRulesViews,
): {
  byId: Map<string | number, CheckTally>;
  sum: Pick<CheckTally, "checked" | "total" | "known">;
};

/** The tree with only the nodes in `ids`, and their parents. */
export function onlyNodes<T extends CheckRulesNode>(
  nodes: ReadonlyArray<T>,
  ids: ReadonlySet<string | number>,
): ReadonlyArray<T>;

/** Whether a badge says the same number as the "5 of 24" before it. */
export function repeatsTotal(
  tally: CheckTally | undefined,
  node: { badge?: string | number; badgeDescription?: string },
): boolean;
