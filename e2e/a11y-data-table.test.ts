import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./helpers/host";

test.describe("DataTable a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/data-table.html");
    await expect(page.getByTestId("data-table-basic")).toBeVisible();

    const staticResults = await new AxeBuilder({ page })
      .include("#app")
      .analyze();
    expect(staticResults.violations).toEqual([]);

    const sortTable = page.getByTestId("data-table-sort");
    await sortTable.getByRole("button", { name: /Name/ }).click();
    await expect(
      sortTable.locator("th[aria-sort]").filter({ hasText: "Name" }),
    ).toHaveAttribute("aria-sort", "ascending");

    const sortedResults = await new AxeBuilder({ page })
      .include("#app")
      .analyze();
    expect(sortedResults.violations).toEqual([]);

    const expandTable = page.getByTestId("data-table-expand");
    await expandTable
      .getByRole("button", { name: "Expand current row" })
      .first()
      .click();
    await expect(page.getByTestId("expanded-detail").first()).toBeVisible();

    const expandedResults = await new AxeBuilder({ page })
      .include("#app")
      .analyze();
    expect(expandedResults.violations).toEqual([]);
  });

  test("has no violations with the toolbar's content in its popover", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 720 });
    await page.goto("/toolbar-overflow.html");
    const more = page
      .getByTestId("table-frame")
      .getByRole("button", { name: "More", exact: true });
    await expect(more).toBeVisible();

    const closed = await new AxeBuilder({ page }).include("#app").analyze();
    expect(closed.violations).toEqual([]);

    await more.click();
    await expect(more).toHaveAttribute("aria-expanded", "true");
    const open = await new AxeBuilder({ page }).include("#app").analyze();
    expect(open.violations).toEqual([]);
  });
});
