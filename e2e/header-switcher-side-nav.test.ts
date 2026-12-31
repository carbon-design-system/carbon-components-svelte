import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";

const MENU_BUTTON = ".bx--header__menu-trigger";
const ROW = ".bx--header-switcher__row";
const IN_HEADER = ".bx--header .bx--header-switcher__trigger";

type Page = import("statius/test").Page;

const isShown = (page: Page, selector: string) =>
  page.evaluate(
    (selector) => !!document.querySelector(selector)?.getClientRects().length,
    selector,
  );

test.describe("HeaderSwitcher in the header or the side nav", () => {
  for (const [name, query, width, inNav] of [
    ["a wide window", "", 1200, false],
    ["a narrow window", "", 1000, true],
    ["a custom breakpoint above the window", "breakpoint=1300", 1200, true],
    ["a custom breakpoint below the window", "breakpoint=800", 1000, false],
    ["a wide boxed shell", "boxed=1100", 1400, false],
    ["a narrow boxed shell", "boxed=600", 1400, true],
    ["a narrow window and a rail", "rail", 390, false],
    ["a narrow boxed shell and a rail", "rail&boxed=600", 1400, false],
  ] as const) {
    test(`is in the ${inNav ? "side nav" : "header"} with ${name}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`/header-switcher-side-nav.html?${query}`);
      if (inNav) {
        await page.click(MENU_BUTTON);
        await expect(page.locator(ROW)).toBeVisible();
      }
      expect(await isShown(page, ROW)).toBe(inNav);
      expect(await isShown(page, IN_HEADER)).toBe(!inNav);
    });
  }

  test("a low window scrolls the list and keeps what is below it", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 400 });
    await page.goto("/header-switcher-side-nav.html");
    await page.click(MENU_BUTTON);
    await page.click(ROW);
    const { list, footer } = await page.evaluate(() => {
      const list = document.querySelector('[role="listbox"]');
      const footer = document.querySelector(".bx--header-switcher__footer");
      if (!list || !footer) throw new Error("no open list");
      return {
        list: list.scrollHeight - list.clientHeight,
        footer: footer.getBoundingClientRect().bottom,
      };
    });
    expect(list).toBeGreaterThan(0);
    expect(footer).toBeLessThanOrEqual(400);
  });

  test("a link closes the side nav", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto("/header-switcher-side-nav.html?links");
    await page.click(MENU_BUTTON);
    await page.click(ROW);
    await page.click('[role="option"][href="#account-7"]');
    await expect(page.locator(ROW)).toBeHidden();
    await expect(page.getByTestId("selected")).toHaveText("a7");
  });

  test.describe("the open list", () => {
    test.beforeEach(async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 800 });
      await page.goto("/header-switcher-side-nav.html");
      await page.click(MENU_BUTTON);
      await page.click(ROW);
    });

    testAxeInThemes();
  });
});
