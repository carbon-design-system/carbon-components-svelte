import { expect, test } from "./helpers/host";
import { isFullyInView } from "./measured-menu";

test.describe("Dropdown scroll to selected", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/dropdown-scroll-to-selected.html");
  });

  test("shows selected option within menu bounds when opened", async ({
    page,
  }) => {
    await page.getByRole("combobox", { name: "Items" }).click();

    const selected = page.getByRole("option", { name: "Item 43" });
    await expect(selected).toBeVisible();
    await expect(selected).toHaveAttribute("aria-selected", "true");

    await expect.poll(() => isFullyInView(selected)).toBe(true);
  });
});
