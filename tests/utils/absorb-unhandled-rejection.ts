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
/** Throws no trap was waiting for, which `dispose` rethrows. */
const unmatched: unknown[] = [];

function trapFor(error: unknown): Trap | undefined {
  for (const trap of traps) if (trap.predicate(error)) return trap;
  return undefined;
}

function absorb(error: unknown) {
  const trap = trapFor(error);
  if (!trap) {
    unmatched.push(error);
    return;
  }
  trap.caught.push(error);
  trap.resolve();
}

/**
 * Absorbs a consumer handler's throw that a component's deferred dispatch
 * lets escape: `tick().then(() => dispatch(...))`, Svelte 3/4's
 * `resolved_promise.then(flush)` scheduler, or Svelte 5's flush in a
 * `queueMicrotask` callback. Nothing catches the throw there, so it ends
 * up an unhandled rejection or an uncaught exception, which fails the test
 * unless a `process` listener hears it. `bun test` calls those listeners
 * with bunfig's `globals = "vitest"`.
 *
 * Until `dispose`, a throw for which `predicate` holds is recorded in
 * `caught`, and `wait` resolves at the first one. A throw it doesn't match
 * would be swallowed by the listener, so `dispose` rethrows the first one,
 * failing the test.
 */
export function absorbUnhandledRejection(
  predicate: (reason: unknown) => boolean,
): { wait: Promise<void>; caught: unknown[]; dispose: () => void } {
  let resolve!: () => void;
  const wait = new Promise<void>((resolveWait) => {
    resolve = resolveWait;
  });
  const trap: Trap = { predicate, caught: [], resolve };

  if (traps.size === 0) {
    process.on("unhandledRejection", absorb);
    process.on("uncaughtException", absorb);
  }
  traps.add(trap);

  return {
    wait,
    caught: trap.caught,
    dispose() {
      if (!traps.delete(trap) || traps.size > 0) return;
      process.off("unhandledRejection", absorb);
      process.off("uncaughtException", absorb);
      if (unmatched.length > 0) throw unmatched.splice(0)[0];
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
