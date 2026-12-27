// Windowing for the list boxes, DataTable, TreeView and VirtualList. The sweep
// checks that the cost stays flat as the item count grows.
import { group, range, task } from "ostia";
import { virtualize } from "../src/utils/virtualize.js";

type Item = { id: number };

function buildItems(count: number): Item[] {
  return Array.from({ length: count }, (_, i) => ({ id: i }));
}

group("virtualize(), mid-scroll", () => {
  for (const size of range(100, 100_000)) {
    const items = buildItems(size);
    const scrollTop = Math.floor((size * 40) / 2);
    task(`${size} items`, () =>
      virtualize({
        items,
        itemHeight: 40,
        containerHeight: 300,
        scrollTop,
        threshold: 100,
      }),
    );
  }
});

// Realistic hot path: virtualize() runs on every scroll event, not once.
// Simulates a scrollbar drag across a 10k-item list.
{
  const items = buildItems(10_000);
  const totalHeight = items.length * 40;
  const positions = Array.from({ length: 500 }, (_, i) =>
    Math.floor((i / 500) * totalHeight),
  );

  task("virtualize(), 10k items, 500 scroll positions", () => {
    for (const scrollTop of positions) {
      virtualize({
        items,
        itemHeight: 40,
        containerHeight: 300,
        scrollTop,
        threshold: 100,
      });
    }
  });
}

// The measured path (`wrapOptions` turns it on) searches prefix sums that each
// call rebuilds. gc: they are allocated anew (see contributing/performance.md).

// Varied, so the binary search is not degenerate: a plain 40px list would
// make every prefix sum uniform and the search land in one step.
function buildHeights(count: number): number[] {
  return Array.from({ length: count }, (_, i) => 32 + ((i * 17) % 96));
}

group(
  "virtualize() measured, mid-scroll",
  () => {
    for (const size of range(100, 100_000)) {
      const items = buildItems(size);
      const heights = buildHeights(size);
      const scrollTop = Math.floor(
        heights.reduce((total, height) => total + height, 0) / 2,
      );
      task(`${size} items`, () =>
        virtualize({
          items,
          itemHeight: 40,
          containerHeight: 300,
          scrollTop,
          threshold: 100,
          measured: true,
          heights,
        }),
      );
    }
  },
  { gc: true },
);

// The measured counterpart of the scrollbar drag above.
{
  const items = buildItems(10_000);
  const heights = buildHeights(10_000);
  const totalHeight = heights.reduce((total, height) => total + height, 0);
  const positions = Array.from({ length: 500 }, (_, i) =>
    Math.floor((i / 500) * totalHeight),
  );

  task(
    "virtualize() measured, 10k items, 500 scroll positions",
    () => {
      for (const scrollTop of positions) {
        virtualize({
          items,
          itemHeight: 40,
          containerHeight: 300,
          scrollTop,
          threshold: 100,
          measured: true,
          heights,
        });
      }
    },
    { gc: true },
  );
}
