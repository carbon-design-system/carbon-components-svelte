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

  it("catches a throw out of an async function and a timer", async () => {
    const trap = absorbUnhandledRejection(isBoom);
    try {
      (async () => {
        await null;
        throw boom;
      })();
      setTimeout(() => {
        throw boom;
      });
      await trap.wait;
      await new Promise((resolve) => setTimeout(resolve, 10));
      expect(trap.caught).toEqual([boom, boom]);
    } finally {
      trap.dispose();
    }
  });

  it("rethrows an escaped throw the predicate doesn't match at dispose", async () => {
    const other = new Error("other");
    const trap = absorbUnhandledRejection(isBoom);
    Promise.resolve().then(() => {
      throw other;
    });
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(() => trap.dispose()).toThrow(other);
  });

  it("removes its listeners once the last trap is disposed", () => {
    const before = process.listenerCount("unhandledRejection");
    const outer = absorbUnhandledRejection(isBoom);
    const inner = absorbUnhandledRejection(isBoom);
    expect(process.listenerCount("unhandledRejection")).toBe(before + 1);
    inner.dispose();
    expect(process.listenerCount("unhandledRejection")).toBe(before + 1);
    outer.dispose();
    expect(process.listenerCount("unhandledRejection")).toBe(before);
  });
});
