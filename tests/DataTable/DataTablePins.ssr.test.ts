// @vitest-environment node

import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
import { renderSSR } from "../utils/ssr";

const headers = [
  { key: "site", value: "Site", group: "Where" },
  { key: "city", value: "City", group: "Where", columnPinned: "start" },
  { key: "id", value: "Order", width: "8rem", columnPinned: "start" },
  { key: "actions", empty: true, columnMenu: true, columnPinned: "end" },
] as const;

describe("DataTable pinned columns", () => {
  it("renders cells, offsets and headings in place before hydration", () => {
    const { document } = renderSSR(DataTable, {
      headers,
      rows: [{ id: "a", site: "North", city: "Oslo" }],
      expandable: true,
      columnWidths: { city: 120 },
    });

    expect(
      [...document.querySelectorAll("tbody tr[data-row] td")]
        .map((td) => td.textContent?.trim())
        .join(),
    ).toBe(",Oslo,a,North,");
    expect(document.querySelector("table")?.getAttribute("style")).toContain(
      "--ccs-pinned-start-2: calc(2.5rem + 120px)",
    );
    expect(
      [...document.querySelectorAll("tr[data-row] > *")].map((cell) =>
        cell.className.match(/(?<=pinned-)\w+(-edge)?/g)?.pop(),
      ),
    ).toEqual(["start", "start", "start-edge", undefined, "end-edge"]);
    // A heading can't cover one column that is pinned and one that scrolls.
    expect(document.querySelectorAll("th[scope=colgroup]")).toHaveLength(2);
  });
});
