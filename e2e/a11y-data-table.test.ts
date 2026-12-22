import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("DataTable a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/data-table.html");
    await expect(page.getByTestId("data-table-basic")).toBeVisible();

    await parity(page).toHold("axe", { include: "#app" });

    const sortTable = page.getByTestId("data-table-sort");
    await sortTable.getByRole("button", { name: /Name/ }).click();
    await expect(
      sortTable.locator("th[aria-sort]").filter({ hasText: "Name" }),
    ).toHaveAttribute("aria-sort", "ascending");

    await parity(page).toHold("axe", { include: "#app" });

    const expandTable = page.getByTestId("data-table-expand");
    await expandTable
      .getByRole("button", { name: "Expand current row" })
      .first()
      .click();
    await expect(page.getByTestId("expanded-detail").first()).toBeVisible();

    await parity(page).toHold("axe", { include: "#app" });
  });

  test("a skeleton wider than its box has no violations", async ({ page }) => {
    await page.goto("/data-table-skeleton.html");
    await expect(page.locator("table")).toBeVisible();

    await parity(page).toHold("axe", { include: "#app" });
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

    await parity(page).toHold("axe", { include: "#app" });

    await more.click();
    await expect(more).toHaveAttribute("aria-expanded", "true");
    await parity(page).toHold("axe", { include: "#app" });
  });
});
