// @ts-check

/**
 * Place items under their groups: in the order of `groups`, then in their
 * own. Items without a listed group come last, in a run with no group.
 *
 * @template {{ group?: string | number }} Item
 * @template {{ id: string | number }} Group
 * @param {ReadonlyArray<Item>} items
 * @param {ReadonlyArray<Group>} groups
 * @returns {{ columns: Item[], runs: { group?: Group, start: number, count: number }[] }}
 */
export function getStepColumns(items, groups) {
  /** @type {Map<string | number, Item[]>} */
  const byGroup = new Map(groups.map((group) => [group.id, []]));
  /** @type {Item[]} */
  const rest = [];
  for (const item of items) {
    const members =
      item.group === undefined ? undefined : byGroup.get(item.group);
    (members ?? rest).push(item);
  }

  /** @type {Item[]} */
  const columns = [];
  /** @type {{ group?: Group, start: number, count: number }[]} */
  const runs = [];
  /** @type {(members: Item[], group?: Group) => void} */
  function add(members, group) {
    if (members.length === 0) return;
    runs.push({ group, start: columns.length, count: members.length });
    columns.push(...members);
  }
  for (const group of groups) add(byGroup.get(group.id) ?? [], group);
  add(rest);
  return { columns, runs };
}

/**
 * How many items are done, partly done and not begun in one step.
 * @param {ReadonlyArray<{ shares: ReadonlyArray<number> }>} items
 * @param {number} step - The index of the step.
 */
export function countStep(items, step) {
  const counts = { done: 0, partial: 0, empty: 0 };
  for (const { shares } of items) {
    const share = shares[step] ?? 0;
    if (share >= 1) counts.done++;
    else if (share > 0) counts.partial++;
    else counts.empty++;
  }
  return counts;
}

/**
 * The stretches of neighbors whose id is in `ids`.
 * @param {ReadonlyArray<{ id: string | number }>} list
 * @param {ReadonlyArray<string | number>} ids
 * @returns {{ start: number, end: number }[]} `end` is exclusive.
 */
export function getStretches(list, ids) {
  const included = new Set(ids);
  /** @type {{ start: number, end: number }[]} */
  const stretches = [];
  for (const [index, { id }] of list.entries()) {
    if (!included.has(id)) continue;
    const last = stretches[stretches.length - 1];
    if (last?.end === index) last.end++;
    else stretches.push({ start: index, end: index + 1 });
  }
  return stretches;
}
