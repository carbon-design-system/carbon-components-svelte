/** Key of the top level when TreeView loads that too. */
export const ROOT_BRANCH: unique symbol;

export type BranchId = string | number | typeof ROOT_BRANCH;

export type Branch = {
  status: "loading" | "failed" | "loaded";
  /** Children loaded so far, kept while the next page loads or fails. */
  nodes: ReadonlyArray<any>;
  /** Children on the server; `0` until the first page arrives. */
  total: number;
  /** The first page is asked for again from the branch's own row. */
  retry?: boolean;
};

export type BranchRowKind =
  "placeholder" | "loading" | "failed" | "more" | "empty";

/** A row that isn't a node, such as "Show 50 more". */
export type BranchRow = {
  id: string;
  branchRow: BranchRowKind;
  /** Arrow keys skip the row. */
  disabled: boolean;
  /** The node the row belongs to; `null` at the top level. */
  branch: any;
  /** Children the next page holds. */
  count: number;
  /** Children not loaded yet. */
  left: number;
};

export type BranchView = {
  rows: ReadonlyArray<BranchRow>;
  busy: boolean;
  total: number;
};

export function isUnloadedBranch(node: {
  nodes?: ReadonlyArray<any>;
  hasChildren?: boolean;
}): boolean;

export function appendPage(
  nodes: ReadonlyArray<any>,
  page: { nodes?: ReadonlyArray<any>; total?: number } | null | undefined,
): Branch;

export function branchRowId(id: BranchId): string;

export function branchRows(
  branch: any,
  state: Branch | undefined,
  pageSize: number,
): ReadonlyArray<BranchRow>;

export function mergeBranches<
  T extends { id: string | number; nodes?: any[]; hasChildren?: boolean },
>(
  nodes: ReadonlyArray<T>,
  branches: ReadonlyMap<BranchId, Branch>,
  pageSize: number,
  loadsChildren?: boolean,
): { nodes: ReadonlyArray<T>; views: Map<BranchId, BranchView> };
