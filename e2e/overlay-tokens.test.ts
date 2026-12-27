import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

/**
 * Each open menu with its trigger: the space between them, and how the
 * menu's surface is drawn.
 */
const menus = (page: Page) =>
  page.evaluate(() => {
    const triggers = {
      "in-place": ".bx--list-box",
      portal: ".bx--list-box",
      "menu-button": ".bx--btn",
      overflow: ".bx--overflow-menu",
      "overflow-portal": ".bx--overflow-menu",
    };
    const surfaces = [
      ...document.querySelectorAll<HTMLElement>(
        ".bx--list-box__menu, .bx--menu, .bx--overflow-menu-options",
      ),
    ].filter((menu) => menu.offsetHeight > 0);
    return ["bottom", "top"].flatMap((direction) =>
      Object.entries(triggers).map(([name, selector]) => {
        const anchor = document
          .querySelector(`[data-testid="${name}-${direction}"] ${selector}`)
          ?.getBoundingClientRect();
        if (!anchor) throw new Error(`no ${name}-${direction}`);
        // The menu that starts at the trigger's edge and is nearest to it.
        const [nearest] = surfaces
          .map((menu) => {
            const box = menu.getBoundingClientRect();
            const gap =
              direction === "bottom"
                ? box.top - anchor.bottom
                : anchor.top - box.bottom;
            return { menu, gap, aside: Math.abs(box.left - anchor.left) };
          })
          .filter(({ aside, gap }) => aside <= 1 && gap > -2)
          .sort((a, b) => a.gap - b.gap);
        if (!nearest) throw new Error(`no menu for ${name}-${direction}`);
        const style = getComputedStyle(nearest.menu);
        return {
          name: `${name}-${direction}`,
          gap: nearest.gap,
          layers: style.boxShadow.split("rgb").length - 1,
          hasFill: style.backgroundImage.includes("gradient"),
          radius: [
            style.borderTopLeftRadius,
            style.borderBottomLeftRadius,
          ].join(),
        };
      }),
    );
  });

test.describe("--ccs-*-overlay and --ccs-overlay-* tokens", () => {
  test("draw every menu, apart from its button", async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 1000 });
    await page.goto("/overlay-tokens.html");
    await expect.poll(async () => (await menus(page)).length).toBe(10);
    for (const { name, gap, ...surface } of await menus(page)) {
      // An in-place list that opens up ends 1px over its field, as before.
      expect(Math.abs(gap - 4), name).toBeLessThanOrEqual(1);
      expect(surface, name).toEqual({
        layers: 2,
        hasFill: true,
        radius: "8px,8px",
      });
    }

    const search = page.getByTestId("search-bottom").getByRole("combobox");
    await search.click();
    const results = page.locator(".bx--search-menu__menu:visible");
    const field = await page
      .getByTestId("search-bottom")
      .locator(".bx--search")
      .boundingBox();
    const list = await results.boundingBox();
    expect((list?.y ?? 0) - (field?.y ?? 0) - (field?.height ?? 0)).toBeCloseTo(
      4,
      0,
    );

    await page.getByTestId("date").getByRole("textbox").click();
    const input = await page
      .getByTestId("date")
      .getByRole("textbox")
      .boundingBox();
    const calendar = await page
      .locator(".bx--date-picker__calendar--open")
      .boundingBox();
    expect(
      (calendar?.y ?? 0) - (input?.y ?? 0) - (input?.height ?? 0),
    ).toBeCloseTo(4, 0);
  });

  test("leave no gradient behind text in high contrast", async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === "webkit", "WebKit does not force colors");
    await page.setViewportSize({ width: 1400, height: 1000 });
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto("/overlay-tokens.html");
    await expect.poll(async () => (await menus(page)).length).toBe(10);
    for (const { name, hasFill } of await menus(page)) {
      expect(hasFill, name).toBe(false);
    }
  });

  test("replace the shadow filter of a popover", async ({ page }) => {
    const read = () =>
      page
        .getByTestId("popover")
        .locator(".bx--popover-contents")
        .evaluate((contents) => ({
          filter: getComputedStyle(contents.parentElement as HTMLElement)
            .filter,
          hasShadow: getComputedStyle(contents).boxShadow !== "none",
        }));
    await page.goto("/overlay-tokens.html");
    expect(await read()).toEqual({ filter: "none", hasShadow: true });
    await page.goto("/overlay-tokens.html?plain");
    const plain = await read();
    expect(plain.filter).toContain("drop-shadow");
    expect(plain.hasShadow).toBe(false);
  });
});
