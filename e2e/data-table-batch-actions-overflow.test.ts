import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("DataTable batch actions overflow", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 400, height: 720 });
    await page.goto("/data-table-batch-actions-overflow.html");
  });

  test("hidden batch actions bar does not widen the page", async ({ page }) => {
    await expect(page.locator(".bx--batch-actions")).toBeAttached();
    await parity(page).toHold("overflow");
  });

  // The toolbar spans the table's width, rows keep one pitch, and no cell
  // or toolbar text spills or gets cut in the 360px table. The button's
  // box ends at the table's edge, so `ink: false` measures boxes.
  test("toolbar and rows line up with the table", async ({ page }) => {
    const table = page.locator(".bx--data-table-container");
    await parity([
      table.locator(".bx--table-toolbar"),
      table.locator("table"),
    ]).toHold("aligned", { edge: "inline-start" });
    await parity([
      table.locator(".bx--toolbar-content .bx--btn"),
      table.locator("table"),
    ]).toHold("aligned", { edge: "inline-end", ink: false });
    await expect(table.locator("tbody tr")).toHaveCount(3);
    await parity(table.locator("tbody tr")).toHold("pitch");
    await parity(table).toHold("fits");
  });

  test("selecting a row reveals the bar and its actions", async ({ page }) => {
    await page
      .getByRole("checkbox", { name: "Select all rows" })
      .click({ force: true });

    const batchActionsBar = page.locator(".bx--batch-actions--active");
    await expect(batchActionsBar).toBeVisible();
    await expect(page.getByRole("button", { name: "Delete" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Archive" })).toBeVisible();
    await parity(page).toHold("overflow");
  });
});
