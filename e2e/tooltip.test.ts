import { expect, test } from "./helpers/host";

test.describe("Tooltip", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/tooltip.html");
  });

  test("hides when toggle is clicked again", async ({ page }) => {
    await page.getByTestId("toggle").click();
    await expect(page.getByTestId("tooltip-content")).toBeVisible();

    await page.getByTestId("toggle").click();
    await expect(page.getByTestId("tooltip-content")).not.toBeVisible();
  });
});
