import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("TreeView a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/tree-view.html");
    await expect(page.getByTestId("tree-view")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page
      .getByRole("treeitem", { name: "Parent 1" })
      .locator(".bx--tree-parent-node__toggle")
      .click();
    await expect(
      page.getByRole("treeitem", { name: "Child 1-1" }),
    ).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
