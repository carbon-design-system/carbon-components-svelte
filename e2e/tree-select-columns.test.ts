import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

const field = (page: Page) => page.getByRole("combobox", { name: "Category" });
const row = (page: Page, name: string) =>
  page.getByRole("treeitem", { name, exact: true });

/** The edges of the menu, and of the row with the highlight. */
function edges(page: Page) {
  return page.evaluate(() => {
    const box = (element: Element | null | undefined) => {
      if (!element) throw new Error("not in the page");
      const { left, right, top, bottom } = element.getBoundingClientRect();
      return { left, right, top, bottom };
    };
    const id = document.activeElement?.getAttribute("aria-activedescendant");
    const active = id ? document.getElementById(id) : null;
    return {
      menu: box(document.querySelector('[role="tree"]')),
      field: box(document.querySelector(".bx--tree-select")),
      row: active ? box(active) : null,
    };
  });
}

async function expectHighlightInMenu(page: Page) {
  await expect
    .poll(async () => {
      const { menu, row } = await edges(page);
      if (!row) return "no highlight";
      return (
        row.left >= menu.left - 1 &&
        row.right <= menu.right + 1 &&
        row.top >= menu.top - 1 &&
        row.bottom <= menu.bottom + 1
      );
    })
    .toBe(true);
}

test.describe("TreeSelect columns", () => {
  test("@webkit the menu grows past its field and stays in the window", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 760, height: 700 });
    await page.goto(
      "/tree-select-columns.html?end&width=448&id=brakes/discs-and-pads/brake-pads/front-axle",
    );
    await field(page).focus();
    await page.keyboard.press("ArrowDown");
    await expect(row(page, "Front axle")).toBeVisible();
    await expect
      .poll(async () => (await edges(page)).menu)
      .toMatchObject({ left: 16, right: 744 });
    await expectHighlightInMenu(page);

    for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowLeft");
    await expect(row(page, "Brakes")).toHaveClass(/--highlighted/);
    await expectHighlightInMenu(page);
    await expect(field(page)).toBeFocused();
  });

  test("the pointer doesn't scroll the menu sideways", async ({ page }) => {
    await page.setViewportSize({ width: 760, height: 700 });
    await page.goto(
      "/tree-select-columns.html?width=448&id=brakes/discs-and-pads/brake-pads/front-axle",
    );
    await field(page).click();
    const scrollLeft = () =>
      page
        .locator(".bx--tree-select__columns")
        .evaluate((columns) => columns.scrollLeft);
    await expect.poll(scrollLeft).toBeGreaterThan(100);
    await page.locator(".bx--tree-select__columns").evaluate((columns) => {
      columns.scrollLeft = 0;
    });

    await row(page, "Cooling").hover();
    await expect(row(page, "Cooling")).toHaveClass(/--highlighted/);
    await row(page, "Engine").hover();
    await expect(row(page, "Engine")).toHaveClass(/--highlighted/);
    expect(await scrollLeft()).toBe(0);
  });

  test("the way in mirrors in a page that runs from right to left", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1000, height: 700 });
    await page.goto(
      "/tree-select-columns.html?id=brakes/discs-and-pads/brake-pads/front-axle",
    );
    await page.evaluate(() => {
      document.documentElement.dir = "rtl";
    });
    await field(page).focus();
    await page.keyboard.press("ArrowDown");
    await expect
      .poll(async () => {
        const { menu, field, row } = await edges(page);
        return [menu.right - field.right, row && row.left - menu.left];
      })
      .toEqual([0, 0]);
    await page.keyboard.press("ArrowRight");
    await expect(row(page, "Brake pads")).toHaveClass(/--highlighted/);
  });

  test("a column of hundreds of rows scrolls by itself and mounts a few", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1000, height: 700 });
    await page.goto("/tree-select-columns.html?long");
    await field(page).focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("End");
    await expectHighlightInMenu(page);
    await page.keyboard.press("Enter");
    await page.keyboard.press("End");
    await expect(row(page, "Part 299")).toHaveClass(/--highlighted/);
    await expectHighlightInMenu(page);
    expect(await page.getByRole("treeitem").count()).toBeLessThan(50);

    await page.keyboard.press("Enter");
    await expect(field(page)).toContainText("Small parts / Part 299");
    await field(page).click();
    await expect(row(page, "Part 299")).toHaveClass(/--highlighted/);
    await expectHighlightInMenu(page);
  });

  test("a click on the empty space of a column leaves the focus in the field", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1000, height: 700 });
    await page.goto("/tree-select-columns.html?id=brakes/hoses");
    await field(page).click();
    await expect(row(page, "Hoses")).toBeVisible();
    const { menu, row: last } = await edges(page);
    if (!last) throw new Error("no highlight");
    await page.mouse.click(last.left + 20, menu.bottom - 20);
    await expect(field(page)).toBeFocused();
    await expect(row(page, "Hoses")).toBeVisible();
  });

  test("a menu in a Modal is in front of it, and Escape closes only the menu", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 900, height: 700 });
    await page.goto(
      "/tree-select-columns.html?modal&id=brakes/discs-and-pads/brake-pads/front-axle",
    );
    await field(page).focus();
    await page.keyboard.press("ArrowDown");
    await expect
      .poll(async () => (await edges(page)).menu)
      .toMatchObject({ left: 16, right: 884 });
    await row(page, "Rear axle").click();
    await expect(page.getByTestId("path")).toContainText("rear-axle");

    await page.keyboard.press("ArrowDown");
    await expect(row(page, "Rear axle")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("tree")).toHaveCount(0);
    await expect(page.getByRole("dialog")).toBeVisible();
  });

  test("opens upward at the end of the page and keeps its place", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1000, height: 640 });
    await page.goto("/tree-select-columns.html?low");
    await field(page).click();
    const before = await edges(page);
    expect(before.menu.bottom).toBeLessThanOrEqual(before.field.top + 1);
    expect(before.menu.top).toBeGreaterThanOrEqual(0);
    await row(page, "Brakes").click();
    await row(page, "Discs and pads").click();
    await row(page, "Brake pads").click();
    await expect(row(page, "Trailer")).toBeVisible();
    const after = await edges(page);
    expect(after.menu.top).toBe(before.menu.top);
    expect(after.menu.bottom).toBe(before.menu.bottom);
    expect(after.menu.right).toBeGreaterThan(before.menu.right);
  });

  test("is a tree in a window without room for two columns", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 700 });
    await page.goto(
      "/tree-select-columns.html?id=brakes/discs-and-pads/brake-pads/front-axle",
    );
    await expect(field(page).locator(".bx--tree-select__path")).toHaveText(
      "… / Discs and pads / Brake pads / Front axle",
    );
    await field(page).click();
    await expect(page.getByRole("treeitem", { name: "Cooling" })).toHaveCount(
      1,
    );
    await expect(page.locator(".bx--tree-select__column")).toHaveCount(0);

    await page.setViewportSize({ width: 1000, height: 700 });
    await expect(page.locator(".bx--tree-select__column")).toHaveCount(4);
    await expect(page.getByTestId("expanded")).toHaveText(
      "brakes > brakes/discs-and-pads > brakes/discs-and-pads/brake-pads",
    );
  });
});
