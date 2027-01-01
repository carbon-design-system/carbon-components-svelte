// @ts-check

import { tick } from "svelte";
import { focusField } from "../ErrorSummary/focus-field.js";
import { RESTORE_EVENT } from "../constants/events.js";
import { deepEqual } from "../utils/deep-equal.js";
import { useId } from "../utils/id-scope.js";
import { isRequiredDraft } from "../utils/required-draft.js";
import { addPooledListener } from "../utils/window-listener-pool.js";
import {
  getIn,
  isWithin,
  joinPath,
  omitIn,
  parentPath,
  pathToId,
  setIn,
  templatePath,
} from "./form-path.js";

/** How long typing pauses before a field is checked on a server. */
const CHECK_DELAY_MS = 400;

/** How long a submit runs before its status is "slow". */
const SLOW_MS = 5000;

/**
 * @typedef {import("./create-form.js").FormStatus} FormStatus
 * @typedef {import("./create-form.js").FormError} FormError
 * @typedef {import("./create-form.js").FormChange} FormChange
 */

/**
 * What an error came from decides when it goes: a "rule" when it passes, a
 * "field" also when the user leaves it, a "check" when its value changes, and
 * a "server" answer also on the next submit, when the server decides again.
 * @typedef {{ message: string, from: "rule" | "field" | "check" | "server" }} FieldError
 */

/**
 * @typedef {Object} Channel
 * @property {() => void} refresh
 * @property {string | undefined} scope The path of the field the store is for.
 */

/**
 * @typedef {Object} CheckJob
 * @property {AbortController} controller
 * @property {boolean} running
 * @property {() => void} run
 * @property {() => void} finish
 * @property {Promise<void>} finished
 */

/**
 * @param {any} value
 * @returns {boolean}
 */
function isBlank(value) {
  return value == null || value === "" || Number.isNaN(value);
}

/**
 * Whether there is nothing in a field yet. A checkbox that is off counts.
 * @param {any} value
 * @returns {boolean}
 */
function isEmpty(value) {
  if (typeof value === "string") return value.trim() === "";
  if (Array.isArray(value)) return value.length === 0;
  return value === false || isBlank(value);
}

/**
 * A field that was never set and one that was cleared are the same.
 * @param {any} a
 * @param {any} b
 * @returns {boolean}
 */
function isSame(a, b) {
  return Object.is(a, b) || (isBlank(a) && isBlank(b)) || deepEqual(a, b);
}

/**
 * @param {any} value
 * @returns {boolean}
 */
function isGroup(value) {
  if (!value || typeof value !== "object") return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

/**
 * What a form keeps under a symbol has no field, so the user can't see it.
 * @param {any} value
 * @returns {any}
 */
function withoutSymbols(value) {
  if (Array.isArray(value)) return value.map(withoutSymbols);
  if (!isGroup(value)) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, withoutSymbols(item)]),
  );
}

/**
 * @param {any} target
 * @param {any} source
 * @returns {any} `target` with the symbols of `source` in place of its own.
 */
function withSymbolsOf(target, source) {
  const keys = Object.getOwnPropertySymbols(source);
  if (keys.length + Object.getOwnPropertySymbols(target).length === 0) {
    return target;
  }
  /** @type {Record<string | symbol, any>} */
  const copy = Object.fromEntries(Object.entries(target));
  for (const key of keys) copy[key] = source[key];
  return copy;
}

/**
 * @param {string} name
 * @param {any} saved
 * @param {any} value
 * @param {FormChange[]} list
 * @returns {FormChange[]}
 */
function collectChanges(name, saved, value, list) {
  if (Object.is(saved, value)) return list;
  if (isGroup(saved) && isGroup(value)) {
    for (const key of new Set([...Object.keys(saved), ...Object.keys(value)])) {
      collectChanges(joinPath(name, key), saved[key], value[key], list);
    }
  } else if (!isSame(saved, value)) {
    list.push({ name, saved, value });
  }
  return list;
}

/**
 * @param {Record<string, any>} a
 * @param {Record<string, any>} b
 * @returns {boolean}
 */
