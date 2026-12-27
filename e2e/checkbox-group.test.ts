import { expect, test } from "./helpers/host";

test.describe("CheckboxGroup", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/checkbox-group.html");
  });

  test("selects multiple checkboxes", async ({ page }) => {
    await page
      .getByRole("checkbox", { name: "Option A" })
      .click({ force: true });
    await page
      .getByRole("checkbox", { name: "Option C" })
      .click({ force: true });

    await expect(page.getByTestId("selected-values")).toContainText("a");
    await expect(page.getByTestId("selected-values")).toContainText("c");
  });

  test("deselecting removes from selection", async ({ page }) => {
    await page
      .getByRole("checkbox", { name: "Option A" })
      .click({ force: true });
    await expect(page.getByTestId("selected-values")).toContainText("a");

    await page
      .getByRole("checkbox", { name: "Option A" })
      .click({ force: true });
    await expect(page.getByTestId("selected-values")).not.toBeVisible();
  });
});
