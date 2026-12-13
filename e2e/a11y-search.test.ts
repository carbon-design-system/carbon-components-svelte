import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("Search a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/search.html");
    await expect(page.getByTestId("search-query")).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await page.getByTestId("search-query").fill("carbon");
    await expect(
      page.getByRole("button", { name: "Clear search input" }),
    ).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    const expandable = page.locator(".bx--search--expandable");
    await expandable.locator(".bx--search-magnifier").click();
    await expect(page.getByTestId("search-expandable")).toBeFocused();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
