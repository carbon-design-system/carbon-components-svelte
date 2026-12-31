import type { Page } from "statius";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const list = (page: Page) => page.getByRole("combobox", { name: "All tabs" });
const button = (page: Page) => page.getByRole("button", { name: /^Close \d/ });
const tab = (page: Page) =>
  page.getByRole("tab", { name: "pool.go pgpool", exact: true });

test.describe("Tabs list footer", () => {
  for (const query of ["", "portal"]) {
    test(`closes the others and focuses the selected tab when the list goes away (${query || "inline"}) @webkit`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 900, height: 600 });
      await page.goto(`/tabs-list-footer.html?${query}`);
      await expect(list(page)).toContainText("23");
      await list(page).click();
      await expect(button(page)).toHaveText("Close 20 others");
      await button(page).click();

      await expect(page.getByRole("tab")).toHaveCount(3);
      await expect(list(page)).toHaveCount(0);
      await expect(page.getByRole("listbox")).toHaveCount(0);
      await expect(tab(page)).toBeFocused();
    });
  }

  test("returns focus to the button of a list that stays @webkit", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 600 });
    await page.goto("/tabs-list-footer.html");
    await list(page).click();
    // From the search to the footer.
    await page.keyboard.press("Tab");
    await expect(button(page)).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(page.getByRole("listbox")).toHaveCount(0);
    await expect(list(page)).toContainText("3");
    await expect(list(page)).toBeFocused();

    await list(page).click();
    await expect(button(page)).toBeDisabled();
  });

  test("has no detectable accessibility violations", async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 600 });
    await page.goto("/tabs-list-footer.html");
    await list(page).click();
    await expect(button(page)).toBeVisible();
    await parity(page).toHold("axe", { include: "#app" });
  });
});
