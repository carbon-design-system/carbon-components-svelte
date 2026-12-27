/// <reference types="bun" />
// ostia `--preload` script for the component-tier (`bench/*.dom.bench.ts`)
// suites — see contributing/performance.md. Runs before each suite file loads, in the
// same spawned subprocess, and:
//
//   1. Installs jsdom globals (document, window, HTMLElement, ...) so
//      @testing-library/svelte can render into a real DOM.
//   2. Compiles the `.svelte` files and rune modules the suites import,
//      with svelte-bun, as the unit tests' preload does: for the client,
//      without Svelte's development checks, which a consumer's production
//      build drops too.
import { JSDOM } from "jsdom";
import { svelte } from "svelte-bun";

const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  url: "http://localhost/",
  pretendToBeVisual: true,
});

// Bun already implements some web-platform globals (Event, URL, fetch, ...).
// Anything DOM-shaped must come from jsdom's realm instead, so `instanceof`
// checks (Svelte's client runtime, @testing-library/svelte) see a single
// consistent object graph — keep only the handful of runtime-critical Bun
// globals that must stay Bun's own.
const KEEP_BUN_GLOBAL = new Set([
  "process",
  "Bun",
  "require",
  "module",
  "exports",
  "__dirname",
  "__filename",
  "global",
  "globalThis",
  "setTimeout",
  "clearTimeout",
  "setInterval",
  "clearInterval",
  "setImmediate",
  "clearImmediate",
  "queueMicrotask",
  // jsdom's performance.now() calls the global one, so it would recurse.
  "performance",
]);

for (const key of Object.getOwnPropertyNames(dom.window)) {
  if (KEEP_BUN_GLOBAL.has(key)) continue;
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- bulk global copy
    (globalThis as any)[key] = (dom.window as any)[key];
  } catch {
    // `Infinity`, `NaN` and `undefined` are read-only.
  }
}

// jsdom does not implement matchMedia. Default to "no match" so components
// that observe breakpoints (e.g. Tabs via breakpointObserver) render as
// desktop — mirrors tests/utils/setup-globals.ts (this is a standalone
// reimplementation since that file's `vi.fn()` calls need vitest globals
// this subprocess doesn't have).
if (!window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList;
}

class ResizeObserverMock {
  callback: ResizeObserverCallback;
  elements: Element[];

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
    this.elements = [];
  }

  observe(element: Element) {
    this.elements.push(element);
    // Defer like the real ResizeObserver so the first paint can use unmeasured state.
    queueMicrotask(() => {
      if (!this.elements.includes(element)) return;
      this.callback(
        [
          {
            target: element,
            contentRect: { height: 100 } as DOMRectReadOnly,
            borderBoxSize: [],
            contentBoxSize: [],
            devicePixelContentBoxSize: [],
          },
        ],
        this as unknown as ResizeObserver,
      );
    });
  }

  unobserve(element: Element) {
    this.elements = this.elements.filter((el) => el !== element);
  }

  disconnect() {
    this.elements = [];
  }
}

globalThis.ResizeObserver =
  ResizeObserverMock as unknown as typeof ResizeObserver;

Element.prototype.scrollIntoView = () => {};

await Bun.plugin(svelte({ side: "client", production: true }));
