import { render, screen } from "@testing-library/svelte";
import ColumnAs from "./Column.as.test.svelte";
import Column from "./Column.test.svelte";

describe("Column", () => {
  it("should hand the column props to the slot when as is true", () => {
    render(ColumnAs);
    const column = screen.getByTestId("content");
    expect(column.tagName).toBe("ARTICLE");
    expect(column).toHaveClass("bx--col-sm-4");
    expect(column).toHaveAttribute("aria-label", "Custom column");
    expect(column.parentElement?.querySelector("div.bx--col-sm-4")).toBeNull();
  });

  it("should render a span-only descriptor without an offset class", () => {
    render(Column);
    const col = screen.getByTestId("test-col-span-only");
    expect(col).toHaveClass("bx--col-sm-4");
    expect(col.className).not.toMatch(/bx--offset-sm-/);
  });

  it("should add the offset class for offset 0", () => {
    render(Column, { props: { sm: { span: 4, offset: 0 } } });
    expect(screen.getByTestId("test-col")).toHaveClass(
      "bx--col-sm-4",
      "bx--offset-sm-0",
    );
  });

  it("should skip a null breakpoint and keep the other breakpoint classes", () => {
    render(Column, { props: { sm: null, md: 4 } });
    expect(screen.getByTestId("test-col")).toHaveClass("bx--col-md-4");
  });

  it("should combine multiple breakpoint classes", () => {
    render(Column, {
      props: {
        sm: 4,
        md: { span: 6, offset: 2 },
        lg: true,
        xlg: { span: true, offset: 1 },
        max: 8,
      },
    });
    expect(screen.getByTestId("test-col")).toHaveClass(
      "bx--col-sm-4",
      "bx--col-md-6",
      "bx--offset-md-2",
      "bx--col-lg",
      "bx--col-xlg",
      "bx--offset-xlg-1",
      "bx--col-max-8",
    );
  });
});
