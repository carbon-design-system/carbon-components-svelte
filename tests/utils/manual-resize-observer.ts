import { nextFrame } from "./next-frame";
import { rect } from "./rect";

type Measurement = { target: Element; height: number };

/**
 * Stub `ResizeObserver` with one whose batches a test delivers by hand. jsdom
 * lays nothing out, so a real one would never fire, and a test can look at the
 * state between an interaction and the measurement it triggers. Undo it with
 * `vi.unstubAllGlobals()`.
 */
export function installManualResizeObserver() {
  const instances: ManualResizeObserver[] = [];

  class ManualResizeObserver {
    callback: ResizeObserverCallback;
    observed = new Set<Element>();

    constructor(callback: ResizeObserverCallback) {
      this.callback = callback;
      instances.push(this);
    }

    observe(element: Element) {
      this.observed.add(element);
    }

    unobserve(element: Element) {
      this.observed.delete(element);
    }

    disconnect() {
      this.observed.clear();
    }
  }

  vi.stubGlobal("ResizeObserver", ManualResizeObserver);

  function current() {
    const instance = instances.at(-1);
    if (!instance) throw new Error("no ResizeObserver was constructed");
    return instance;
  }

  return {
    get observed() {
      return instances.length === 0 ? new Set<Element>() : current().observed;
    },
    get instanceCount() {
      return instances.length;
    },
    /** Deliver a batch without the frame on which the measurer reports it. */
    deliverWithoutFrame(measurements: Measurement[]) {
      const instance = current();
      instance.callback(
        measurements.map(({ target, height }) => ({
          target,
          contentRect: rect({ height }),
          borderBoxSize: [{ blockSize: height, inlineSize: 0 }],
          contentBoxSize: [],
          devicePixelContentBoxSize: [],
        })) as unknown as ResizeObserverEntry[],
        instance as unknown as ResizeObserver,
      );
    },
    /** Deliver a batch, and resolve on the frame the measurer reports it. */
    deliver(measurements: Measurement[]) {
      this.deliverWithoutFrame(measurements);
      return nextFrame();
    },
    /** Deliver every observed element at the height of its own rect. */
    deliverAll() {
      return this.deliver(
        Array.from(current().observed, (target) => ({
          target,
          height: target.getBoundingClientRect().height,
        })),
      );
    },
  };
}
