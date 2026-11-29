// @vitest-environment node
import { absorbUnhandledRejection } from "./absorb-unhandled-rejection";

const boom = new Error("boom");
const isBoom = (reason: unknown) => reason === boom;

describe("absorbUnhandledRejection", () => {
  it("catches a throw out of a then callback at the end of its chain", async () => {
    const trap = absorbUnhandledRejection(isBoom);
    try {
      Promise.resolve().then(() => {
        throw boom;
      });
      await trap.wait;
      expect(trap.caught).toEqual([boom]);
    } finally {
      trap.dispose();
    }
  });

  it("catches a rejection a then callback returns", async () => {
    const trap = absorbUnhandledRejection(isBoom);
    try {
      Promise.resolve().then(async () => {
        await null;
        throw boom;
      });
      await trap.wait;
      expect(trap.caught).toEqual([boom]);
    } finally {
      trap.dispose();
    }
  });

  it("catches a throw out of a queueMicrotask callback", async () => {
    const trap = absorbUnhandledRejection(isBoom);
    try {
      queueMicrotask(() => {
        throw boom;
      });
      await trap.wait;
      expect(trap.caught).toEqual([boom]);
    } finally {
      trap.dispose();
    }
  });

  it("leaves a throw to the chain that handles it", async () => {
    const trap = absorbUnhandledRejection(isBoom);
    try {
      const handled = await Promise.resolve()
        .then(() => {
          throw boom;
        })
        .then(() => "skipped")
        .catch((reason: unknown) => reason);
      expect(handled).toBe(boom);
      expect(trap.caught).toEqual([]);
    } finally {
      trap.dispose();
    }
  });

  it("rethrows a throw the predicate doesn't match", async () => {
    const other = new Error("other");
    const trap = absorbUnhandledRejection(isBoom);
    try {
      const reason = await Promise.resolve()
        .then(() => {
          throw other;
        })
        .catch((error: unknown) => error);
      expect(reason).toBe(other);
      expect(trap.caught).toEqual([]);
    } finally {
      trap.dispose();
    }
  });

  it("restores then and queueMicrotask once the last trap is disposed", () => {
    const { then } = Promise.prototype;
    const queue = globalThis.queueMicrotask;
    const outer = absorbUnhandledRejection(isBoom);
    const inner = absorbUnhandledRejection(isBoom);
    expect(Promise.prototype.then).not.toBe(then);
    inner.dispose();
    expect(Promise.prototype.then).not.toBe(then);
    outer.dispose();
    expect(Promise.prototype.then).toBe(then);
    expect(globalThis.queueMicrotask).toBe(queue);
  });
});
