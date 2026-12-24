import { render, screen } from "@testing-library/svelte";
import FormRow from "./FormRow.test.svelte";

const columnsOf = () =>
  (
    screen.getByTestId("row").firstElementChild as HTMLElement
  ).style.getPropertyValue("--ccs-form-row-columns");

describe("FormRow", () => {
  it.each([
    { columns: undefined, template: "" },
    { columns: 3, template: "repeat(3, minmax(0, 1fr))" },
    { columns: [2, 1, "8rem"], template: "minmax(0, 2fr) minmax(0, 1fr) 8rem" },
  ])("sets the widths for $columns", ({ columns, template }) => {
    render(FormRow, { columns });
    expect(columnsOf()).toBe(template);
  });
});
