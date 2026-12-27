// @ts-check

import { derived, get, writable } from "svelte/store";

/**
 * @template Value
 * @typedef {import("./proposals.d.ts").ProposalItem<Value> & {
 *   status: "proposed" | "accepted" | "dismissed";
 *   typed: boolean;
 *   own?: Value;
 * }} Entry
 */

/**
 * What each place shows. A `to` that asks for itself, through others, gets
 * its `from`.
 * @template Value
 * @param {ReadonlyMap<string, Entry<Value>>} entries
 * @returns {Record<string, Value>}
 */
function shownValues(entries) {
  /** @type {Record<string, Value>} */
  const shown = {};
  const asking = new Set();
  // Each is worked out once, or a chain of places would take twice as long
  // with every place in it. Not in a circle, where it depends on the start.
  /** @type {Map<string, Value>} */
  const known = new Map();
  let isCircle = false;
  for (const [id, entry] of entries) {
    Object.defineProperty(shown, id, {
      enumerable: true,
      configurable: true,
      get() {
        if (entry.typed) return entry.own;
        if (entry.status === "dismissed") return entry.from;
        if (asking.has(id)) {
          isCircle = true;
          return entry.from;
        }
        if (known.has(id)) return known.get(id);
        asking.add(id);
        const value = proposedValue(entry, shown);
        asking.delete(id);
        if (!isCircle) known.set(id, value);
        if (asking.size === 0) isCircle = false;
        return value;
      },
    });
  }
  return shown;
}

/**
 * @template Value
 * @param {Entry<Value>} entry
 * @param {Record<string, Value>} shown
 * @returns {Value}
 */
function proposedValue({ to }, shown) {
  return typeof to === "function"
    ? /** @type {(values: Record<string, Value>) => Value} */ (to)(shown)
    : to;
}

/**
 * @template Value
 * @param {ReadonlyMap<string, Entry<Value>>} entries
 * @returns {import("./proposals.d.ts").ProposalsState<Value>}
 */
function stateOf(entries) {
  const values = shownValues(entries);
  /** @type {import("./proposals.d.ts").ProposalsState<Value>["items"]} */
  const items = {};
  /** @type {Map<string, import("./proposals.d.ts").ProposalReason>} */
  const reasons = new Map();
  for (const [id, entry] of entries) {
    const { by, from, hold = false, status, typed } = entry;
    const shown = values[id];
    items[id] = {
      id,
      by,
      hold,
      status,
      from,
      to: status === "proposed" ? shown : proposedValue(entry, values),
      shown,
      value: status === "proposed" ? from : shown,
      typed,
    };
    const reason = reasons.get(by) ?? { by, ready: 0, held: 0, accepted: 0 };
    reasons.set(by, reason);
    if (status === "accepted") reason.accepted++;
    else if (status === "proposed") reason[hold ? "held" : "ready"]++;
  }
  return { items, reasons: [...reasons.values()] };
}

/**
 * @template [Value=string]
 * @param {ReadonlyArray<import("./proposals.d.ts").ProposalItem<Value>>} [items]
 * @returns {import("./proposals.d.ts").Proposals<Value>}
 */
export function createProposals(items = []) {
  /** @type {import("svelte/store").Writable<Map<string, Entry<Value>>>} */
  const entries = writable(new Map());

  /**
   * The entries that the last decision of a reason changed, before and after.
   * @type {Map<string, { before: Entry<Value>; after: Entry<Value> }[]>}
   */
  const decisions = new Map();

  /**
   * @param {Iterable<Entry<Value>>} changed
   */
  function put(changed) {
    const next = new Map(get(entries));
    for (const entry of changed) next.set(entry.id, entry);
    entries.set(next);
  }

  /**
   * @param {ReadonlyArray<import("./proposals.d.ts").ProposalItem<Value>>} added
   */
  function add(added) {
    put(added.map((item) => ({ ...item, status: "proposed", typed: false })));
  }

  /**
   * Accepted values stop following the other places.
   * @param {Entry<Value>[]} chosen
   * @returns {Entry<Value>[]}
   */
  function accepted(chosen) {
    const values = shownValues(get(entries));
    return chosen.map((entry) => ({
      ...entry,
      to: values[entry.id],
      status: "accepted",
    }));
  }

  /** @param {string} by */
  function openOnes(by) {
    return [...get(entries).values()].filter(
      (entry) => entry.by === by && entry.status === "proposed",
    );
  }

  /**
   * @param {string} by
   * @param {Entry<Value>[]} before
   * @param {Entry<Value>[]} after
   */
  function decide(by, before, after) {
    if (before.length === 0) return;
    decisions.set(
      by,
      before.map((entry, index) => ({ before: entry, after: after[index] })),
    );
    put(after);
  }

  /**
   * @param {string} id
   * @param {(entry: Entry<Value>) => Entry<Value>} change
   */
  function changeOne(id, change) {
    const entry = get(entries).get(id);
    if (entry) put([change(entry)]);
  }

  add(items);

  return {
    subscribe: derived(entries, stateOf).subscribe,
    add,
    accept(by) {
      const chosen = openOnes(by).filter((entry) => !entry.hold);
      decide(by, chosen, accepted(chosen));
    },
    dismiss(by) {
      const chosen = openOnes(by);
      decide(
        by,
        chosen,
        chosen.map((entry) => ({ ...entry, status: "dismissed" })),
      );
    },
    undo(by) {
      const now = get(entries);
      const decision = decisions.get(by) ?? [];
      decisions.delete(by);
      // What was typed or put back since then stays.
      put(
        decision
          .filter(({ after }) => now.get(after.id) === after)
          .map(({ before }) => before),
      );
    },
    acceptOne(id) {
      changeOne(id, (entry) =>
        entry.status === "proposed" ? accepted([entry])[0] : entry,
      );
    },
    putBack(id) {
      changeOne(id, (entry) => ({
        ...entry,
        status: "dismissed",
        typed: false,
        own: undefined,
      }));
    },
    type(id, value) {
      changeOne(id, (entry) => ({
        ...entry,
        status: "dismissed",
        typed: true,
        own: value,
      }));
    },
  };
}
