import { test as pageTest } from "statius";
import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";
import { setDirection } from "./helpers/page";

const TRIGGER = ".bx--header-switcher__trigger";
const CURRENT = '[role="option"][aria-selected="true"]';

type Page = import("statius/test").Page;

function boxes(page: Page) {
  return page.evaluate(() => {
    const box = (selector: string) => {
      const node = document.querySelector(selector);
      if (!node) throw new Error(`no ${selector}`);
      const { left, right, top, bottom } = node.getBoundingClientRect();
      return { left, right, top, bottom };
    };
    return {
      trigger: box(".bx--header-switcher__trigger"),
      menu: box(".bx--header-switcher__menu"),
      list: box('[role="listbox"]'),
      width: document.documentElement.clientWidth,
      height: window.innerHeight,
    };
  });
}

const highlightedText = (page: Page) =>
  page.evaluate(() => {
    const id = document.activeElement?.getAttribute("aria-activedescendant");
    return (id && document.getElementById(id)?.textContent) || "";
  });

test.describe("HeaderSwitcher with items", () => {
  test.describe("the open list", () => {
    test.beforeEach(async ({ page }) => {
      await page.goto("/header-switcher-items.html?recent=a12,a3");
      await page.click(TRIGGER);
      await page.keyboard.press("ArrowDown");
    });

    testAxeInThemes();
  });

  test("draws the rows in view of 500, and reaches the last one", async ({
    page,
  }) => {
    await page.goto("/header-switcher-items.html?count=500&recent=a12,a3");
    await page.click(TRIGGER);
    expect(await page.locator('[role="option"]').count()).toBeLessThan(30);

    await page.keyboard.press("ArrowUp");
    await expect(page.locator('[id$="i-a499"]')).toBeInViewport();
    expect(await highlightedText(page)).toContain("Procurement Brazil 10");

    await page.keyboard.press("Enter");
    await expect(page.getByTestId("selected")).toHaveText("a499");
    await expect(page.locator(TRIGGER)).toBeFocused();
  });

  // The link leaves the page, so this one can't share it with the next test.
  pageTest(
    "Enter opens the highlighted link after it was scrolled away",
    async ({ page }) => {
      await page.goto("/header-switcher-items.html?count=500&links");
      await page.click(TRIGGER);
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowDown");
      await page.evaluate(() => {
        const list = document.querySelector('[role="listbox"]');
        if (list) list.scrollTop = 10000;
      });
      await expect(page.locator('[id$="i-a1"]')).toHaveCount(0);
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(/to=1$/);
    },
  );

  test("closes when Tab leaves the menu, on either side", async ({ page }) => {
    await page.goto("/header-switcher-items.html");
    await page.click(TRIGGER);
    await page.keyboard.press("Tab");
    await expect(
      page.getByRole("button", { name: "Create account" }),
    ).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.locator('[role="listbox"]')).toHaveCount(0);

    await page.click(TRIGGER);
    await page.keyboard.press("Shift+Tab");
    await expect(page.locator('[role="listbox"]')).toHaveCount(0);
  });

  test("keeps the button in a low window, and scrolls the list", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 900, height: 300 });
    await page.goto("/header-switcher-items.html");
    await page.click(TRIGGER);
    const { menu, list, height } = await boxes(page);
    expect(menu.bottom).toBeLessThanOrEqual(height);
    expect(list.bottom - list.top).toBeGreaterThan(40);
    await expect(
      page.getByRole("button", { name: "Create account" }),
    ).toBeInViewport();
  });

  for (const dir of ["ltr", "rtl"] as const) {
    test(`lines up with the trigger's end without room, in ${dir}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 900, height: 600 });
      await page.goto("/header-switcher-items.html?count=5&end");
      await setDirection(page, dir);
      await page.click(TRIGGER);
      await expect(page.locator(CURRENT)).toBeInViewport();
      const { trigger, menu } = await boxes(page);
      if (dir === "ltr") expect(menu.right).toBeCloseTo(trigger.right, 0);
      else expect(menu.left).toBeCloseTo(trigger.left, 0);
    });
  }

  test("shows a cut name in full on hover", async ({ page }) => {
    await page.goto("/header-switcher-items.html?count=3&long");
    await page.click(TRIGGER);
    const long = page.locator('[role="option"]').nth(1);
    const name = await long
      .locator(".bx--header-switcher__item-name")
      .textContent();
    await long.locator(".bx--header-switcher__item-name").hover();
    await expect(
      long.locator(".bx--header-switcher__item-name"),
    ).toHaveAttribute("title", name ?? "");

    await long.click();
    await page.locator(".bx--header-switcher__text").hover();
    await expect(page.locator(".bx--header-switcher__text")).toHaveAttribute(
      "title",
      name ?? "",
    );
  });

  test("fills the width of a phone", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 600 });
    await page.goto("/header-switcher-items.html");
    await page.click(TRIGGER);
    const { menu, width } = await boxes(page);
    expect(menu.left).toBe(0);
    expect(menu.right).toBe(width);
  });

  test("the highlight and the current row differ in high contrast", async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto("/header-switcher-items.html?count=3");
    await page.click(TRIGGER);
    await page.keyboard.press("ArrowDown");
    const fills = await page.evaluate(() =>
      [...document.querySelectorAll('[role="option"]')].map(
        (row) => getComputedStyle(row).backgroundColor,
      ),
    );
    expect(fills[1]).not.toBe(fills[0]);
    expect(fills[1]).not.toBe(fills[2]);
  });
});
