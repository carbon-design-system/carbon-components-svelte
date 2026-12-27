// BoundedFifoCache backs DataTable's resolvePath cache. A set() at capacity
// evicts the oldest entry. One call costs more than the average over many, so
// both are timed.
import { group, range, task } from "ostia";
import { BoundedFifoCache } from "../src/utils/bounded-fifo-cache.js";

// Cache held at capacity (maxSize == size), so every set() past warmup
// evicts — the worst case for eviction cost, not the empty-cache case.
group("BoundedFifoCache set() at capacity, single call", () => {
  for (const size of range(100, 10_000)) {
    const cache = new BoundedFifoCache<number, number>(size);
    for (let i = 0; i < size; i++) cache.set(i, i);
    let next = size;
    task(`${size} maxSize`, () => cache.set(next++, next));
  }
});

const AMORTIZE_COUNT = 1000;

group(
  `BoundedFifoCache set() at capacity, amortized over ${AMORTIZE_COUNT} calls`,
  () => {
    for (const size of range(100, 10_000)) {
      const cache = new BoundedFifoCache<number, number>(size);
      for (let i = 0; i < size; i++) cache.set(i, i);
      let next = size;
      task(`${size} maxSize`, () => {
        for (let i = 0; i < AMORTIZE_COUNT; i++) cache.set(next++, next);
      });
    }
  },
);
