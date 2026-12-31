// @ts-check
import { writable } from "svelte/store";
import { safeBrowserStorage } from "../utils/storage.js";
import { createIdleMachine } from "./idle-machine.js";

/** @typedef {import("./idle-timer.js").IdleState} IdleState */
/** @typedef {import("./idle-timer.js").IdleDeadline} IdleDeadline */

/**
 * What a tab tells the others. The last one stays in storage, for a tab that
 * was frozen when it was sent.
 * @typedef {object} IdleMessage
 * @property {"alive" | "deadline" | "expire" | "reset"} type
 * @property {number} at
 * @property {number} deadline
 * @property {boolean} [serverDriven]
 * @property {import("./idle-timer.js").IdleExpireReason} [reason]
 */

// No `scroll`: a log that follows its last line scrolls by itself, and would
// keep the session going for nobody.
const IDLE_EVENTS = ["pointerdown", "keydown", "wheel", "visibilitychange"];

/** The longest delay `setTimeout` takes, about 24.8 days. */
const MAX_DELAY = 2 ** 31 - 1;

let counter = 0;

/**
 * @param {IdleDeadline} expiresAt
 * @param {IdleDeadline} [serverNow]
 */
function toLocalTime(expiresAt, serverNow) {
  return +expiresAt - (serverNow == null ? 0 : +serverNow - Date.now());
}

/** @param {void | import("./idle-timer.js").IdleExtendResult} result */
function readExtendResult(result) {
  if (result == null) return undefined;
  return typeof result === "object" && !(result instanceof Date)
    ? toLocalTime(result.expiresAt, result.serverNow)
    : +result;
}

/**
 * @param {IdleState} a
 * @param {IdleState} b
 */
function isSameState(a, b) {
  return (
    a.status === b.status &&
    +(a.expiresAt ?? 0) === +(b.expiresAt ?? 0) &&
    a.idleFor === b.idleFor &&
    a.reason === b.reason &&
    a.remote === b.remote &&
    a.extending === b.extending &&
    a.error === b.error
  );
}

