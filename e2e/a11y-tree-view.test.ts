import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("TreeView a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/tree-view.html");
    await expect(page.getByTestId("tree-view")).toBeVisible();

    await parity(page).toHold("axe", { include: "#app" });

    await page
      .getByRole("treeitem", { name: "Parent 1" })
      .locator(".bx--tree-parent-node__toggle")
      .click();
    await expect(
      page.getByRole("treeitem", { name: "Child 1-1" }),
    ).toBeVisible();

    // axe skips a badge of one character, and a selected row for its bar.
    await page.getByText("Parent 1").hover();
    await parity(page).toHold("axe", { include: "#app" });
  });
});
