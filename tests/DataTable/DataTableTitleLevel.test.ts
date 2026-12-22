import { render, screen } from "@testing-library/svelte";
import DataTableTitleLevel from "./DataTableTitleLevel.test.svelte";

describe("DataTable title level", () => {
  const levels = () =>
    ["Outside", "Container outside", "Invoices", "Container"].map(
      (name) => screen.getByRole("heading", { name }).tagName,
    );

  it("is one below the Section's heading, or h4 outside one", () => {
    render(DataTableTitleLevel);

    expect(levels()).toEqual(["H4", "H4", "H2", "H2"]);
  });

  it("follows headingLevel over the Section", () => {
    render(DataTableTitleLevel, { headingLevel: 3 });

    expect(levels()).toEqual(["H3", "H3", "H3", "H3"]);
  });
});
