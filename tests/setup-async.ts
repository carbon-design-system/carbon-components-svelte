// Loaded by `test:async`. Svelte's async-mode `tick()` resolves on whichever
// of `requestAnimationFrame` or `setTimeout` fires first, so it never settles
// under fake timers that fake both. Leave the frame timers real when a test
// doesn't name what to fake.
const useFakeTimers = vi.useFakeTimers.bind(vi);
vi.useFakeTimers = (config) => {
  // The tests pass options, never the "modern" or "legacy" name.
  const options = typeof config === "object" ? config : {};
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