function shallowEqual(a, b) {
  return Object.keys(a).every((key) => Object.is(a[key], b[key]));
}

/**
 * @param {Record<string, string>} a
 * @param {Record<string, string>} b
 * @returns {boolean}
 */
function sameMessages(a, b) {
  return Object.keys(a).length === Object.keys(b).length && shallowEqual(a, b);
}

/**
 * @param {ReadonlyArray<Record<string, any>>} a
 * @param {ReadonlyArray<Record<string, any>>} b
 * @returns {boolean}
 */
function listEqual(a, b) {
  return (
    a.length === b.length && a.every((item, i) => shallowEqual(item, b[i]))
  );
}

/**
 * Move the entries of a path-keyed map that sit under the array `arrayPath`
 * to their new row, or drop them.
 * @template T
 * @param {Map<string, T>} map
 * @param {string} arrayPath
 * @param {(index: number) => number} to The new index, or -1 to drop.
 */
function moveEntries(map, arrayPath, to) {
  const prefix = `${arrayPath}.`;
  const inside = [...map].filter(([key]) => key.startsWith(prefix));
  for (const [key] of inside) map.delete(key);
  for (const [key, value] of inside) {
    const [index, ...rest] = key.slice(prefix.length).split(".");
    const next = to(Number(index));
    if (next >= 0) map.set([arrayPath, next, ...rest].join("."), value);
  }
}

/**
 * Where each row of an array is in the array that replaces it, by identity. A
 * row that isn't in it was replaced in its place, or is gone (-1).
 * @param {unknown} before
 * @param {unknown} after
 * @returns {((index: number) => number) | undefined} `undefined` if no row moved.
 */
function findMoves(before, after) {
  if (!Array.isArray(before) || !Array.isArray(after)) return undefined;
  const known = new Set(before.filter(isGroup));
  // One object can be in two rows, so a row that is still there stays, and
  // each place is taken once.
  const moves = before.map((row, i) =>
    i < after.length && (row === after[i] || !known.has(after[i])) ? i : -1,
  );
  /** @type {Map<unknown, number[]>} */
  const places = new Map();
  after.forEach((row, i) => {
    if (!known.has(row) || row === before[i]) return;
    places.set(row, [...(places.get(row) ?? []), i]);
  });
  before.forEach((row, i) => {
    if (row !== after[i]) moves[i] = places.get(row)?.shift() ?? moves[i];
  });
  return moves.some((to, i) => to !== i) ? (index) => moves[index] : undefined;
}

/**
 * Keep the values, errors and changes of a form in one place. It has no
 * markup of its own: a field takes its value and error from `field(name)`,
 * a store of its own, so typing in one field does not wake the others.
 *
 * @param {import("./create-form.js").CreateFormOptions<any>} options
 * @returns {import("./create-form.js").FormStore<any>}
 */
