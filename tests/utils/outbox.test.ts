import { get } from "svelte/store";
import type {
  Outbox,
  OutboxItem,
  OutboxOptions,
} from "../../src/utils/outbox.js";
import { createOutbox } from "../../src/utils/outbox.js";

/** A server the test answers by hand. */
function deferredSend() {
  const calls: Array<{
    value: string;
    key: string;
    resolve: () => void;
    reject: (error: Error) => void;
  }> = [];
  const send = (value: string, { key }: { key: string }) =>
    new Promise<void>((resolve, reject) => {
      calls.push({ value, key, resolve, reject });
    });
  return { send, calls };
}

/** Storage that copies, as IndexedDB does. */
function storage(items: OutboxItem<string>[] = []) {
  const disk = { items, full: false };
  return {
    disk,
    load: () => Promise.resolve(structuredClone(disk.items)),
    save: (next: ReadonlyArray<OutboxItem<string>>) => {
      if (disk.full) return Promise.reject(new Error("Disk full"));
      disk.items = structuredClone([...next]);
      return Promise.resolve();
    },
  };
}

const created: Outbox<string>[] = [];
function make(
  send: Parameters<typeof createOutbox<string>>[0],
  options?: OutboxOptions<string>,
) {
  const outbox = createOutbox<string>(send, options);
  created.push(outbox);
  return outbox;
}

const settle = (ms = 0) => vi.advanceTimersByTimeAsync(ms);
const states = (outbox: Outbox<string>) =>
  get(outbox).items.map((item) => `${item.value}: ${item.state}`);
const lost = () => new TypeError("Failed to fetch");