/** @type {typeof import("./idle-timer.js").createIdleTimer} */
export function createIdleTimer(options) {
  const {
    timeout = Number.POSITIVE_INFINITY,
    warnBefore = 120_000,
    expiresAt: firstExpiresAt,
    serverNow: firstServerNow,
    events = IDLE_EVENTS,
    throttle = 1000,
    crossTab = false,
    channelName = "carbon-idle-timer",
    heartbeat = Number.isFinite(timeout)
      ? Math.max(1000, Math.floor((timeout - warnBefore) / 2))
      : 60_000,
    onExtend,
    onWarn,
    onExpire,
    onError,
  } = options ?? {};

  if (!Number.isFinite(timeout) && firstExpiresAt == null) {
    throw new TypeError("createIdleTimer needs a timeout or an expiresAt");
  }

  const tabId = `${Math.random().toString(36).slice(2)}${++counter}`;
  const storage = safeBrowserStorage("localStorage");
  /** @type {IdleState} */
  let state = {
    status: "active",
    expiresAt: null,
    idleFor: null,
    reason: null,
    remote: false,
    extending: false,
    error: null,
  };
  const { subscribe, set } = writable(state);

  /** @type {null | import("./idle-machine.js").IdleMachine} */
  let machine = null;
  /** How many callers of `start` have not stopped yet. */
  let starts = 0;
  /** When the session began. */
  let startedAt = 0;
  let lastEvent = Number.NEGATIVE_INFINITY;
  let lastBeat = 0;
  let warned = false;
  let remote = false;
  let extending = false;
  /** @type {unknown} */
  let error = null;
  /** @type {undefined | ReturnType<typeof setTimeout>} */
  let timer;
  /** @type {null | Promise<boolean>} */
  let inFlight = null;
  /** Counts the requests, so an answer can tell if it is still wanted. */
  let asks = 0;
  /** @type {null | BroadcastChannel} */
  let channel = null;
  let reading = false;
  /** @type {Array<() => void>} */
  let teardown = [];

  function publish() {
    if (!machine) return;
    const status = machine.status(Date.now());
    const { deadline, idleFor, expired } = machine.snapshot();
    const active = status === "active";
    /** @type {IdleState} */
    const next = {
      status,
      expiresAt: active ? null : new Date(deadline),
      idleFor: active ? null : idleFor,
      reason: expired,
      remote,
      extending,
      error,
    };
    if (isSameState(next, state)) return;
    state = next;
    set(state);
  }

  /** @param {Omit<IdleMessage, "deadline">} message */
  function send(message) {
    if (!crossTab || !machine) return;
    const { deadline } = machine.snapshot();
    const record = { ...message, deadline, id: tabId, n: ++counter };
    try {
      channel?.postMessage(record);
    } catch {}
    // Without a `BroadcastChannel`, the write is what the other tabs hear.
    storage.setItem(channelName, JSON.stringify(record));
  }

  function schedule() {
    clearTimeout(timer);
    if (!machine || starts === 0) return;
    const at = Date.now();
    const boundary = machine.nextBoundary(at);
    if (boundary === null) return;
    timer = setTimeout(
      evaluate,
      Math.min(MAX_DELAY, Math.max(1, boundary - at)),
    );
  }

  function dropRequest() {
    asks += 1;
    inFlight = null;
    extending = false;
  }

  /**
   * @param {import("./idle-timer.js").IdleExpireReason} reason
   * @param {number} at
   * @param {boolean} fromRemote
   */
  function end(reason, at, fromRemote) {
    if (!machine?.expire(reason, at)) return;
    remote = fromRemote;
    dropRequest();
    clearTimeout(timer);
    publish();
    if (!fromRemote) send({ type: "expire", reason, at });
    onExpire?.({ reason, remote: fromRemote });
  }

  /** Whether the time has run out and nobody has ended the session yet. */
  function isOverdue() {
    return (
      machine != null &&
      machine.snapshot().expired === null &&
      machine.status(Date.now()) === "expired"
    );
  }

  /** Bring the state up to date with the clock. */
  function evaluate() {
    if (!machine || starts === 0) return;
    // Another tab may have extended the session while this one was frozen.
    if (isOverdue()) readStored();
    if (isOverdue()) {
      end("timeout", Date.now(), false);
      return;
    }
    const status = machine.status(Date.now());
    if (status === "active") {
      warned = false;
      error = null;
    }
    publish();
    schedule();
    if (status === "warning" && !warned) {
      warned = true;
      onWarn?.();
    }
  }

  /**
   * @param {number} at
   * @param {number} [deadline]
   */
  function begin(at, deadline) {
    machine?.reset(at, deadline);
    startedAt = lastBeat = at;
    warned = false;
    remote = false;
    error = null;
    dropRequest();
  }

  /** @param {IdleMessage & { id: string }} message */
  function receive(message) {
    if (!machine || message?.id === tabId) return;
    const { type, at, deadline } = message ?? {};
    if (typeof at !== "number" || typeof deadline !== "number") return;
    if (type === "alive") {
      if (machine.adopt(at, deadline)) evaluate();
    } else if (type === "deadline") {
      if (at >= startedAt && machine.setDeadline(deadline)) evaluate();
    } else if (type === "expire") {
      const reason = message.reason === "signout" ? "signout" : "timeout";
      // A sign-out from before this session, or the timeout of a tab that
      // never heard that the session was extended.
      const stale =
        reason === "signout"
          ? at < startedAt
          : at < machine.snapshot().deadline;
      if (!stale) end(reason, at, true);
    } else if (type === "reset" && at > startedAt) {
      begin(at, message.serverDriven ? deadline : undefined);
      evaluate();
    }
  }

  function readStored() {
    // What is read is applied, which can lead back here.
    if (!crossTab || reading) return;
    reading = true;
    try {
      const raw = storage.getItem(channelName);
      if (raw) receive(JSON.parse(raw));
    } catch {
    } finally {
      reading = false;
    }
  }

  function noteActivity() {
    if (!machine || starts === 0) return;
    const at = Date.now();
    if (at - lastEvent < throttle) return;
    lastEvent = at;
    // By the clock, as the timer may be late: a key pressed after a sleep
    // must not bring back a session that has ended.
    evaluate();
    if (machine.status(at) !== "active") return;
    if (machine.activity(at)) {
      schedule();
      send({ type: "alive", at });
    }
    if (onExtend && heartbeat !== false && at - lastBeat >= heartbeat) {
      lastBeat = at;
      ask("activity");
    }
  }

  /** @param {Event} event */
  function handleActivity(event) {
    if (event.type === "visibilitychange" && document.hidden) return;
    noteActivity();
  }

  function resume() {
    if (document.hidden) return;
    readStored();
    evaluate();
  }

  /**
   * @param {"user" | "activity"} reason
   * @returns {Promise<boolean>}
   */
  function ask(reason) {
    if (inFlight) return inFlight;
    asks += 1;
    const request = asks;
    inFlight = (async () => {
      try {
        const deadline = readExtendResult(await onExtend?.({ reason }));
        const at = Date.now();
        // An answer for a session that ended, or that a new one replaced.
        if (request !== asks || machine?.status(at) === "expired") return false;
        if (!machine?.extend(at, deadline)) {
          throw new Error(
            "onExtend returned no end time, and there is no timeout to add",
          );
        }
        lastBeat = at;
        send({ type: "alive", at });
        return true;
      } catch (thrown) {
        if (request === asks && extending) error = thrown;
        onError?.(thrown);
        return false;
      }
    })().finally(() => {
      if (request !== asks) return;
      dropRequest();
      evaluate();
      publish();
    });
    return inFlight;
  }

  function listen() {
    for (const type of events) {
      const target = type === "visibilitychange" ? document : window;
      const listenerOptions = { capture: true, passive: true };
      target.addEventListener(type, handleActivity, listenerOptions);
      teardown.push(() =>
        target.removeEventListener(type, handleActivity, listenerOptions),
      );
    }
    for (const [target, type] of /** @type {const} */ ([
      [document, "visibilitychange"],
      [window, "pageshow"],
      [window, "focus"],
    ])) {
      target.addEventListener(type, resume);
      teardown.push(() => target.removeEventListener(type, resume));
    }
  }

  function openChannel() {
    if (typeof BroadcastChannel === "function") {
      const opened = new BroadcastChannel(channelName);
      opened.onmessage = (event) => receive(event.data);
      channel = opened;
      teardown.push(() => {
        opened.close();
        channel = null;
      });
      return;
    }
    /** @param {StorageEvent} event */
    const handleStorage = (event) => {
      if (event.key === channelName) readStored();
    };
    window.addEventListener("storage", handleStorage);
    teardown.push(() => window.removeEventListener("storage", handleStorage));
  }

  function stop() {
    starts = 0;
    clearTimeout(timer);
    for (const undo of teardown) undo();
    teardown = [];
  }

  return {
    subscribe,
    start() {
      if (typeof window === "undefined") return stop;
      starts += 1;
      if (starts === 1) {
        if (!machine) {
          startedAt = lastBeat = Date.now();
          machine = createIdleMachine({
            timeout,
            warnBefore,
            startAt: startedAt,
            deadline:
              firstExpiresAt == null
                ? undefined
                : toLocalTime(firstExpiresAt, firstServerNow),
          });
        }
        listen();
        if (crossTab) {
          openChannel();
          // Whoever opens a page is there: the tabs that are open get the time.
          if (!machine.snapshot().serverDriven && !isOverdue()) {
            send({ type: "alive", at: startedAt });
          }
        }
        evaluate();
      }
      let released = false;
      return () => {
        if (released || starts === 0) return;
        released = true;
        starts -= 1;
        if (starts === 0) stop();
      };
    },
    stop,
    activity: noteActivity,
    extend() {
      evaluate();
      if (!machine || starts === 0 || state.status === "expired") {
        return Promise.resolve(false);
      }
      extending = true;
      error = null;
      publish();
      return ask("user");
    },
    signOut() {
      if (starts > 0) end("signout", Date.now(), false);
    },
    setExpiresAt(expiresAt, { serverNow } = {}) {
      if (!machine?.setDeadline(toLocalTime(expiresAt, serverNow))) {
        return false;
      }
      send({ type: "deadline", at: Date.now() });
      evaluate();
      return true;
    },
    reset(session) {
      if (!machine) return;
      const at = Date.now();
      begin(
        at,
        session ? toLocalTime(session.expiresAt, session.serverNow) : undefined,
      );
      send({ type: "reset", at, serverDriven: session != null });
      evaluate();
    },
    remaining() {
      return machine ? machine.remaining(Date.now()) : Number.POSITIVE_INFINITY;
    },
    expiresAt() {
      return machine ? new Date(machine.snapshot().deadline) : null;
    },
  };
}
