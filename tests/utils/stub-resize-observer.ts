type Entry = {
  target: Element;
  contentRect?: { width?: number; height?: number };
};

/**
 * Stub `ResizeObserver` with one that reports the sizes a test sets, since
 * jsdom lays nothing out. The shared observer keeps one per constructor, so
 * each call stubs a fresh class. Undo it with `vi.unstubAllGlobals()`.
 */
export function stubResizeObserver() {
  const targets = new Set<Element>();
  let callback: ResizeObserverCallback = () => {};
  let created = 0;

  class FakeResizeObserver {
    constructor(cb: ResizeObserverCallback) {
      callback = cb;
      created++;
    }
    observe(element: Element) {
      targets.add(element);
    }
    unobserve(element: Element) {
      targets.delete(element);
    }
    disconnect() {}
  }
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);

  function deliver(entries: Entry[]) {
    callback(entries as ResizeObserverEntry[], {} as ResizeObserver);
  }

  return {
    targets,
    get created() {
      return created;
    },
    deliver,
    /** Report every observed element in one batch, as the browser does. */
    report(inlineSizeOf: (element: Element) => number, blockSize: number) {
      const entries = [...targets].map((target) => {
        const inlineSize = inlineSizeOf(target);
        const size = [{ inlineSize, blockSize }];
        return {
          target,
          contentRect: new DOMRect(0, 0, inlineSize, blockSize),
          borderBoxSize: size,
          contentBoxSize: size,
          devicePixelContentBoxSize: [],
        };
      });
      deliver(entries);
    },
  };
}
