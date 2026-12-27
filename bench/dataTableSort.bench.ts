// DataTable's default comparator, over a whole sort.
import { group, range, task } from "ostia";
import {
  compareValues,
  resolvePath,
} from "../src/DataTable/data-table-utils.js";
import { buildRows } from "./fixtures/rows";

// gc: each call copies the rows (see contributing/performance.md).

// The flat key takes resolvePath's fast path and a numeric compare; the
// nested one its split and path cache, then a localeCompare.
for (const [name, key] of [
  ["flat numeric", "age"],
  ["nested string", "contact.company"],
]) {
  group(
    `DataTable sort, ${name} key`,
    () => {
      for (const size of range(100, 10_000)) {
        const rows = buildRows(size);
        task(`${size} rows`, () =>
          [...rows].sort((a, b) =>
            compareValues(resolvePath(a, key), resolvePath(b, key), true),
          ),
        );
      }
    },
    { gc: true },
  );
}
