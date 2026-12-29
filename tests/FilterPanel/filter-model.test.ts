// @vitest-environment node
import type { DataTableFilter } from "carbon-components-svelte/DataTable/column-filters.js";
import {
  chosenOptions,
  defineFacets,
  deriveFacetOptions,
  facetCounts,
  filterRecords,
  filtersFromSearchParams,
  filtersToSearchParams,
} from "carbon-components-svelte/FilterPanel/filter-model.js";

const FACETS = defineFacets([
  { key: "bank", label: "Bank", type: "list" },
  { key: "marks", label: "Marks", type: "list", match: "all" },
  { key: "amount", label: "Amount", type: "number", edges: [0, 10, 100, 1000] },
  { key: "sent", label: "Sent", type: "date" },
  {
    key: "type",
    label: "Type",
    type: "tree",
    options: [
      {
        value: "euro",
        label: "Euro area",
        children: [{ value: "sepa" }, { value: "instant" }],
      },
      { value: "swift" },
    ],
  },
]);

const RECORDS = [
  { bank: "Norte", marks: ["urgent"], amount: 5, type: "sepa", open: true },
  { bank: "Norte", marks: ["urgent", "pay"], amount: 50, type: "instant" },
  { bank: "Polder", marks: ["pay"], amount: 500, type: "swift", open: true },
  { bank: "Polder", marks: [], amount: 5000, type: "sepa" },
  { bank: "Lumière", marks: ["urgent"], amount: 7, type: "swift" },
];

const eq = (key: string, ...values: Array<string | boolean>) =>
  ({ key, op: "eq", values }) as DataTableFilter;

describe("facetCounts", () => {
  it("counts each option with the filters of the other facets on", () => {
    const { total, counts } = facetCounts(RECORDS, FACETS, [
      eq("bank", "Norte"),
      eq("type", "sepa", "instant"),
    ]);

    expect(total).toBe(2);
    // Of the three euro payments, whatever their bank.
    expect(counts.bank).toEqual({ Norte: 2, Polder: 1 });
    // Of the two to Norte, whatever their type.
    expect(counts.type).toEqual({ euro: 2, sepa: 1, instant: 1 });
    expect(counts.amount).toEqual({ 0: 1, 10: 1 });
    expect(counts).not.toHaveProperty("sent");
  });

  it("counts what is above the last edge in the last bar", () => {
    const { counts } = facetCounts(RECORDS, FACETS, []);
    expect(counts.amount).toEqual({ 0: 2, 10: 1, 100: 2 });
  });

  it("narrows a facet that needs all its values by its own filters", () => {
    const { counts } = facetCounts(RECORDS, FACETS, [eq("marks", "urgent")]);
    expect(counts.marks).toEqual({ urgent: 3, pay: 1 });
  });

  it("follows a filter that no facet shows", () => {
    const { total, counts } = facetCounts(RECORDS, FACETS, [eq("open", true)]);
    expect(total).toBe(2);
    expect(counts.bank).toEqual({ Norte: 1, Polder: 1 });
  });

  it("agrees with filterRecords for a negated filter and two for one facet", () => {
    const filters: DataTableFilter[] = [
      { ...eq("bank", "Lumière"), negated: true },
      { key: "amount", op: "gte", values: [10] },
      { key: "amount", op: "lte", values: [600] },
    ];
    const found = filterRecords(RECORDS, FACETS, filters);
    expect(found.map(({ amount }) => amount)).toEqual([50, 500]);
    expect(facetCounts(RECORDS, FACETS, filters).total).toBe(2);
  });

  it("puts a Date on the reader's day", () => {
    const late = { sent: new Date(2026, 11, 18, 23, 30) };
    const day: DataTableFilter = {
      key: "sent",
      op: "between",
      values: ["2026-12-18", "2026-12-18"],
    };
    expect(filterRecords([late], FACETS, [day])).toEqual([late]);
  });
});

it("reads options from the records, the most common first", () => {
  const [bank] = deriveFacetOptions(RECORDS, FACETS);
  expect(bank).toMatchObject({
    options: [{ value: "Norte" }, { value: "Polder" }, { value: "Lumière" }],
  });
});

it("names a branch for all its options, and keeps a value without one", () => {
  const options = FACETS[4].options;
  expect(
    chosenOptions(options, ["sepa", "instant", "wire"]).map(
      ({ label }) => label,
    ),
  ).toEqual(["Euro area", "wire"]);
  expect(chosenOptions(options, ["sepa"])).toEqual([
    { label: "sepa", values: ["sepa"] },
  ]);
});

describe("filters in an address", () => {
  it.each<[string, DataTableFilter[]]>([
    ["bank=Norte&bank=Polder", [eq("bank", "Norte", "Polder")]],
    ["marks=urgent&marks=pay", [eq("marks", "urgent"), eq("marks", "pay")]],
    ["amount=10..50", [{ key: "amount", op: "between", values: [10, 50] }]],
    ["amount=1.5..", [{ key: "amount", op: "gte", values: [1.5] }]],
    ["sent=..2026-12-18", [{ key: "sent", op: "lte", values: ["2026-12-18"] }]],
    ["-bank=Norte", [{ ...eq("bank", "Norte"), negated: true }]],
    ["bank.contains=nor", [{ key: "bank", op: "contains", values: ["nor"] }]],
  ])("reads and writes %s", (text, filters) => {
    expect(filtersFromSearchParams(FACETS, text)).toEqual(filters);
    expect(String(filtersToSearchParams(FACETS, filters))).toBe(text);
  });

  it("keeps a value that no option has, and leaves out what is no number or day", () => {
    expect(
      filtersFromSearchParams(
        FACETS,
        "type=wire&amount=10..much&sent=2026-13-01..&page=2",
      ),
    ).toEqual([eq("type", "wire")]);
  });

  it("gives a value the type of its option, and leaves out other names", () => {
    const facets = defineFacets([
      {
        key: "open",
        label: "Open",
        type: "list",
        options: [{ value: true, label: "Yes" }],
      },
    ]);
    const filters = filtersFromSearchParams(facets, "f.open=true&open=false", {
      prefix: "f.",
    });
    expect(filters).toEqual([eq("open", true)]);
    expect(
      String(
        filtersToSearchParams(facets, [...filters, eq("bank", "Norte")], {
          prefix: "f.",
        }),
      ),
    ).toBe("f.open=true");
  });
});
