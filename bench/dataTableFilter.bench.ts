// DataTable's default search predicate, which runs over every row on each
// keystroke.
import { group, range, task } from "ostia";
import { resolvePath } from "../src/DataTable/data-table-utils.js";
import { buildRows } from "./fixtures/rows";

// gc: each call allocates a new array (see contributing/performance.md).

// Few matches: only "Row 7" matches the search term "row 7" (one exact row ID match).
group(
  "DataTable default filter, few matches",
  () => {
    for (const size of range(100, 10_000)) {
      const rows = buildRows(size);
      const keys = ["name", "age", "contact.company"];
      const value = "row 7";
      task(`${size} rows`, () =>
        rows.filter((row) =>
          keys.some((key) => {
            const v = resolvePath(row, key);
            return typeof v === "string" || typeof v === "number"
              ? `${v}`.toLowerCase().includes(value)
              : false;
          }),
        ),
      );
    }
  },
  { gc: true },
);

// Many matches: "acme" matches ~1/5 of rows via contact.company (COMPANIES[i % 5] cycles through "Acme" frequently).
group(
  "DataTable default filter, many matches",
  () => {
    for (const size of range(100, 10_000)) {
      const rows = buildRows(size);
      const keys = ["name", "age", "contact.company"];
      const value = "acme";
      task(`${size} rows`, () =>
        rows.filter((row) =>
          keys.some((key) => {
            const v = resolvePath(row, key);
            return typeof v === "string" || typeof v === "number"
              ? `${v}`.toLowerCase().includes(value)
              : false;
          }),
        ),
      );
    }
  },
  { gc: true },
);

// No matches: "zzzz" does not match any row field.
group(
  "DataTable default filter, no matches",
  () => {
    for (const size of range(100, 10_000)) {
      const rows = buildRows(size);
      const keys = ["name", "age", "contact.company"];
      const value = "zzzz";
      task(`${size} rows`, () =>
        rows.filter((row) =>
          keys.some((key) => {
            const v = resolvePath(row, key);
            return typeof v === "string" || typeof v === "number"
              ? `${v}`.toLowerCase().includes(value)
              : false;
          }),
        ),
      );
    }
  },
  { gc: true },
);
