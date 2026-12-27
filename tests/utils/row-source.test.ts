// @vitest-environment node
import { createRowSource } from "../../src/utils/row-source.js";

type Row = { id: number };
type Answer = Row[] | { items: Row[]; total?: number };

/** A fetcher whose calls are answered by hand. */
function manual() {
  const calls: {
    start: number;
    end: number;
    signal: AbortSignal;
    resolve: (answer: Answer) => void;
    reject: (error: unknown) => void;
  }[] = [];
  const fetcher = (
    { start, end }: { start: number; end: number },
    { signal }: { signal: AbortSignal },
  ) =>
    new Promise<Answer>((resolve, reject) => {
      calls.push({ start, end, signal, resolve, reject });
    });
  return { calls, fetcher };
}

const items = (start: number, end: number) =>
  Array.from({ length: end - start }, (_, i) => ({ id: start + i }));

const flush = () => vi.advanceTimersByTimeAsync(0);

describe("createRowSource", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("fetches the pages of a range, the first at once", async () => {
    const { calls, fetcher } = manual();
    const source = createRowSource<Row>(fetcher, { total: 1000, pageSize: 10 });
    source.subscribe(() => {});

    source.request({ startRow: 0, endRow: 14 });
    expect(calls.map(({ start, end }) => [start, end])).toEqual([
      [0, 10],
      [10, 20],
    ]);
    expect(source.get().loading).toBe(true);

    const before = source.get().rows;
    calls[1].resolve(items(10, 20));
    await flush();
    const { rows, loading } = source.get();
    expect(rows[10]).toEqual({ id: 10 });
    expect(0 in rows).toBe(false);
    expect(rows).toHaveLength(1000);
    expect(rows).not.toBe(before);
    expect(loading).toBe(true);
  });

  it("waits for the scroll to settle, and aborts pages that left the view", () => {
    const { calls, fetcher } = manual();
    const source = createRowSource<Row>(fetcher, { total: 1000, pageSize: 10 });
    source.subscribe(() => {});

    source.request({ startRow: 0, endRow: 9 });
    source.request({ startRow: 300, endRow: 309 });
    vi.advanceTimersByTime(100);
    source.request({ startRow: 500, endRow: 509 });
    vi.advanceTimersByTime(119);
    expect(calls).toHaveLength(1);
    vi.advanceTimersByTime(1);

    expect(calls.map(({ start }) => start)).toEqual([0, 500]);
    expect(calls[0].signal.aborted).toBe(true);
    expect(calls[1].signal.aborted).toBe(false);
  });

  it("takes the total from an answer", async () => {
    const { calls, fetcher } = manual();
    const source = createRowSource<Row>(fetcher, { pageSize: 10 });
    source.subscribe(() => {});
    expect(source.get().total).toBe(10);

    source.request({ startRow: 0, endRow: 9 });
    calls[0].resolve({ items: items(0, 10), total: 25 });
    await flush();
    expect(source.get().total).toBe(25);
    expect(source.get().rows).toHaveLength(25);

    source.request({ startRow: 20, endRow: 24 });
    vi.runAllTimers();
    expect(calls[1]).toMatchObject({ start: 20, end: 25 });
  });

  it("asks for a failed page again on retry, or when people return to it", async () => {
    const { calls, fetcher } = manual();
    const source = createRowSource<Row>(fetcher, { total: 100, pageSize: 10 });
    source.subscribe(() => {});
    const error = new Error("503");

    source.request({ startRow: 0, endRow: 9 });
    calls[0].reject(error);
    await flush();
    expect(source.get()).toMatchObject({ failed: true, loading: false, error });

    // Still in view: no request of its own accord.
    source.request({ startRow: 1, endRow: 9 });
    vi.runAllTimers();
    expect(calls).toHaveLength(1);

    source.retry();
    expect(calls).toHaveLength(2);
    expect(source.get()).toMatchObject({ failed: false, error: undefined });
    calls[1].reject(error);
    await flush();

    source.request({ startRow: 50, endRow: 59 });
    vi.runAllTimers();
    source.request({ startRow: 0, endRow: 9 });
    vi.runAllTimers();
    expect(calls.map(({ start }) => start)).toEqual([0, 0, 50, 0]);
  });

  it("drops the rows on refresh, and the answers from before it", async () => {
    const { calls, fetcher } = manual();
    const source = createRowSource<Row>(fetcher, { total: 100, pageSize: 10 });
    source.subscribe(() => {});
    source.request({ startRow: 0, endRow: 19 });
    calls[0].resolve(items(0, 10));
    await flush();

    source.refresh();
    expect(0 in source.get().rows).toBe(false);
    calls[1].resolve(items(10, 20));
    await flush();
    expect(10 in source.get().rows).toBe(false);
    expect(calls.map(({ start }) => start)).toEqual([0, 10, 0, 10]);
  });

  it("asks for a short page again once there are more rows", async () => {
    const { calls, fetcher } = manual();
    const source = createRowSource<Row>(fetcher, { total: 25, pageSize: 10 });
    source.subscribe(() => {});
    source.request({ startRow: 0, endRow: 24 });
    calls[2].resolve(items(20, 25));
    calls[1].resolve(items(10, 20));
    calls[0].resolve({ items: items(0, 10), total: 28 });
    await flush();

    source.request({ startRow: 25, endRow: 27 });
    vi.runAllTimers();
    expect(calls).toHaveLength(4);
    expect(calls[3]).toMatchObject({ start: 20, end: 28 });
  });

  it("takes rows out, and still loads the missing ones of a copy", async () => {
    const { calls, fetcher } = manual();
    const source = createRowSource<Row>(fetcher, { total: 100, pageSize: 10 });
    source.subscribe(() => {});
    source.request({ startRow: 0, endRow: 9 });
    calls[0].resolve(items(0, 10));
    await flush();

    source.update((rows) => [...rows.slice(0, 3), ...rows.slice(4)]);
    expect(source.get().total).toBe(99);

    source.request({ startRow: 40, endRow: 49 });
    vi.runAllTimers();
    expect(calls.map(({ start }) => start)).toEqual([0, 40]);
  });

  it("asks the server again after an answer with no rows", async () => {
    const { calls, fetcher } = manual();
    const source = createRowSource<Row>(fetcher, { pageSize: 10 });
    source.subscribe(() => {});
    source.request({ startRow: 0, endRow: 9 });
    calls[0].resolve({ items: [], total: 0 });
    await flush();
    expect(source.get().total).toBe(0);

    source.refresh();
    expect(source.get().total).toBe(10);
    calls[1].resolve({ items: items(0, 10), total: 30 });
    await flush();
    expect(source.get()).toMatchObject({ total: 30, loading: false });
  });

  it("asks again for the pages under way when the number of rows changes", async () => {
    const { calls, fetcher } = manual();
    const source = createRowSource<Row>(fetcher, { total: 100, pageSize: 10 });
    source.subscribe(() => {});
    source.request({ startRow: 0, endRow: 19 });
    calls[0].resolve(items(0, 10));
    await flush();

    source.update((rows) => [...rows.slice(0, 3), ...rows.slice(4)]);
    expect(calls[1].signal.aborted).toBe(true);
    calls[1].resolve({ items: items(10, 20), total: 100 });
    await flush();
    expect(source.get().total).toBe(99);
    expect(source.get().rows[10]).toBeUndefined();
    expect(calls.map(({ start }) => start)).toEqual([0, 10, 0, 10]);
  });

  it("aborts when the last subscriber leaves", () => {
    const { calls, fetcher } = manual();
    const source = createRowSource<Row>(fetcher, { total: 100 });
    const unsubscribe = source.subscribe(() => {});
    source.request({ startRow: 0, endRow: 9 });
    source.request({ startRow: 60, endRow: 69 });

    unsubscribe();
    vi.runAllTimers();
    expect(calls).toHaveLength(1);
    expect(calls[0].signal.aborted).toBe(true);
    expect(source.get().loading).toBe(false);
  });
});
