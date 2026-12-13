import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("TreeView multiselect a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/tree-view-multiselect.html");
    await expect(page.getByTestId("tree-view")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByRole("treeitem", { name: "IBM Analytics Engine" }).click();
    await expect(page.getByTestId("selected-ids")).toContainText("2");

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
