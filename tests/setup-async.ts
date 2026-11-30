// Loaded by `test:async`. Svelte's async-mode `tick()` resolves on whichever
// of `requestAnimationFrame` or `setTimeout` fires first, so it never settles
// under fake timers that fake both. Leaving rAF off the faked list isn't
// enough: jsdom runs its frames on the timers being faked, so they stop too.
// Run frames on the real `setImmediate` instead, as tests/utils/
// transition-clock.ts does, so `tick()` settles on the next turn.
const realSetImmediate = globalThis.setImmediate;
const realClearImmediate = globalThis.clearImmediate;
const useFakeTimers = vi.useFakeTimers.bind(vi);
vi.useFakeTimers = (config) => {
  // The tests pass options, never the "modern" or "legacy" name.
  const options = typeof config === "object" ? config : {};
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) =>
    realSetImmediate(() => callback(performance.now())),
  );
  vi.stubGlobal("cancelAnimationFrame", (id: ReturnType<typeof setImmediate>) =>
    realClearImmediate(id),
  );
  return useFakeTimers({
    ...options,
    toFake: options.toFake ?? [
      "setTimeout",
      "clearTimeout",
      "setInterval",
      "clearInterval",
      "setImmediate",
      "clearImmediate",
      "Date",
      "hrtime",
      "performance",
      "requestIdleCallback",
      "cancelIdleCallback",
    ],
  });
};

// A module, so tests/setup-tests.ts can import it.
export {};
