type Id = string | number;

export type StatusNode = {
  id: Id;
  nodes?: readonly unknown[];
  status?: unknown;
  holds?: Partial<Record<string, number>>;
  disabled?: boolean;
};

export type StatusCounts = Partial<Record<string, number>>;

export function isStatus(status: unknown): boolean;

export function statusRank(status: unknown): number;

export function risingStatuses(
  counts: StatusCounts | undefined,
): Array<[kind: string, count: number]>;

export function countStatuses(
  nodeMap: ReadonlyMap<Id, StatusNode>,
  parentIdById: ReadonlyMap<Id, unknown>,
  views?: ReadonlyMap<unknown, { total: number }>,
): Map<Id, Record<string, number>>;

export function findProblem(options: {
  nodeMap: ReadonlyMap<Id, StatusNode>;
  parentIdById: ReadonlyMap<Id, unknown>;
  from: Id | undefined;
  step: 1 | -1;
  inside?: string | undefined;
}): Id | undefined;
