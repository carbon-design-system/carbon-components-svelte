import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("SearchMenu a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/search-menu.html");
    await expect(page.getByTestId("search-input")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByRole("combobox", { name: "Search" }).click();
    await expect(page.getByRole("listbox").first()).toBeVisible();
    await expect(
      page.getByRole("option", { name: "recent vpc" }),
    ).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
