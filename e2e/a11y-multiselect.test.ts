import AxeBuilder from "statius/axe";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("MultiSelect a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/multiselect.html");
    await expect(page.getByTestId("multiselect-fruits")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByRole("combobox", { name: "Fruits" }).click();
    await expect(page.getByRole("listbox").first()).toBeVisible();
    await expect(page.getByRole("option", { name: "Apple" })).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });

  test("grouped options have no detectable accessibility violations", async ({
    page,
  }) => {
    await page.goto("/multiselect.html");
    await page.getByRole("combobox", { name: "Regions" }).click();
    await expect(
      page.getByRole("group", { name: "Americas" }).getByRole("option"),
    ).toHaveCount(2);

    const results = await new AxeBuilder({ page })
      .include('[data-testid="multiselect-grouped"]')
      .analyze();
    await parity(results).toHaveNoAxeViolations();
  });
});
