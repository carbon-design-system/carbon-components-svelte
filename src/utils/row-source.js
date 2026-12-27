// @ts-check
import { writable } from "svelte/store";

/**
 * @param {(range: { start: number, end: number }, context: { signal: AbortSignal }) => any} fetcher
 * @param {{ total?: number, pageSize?: number, debounce?: number }} [options]
 */
export function createRowSource(fetcher, options = {}) {
  const { pageSize = 50, debounce = 120 } = options;
  let total = options.total ?? pageSize;
  /** @type {any[]} */
  let rows = new Array(total);
  /** @type {unknown} */
  let error;
  /** @type {Map<number, AbortController>} */
  const running = new Map();
  /** @type {Set<number>} */
  const failed = new Set();
  /** @type {{ startRow: number, endRow: number } | undefined} */
  let wanted;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer;
  // The first rows are asked for at once.
  let settled = true;

  const read = () => ({
    rows,
    total,
    loading: running.size > 0,
    failed: failed.size > 0 && running.size === 0,
    error: failed.size > 0 ? error : undefined,
  });
  const store = writable(read(), () => stop);
  const publish = () => store.set(read());

  function abort() {
    for (const controller of running.values()) controller.abort();
    running.clear();
  }

  function stop() {
    clearTimeout(timer);
    abort();
    publish();
  }

  /** @param {number} next */
  function resize(next) {
    if (next === total) return;
    total = next;
    rows.length = next;
  }

  /** @param {number} page */
  async function load(page) {
    const controller = new AbortController();
    const { signal } = controller;
    running.set(page, controller);
    const start = page * pageSize;
    const end = Math.min(start + pageSize, total);
    try {
      const answer = await fetcher({ start, end }, { signal });
      if (running.get(page) !== controller) return;
      const items = Array.isArray(answer) ? answer : answer.items;
      rows = rows.slice();
      if (answer.total !== undefined) resize(answer.total);
      for (let i = 0; i < items.length && start + i < total; i++) {
        rows[start + i] = items[i];
      }
    } catch (reason) {
      if (running.get(page) !== controller) return;
      failed.add(page);
      error = reason;
    }
    running.delete(page);
    publish();
  }

  // Every row, as a short page can grow, and a copy has `undefined` for a hole.
  /** @param {number} page */
  function isMissing(page) {
    const end = Math.min((page + 1) * pageSize, total);
    for (let row = page * pageSize; row < end; row++) {
      if (!rows[row]) return true;
    }
    return false;
  }

  function run() {
    if (!wanted) return;
    const from = Math.floor(wanted.startRow / pageSize);
    const to = Math.floor(Math.min(wanted.endRow, total - 1) / pageSize);
    const inView = (/** @type {number} */ page) => page >= from && page <= to;
    for (const [page, controller] of running) {
      if (inView(page)) continue;
      controller.abort();
      running.delete(page);
    }
    // Asked for again once people went on to other rows that were missing.
    for (const page of failed) if (!inView(page)) failed.delete(page);
    for (let page = from; page <= to; page++) {
      if (!running.has(page) && !failed.has(page) && isMissing(page)) {
        load(page);
      }
    }
    publish();
  }

  return {
    subscribe: store.subscribe,
    get: read,
    /** @param {{ startRow: number, endRow: number }} range */
    request({ startRow, endRow }) {
      wanted = { startRow, endRow };
      clearTimeout(timer);
      if (settled) {
        settled = false;
        run();
      } else {
        timer = setTimeout(run, debounce);
      }
    },
    retry() {
      failed.clear();
      run();
    },
    refresh() {
      stop();
      failed.clear();
      // After a filter without a match, ask how many rows there are now.
      total ||= options.total || pageSize;
      rows = new Array(total);
      publish();
      run();
    },
    /** @param {(rows: any[]) => any[]} change */
    update(change) {
      rows = change(rows);
      if (rows.length !== total) {
        total = rows.length;
        // The answers under way are for the places before the change.
        const isLoading = running.size > 0;
        abort();
        if (isLoading) run();
      }
      publish();
    },
  };
}
