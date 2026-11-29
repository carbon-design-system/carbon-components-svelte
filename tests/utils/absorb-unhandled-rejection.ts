export const CONSUMER_BOOM = "consumer boom";

/**
 * Whether `reason` is the error a test's handler threw. A throw out of
 * Svelte 5's flush has the component stack appended to its message in dev
 * mode, on a line of its own.
 */
export function isConsumerBoom(reason: unknown): reason is Error {
  return (
    reason instanceof Error &&
    (reason.message === CONSUMER_BOOM ||
      reason.message.startsWith(`${CONSUMER_BOOM}\n`))
  );
}

type Trap = {
  predicate: (reason: unknown) => boolean;
  caught: unknown[];
  resolve: () => void;
};

const traps = new Set<Trap>();
let restore: (() => void) | undefined;

function trapFor(error: unknown): Trap | undefined {
  for (const trap of traps) if (trap.predicate(error)) return trap;
  return undefined;
}

/** Records a trapped throw, or rethrows one no trap is waiting for. */
function absorb(error: unknown): undefined {
  const trap = trapFor(error);
  if (!trap) throw error;
  trap.caught.push(error);
  trap.resolve();
  return undefined;
}

/**
 * Wraps the callbacks of every `then` (and so of `catch` and `finally`,
 * which call it) and of `queueMicrotask`, until the last trap is disposed.
 */
function install() {
  const then = Promise.prototype.then;
  const queue = globalThis.queueMicrotask;
  // Promises that something chained onto: a throw that reaches one goes on
  // down the chain, where its last link decides.
  const chained = new WeakSet<object>();

  function patchedThen<T, R1, R2>(
    this: Promise<T>,
    onFulfilled?: ((value: T) => R1 | PromiseLike<R1>) | null,
    onRejected?: ((reason: unknown) => R2 | PromiseLike<R2>) | null,
  ): Promise<R1 | R2> {
    chained.add(this);
    // The end of the chain: a throw nothing can catch any more. It runs
    // after `derived` is assigned, once this promise settles.
    const settle = (error: unknown) => {
      if (chained.has(derived)) throw error;
      return absorb(error);
    };
    const wrap =
      <A, R>(callback: (arg: A) => R) =>
      (arg: A) => {
        let result: R;
        try {
          result = callback(arg);
        } catch (error) {
          return settle(error);
        }
        // A callback that returns a promise, such as an `async` one, throws
        // through it.
        return result instanceof Promise
          ? then.call(result, undefined, settle)
          : result;
      };
    const derived = then.call(
      this,
      typeof onFulfilled === "function" ? wrap(onFulfilled) : onFulfilled,
      // Without a handler, the rejection passes to `derived` unchanged.
      wrap(
        typeof onRejected === "function"
          ? onRejected
          : (reason: unknown) => {
              throw reason;
            },
      ),
    ) as Promise<R1 | R2>;
    return derived;
  }

  Promise.prototype.then = patchedThen as typeof then;
  globalThis.queueMicrotask = (callback) =>
    queue(() => {
      try {
        callback();
      } catch (error) {
        absorb(error);
      }
    });

  return () => {
    Promise.prototype.then = then;
    globalThis.queueMicrotask = queue;
  };
}

/**
 * Absorbs a consumer handler's throw that a component's deferred dispatch
 * lets escape: `tick().then(() => dispatch(...))`, Svelte 3/4's
 * `resolved_promise.then(flush)` scheduler, or Svelte 5's flush in a
 * `queueMicrotask` callback. Nothing catches the throw there, so it would
 * end up an unhandled rejection or an uncaught exception, and `bun test`
 * fails the test on either without calling a `process` listener.
 *
 * Until `dispose`, a throw for which `predicate` holds is recorded in
 * `caught` and swallowed at the callback it left: a `then`, `catch` or
 * `finally` callback at the end of its chain, a promise such a callback
 * returned, or a `queueMicrotask` callback. Any other throw is rethrown
 * unchanged. `wait` resolves at the first one caught.
 *
 * Not caught: a throw out of an `async` function's own `await`s, whose
 * promise nothing chains onto, or out of a timer.
 */
export function absorbUnhandledRejection(
  predicate: (reason: unknown) => boolean,
): { wait: Promise<void>; caught: unknown[]; dispose: () => void } {
  let resolve!: () => void;
  const wait = new Promise<void>((resolveWait) => {
    resolve = resolveWait;
  });
  const trap: Trap = { predicate, caught: [], resolve };

  if (traps.size === 0) restore = install();
  traps.add(trap);

  return {
    wait,
    caught: trap.caught,
    dispose() {
      if (!traps.delete(trap) || traps.size > 0) return;
      restore?.();
      restore = undefined;
    },
  };
}

/**
 * Yields to a real macrotask, so a deferred dispatch has run. A framework
 * version that resolves the throw synchronously never lets anything escape,
 * so callers race this against `wait` rather than awaiting `wait`
 * unconditionally.
 */
export function flushRejectionQueue(): Promise<void> {
  return new Promise((resolve) => setImmediate(resolve));
}