describe("createOutbox", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    for (const outbox of created.splice(0)) outbox.destroy();
    vi.useRealTimers();
  });

  it("sends one at a time, in order, and goes on after a refusal", async () => {
    const { send, calls } = deferredSend();
    const outbox = make(send, {
      isRejected: (error) => !(error instanceof TypeError),
    });
    outbox.add("rent");
    outbox.add("wages");
    await settle();
    expect(states(outbox)).toEqual(["rent: sending", "wages: waiting"]);
    expect(calls).toHaveLength(1);

    calls[0].reject(new Error("Account closed"));
    await settle();
    expect(get(outbox).items[0]).toMatchObject({
      state: "rejected",
      reason: "Account closed",
    });
    calls[1].resolve();
    await settle();
    expect(states(outbox)).toEqual(["rent: rejected", "wages: done"]);
    expect(get(outbox).counts).toMatchObject({ rejected: 1, done: 1 });
  });

  it("asks what happened before anything goes out again", async () => {
    const { send, calls } = deferredSend();
    const server: { answer?: "missing" } = {};
    const check = vi.fn(() => server.answer);
    const outbox = make(send, { check });
    const key = outbox.add("rent");
    outbox.add("wages");
    await settle();
    calls[0].reject(lost());
    await settle();
    expect(states(outbox)).toEqual(["rent: unknown", "wages: waiting"]);

    // Adding doesn't cut the wait short: the server may still be at work.
    outbox.add("tax");
    await settle();
    expect(check).not.toHaveBeenCalled();
    await settle(1000);
    expect(check).toHaveBeenCalledWith(key, "rent");
    await settle(1999);
    expect(check).toHaveBeenCalledTimes(1);
    expect(calls).toHaveLength(1);

    server.answer = "missing";
    await settle(1);
    expect(calls[1]).toMatchObject({ value: "rent", key });
  });

  it("sends a missing item less and less often while it breaks off", async () => {
    const start = Date.now();
    const times: number[] = [];
    const outbox = make(
      () => {
        times.push(Date.now() - start);
        return Promise.reject(lost());
      },
      { check: () => "missing" },
    );
    outbox.add("rent");
    await settle(16_000);
    expect(times).toEqual([0, 1000, 3000, 7000, 15_000]);
  });

  it("follows the browser's connection while somebody reads it", async () => {
    const onLine = vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
    const go = (online: boolean) => {
      onLine.mockReturnValue(online);
      window.dispatchEvent(new Event(online ? "online" : "offline"));
    };
    const outbox = make(deferredSend().send);
    const seen: boolean[] = [];
    const stop = outbox.subscribe(({ online }) => {
      if (seen.at(-1) !== online) seen.push(online);
    });
    go(false);
    outbox.remove(outbox.add("rent"));
    await settle();
    go(true);
    expect(seen).toEqual([true, false, true]);

    stop();
    go(false);
    expect(get(outbox).online).toBe(false);
    onLine.mockRestore();
  });

  it("stops at an item with no answer until somebody settles it", async () => {
    const { send, calls } = deferredSend();
    const outbox = make(send);
    const key = outbox.add("rent");
    outbox.add("wages");
    await settle();
    calls[0].reject(lost());
    await settle(60_000);
    outbox.release(key);
    outbox.remove(key);
    outbox.retry();
    await settle();
    expect(states(outbox)).toEqual(["rent: unknown", "wages: waiting"]);

    outbox.settle(key, "done");
    await settle();
    expect(states(outbox)).toEqual(["rent: done", "wages: sending"]);
    expect(calls).toHaveLength(2);
  });

  it("holds an item until it is released, once", async () => {
    const { send, calls } = deferredSend();
    const outbox = make(send, {
      hold: (value) => value === "house" && "limit",
    });
    const key = outbox.add("house");
    await settle();
    expect(get(outbox).items[0]).toMatchObject({
      state: "held",
      reason: "limit",
    });
    outbox.release(key);
    await settle();
    calls[0].resolve();
    await settle();
    outbox.release(key);
    await settle();
    expect(states(outbox)).toEqual(["house: done"]);
    expect(calls).toHaveLength(1);
  });

  it("waits for the connection", async () => {
    const { send, calls } = deferredSend();
    const outbox = make(send);
    outbox.setOnline(false);
    outbox.add("rent");
    await settle();
    expect(calls).toHaveLength(0);
    expect(get(outbox).online).toBe(false);
    outbox.setOnline(true);
    await settle();
    expect(calls).toHaveLength(1);
  });

  it("stores an item before it goes out, or doesn't send it", async () => {
    const { send, calls } = deferredSend();
    const { disk, load, save } = storage();
    const outbox = make(send, { load, save, check: () => undefined });
    disk.full = true;
    outbox.add("rent");
    await settle();
    expect(calls).toHaveLength(0);
    expect(get(outbox)).toMatchObject({ error: { message: "Disk full" } });
    expect(states(outbox)).toEqual(["rent: waiting"]);

    disk.full = false;
    outbox.retry();
    await settle();
    expect(calls).toHaveLength(1);
    expect(get(outbox).error).toBeUndefined();
    expect(disk.items[0].state).toBe("sending");

    // The page closes now, and opens again.
    const next = make(vi.fn(), { load, save, name: "after a reload" });
    await settle();
    expect(states(next)).toEqual(["rent: unknown"]);
  });

  it("doesn't call an item sent when that couldn't be stored", async () => {
    const { send, calls } = deferredSend();
    const { disk, load, save } = storage();
    const outbox = make(send, { load, save });
    outbox.setOnline(false);
    outbox.add("rent");
    await settle();
    disk.full = true;
    outbox.setOnline(true);
    await settle();
    disk.full = false;
    outbox.retry();
    await settle();
    expect(states(outbox)).toEqual(["rent: sending"]);
    expect(calls).toHaveLength(1);
  });

  it("asks before the page closes only while something would be lost", async () => {
    const unload = () => {
      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    const { send, calls } = deferredSend();
    const outbox = make(send, storage());
    outbox.setOnline(false);
    outbox.add("rent");
    await settle();
    expect(unload()).toBe(false);
    outbox.setOnline(true);
    await settle();
    expect(unload()).toBe(true);
    calls[0].resolve();
    await settle();
    expect(unload()).toBe(false);
  });

  describe("in two tabs", () => {
    beforeEach(() => {
      const queues = new Map<string, Promise<unknown>>();
      vi.stubGlobal(
        "navigator",
        Object.create(navigator, {
          onLine: { value: true },
          locks: {
            value: {
              request: (name: string, work: () => Promise<void>) => {
                const turn = (queues.get(name) ?? Promise.resolve()).then(work);
                queues.set(
                  name,
                  turn.catch(() => {}),
                );
                return turn;
              },
            },
          },
        }),
      );
    });

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it("sends each item once and keeps what both add", async () => {
      const { send, calls } = deferredSend();
      const { disk, load, save } = storage();
      const one = make(send, { load, save, name: "tabs" });
      const two = make(send, { load, save, name: "tabs" });
      await settle();
      one.add("rent");
      two.add("wages");
      await settle();
      expect(calls.map((call) => call.value)).toEqual(["rent"]);
      two.retry();
      await settle();
      expect(calls).toHaveLength(1);

      calls[0].resolve();
      await settle();
      calls[1].resolve();
      await settle();
      expect(calls.map((call) => call.value)).toEqual(["rent", "wages"]);
      expect(disk.items.map((item) => item.state)).toEqual(["done", "done"]);
    });

    it("waits a second before either tab asks what happened", async () => {
      const { send, calls } = deferredSend();
      const { load, save } = storage();
      const check = vi.fn(() => "done" as const);
      const options = { load, save, check, name: "tabs-wait" };
      const one = make(send, options);
      make(send, options);
      await settle();
      one.add("rent");
      await settle();
      calls[0].reject(lost());
      await settle(999);
      expect(check).not.toHaveBeenCalled();
      await settle(1);
      expect(check).toHaveBeenCalledTimes(1);
    });
  });
});
