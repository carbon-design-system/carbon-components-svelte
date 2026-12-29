// @vitest-environment node
import { defineFacets } from "carbon-components-svelte/FilterPanel/filter-model.js";
import {
  filtersFromText,
  filtersToText,
} from "carbon-components-svelte/TokenSearch/filters-text.js";
import { suggestAt } from "carbon-components-svelte/TokenSearch/token-suggest.js";
import {
  facetWords,
  parseText,
} from "carbon-components-svelte/TokenSearch/token-text.js";

const facets = defineFacets([
  {
    key: "status",
    label: "Status",
    type: "list",
    options: [
      { value: "p", label: "In progress" },
      { value: "f", label: "Failed" },
      { value: "h", label: "Held" },
    ],
  },
  {
    key: "region",
    label: "Region",
    type: "list",
    options: [{ value: "Zürich" }, { value: "London" }],
  },
  { key: "cost", label: "Cost", type: "number" },
  { key: "due", label: "Due", type: "date" },
  {
    key: "type",
    label: "Type",
    type: "tree",
    options: [
      {
        value: "euro",
        label: "Euro area",
        children: [
          { value: "sepa", label: "SEPA" },
          { value: "instant", label: "Instant" },
        ],
      },
    ],
  },
]);
const words = facetWords(facets);
const now = new Date(2026, 2, 31);
const read = (text: string) => filtersFromText(facets, text, { now });
const fixes = (text: string) =>
  parseText(text, words, now).problems.map(({ code, fix }) => [code, fix]);

describe("filters in a text", () => {
  it.each([
    [
      "a comma is or",
      "status:in-progress,held printer",
      [{ key: "status", op: "eq", values: ["p", "h"] }],
      "printer",
    ],
    [
      "a value with accents and capitals",
      "region:zurich",
      [{ key: "region", op: "eq", values: ["Zürich"] }],
      "",
    ],
    [
      "a minus is not",
      "-status:held",
      [{ key: "status", op: "eq", values: ["h"], negated: true }],
      "",
    ],
    [
      "a branch of a tree",
      "type:euro-area",
      [{ key: "type", op: "eq", values: ["sepa", "instant"] }],
      "",
    ],
    [
      "a range",
      "cost:10..50",
      [{ key: "cost", op: "between", values: [10, 50] }],
      "",
    ],
  ])("reads %s, and writes it back", (_, text, filters, query) => {
    expect(read(text)).toEqual({ filters, query });
    const again = filtersToText(facets, filters as never, query);
    expect(read(again)).toEqual({ filters, query });
  });

  it("tells options apart that differ by a mark", () => {
    const kinds = defineFacets([
      {
        key: "kind",
        label: "Kind",
        type: "list",
        options: [
          { value: "ka", label: "カス" },
          { value: "ga", label: "ガス" },
        ],
      },
    ]);

    expect(filtersFromText(kinds, "kind:ガス").filters).toEqual([
      { key: "kind", op: "eq", values: ["ga"] },
    ]);

    const text = "kind:カス,";
    const suggestions = suggestAt(text, text.length, facetWords(kinds), {
      limit: 5,
      dateText: (id) => id,
    });
    expect(suggestions?.rows.map(({ id }) => id)).toEqual(["ga"]);
  });

  it.each(["Re: invoice 12", "http://a.b/c"])("keeps %s as text", (text) => {
    expect(read(text)).toEqual({ filters: [], query: text });
    expect(fixes(text)).toEqual([]);
  });

  it("keeps a filter in quotes as text", () => {
    expect(read('"status:held" x').filters).toEqual([]);
  });

  it("ends a month back on the last day of a shorter month", () => {
    expect(read("due:@today-1m").filters).toEqual([
      { key: "due", op: "eq", values: ["2026-02-28"] },
    ]);
  });

  it.each([
    ["status:fialed a", "unknownValue", "status:failed a"],
    ["regoin:london a", "unknownFilter", "region:london a"],
    ["region:london OR region:zurich", "commaIsOr", "region:london,zurich"],
    ["cost:<50", "notNumber", "cost:..50"],
    ["status:", "missingValue", undefined],
  ])("doesn't filter by %s, and corrects it", (text, code, fix) => {
    expect(fixes(text)).toEqual([[code, fix]]);
    expect(read(text).filters.filter(({ key }) => key !== "region")).toEqual(
      [],
    );
  });
});
