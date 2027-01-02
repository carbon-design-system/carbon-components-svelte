/** What the search menu opens on Enter, when it is a name or a page. */
import SEARCH_INDEX from "../src/SEARCH_INDEX.json";
import SEARCH_NAMES from "../src/SEARCH_NAMES.json";
import { createSearch } from "../src/search";
import { type CompactPage, expandSearchIndex } from "../src/search-index";
import {
  type CompactNames,
  createNameSearch,
  isNameFirst,
} from "../src/search-names";
import { carbonAlias } from "./bun-plugins";

Bun.plugin(carbonAlias);
const { SEARCH_TOKENS } = await import("../src/search-tokens");

/** Query, the first row's text, and a part of the text beside it. */
const CASES: [query: string, first: string, detail?: string][] = [
  ["selectedIds", "selectedIds"],
  ["bind:selectedIds", "selectedIds"],
  ["bind:selectedIds={ids}", "selectedIds"],
  ["on:click:row", "on:click:row", "DataTable"],
  ["DataTable on:click:row", "on:click:row", "DataTable"],
  ["datatable selectedIds", "selectedRowIds", "DataTable"],
  ["modal size prop", "size", "Modal, "],
  ["#0f62fe", "background-brand", "#0f62fe"],
  ["#0F62FE", "background-brand", "#0f62fe"],
  ["#fff", "background", "#ffffff in White"],
  ["ui-01", "layer-01", "was ui-01"],
  ["--cds-ui-01", "layer-01", "was ui-01"],
  ["interactive-01", "background-brand", "was interactive-01"],
  ["var(--cds-layer-01)", "layer-01"],
  ["$layer-01", "layer-01"],
  ["$carbon--spacing-05", "spacing-05"],
  ["16px", "body-compact-02"],
  ["error token", "text-error"],
  ["trash icon", "TrashCan"],
  ["gear", "Settings"],
  ['import Edit from "carbon-icons-svelte/lib/Edit.svelte";', "Edit"],
  // Plain words open a page.
  ["popup", "Dialog"],
  ["datatabel", "DataTable"],
  ["button", "Button"],
  ["ComboBox", "ComboBox"],
  ["table", "DataTable"],
  ["date", "DatePicker"],
  ["theme", "Theme"],
  ["error", "ErrorSummary"],
  ["size", "SidePanel"],
  ["error message", "MessageSequence"],
  ["icon button", "TooltipIcon"],
];

const search = createSearch(expandSearchIndex(SEARCH_INDEX as CompactPage[]));
const searchNames = createNameSearch(
  SEARCH_NAMES as unknown as CompactNames,
  SEARCH_TOKENS,
);

const misses: string[] = [];
for (const [query, first, detail = ""] of CASES) {
  const pages = search(query);
  const found = searchNames(query, "white");
  const name = found.groups[0]?.hits[0];
  const page = pages.find((result) => result.isComponent) ?? pages[0];
  const row =
    isNameFirst(found, pages, query) || !page
      ? name
      : { text: page.text, detail: "" };
  if (row?.text !== first || !row.detail.includes(detail)) {
    misses.push(
      `  ${JSON.stringify(query)}: ${row?.text ?? "none"} ${row?.detail ?? ""} (want ${first} ${detail})`,
    );
  }
}
console.log(`${CASES.length - misses.length}/${CASES.length} names pass`);
if (misses.length > 0) {
  console.log(misses.join("\n"));
  process.exitCode = 1;
}
