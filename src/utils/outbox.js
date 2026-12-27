// @ts-check
import { writable } from "svelte/store";
import { addPooledListener } from "./window-listener-pool.js";

/**
 * @typedef {import("./outbox.d.ts").OutboxState} OutboxState
 * @typedef {import("./outbox.d.ts").OutboxAnswer} OutboxAnswer
 */

/**
 * @template Value
 * @typedef {import("./outbox.d.ts").OutboxItem<Value>} OutboxItem
 */

/**
 * A change of the stored items. It runs on what is stored at that time, so
 * it checks the state that it expects.
 * @template Value
 * @typedef {(items: ReadonlyArray<OutboxItem<Value>>) => ReadonlyArray<OutboxItem<Value>>} Change
 */

const RETRY = { delay: 1000, factor: 2, max: 30_000 };

/** @type {Record<OutboxAnswer, OutboxState>} */
const STATE_OF_ANSWER = {
  done: "done",
  missing: "waiting",
  rejected: "rejected",
};

function createKey() {
  // Only secure contexts have `randomUUID`.
  if (crypto.randomUUID) return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

/**
 * Move items from one state to another.
 * @template Value
 * @param {string | null} key Every item with `null`
 * @param {OutboxState} from
 * @param {OutboxState} to
 * @param {string} [reason]
 * @returns {Change<Value>}
 */
function move(key, from, to, reason) {
  const changedAt = Date.now();
  return (items) =>
    items.map((item) =>
      item.state === from && (key === null || item.key === key)
        ? { ...item, state: to, reason, changedAt }
        : item,
    );
}

/**
 * @template [Value=unknown]
 * @param {(value: Value, context: { key: string }) => unknown} send
 * @param {import("./outbox.d.ts").OutboxOptions<Value>} [options]
 * @returns {import("./outbox.d.ts").Outbox<Value>}
 */
export function createOutbox(send, options = {}) {
  const { check, isRejected, hold, load, save, name = "outbox" } = options;
  const { beforeUnload = true, offline: followBrowser = true } = options;
  const inBrowser = typeof window !== "undefined";
  const shared = Boolean(load && save) && inBrowser;

  /**
   * The items as stored.
   * @type {ReadonlyArray<OutboxItem<Value>>}
   */
  let stored = [];
  /**
   * Changes that aren't stored yet.
   * @type {Change<Value>[]}
   */
  let changes = [];
  let ready = !load;
  /** @type {unknown} */
  let error;
  let online = true;
  /** Whether the app has called `setOnline` itself. */
  let told = false;
  let destroyed = false;
  let running = false;
  /** Something came up while it was running. */
  let again = false;
  let failures = 0;
  /** Waiting for a while after a request that broke off. */
  let paused = false;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer;
  /** @type {(() => void) | undefined} */
  let stopGuarding;
  /** @type {(() => void) | undefined} */
  let stopFollowing;
  /** Whether anybody reads the store. */
  let watched = false;
  /** @type {Promise<unknown>} */
  let lastSync = Promise.resolve();
  /** @type {BroadcastChannel | undefined} */
  let channel;

  const store = writable(toView(), () => {
    watched = true;
    publish();
    return () => {
      watched = false;
      syncListeners(toView().counts);
    };
  });

  function currentItems() {
    return changes.reduce((items, change) => change(items), stored);
  }

  function toView() {
    const items = currentItems();
    /** @type {Record<OutboxState, number>} */
    const counts = {
      waiting: 0,
      held: 0,
      sending: 0,
      unknown: 0,
      rejected: 0,
      done: 0,
    };
    for (const { state } of items) counts[state]++;
    return { items, counts, ready, online, error };
  }

  function publish() {
    const view = toView();
    syncListeners(view.counts);
    view.online = online;
    store.set(view);
  }

  /** @param {Event} event */
  function guardUnload(event) {
    const { waiting, held, sending, unknown } = toView().counts;
    const lost = save ? changes.length : waiting + held + unknown;
    if (lost + sending === 0) return;
    event.preventDefault();
    // Older browsers read the return value instead.
    /** @type {any} */ (event).returnValue = "";
  }

  /**
   * The listeners exist only while something isn't done, or somebody reads
   * `online`.
   * @param {Record<OutboxState, number>} counts
   */
  function syncListeners({ waiting, held, sending, unknown }) {
    const open = waiting + held + sending + unknown + changes.length;
    const alive = inBrowser && !destroyed;
    const guards = alive && beforeUnload && open > 0;
    if (guards && !stopGuarding) {
      stopGuarding = addPooledListener("beforeunload", guardUnload);
    } else if (!guards) {
      stopGuarding?.();
      stopGuarding = undefined;
    }

    const follows = alive && followBrowser && (open > 0 || watched);
    if (follows && !stopFollowing) {
      if (!told) online = navigator.onLine !== false;
      const stops = [
        addPooledListener("online", () => applyOnline(true)),
        addPooledListener("offline", () => applyOnline(false)),
      ];
      stopFollowing = () => {
        for (const stop of stops) stop();
      };
    } else if (!follows) {
      stopFollowing?.();
      stopFollowing = undefined;
    }
  }

  /**
   * Tabs with the same storage take turns.
   * @param {string} part
   * @param {() => Promise<void>} work
   */
  async function inTurn(part, work) {
    if (shared && navigator.locks) {
      await navigator.locks.request(`ccs-${name}-${part}`, work);
    } else {
      await work();
    }
  }

  /**
   * Read what is stored, make the changes, and store the result.
   * @returns {Promise<boolean>}
   */
  function sync() {
    const result = lastSync.then(async () => {
      const made = changes;
      try {
        await inTurn("store", async () => {
          const reads = load && (shared || !ready);
          const before = reads ? ((await load()) ?? []) : stored;
          const after = made.reduce((items, change) => change(items), before);
          if (made.length > 0) await save?.(after);
          stored = after;
        });
      } catch (cause) {
        error = cause;
        publish();
        return false;
      }
      changes = changes.slice(made.length);
      ready = true;
      error = undefined;
      publish();
      if (made.length > 0) channel?.postMessage(null);
      return true;
    });
    lastSync = result;
    return result;
  }

  /** @param {Change<Value>} change */
  function apply(change) {
    changes = [...changes, change];
    publish();
    return sync();
  }

  /** @param {number} wait */
  function pauseFor(wait) {
    paused = true;
    clearTimeout(timer);
    timer = setTimeout(resume, wait);
  }

  /** Try again later, and longer each time. */
  function pause() {
    const wait = RETRY.delay * RETRY.factor ** failures++;
    pauseFor(Math.min(wait, RETRY.max));
  }

  function resume() {
    clearTimeout(timer);
    paused = false;
    run();
  }

  async function run() {
    if (!inBrowser || paused) return;
    if (running) {
      again = true;
      return;
    }
    running = true;
    try {
      do {
        again = false;
        // eslint-disable-next-line no-await-in-loop -- one after the other
        await inTurn("send", work);
      } while (again && !paused && !destroyed);
    } catch (cause) {
      error = cause;
      publish();
    }
    running = false;
    if (destroyed) channel?.close();
  }

  async function work() {
    if (!(await sync())) return;
    // It is this tab's turn, so whoever was sending has gone.
    const left = stored.some((item) => item.state === "sending");
    if (left && !(await apply(move(null, "sending", "unknown")))) return;
    // Each pass depends on how the one before it ended.
    /* eslint-disable no-await-in-loop */
    while (online && !destroyed) {
      const unknown = stored.find((item) => item.state === "unknown");
      if (unknown) {
        if (!(await ask(unknown))) return;
      } else {
        const next = stored.find((item) => item.state === "waiting");
        if (!next || !(await deliver(next))) return;
      }
      if (!(await sync())) return;
    }
    /* eslint-enable no-await-in-loop */
  }

  /**
   * @param {OutboxItem<Value>} item
   * @returns {Promise<boolean>} Whether to go on
   */
  async function ask({ key, value, changedAt }) {
    if (!check) return false;
    // It broke off in another tab, whose server may still be at work on it.
    const since = Date.now() - changedAt;
    if (since >= 0 && since < RETRY.delay) {
      pauseFor(RETRY.delay - since);
      return false;
    }
    /** @type {OutboxAnswer | undefined} */
    let answer;
    try {
      answer = await check(key, value);
    } catch {
      // No answer either.
    }
    const state = answer && STATE_OF_ANSWER[answer];
    if (!state) {
      pause();
      return false;
    }
    // One that is missing goes out again, and may break off again.
    if (answer !== "missing") failures = 0;
    return apply(move(key, "unknown", state));
  }

  /**
   * @param {OutboxItem<Value>} item
   * @returns {Promise<boolean>} Whether to go on
   */
  async function deliver({ key, value }) {
    const start = move(key, "waiting", "sending");
    if (!(await apply(start))) {
      // Not stored, so not sent. A later try must not find it here.
      changes = changes.filter((change) => change !== start);
      publish();
      return false;
    }
    // Another tab removed it.
    const ours = stored.find((item) => item.key === key);
    if (ours?.state !== "sending") return true;

    try {
      await send(value, { key });
    } catch (cause) {
      const refused = isRejected?.(cause);
      if (refused) {
        const message = cause instanceof Error ? cause.message : String(cause);
        const reason = typeof refused === "string" ? refused : message;
        return apply(move(key, "sending", "rejected", reason));
      }
      await apply(move(key, "sending", "unknown"));
      // The server may still be at work on it.
      if (check) pause();
      return false;
    }
    failures = 0;
    return apply(move(key, "sending", "done"));
  }

  /** @param {boolean} next */
  function applyOnline(next) {
    if (destroyed || next === online) return;
    online = next;
    publish();
    if (next) retry();
  }

  function retry() {
    if (destroyed) return;
    failures = 0;
    resume();
  }

  /** @param {Change<Value>} change */
  function applyAndRun(change) {
    if (destroyed) return;
    apply(change);
    run();
  }

  if (shared && typeof BroadcastChannel !== "undefined") {
    channel = new BroadcastChannel(`ccs-${name}`);
    channel.onmessage = () => {
      sync();
      // It waits for its turn, and takes over if the other tab closes.
      run();
    };
  }
  if (load && inBrowser) run();

  return {
    subscribe: store.subscribe,
    add(value) {
      const key = createKey();
      const reason = hold?.(value) || undefined;
      const now = Date.now();
      /** @type {OutboxItem<Value>} */
      const item = {
        key,
        value,
        state: reason ? "held" : "waiting",
        reason,
        addedAt: now,
        changedAt: now,
      };
      applyAndRun((items) => [...items, item]);
      return key;
    },
    release(key) {
      applyAndRun(move(key, "held", "waiting"));
    },
    settle(key, answer, reason) {
      paused = false;
      applyAndRun(move(key, "unknown", STATE_OF_ANSWER[answer], reason));
    },
    remove(key) {
      applyAndRun((items) =>
        items.filter(
          (item) =>
            item.key !== key ||
            item.state === "sending" ||
            item.state === "unknown",
        ),
      );
    },
    retry,
    setOnline(next) {
      told = true;
      applyOnline(next);
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      clearTimeout(timer);
      syncListeners(toView().counts);
      if (!running) channel?.close();
    },
  };
}