export function createForm(options) {
  const { submit: send } = options;
  /** @type {Record<string, any>} */
  const rules = options.rules ?? {};
  /** @type {Record<string, any>} */
  const required = options.required ?? {};
  /** @type {Record<string, any>} */
  const checks = options.checks ?? {};
  /** @type {Record<string, any>} */
  const when = options.when ?? {};
  const templates = [
    ...new Set([required, rules, checks].flatMap((map) => Object.keys(map))),
  ];
  const formId = options.id ?? useId("form", "ccs-form");

  /** @type {any} */
  let saved = options.initialValues;
  /** @type {any} */
  let values = saved;
  /** @type {FormStatus} */
  let status = "idle";
  /** @type {unknown} */
  let submitError;
  /** @type {Map<string, FieldError>} */
  let errors = new Map();
  /**
   * The names with an error since the last submit or `validate()`.
   * @type {Map<string, true>}
   */
  let reported = new Map();
  /** @type {Map<string, CheckJob>} */
  const jobs = new Map();
  /** @type {Map<string, string[]>} */
  const rowIds = new Map();
  let rowCount = 0;
  /** @type {AbortController | undefined} */
  let sending;
  /** @type {HTMLElement | undefined} */
  let formNode;
  /** @type {Map<string, string>} */
  const pathsById = new Map();

  /** @type {Set<Channel>} */
  const channels = new Set();

  /**
   * A store that computes its state only while somebody subscribes.
   * @template T
   * @param {() => T} compute
   * @param {(a: T, b: T) => boolean} [equal]
   * @param {{ scope?: string, onIdle?: () => void }} [field] For the store
   *  of a field: its path, and what to do when nobody subscribes anymore.
   */
  function channel(compute, equal = Object.is, { scope, onIdle } = {}) {
    /** @type {T} */
    let state;
    /**
     * What subscribers last saw. `bind:value={$name.value}` writes to the
     * state object before it calls `set`, so `state` itself can't tell.
     * @type {T}
     */
    let seen;
    /** @type {Set<(state: T) => void>} */
    const subscribers = new Set();

    function update() {
      state = compute();
      seen = scope === undefined ? state : { ...state };
    }

    /** @type {Channel} */
    const entry = {
      scope,
      refresh() {
        const previous = seen;
        const next = compute();
        if (equal(next, previous)) return;
        update();
        for (const run of [...subscribers]) run(state);
      },
    };
    return {
      /** @param {(state: T) => void} run */
      subscribe(run) {
        // With others subscribed, `seen` stays, so a refresh that waits for
        // moved rows still reaches them.
        if (subscribers.size === 0) {
          update();
          channels.add(entry);
        }
        const first = subscribers.size === 0 ? state : compute();
        subscribers.add(run);
        run(first);
        return () => {
          subscribers.delete(run);
          if (subscribers.size > 0) return;
          channels.delete(entry);
          onIdle?.();
        };
      },
    };
  }

  /**
   * Tell the stores their state may have changed.
   * @param {string} [moved] The path of an array whose rows moved. The
   *  fields in it wait a tick: each row's component is handed a new path
   *  first. Svelte 3 and 4 drop the second of two changes to a bound value
   *  in one flush, so a field must not get the value of its old path.
   */
  function flush(moved) {
    for (const entry of [...channels]) {
      const waits =
        moved !== undefined &&
        entry.scope !== undefined &&
        entry.scope !== moved &&
        isWithin(entry.scope, moved);
      if (!waits) entry.refresh();
    }
    if (moved !== undefined) tick().then(() => flush());
  }

  /** @param {FormStatus} next */
  function setStatus(next) {
    status = next;
    flush();
  }

  /** @param {string} path */
  const contextOf = (path) => ({
    path,
    parent: getIn(values, parentPath(path)),
  });

  const hasConditions = Object.keys(when).length > 0;

  /**
   * @param {string} path
   * @returns {boolean}
   */
  function isVisible(path) {
    if (!hasConditions || path === "") return true;
    const condition = when[templatePath(path)];
    if (condition && !condition(values, contextOf(path))) return false;
    return isVisible(parentPath(path));
  }

  /**
   * The paths a template such as `phones.*.number` stands for right now.
   * @param {string} template
   * @returns {string[]}
   */
  function expand(template) {
    let paths = [""];
    for (const key of template.split(".")) {
      paths = paths.flatMap((path) => {
        if (key !== "*") return [joinPath(path, key)];
        const rows = getIn(values, path);
        return Array.isArray(rows) ? rows.map((_, i) => joinPath(path, i)) : [];
      });
    }
    return paths;
  }

  /**
   * What a field says against its own text, such as a date that isn't one.
   * @param {string} path
   * @returns {string}
   */
  function ownMessage(path) {
    if (typeof document === "undefined" || !isVisible(path)) return "";
    const node = document.getElementById(pathToId(formId, path));
    if (!node) return "";
    const control = /** @type {HTMLInputElement[]} */ ([
      node,
      ...node.querySelectorAll("input"),
    ]).find(
      (input) =>
        // A field in a group is the one with the error, not the group.
        pathOf(input) === path &&
        input.willValidate &&
        input.validity.customError &&
        !isRequiredDraft(input),
    );
    return control?.validationMessage ?? "";
  }

  /**
   * The paths with a rule, in the order the rules were given, and those of
   * other fields with an error of their own.
   * @param {ReadonlyArray<string>} [names] Only these, and what is in them.
   */
  function pathsToCheck(names) {
    const paths = [
      ...new Set([
        ...templates.flatMap(expand),
        ...[...pathsById.values()].filter(ownMessage),
      ]),
    ];
    return names
      ? paths.filter((path) => names.some((name) => isWithin(path, name)))
      : paths;
  }

  /**
   * @param {string} path
   * @returns {string}
   */
  function requiredMessage(path) {
    const message = required[templatePath(path)];
    return (
      (typeof message === "function"
        ? message(values, contextOf(path))
        : message) || ""
    );
  }

  /**
   * @param {string} path
   * @returns {string}
   */
  function ruleMessage(path) {
    if (!isVisible(path)) return "";
    const value = getIn(values, path);
    const missing = isEmpty(value) ? requiredMessage(path) : "";
    if (missing) return missing;
    const rule = rules[templatePath(path)];
    return rule?.(value, values, contextOf(path)) || "";
  }

  /**
   * @param {string} path
   * @param {string} message
   * @param {FieldError["from"]} from
   */
  function setError(path, message, from) {
    if (message) {
      errors.set(path, { message, from });
    } else {
      errors.delete(path);
      reported.delete(path);
    }
  }

  /** @param {string} path */
  function checkField(path) {
    const own = ownMessage(path);
    const message = own || ruleMessage(path);
    if (message || errors.get(path)?.from !== "check") {
      setError(path, message, own ? "field" : "rule");
    }
  }

  /**
   * The field takes the new value, and says what it thinks of it, with the
   * flush.
   * @param {string} path
   */
  async function recheckField(path) {
    await tick();
    if (errors.get(path)?.from !== "field") return;
    checkField(path);
    flush();
  }

  /**
   * An error that shows is checked on each change, and goes when the value
   * is right. No other field gets an error while the user types.
   * @param {string} [changed] The path that changed. All of them if left out.
   * @param {any} [previous] The values before, when `changed` can be a group
   *  with only one new value in it.
   */
  function refreshErrors(changed, previous) {
    for (const [path, { from }] of [...errors]) {
      const own =
        changed === undefined ||
        isWithin(path, changed) ||
        isWithin(changed, path);
      if (own && from === "field") {
        recheckField(path);
      } else if (
        (own && !(previous && isUnchanged(path, previous))) ||
        from === "rule" ||
        !isVisible(path)
      ) {
        setError(path, ruleMessage(path), "rule");
      }
    }
  }

  /**
   * @param {string} path
   * @param {any} previous The values before.
   */
  const isUnchanged = (path, previous) =>
    isSame(getIn(values, path), getIn(previous, path));

  /** @param {string} path */
  function cancelCheck(path) {
    const job = jobs.get(path);
    if (!job) return;
    jobs.delete(path);
    job.controller.abort();
    job.finish();
  }

  /** @param {string} path */
  function scheduleCheck(path) {
    cancelCheck(path);
    const check = checks[templatePath(path)];
    // The server would say a saved name is taken: by this form.
    if (!check || isSame(getIn(values, path), getIn(saved, path))) return;

    const controller = new AbortController();
    const { signal } = controller;
    let finish = () => {};
    /** @type {Promise<void>} */
    const finished = new Promise((resolve) => {
      finish = resolve;
    });
    const timer = setTimeout(run, CHECK_DELAY_MS);

    async function run() {
      clearTimeout(timer);
      if (job.running) return;
      job.running = true;
      let message = "";
      const value = getIn(values, path);
      if (!isEmpty(value) && !ownMessage(path) && !ruleMessage(path)) {
        flush();
        try {
          message = await check(value, { ...contextOf(path), values, signal });
        } catch {
          // The submit asks the server again.
        }
      }
      if (jobs.get(path) !== job) return;
      jobs.delete(path);
      if (message) setError(path, message, "check");
      finish();
      flush();
    }

    /** @type {CheckJob} */
    const job = { controller, running: false, run, finish, finished };
    signal.addEventListener("abort", () => clearTimeout(timer));
    jobs.set(path, job);
  }

  /**
   * Run the checks that wait for a pause in typing, and wait for all.
   * @param {ReadonlyArray<string>} paths
   */
  async function settleChecks(paths) {
    const pending = paths.flatMap((path) => jobs.get(path) ?? []);
    for (const job of pending) job.run();
    await Promise.all(pending.map((job) => job.finished));
  }

  /**
   * @param {string} path
   * @param {unknown} value
   */
  function setValue(path, value) {
    const before = getIn(values, path);
    if (Object.is(before, value)) return;
    const to = findMoves(before, value);
    if (to) {
      placeRows(path, /** @type {any[]} */ (value), to);
      scheduleCheck(path);
      return;
    }
    const previous = values;
    values = setIn(values, path, value);
    if (status === "sent") status = "idle";
    refreshErrors(path, previous);
    scheduleCheck(path);
    for (const inner of Object.keys(checks).flatMap(expand)) {
      if (
        inner !== path &&
        isWithin(inner, path) &&
        !isUnchanged(inner, previous)
      )
        scheduleCheck(inner);
    }
    flush();
  }

  /**
   * The user left a field. An empty one waits for the submit.
   * @param {string} path
   */
  function leave(path) {
    // A field can refuse a text, or drop one, with its value as it was.
    const from = errors.get(path)?.from;
    if (from === "field" || (from === "rule" && ownMessage(path))) {
      checkField(path);
      return flush();
    }
    if (from || isEmpty(getIn(values, path))) return;
    const message = ruleMessage(path);
    if (!message) return;
    setError(path, message, "rule");
    flush();
  }

  /**
   * Show what the rules say about `paths`.
   * @param {ReadonlyArray<string>} paths
   * @returns {boolean} Whether they all pass.
   */
  function showErrors(paths) {
    for (const path of paths) checkField(path);
    return reportErrors(paths);
  }

  /** @param {ReadonlyArray<string>} paths */
  function reportErrors(paths) {
    const failed = paths.filter((path) => errors.has(path));
    reported = new Map(failed.map((path) => [path, true]));
    flush();
    return failed.length === 0;
  }

  /** @param {ReadonlyArray<string>} [names] */
  async function validate(names) {
    const paths = pathsToCheck(names);
    if (!showErrors(paths)) return false;
    await settleChecks(paths);
    return reportErrors(paths);
  }

  /** The values without the fields that `when` leaves out. */
  function output() {
    let result = values;
    for (const path of Object.keys(when).flatMap(expand)) {
      if (!isVisible(path)) result = omitIn(result, path);
    }
    return result;
  }

  /**
   * After a failed submit, move to the summary of two or more errors, or to
   * the field of a single one.
   */
  async function focusError() {
    // An `ErrorSummary` that just appeared takes the focus itself first.
    await new Promise((resolve) => {
      setTimeout(resolve);
    });
    const list = listErrors();
    if (list.length === 0) return;
    const [{ fieldId }] = list;
    const link =
      list.length > 1
        ? document.querySelector(`.bx--error-summary a[href="#${fieldId}"]`)
        : null;
    const summary = link?.closest(".bx--error-summary");
    if (summary instanceof HTMLElement) summary.focus();
    else focusField(fieldId);
  }

  async function submit() {
    if (sending) return false;
    const controller = new AbortController();
    sending = controller;
    submitError = undefined;
    const paths = pathsToCheck();
    for (const [path, { from }] of [...errors]) {
      if (from === "server") setError(path, "", from);
    }
    /** @type {ReturnType<typeof setTimeout> | undefined} */
    let slowTimer;

    /** @param {FormStatus} next */
    const end = (next) => {
      clearTimeout(slowTimer);
      sending = undefined;
      setStatus(next);
      return next === "sent";
    };
    const refuse = async () => {
      end("idle");
      await focusError();
      return false;
    };

    if (!showErrors(paths)) return refuse();
    setStatus("sending");
    slowTimer = setTimeout(() => {
      if (sending === controller) setStatus("slow");
    }, SLOW_MS);
    await settleChecks(paths);
    if (sending !== controller) return false;
    if (!reportErrors(paths)) return refuse();

    const sent = values;
    try {
      const result = await send?.(output(), { signal: controller.signal });
      if (sending !== controller) return false;
      const refused = Object.entries(result?.errors ?? {});
      if (refused.length > 0) {
        setErrors(Object.fromEntries(refused));
        return refuse();
      }
    } catch (error) {
      if (sending !== controller) return false;
      submitError = error;
      return end("failed");
    }
    // What was typed since is still a change.
    saved = sent;
    return end("sent");
  }

  /** @param {Record<string, string>} messages */
  function setErrors(messages) {
    for (const [path, message] of Object.entries(messages)) {
      setError(path, message, "server");
      if (message) reported.set(path, true);
    }
    flush();
  }

  /** @param {string} path */
  function announceRestore(path) {
    if (typeof document === "undefined") return;
    document
      .getElementById(pathToId(formId, path))
      ?.dispatchEvent(new Event(RESTORE_EVENT));
  }

  /** @param {string} path */
  function undo(path) {
    announceRestore(path);
    setValue(path, getIn(saved, path));
    recheckField(path);
  }

  /** @param {any} [next] */
  function reset(next = saved) {
    for (const path of pathsById.values()) announceRestore(path);
    sending?.abort();
    sending = undefined;
    for (const path of [...jobs.keys()]) cancelCheck(path);
    saved = next;
    values = next;
    errors = new Map();
    reported = new Map();
    submitError = undefined;
    setStatus("idle");
  }

  /** @param {any} [next] */
  function accept(next = values) {
    saved = next;
    flush();
  }

  /**
   * @param {Record<string, any>} theirs
   * @returns {string[]}
   */
  function merge(theirs) {
    /** @type {string[]} */
    const clashes = [];
    let nextSaved = saved;
    let nextValues = values;
    /**
     * @param {any} next
     * @param {string} path
     * @param {any} their
     */
    const takeSymbols = (next, path, their) => {
      const group = getIn(next, path);
      const copy = withSymbolsOf(group, their);
      return copy === group ? next : setIn(next, path, copy);
    };
    /**
     * @param {string} path
     * @param {any} their
     */
    const visitGroup = (path, their) => {
      for (const key of Object.keys(their)) {
        visit(joinPath(path, key), their[key]);
      }
      nextSaved = takeSymbols(nextSaved, path, their);
      nextValues = takeSymbols(nextValues, path, their);
    };
    /**
     * @param {string} path
     * @param {any} their
     */
    const visit = (path, their) => {
      const was = getIn(saved, path);
      const mine = getIn(values, path);
      if (isSame(their, was)) return;
      if (isGroup(their) && isGroup(was) && isGroup(mine)) {
        visitGroup(path, their);
        return;
      }
      nextSaved = setIn(nextSaved, path, their);
      if (isSame(mine, their)) return;
      const looksSame = isSame(withoutSymbols(mine), withoutSymbols(their));
      if (looksSame || isSame(mine, was)) {
        nextValues = setIn(nextValues, path, their);
      } else {
        clashes.push(path);
      }
    };
    visitGroup("", theirs);
    saved = nextSaved;
    values = nextValues;
    refreshErrors();
    flush();
    return clashes;
  }

  /**
   * An id for each row, which stays with it when rows move.
   * @param {string} path
   * @returns {string[]}
   */
  function rowsOf(path) {
    const rows = getIn(values, path);
    const length = Array.isArray(rows) ? rows.length : 0;
    const ids = (rowIds.get(path) ?? []).slice(0, length);
    while (ids.length < length) ids.push(`row-${rowCount++}`);
    rowIds.set(path, ids);
    return ids;
  }

  /**
   * Replace the rows of an array. Ids and errors go with their row.
   * @param {string} path
   * @param {any[]} next
   * @param {(index: number) => number} to Where each row goes, or -1.
   */
  function placeRows(path, next, to) {
    /** @type {string[]} */
    const ids = [];
    rowsOf(path).forEach((id, i) => {
      if (to(i) >= 0) ids[to(i)] = id;
    });
    values = setIn(values, path, next);
    for (const key of [...jobs.keys()]) {
      if (key !== path && isWithin(key, path)) cancelCheck(key);
    }
    moveEntries(errors, path, to);
    moveEntries(reported, path, to);
    moveEntries(rowIds, path, to);
    rowIds.set(
      path,
      next.map((_, i) => ids[i] ?? `row-${rowCount++}`),
    );
    if (status === "sent") status = "idle";
    refreshErrors(path);
    flush(path);
  }

  /**
   * @param {string} path
   * @param {any} row
   * @param {number} [at]
   */
  function add(path, row, at) {
    /** @type {any[]} */
    const list = getIn(values, path) ?? [];
    const { length } = list;
    const index = Math.min(Math.max(at ?? length, 0), length);
    placeRows(
      path,
      [...list.slice(0, index), row, ...list.slice(index)],
      (i) => (i >= index ? i + 1 : i),
    );
    return index;
  }

  /**
   * @param {string} path
   * @param {number} index
   */
  function remove(path, index) {
    /** @type {any[]} */
    const list = getIn(values, path) ?? [];
    if (!(index in list)) return;
    placeRows(
      path,
      list.filter((_, i) => i !== index),
      (i) => (i === index ? -1 : i > index ? i - 1 : i),
    );
  }

  /**
   * @param {string} path
   * @param {number} from
   * @param {number} to
   */
  function move(path, from, to) {
    const rows = getIn(values, path) ?? [];
    if (from === to || !(from in rows) || !(to in rows)) return;
    /** @param {any[]} list */
    const arrange = (list) => {
      const next = list.filter((_, i) => i !== from);
      next.splice(to, 0, list[from]);
      return next;
    };
    const order = arrange([...rows.keys()]);
    placeRows(path, arrange(rows), (i) => order.indexOf(i));
  }

  /** @returns {FormError[]} */
  function listErrors() {
    const list = [...reported.keys()].flatMap((name) => {
      const error = errors.get(name);
      return error
        ? { name, fieldId: pathToId(formId, name), message: error.message }
        : [];
    });
    if (typeof document === "undefined" || list.length < 2) return list;
    // Rules can be in any order; a summary lists errors as the page does.
    return list
      .map((error) => ({ error, node: document.getElementById(error.fieldId) }))
      .sort((a, b) => {
        if (!a.node || !b.node || a.node === b.node) return 0;
        return a.node.compareDocumentPosition(b.node) &
          Node.DOCUMENT_POSITION_FOLLOWING
          ? -1
          : 1;
      })
      .map(({ error }) => error);
  }

  /**
   * The messages in a group, by the path inside it.
   * @param {string} path
   * @returns {Record<string, string>}
   */
  function errorsIn(path) {
    const prefix = `${path}.`;
    /** @type {Record<string, string>} */
    const messages = {};
    for (const [key, { message }] of errors) {
      if (key.startsWith(prefix)) messages[key.slice(prefix.length)] = message;
    }
    return messages;
  }

  /** @param {string} path */
  function fieldState(path) {
    const value = getIn(values, path);
    const was = getIn(saved, path);
    const error = errors.get(path)?.message ?? "";
    const isRequired = requiredMessage(path) !== "";
    return {
      value,
      saved: was,
      changed: !isSame(value, was),
      error,
      errors: errorsIn(path),
      checking: jobs.get(path)?.running ?? false,
      visible: isVisible(path),
      required: isRequired,
      props: {
        id: pathToId(formId, path),
        invalid: error !== "",
        invalidText: error,
        required: isRequired,
      },
    };
  }

  /**
   * @param {ReturnType<typeof fieldState>} a
   * @param {ReturnType<typeof fieldState>} b
   */
  const sameField = (a, b) =>
    sameMessages(a.errors, b.errors) &&
    shallowEqual(
      { ...a, errors: undefined, props: undefined },
      { ...b, errors: undefined, props: undefined },
    );

  /** @type {Map<string, any>} */
  const fields = new Map();

  /** @param {string} path */
  function field(path) {
    let store = fields.get(path);
    if (store) return store;
    const id = pathToId(formId, path);
    pathsById.set(id, path);
    /** @param {{ value: any }} next */
    const set = (next) => setValue(path, next.value);
    store = {
      ...channel(() => fieldState(path), sameField, {
        scope: path,
        onIdle: () => fields.delete(path),
      }),
      set,
      /** @param {(state: any) => { value: any }} updater */
      update: (updater) => set(updater(fieldState(path))),
    };
    fields.set(path, store);
    return store;
  }

  /** @param {string} path */
  const rows = (path) =>
    channel(
      () => rowsOf(path),
      (a, b) => a.length === b.length && a.every((id, i) => id === b[i]),
    );

  /**
   * A field with a rule can have no store of its own, as in a component that
   * takes the value of its group.
   * @param {string} id
   */
  const rulePathOf = (id) =>
    id.startsWith(`${formId}-`)
      ? templates.flatMap(expand).find((path) => pathToId(formId, path) === id)
      : undefined;

  /**
   * The field a control belongs to: its id, or the id of an element around it.
   * @param {EventTarget | null} target
   * @returns {string | undefined}
   */
  function pathOf(target) {
    let node = target instanceof Element ? target : null;
    while (node && node !== formNode) {
      const path = pathsById.get(node.id) ?? rulePathOf(node.id);
      if (path !== undefined) return path;
      node = node.parentElement;
    }
    return undefined;
  }

  /** @param {HTMLElement} node */
  function formAction(node) {
    formNode = node;
    // The browser's own messages would block the submit first.
    if (node instanceof HTMLFormElement) node.noValidate = true;

    let pressing = false;
    /** @type {string[]} */
    let left = [];

    async function leaveAll() {
      // Bound values arrive with the flush.
      await tick();
      // A message that appears during a press moves the button under the
      // pointer, and the click misses it.
      if (pressing) return;
      const paths = left;
      left = [];
      for (const path of paths) leave(path);
    }

    /** @param {FocusEvent} event */
    function handleFocusout(event) {
      const path = pathOf(event.target);
      if (path === undefined || pathOf(event.relatedTarget) === path) return;
      left.push(path);
      leaveAll();
    }

    function handleRelease() {
      if (!pressing) return;
      pressing = false;
      setTimeout(leaveAll);
    }

    // On `window`, after the page's own `on:submit`, such as the one that
    // checks a step.
    /** @param {Event} event */
    function handleSubmit(event) {
      if (event.target !== node || event.defaultPrevented) return;
      if (send) {
        event.preventDefault();
        submit();
      } else if (!showErrors(pathsToCheck())) {
        event.preventDefault();
        focusError();
      }
    }

    /** @param {Event} event */
    function handleReset(event) {
      if (event.target !== node || event.defaultPrevented) return;
      event.preventDefault();
      reset();
    }

    node.addEventListener("focusout", handleFocusout);
    const removeListeners = [
      addPooledListener("submit", handleSubmit),
      addPooledListener("reset", handleReset),
      addPooledListener(
        "pointerdown",
        () => {
          pressing = true;
        },
        true,
      ),
      addPooledListener("pointerup", handleRelease, true),
      addPooledListener("pointercancel", handleRelease, true),
    ];
    return {
      destroy() {
        node.removeEventListener("focusout", handleFocusout);
        for (const remove of removeListeners) remove();
        if (formNode === node) formNode = undefined;
      },
    };
  }

  const changes = () => collectChanges("", saved, values, []);

  return {
    id: formId,
    node: formAction,
    field,
    rows,
    values: channel(() => values),
    errors: channel(
      () =>
        Object.fromEntries([...errors].map(([path, e]) => [path, e.message])),
      sameMessages,
    ),
    errorList: channel(listErrors, listEqual),
    changes: channel(changes, listEqual),
    dirty: channel(() => changes().length > 0),
    status: channel(() => status),
    submitError: channel(() => submitError),
    setValue,
    setErrors,
    validate,
    focusError,
    submit,
    reset,
    undo,
    accept,
    merge,
    add,
    remove,
    move,
  };
}
