import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("Tooltip a11y", () => {
  test("has no detectable accessibility violations when open", async ({
    page,
  }) => {
    await page.goto("/tooltip.html");
    await page.getByTestId("toggle").click();
    await expect(page.getByTestId("tooltip-content")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
