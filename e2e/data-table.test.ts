import type { Locator } from "statius/test";
import { expect, test } from "./helpers/host";

const expandFirstRow = (table: Locator) =>
  table.getByRole("button", { name: "Expand current row" }).first().click();

test.describe("DataTable", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/data-table.html");
  });

  test("sortable: clicking Name header sorts rows ascending", async ({
    page,
  }) => {
    const sort = page.getByTestId("data-table-sort");
    await sort
      .getByRole("button", {
        name: /Sort rows by this header in ascending order/,
      })
      .first()
      .click();

    const firstRow = sort.locator("tbody tr").first();
    await expect(firstRow).toContainText("Alpha");
    await expect(sort.locator("tbody tr").nth(1)).toContainText("Mike");
    await expect(sort.locator("tbody tr").nth(2)).toContainText("Zebra");
  });

  test("a table without a title starts at the top of its container", async ({
    page,
  }) => {
    const container = page.locator(".bx--data-table-container").first();
    const { y } = (await container.boundingBox()) ?? {};
    const head = await container.locator("thead").boundingBox();
    expect(head?.y).toBe(y);
  });

  test("expandable: expand button reveals slot content", async ({ page }) => {
    const expand = page.getByTestId("data-table-expand");
    await expandFirstRow(expand);
    await expect(expand.getByTestId("expanded-detail")).toHaveText(
      "Extra row: First",
    );
  });

  test("expandable: expanded content has block padding, not flush against row edges", async ({
    page,
  }) => {
    const expand = page.getByTestId("data-table-expand");
    await expandFirstRow(expand);

    const container = expand.locator(".bx--child-row-inner-container").first();
    await expect(container).toHaveCSS("padding-top", "16px");
    await expect(container).toHaveCSS("padding-bottom", "24px");
  });

  test("expandable: a nested DataTable in the expandedRow slot gets its own background, unlike plain content", async ({
    page,
  }) => {
    const table = page.getByTestId("data-table-expand-nested-table");
    await expandFirstRow(table);

    const container = table.locator(".bx--child-row-inner-container").first();
    const nestedContainer = container.locator(".bx--data-table-container");

    const [containerBg, nestedBg] = await Promise.all([
      container.evaluate((el) => getComputedStyle(el).backgroundColor),
      nestedContainer.evaluate((el) => getComputedStyle(el).backgroundColor),
    ]);

    // The child-row wrapper stays transparent, so plain content keeps the
    // parent row's background. Only a nested table's container sets its own.
    expect(containerBg).toBe("rgba(0, 0, 0, 0)");
    expect(nestedBg).not.toBe("rgba(0, 0, 0, 0)");
  });

  test("expandable: a nested DataTable's own header and body cells keep their own backgrounds", async ({
    page,
  }) => {
    const table = page.getByTestId("data-table-expand-nested-table");
    await expandFirstRow(table);

    const nestedContainer = table
      .locator(".bx--child-row-inner-container .bx--data-table-container")
      .first();

    // The parent's `tbody th` rules must stop at its own cells, or they paint
    // and border the nested table's column headers.
    const th = nestedContainer.locator("thead th").first();
    const td = nestedContainer.locator("tbody td").first();
    const [theadBg, tdBg, thBorderTop] = await Promise.all([
      th.evaluate((el) => getComputedStyle(el).backgroundColor),
      td.evaluate((el) => getComputedStyle(el).backgroundColor),
      th.evaluate((el) => getComputedStyle(el).borderTopWidth),
    ]);
    expect(theadBg).not.toBe(tdBg);
    expect(thBorderTop).toBe("0px");

    // The parent's child-row indent must stop at its own cells, or it pushes
    // the nested table's cells out of line with their header.
    const [thX, tdX] = await Promise.all([
      th.evaluate((el) => el.getBoundingClientRect().x),
      td.evaluate((el) => el.getBoundingClientRect().x),
    ]);
    expect(tdX).toBeCloseTo(thX, 0);
  });

  test("expandable: hovering the parent row does not bleed into a nested DataTable's background", async ({
    page,
  }) => {
    const table = page.getByTestId("data-table-expand-nested-table");
    await expandFirstRow(table);

    const nestedTd = table
      .locator(
        ".bx--child-row-inner-container .bx--data-table-container tbody td",
      )
      .first();
    const nestedRow = table
      .locator(
        ".bx--child-row-inner-container .bx--data-table-container tbody tr",
      )
      .first();
    const outerRow = table.locator("tr.bx--parent-row").first();

    const restingBg = await nestedTd.evaluate(
      (el) => getComputedStyle(el).backgroundColor,
    );

    // The parent's hover rule must not reach the nested table's cells.
    await outerRow.hover();
    await expect(nestedTd).toHaveCSS("background-color", restingBg);

    // The nested table's own row hover still works normally.
    await nestedRow.hover();
    await expect(nestedTd).not.toHaveCSS("background-color", restingBg);
  });

  test("expandable: with a checkbox column, expanded content aligns under the row's own text", async ({
    page,
  }) => {
    const table = page.getByTestId("data-table-expand-selectable");
    await expandFirstRow(table);

    const nameCell = table.locator("tr.bx--parent-row td").nth(2);
    const detail = table.getByTestId("expand-selectable-detail");

    const [nameBox, detailBox] = await Promise.all([
      nameCell.boundingBox(),
      detail.boundingBox(),
    ]);
    const namePaddingLeft = await nameCell.evaluate((el) =>
      Number.parseFloat(getComputedStyle(el).paddingLeft),
    );

    expect(detailBox.x).toBeCloseTo(nameBox.x + namePaddingLeft, 0);
  });

  test("expandable: supports row ids matching object prototype properties", async ({
    page,
  }) => {
    const table = page.getByTestId("data-table-prototype-id");
    const detail = table.getByTestId("prototype-id-detail");

    await expect(table).toBeVisible();
    await expect(detail).toBeHidden();

    await table.getByRole("button", { name: "Expand current row" }).click();
    await expect(detail).toHaveText("Extra row: Prototype ID");

    await table.getByRole("button", { name: "Collapse current row" }).click();
    await expect(detail).toBeHidden();
  });

  test("batch selection: select all checks every row", async ({ page }) => {
    const batch = page.getByTestId("data-table-batch");
    await batch
      .getByRole("checkbox", { name: "Select all rows" })
      .click({ force: true });

    const selectedRows = batch.locator("tbody tr.bx--data-table--selected");
    await expect(selectedRows).toHaveCount(2);
  });

  test("selectable: shift+click selects the row range", async ({ page }) => {
    const table = page.getByTestId("data-table-select-range");
    const checkboxes = table.getByRole("checkbox", { name: "Select row" });

    await checkboxes.nth(0).click({ force: true });
    await checkboxes.nth(2).click({ force: true, modifiers: ["Shift"] });

    await expect(checkboxes.nth(0)).toBeChecked();
    await expect(checkboxes.nth(1)).toBeChecked();
    await expect(checkboxes.nth(2)).toBeChecked();
  });

  test("radio: allowDeselect clears the selection when clicking the already-selected row's label", async ({
    page,
  }) => {
    const table = page.getByTestId("data-table-radio-deselect");
    const firstRowLabel = table
      .locator('tr[data-row="q1"] label.bx--radio-button__label')
      .first();
    const firstRowRadio = table.locator(
      'tr[data-row="q1"] input[type="radio"]',
    );

    // A real (unforced) click goes through the visible label, which the
    // browser re-dispatches onto the hidden input. That is the path a real
    // user takes and force-clicking the input directly does not exercise.
    await expect(firstRowRadio).toBeChecked();
    await firstRowLabel.click();

    await expect(firstRowRadio).not.toBeChecked();
    await expect(table.locator('input[type="radio"]:checked')).toHaveCount(0);
  });

  test("radio: clicking a different row's label still selects it", async ({
    page,
  }) => {
    const table = page.getByTestId("data-table-radio-deselect");
    const secondRowLabel = table
      .locator('tr[data-row="q2"] label.bx--radio-button__label')
      .first();
    const secondRowRadio = table.locator(
      'tr[data-row="q2"] input[type="radio"]',
    );
    const firstRowRadio = table.locator(
      'tr[data-row="q1"] input[type="radio"]',
    );

    await secondRowLabel.click();

    await expect(secondRowRadio).toBeChecked();
    await expect(firstRowRadio).not.toBeChecked();
  });

  test("fits a narrow grid column and scrolls the table", async ({ page }) => {
    const grid = page.getByTestId("data-table-narrow-grid");
    const width = (
      await grid.locator(".bx--data-table-container").boundingBox()
    )?.width;
    expect(width).toBe(300);

    const scrolls = await grid
      .locator(".bx--data-table-content")
      .evaluate((node) => node.scrollWidth > node.clientWidth);
    expect(scrolls).toBe(true);
  });

  test("lets the keyboard reach a table that scrolls", async ({ page }) => {
    await expect(
      page
        .getByTestId("data-table-narrow-grid")
        .locator(".bx--data-table-content"),
    ).toHaveAttribute("tabindex", "0");
    await expect(
      page
        .getByTestId("data-table-narrow-sticky")
        .locator(".bx--data-table_inner-container"),
    ).toHaveAttribute("tabindex", "0");
  });

  test("fixedLayout gives the selection column a width", async ({ page }) => {
    const table = page.getByTestId("data-table-fixed-layout-selectable");
    const header = table.getByRole("columnheader").first();
    await expect(header).toBeAttached();
    const box = await header.boundingBox();
    expect(box?.width).toBeGreaterThan(0);
  });

  test("a hand-written td keeps the cell color and background", async ({
    page,
  }) => {
    const table = page.getByTestId("table-hand-written-cell");
    const look = (name: string) =>
      table.getByRole("cell", { name }).evaluate((node) => {
        const style = getComputedStyle(node);
        let surface: Element | null = node;
        let background = "rgba(0, 0, 0, 0)";
        while (surface && background === "rgba(0, 0, 0, 0)") {
          background = getComputedStyle(surface).backgroundColor;
          surface = surface.parentElement;
        }
        return { color: style.color, background };
      });
    expect(await look("Hand-written cell")).toEqual(await look("Table cell"));
  });
});

// Carbon v11 draws the search close icon at 16px. ToolbarSearch keeps
// Search's xl size, which draws it at 20px, too large for the 32px
// close button of a small toolbar.
test("a small toolbar's search draws a 16px close icon", async ({ page }) => {
  await page.goto("/data-table-variants.html");
  const icon = page
    .getByTestId("toolbar")
    .locator(".bx--table-toolbar--small .bx--search-close svg")
    .first();
  const box = await icon.boundingBox();
  expect(box?.width).toBe(16);
  expect(box?.height).toBe(16);
});
