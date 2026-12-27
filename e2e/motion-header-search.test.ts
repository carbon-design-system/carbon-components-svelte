import { expect, type Page, test } from "./helpers/host";
import { animatedProperties } from "./helpers/motion";

const MENUS = ["results", "rich"] as const;
const MENU = ".bx--header-search-menu, .bx--header__search-menu-rich";

const menuProperties = (page: Page) =>
  animatedProperties(page, { within: MENU });

/** Open one of the searches, and let the entrance end. */
async function openSearch(page: Page, name: (typeof MENUS)[number]) {
  await page.goto("/motion-header-search.html");
  await page.locator(`#${name} .bx--header-search-button`).first().click();
  await expect(page.locator(`#${name}`).locator(MENU)).toBeVisible();
  await expect.poll(() => menuProperties(page)).toEqual([]);
}

const clear = (page: Page, name: (typeof MENUS)[number]) =>
  page.locator(`#${name}`).getByRole("button", { name: "Clear search input" });

for (const name of MENUS) {
  test.describe(`Motion on the ${name} header search menu`, () => {
    test("slides out, then removes the menu", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await openSearch(page, name);
      const menu = page.locator(`#${name}`).locator(MENU);

      await clear(page, name).click();

      await expect.poll(() => menuProperties(page)).toContain("height");
      const properties = await menuProperties(page);
      expect(properties).toContain("height");
      expect(properties).toContain("opacity");
      for (const property of properties) {
        expect(property).toMatch(
          /^(opacity|transform|overflow|height|(padding|margin|border)(Top|Bottom)(Width)?)$/,
        );
      }
      await expect(menu).toBeVisible();
      expect(await menu.evaluate((node) => (node as HTMLElement).inert)).toBe(
        true,
      );
      await expect(
        page.locator(`#${name}`).getByRole("button", { name: /^Search/ }),
      ).toHaveAttribute("aria-expanded", "false");

      await expect(menu).toHaveCount(0);
    });

    test("removes the menu at once under reduced motion", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await openSearch(page, name);

      await clear(page, name).click();

      await expect(page.locator(`#${name}`).locator(MENU)).toHaveCount(0, {
        timeout: 100,
      });
      expect(await menuProperties(page)).toEqual([]);
    });
  });
}
