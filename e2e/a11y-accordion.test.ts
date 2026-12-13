import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("Accordion a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/accordion.html");
    await expect(page.getByTestId("accordion")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByRole("button", { name: "Section 1" }).click();
    await expect(page.getByText("Content for section 1")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
