import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.describe("ThemeContentSwitcher a11y", () => {
  test("has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/theme-content-switcher.html");
    const switcher = page.getByRole("tablist", { name: "Themes" });
    await expect(switcher).toBeVisible();

    await parity(page).toHaveNoAxeViolations({ include: "#app" });

    await switcher.getByRole("tab", { name: "Gray 100" }).click();
    await expect(page.getByTestId("theme")).toHaveText("g100");
    await expect(page.locator("html")).toHaveAttribute("theme", "g100");
    await expect(
      page
        .getByRole("tablist", { name: "Color scheme" })
        .getByRole("tab", { name: "Gray 100" }),
    ).toHaveAttribute("aria-selected", "true");

    await parity(page).toHaveNoAxeViolations({ include: "#app" });
  });
});
