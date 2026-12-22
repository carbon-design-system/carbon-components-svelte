import { expect, test } from "./helpers/host";

test("DataTable mirrors in right-to-left", async ({ page }) => {
  await page.goto("/data-table-rtl.html");
  await expect(page.getByTestId("sortable")).toBeVisible();

  const read = await page.evaluate(() => {
    const textBox = (node: Element) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      return range.getBoundingClientRect();
    };
    const table = (id: string) => {
      const root = document.querySelector(`[data-testid=${id}]`);
      if (!root) throw new Error(`no ${id}`);
      const { right, left } = root.getBoundingClientRect();
      // Each column's text, from the table's right edge.
      const starts = (cells: string) =>
        [...root.querySelectorAll(cells)].map((cell) =>
          Math.round(right - textBox(cell).right),
        );
      // The `end` column's text, from the table's left edge.
      const end = (cells: string) =>
        Math.round(
          textBox([...root.querySelectorAll(cells)].at(-1) as Element).left -
            left,
        );
      return { starts, end };
    };
    const label = "thead .bx--table-header-label";
    const cell = "tbody tr[data-row]:last-of-type td";
    const [plain, sortable] = ["plain", "sortable"].map((id) => {
      const { starts, end } = table(id);
      return {
        headers: starts(label).slice(0, 2),
        cells: starts(cell).slice(0, 2),
        ends: [end(label), end(cell)],
      };
    });
    const expandable = table("expandable").starts;
    return {
      plain,
      sortable,
      title: table("plain").starts(".bx--data-table-header__title")[0],
      name: expandable("tr[data-parent-row]:first-of-type td:nth-of-type(3)"),
      detail: expandable(".bx--child-row-inner-container"),
    };
  });

  expect(read.plain.cells).toEqual(read.plain.headers);
  expect(read.sortable.cells).toEqual(read.sortable.headers);
  expect([read.plain.cells[0], read.sortable.cells[0], read.title]).toEqual([
    16, 16, 16,
  ]);
  expect([...read.plain.ends, ...read.sortable.ends]).toEqual([16, 16, 16, 16]);
  expect(read.detail).toEqual(read.name);
});
