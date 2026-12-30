import type { Page } from "statius";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const field = (page: Page) =>
  page.getByRole("combobox", { name: "Branch", exact: true });
const footer = (page: Page) => page.getByRole("button", { name: "New branch" });

test.describe("Dropdown footer", () => {
  test("has no accessibility violations", async ({ page }) => {
    for (const query of ["open", "open&search", "variant=fields"]) {
      await page.goto(`/dropdown-footer.html?${query}`);
      await expect(field(page).first()).toBeVisible();
      await parity(page).toHold("axe", { include: "#app" });
    }
  });

  test("stays in place while the list scrolls", async ({ page }) => {
    await page.goto("/dropdown-footer.html");
    await field(page).click();
    const before = await footer(page).boundingBox();
    await page.keyboard.press("ArrowUp");
    await expect(
      page.getByRole("option", { name: "release/3.14" }),
    ).toBeInViewport();
    expect(await footer(page).boundingBox()).toEqual(before);

    // The arrow keys go around the list, not into the footer.
    await page.keyboard.press("ArrowDown");
    await expect(field(page)).toBeFocused();
  });

  test("Tab reaches it, and what follows the field after it", async ({
    page,
  }) => {
    for (const query of ["", "search&portal"]) {
      await page.goto(`/dropdown-footer.html?${query}`);
      await field(page).click();
      await page.keyboard.press("Tab");
      await expect(footer(page)).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(footer(page)).toHaveCount(0);
      await expect(page.getByRole("textbox", { name: "Commit" })).toBeFocused();
    }
  });

  test("Escape in it closes the menu and not the dialog around it", async ({
    page,
  }) => {
    await page.goto("/dropdown-footer.html?variant=modal&search");
    await field(page).click();
    await page.keyboard.press("Tab");
    await expect(footer(page)).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(footer(page)).toHaveCount(0);
    await expect(field(page)).toBeFocused();
    await expect(page.getByRole("dialog", { name: "Deploy" })).toBeVisible();
  });
});
