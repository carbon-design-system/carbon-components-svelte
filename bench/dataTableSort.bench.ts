// DataTable's default comparator, over a whole sort.
import { group, range, task } from "ostia";
import {
  compareValues,
  resolvePath,
} from "../src/DataTable/data-table-utils.js";
import { buildRows } from "./fixtures/rows";

// gc: each call copies the rows (see contributing/performance.md).

// Flat numeric key: resolvePath's `path in object` fast path, compareValues'
// numeric fast path.
group(
  "DataTable sort, flat numeric key",
  () => {
    for (const size of range(100, 10_000)) {
      const rows = buildRows(size);
      task(`${size} rows`, () =>
        [...rows].sort((a, b) => {
          const itemA = resolvePath(a, "age");
          const itemB = resolvePath(b, "age");
          return compareValues(itemA, itemB, true);
        }),
      );
    }
  },
  { gc: true },
);

// Nested string key: exercises resolvePath's split + path-cache lookup and
// compareValues' localeCompare path — the more expensive combination.
group(
  "DataTable sort, nested string key",
  () => {
    for (const size of range(100, 10_000)) {
      const rows = buildRows(size);
      task(`${size} rows`, () =>
        [...rows].sort((a, b) => {
          const itemA = resolvePath(a, "contact.company");
          const itemB = resolvePath(b, "contact.company");
          return compareValues(itemA, itemB, true);
        }),
      );
    }
  },
  { gc: true },
);
