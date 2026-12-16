import { expect, test } from "./helpers/host";
import { dismissArmed } from "./helpers/timers";

test.describe("SearchMenu", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/search-menu.html");
  });

  test("opens the results menu on focus", async ({ page }) => {
    const input = page.getByTestId("search-input");
    await expect(page.getByRole("listbox")).toBeHidden();
    await input.click();
    await expect(page.getByRole("listbox")).toBeVisible();
    await expect(input).toHaveAttribute("aria-expanded", "true");
  });

  test("fuzzy-filters results while keeping a filter:false group", async ({
    page,
  }) => {
    const input = page.getByTestId("search-input");
    await input.click();
    await input.fill("memcache");

    await expect(
      page.getByRole("option", { name: "Data Store for Memcache" }),
    ).toBeVisible();
    await expect(
      page.getByRole("option", { name: "Databases for TestSQL" }),
    ).toBeHidden();
    // Recent searches opts out of filtering, so it remains visible.
    await expect(
      page.getByRole("option", { name: "recent vpc" }),
    ).toBeVisible();
  });

  test("navigates with the keyboard and selects with Enter", async ({
    page,
  }) => {
    const input = page.getByTestId("search-input");
    await input.click();
    await input.press("ArrowDown");

    const firstOption = page.getByRole("option").first();
    await expect(firstOption).toHaveAttribute("aria-selected", "true");

    await input.press("Enter");
    await expect(page.getByRole("listbox")).toBeHidden();
    await expect(page.getByTestId("last-select")).toHaveText("recent vpc");
    await expect(input).toHaveValue("recent vpc");
  });

  test("dispatches submit on Enter with no active result", async ({ page }) => {
    const input = page.getByTestId("search-input");
    await input.click();
    await input.fill("free text query");
    await input.press("Enter");
    await expect(page.getByTestId("last-submit")).toHaveText("free text query");
  });

  test("closes on Escape and preserves the value", async ({ page }) => {
    const input = page.getByTestId("search-input");
    await input.click();
    await input.fill("data");
    await expect(page.getByRole("listbox")).toBeVisible();
    await input.press("Escape");
    await expect(page.getByRole("listbox")).toBeHidden();
    await expect(input).toHaveValue("data");
  });

  test("keeps the menu open when clicking a group header", async ({ page }) => {
    const input = page.getByTestId("search-input");
    await input.click();
    await expect(page.getByRole("listbox")).toBeVisible();
    // Group headers are dead click areas; the menu must stay open.
    await page.getByText("Results", { exact: true }).click();
    await expect(page.getByRole("listbox")).toBeVisible();
  });

  test("closes on an outside click", async ({ page }) => {
    const input = page.getByTestId("search-input");
    await input.click();
    await expect(page.getByRole("listbox")).toBeVisible();
    await dismissArmed(page);
    await page.getByTestId("outside-target").click();
    await expect(page.getByRole("listbox")).toBeHidden();
  });

  test("renders href items as links", async ({ page }) => {
    const input = page.getByTestId("search-input");
    await input.click();
    const link = page.getByRole("option", { name: "Carbon docs" });
    await expect(link).toHaveJSProperty("tagName", "A");
    await expect(link).toHaveAttribute("href", "#carbon-docs");
  });
});

// The action sits at the header's end, so its margin goes on its
// inline-start side, toward the label, in either direction.
test("SearchMenuGroup spaces its action from the label in LTR and RTL", async ({
  page,
}) => {
  const margins = async () => {
    await page.getByTestId("search-input").click();
    return page.locator(".bx--search-menu-group__action").evaluate((el) => {
      const { marginLeft, marginRight } = getComputedStyle(el);
      return [document.documentElement.dir || "ltr", marginLeft, marginRight];
    });
  };
  await page.goto("/search-menu.html?action");
  const ltr = await margins();
  await page.goto("/search-menu.html?action&rtl");
  const rtl = await margins();
  expect([ltr, rtl]).toEqual([
    ["ltr", "16px", "0px"],
    ["rtl", "0px", "16px"],
  ]);
});

/**
 * Each side of the first row with a leading icon, the first with a trailing
 * icon and the first group header, measured from the inline start or end,
 * so RTL reads the same as LTR when the menu mirrors.
 */
function menuSides(menu: Element) {
  const rtl = document.documentElement.dir === "rtl";
  const inline = (el: Element | null) => {
    if (!el) return null;
    const { paddingLeft, paddingRight } = getComputedStyle(el);
    return rtl ? [paddingRight, paddingLeft] : [paddingLeft, paddingRight];
  };
  const gap = (selector: string, side: "start" | "end") => {
    const icon = menu.querySelector(selector) as Element;
    const r = (icon.parentElement as Element).getBoundingClientRect();
    const i = icon.getBoundingClientRect();
    const atStart = (side === "start") !== rtl;
    return Math.round(atStart ? i.left - r.left : r.right - i.right);
  };
  return {
    header: inline(menu.querySelector(".bx--search-menu-group__header")),
    row: inline(
      menu.querySelector(
        ".bx--search-menu-item:has(> .bx--search-menu-item__icon:first-child)",
      ),
    ),
    iconStart: gap(".bx--search-menu-item__icon:first-child", "start"),
    iconEnd: gap(".bx--search-menu-item__icon--right", "end"),
  };
}

test("SearchMenu mirrors its header, rows and icons in RTL", async ({
  page,
}) => {
  const sides = async () => {
    await page.getByTestId("search-input").click();
    return page.locator(".bx--search-menu__menu").evaluate(menuSides);
  };
  await page.goto("/search-menu.html");
  const ltr = await sides();
  await page.goto("/search-menu.html?rtl");
  const rtl = await sides();
  expect(ltr).toEqual({
    header: ["40px", "16px"],
    row: ["40px", "16px"],
    iconStart: 12,
    iconEnd: 16,
  });
  expect(rtl).toEqual(ltr);
});

// HeaderSearch's rich menu renders SearchMenu rows under its own insets.
test("HeaderSearch's rich menu mirrors its rows and icons in RTL", async ({
  page,
}) => {
  const sides = async (dir: string) => {
    await page.goto("/motion-header-search.html");
    await page.evaluate((value) => {
      document.documentElement.dir = value;
    }, dir);
    await page.locator("#rich .bx--header-search-button").first().click();
    const menu = page.locator("#rich-menu");
    await expect(menu).toBeVisible();
    return menu.evaluate(menuSides);
  };
  const ltr = await sides("ltr");
  const rtl = await sides("rtl");
  expect(ltr).toEqual({
    header: null,
    row: ["48px", "16px"],
    iconStart: 16,
    iconEnd: 16,
  });
  expect(rtl).toEqual(ltr);
});
