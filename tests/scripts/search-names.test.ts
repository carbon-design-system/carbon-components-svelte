// @vitest-environment node
import { createSearch, type SearchDocument } from "../../docs/src/search";
import {
  type CompactNames,
  createNameSearch,
  isNameFirst,
  type SearchToken,
} from "../../docs/src/search-names";

const names: CompactNames = {
  components: ["Button", "DataTable", "Modal", "ModalHeader"],
  pages: { ModalHeader: "ComposedModal" },
  types: ["string"],
  props: [
    ["label", 0, 3],
    ["resizable", -1, 1],
    ["selectedRowIds", -1, 1],
    ["size", -1, 0, 1, 2],
  ],
  events: [["click:row", -1, 1]],
  icons: "ButtonCentered Edit EditOff Settings TrashCan",
  renamed: { "ui-01": ["layer-01"] },
};

const inThemes = (white: string, g100: string) => ({
  white,
  g10: white,
  g80: g100,
  g90: g100,
  g100,
});
const tokens: SearchToken[] = [
  {
    name: "focus-inverse",
    group: "focus",
    colors: inThemes("#ffffff", "#0f62fe"),
  },
  { name: "layer-01", group: "layer", colors: inThemes("#f4f4f4", "#262626") },
  {
    name: "link-primary",
    group: "link",
    colors: inThemes("#0f62fe", "#78a9ff"),
  },
  { name: "spacing-05", group: "spacing", value: "16px", px: "16px" },
];

const pages: SearchDocument[] = ["Button", "DataTable", "Modal"].map(
  (name) => ({
    id: name,
    text: name,
    description: name,
    href: `/components/${name}`,
    isComponent: true,
  }),
);

const searchNames = createNameSearch(names, tokens);
const searchPages = createSearch(pages);

const find = (query: string, theme: "white" | "g100" = "white") =>
  searchNames(query, theme).groups.flatMap((group) => group.hits);
const texts = (query: string) => find(query).map((hit) => hit.text);
const isFirst = (query: string) =>
  isNameFirst(searchNames(query, "white"), searchPages(query), query);

describe("search names", () => {
  it("names a few components and opens the first one's API", () => {
    expect(find("size")[0]).toMatchObject({
      detail: "Button, DataTable and 1 more",
      href: "/components/Button#component-api",
    });
    expect(find("label")[0]).toMatchObject({
      detail: "ModalHeader · string",
      href: "/components/ComposedModal#component-api",
    });
  });

  it("puts the component of the query first", () => {
    for (const query of ["modal size", "size modal", "Modal size prop"]) {
      expect(find(query)[0]).toMatchObject({
        text: "size",
        detail: "Modal, Button and 1 more",
        href: "/components/Modal#component-api",
      });
    }
    expect(texts("data table selectedIds")).toEqual(["selectedRowIds"]);
  });

  it("drops names with the letters inside once others start with them", () => {
    expect(texts("size")).toEqual(["size"]);
    expect(texts("iza")).toEqual(["resizable"]);
  });

  it("finds a color in any form, the theme of the site first", () => {
    for (const query of ["#0f62fe", "#0F62FE", "#0f62f"]) {
      expect(texts(query)).toEqual(["link-primary", "focus-inverse"]);
    }
    expect(find("#0f62fe", "g100")[0]).toMatchObject({
      text: "focus-inverse",
      detail: "#0f62fe in Gray 80, Gray 90, Gray 100",
      color: "#0f62fe",
    });
    expect(texts("#FFF")).toEqual(["focus-inverse"]);
  });

  it("finds a token as it stands in css, and by its old name", () => {
    for (const query of [
      "layer-01",
      "$layer-01",
      "--cds-layer-01",
      "var(--cds-layer-01)",
      "var(--cds-layer-01, #fff)",
    ]) {
      expect(texts(query)).toEqual(["layer-01"]);
      expect(isFirst(query)).toBe(true);
    }
    expect(texts("$carbon--spacing-05")).toEqual(["spacing-05"]);
    expect(find("$ui-01")[0].detail).toBe("was ui-01 · #f4f4f4");
  });

  it("finds a token by its length", () => {
    expect(texts("16px")).toEqual(["spacing-05"]);
    expect(texts("1rem")).toEqual(["spacing-05"]);
  });

  it("finds an icon by another word, and by its import", () => {
    expect(texts("gear")).toEqual(["Settings"]);
    expect(texts("bin icon")).toEqual(["TrashCan"]);
    expect(
      texts('import Edit from "carbon-icons-svelte/lib/Edit.svelte";')[0],
    ).toBe("Edit");
  });

  it("finds a prop as it stands in markup", () => {
    for (const query of [
      "bind:selectedRowIds",
      "bind:selectedRowIds={ids}",
      "DataTable selectedRowIds={[1, 2]}",
    ]) {
      expect(texts(query)).toEqual(["selectedRowIds"]);
      expect(isFirst(query)).toBe(true);
    }
    expect(texts("on:click:row={open}")).toEqual(["on:click:row"]);
  });

  it("finds nothing for the members every object has", () => {
    for (const query of ["constructor", "__proto__", "toString", "valueOf"]) {
      expect(texts(query)).toEqual([]);
    }
  });

  it("goes above the pages only when the query means a name", () => {
    for (const query of [
      "on:click:row",
      "selectedRowIds",
      "datatable selectedIds",
      "edit icon",
      "#0f62fe",
      "gear",
    ]) {
      expect([query, isFirst(query)]).toEqual([query, true]);
    }
    for (const query of ["button", "DataTable", "datatabel", "button icon"]) {
      expect([query, isFirst(query)]).toEqual([query, false]);
    }
  });
});
