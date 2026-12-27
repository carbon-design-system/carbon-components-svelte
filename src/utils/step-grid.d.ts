type Id = string | number;

export function getStepColumns<
  Item extends { group?: Id },
  Group extends { id: Id },
>(
  items: ReadonlyArray<Item>,
  groups: ReadonlyArray<Group>,
): {
  columns: Item[];
  runs: { group?: Group; start: number; count: number }[];
};

export function countStep(
  items: ReadonlyArray<{ shares: ReadonlyArray<number> }>,
  step: number,
): { done: number; partial: number; empty: number };

/** `end` is exclusive. */
export function getStretches(
  list: ReadonlyArray<{ id: Id }>,
  ids: ReadonlyArray<Id>,
): { start: number; end: number }[];
