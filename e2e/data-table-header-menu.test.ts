import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

test.beforeEach(async ({ page }) => {
  await page.goto("/data-table-header-menu.html");
});

test("a DataTable with a column menu has no detectable accessibility violations", async ({
  page,
}) => {
  const table = page.getByTestId("main");
  await table.getByRole("columnheader", { name: /^Region/ }).hover();
  await table.getByRole("button", { name: "Region column" }).click();
  await expect(
    page.getByRole("menuitem", { name: "Hide column" }),
  ).toBeVisible();
  await parity(page).toHold("axe", { include: "#app" });
  await parity(page).toHold("axe", { include: "[role=menu]" });
});

test("the button shows on hover, on focus and while the menu is open", async ({
  page,
}) => {
  const table = page.getByTestId("main");
  const button = table.getByRole("button", { name: "Region column" });
  await expect(button).toHaveCSS("opacity", "0");

  await table.getByRole("columnheader", { name: /^Region/ }).hover();
  await expect(button).toHaveCSS("opacity", "1");
  await page.mouse.move(0, 0);
  await expect(button).toHaveCSS("opacity", "0");

  await table.getByRole("button", { name: /^Region Sort/ }).focus();
  await page.keyboard.press("Tab");
  await expect(button).toBeFocused();
  await expect(button).toHaveCSS("opacity", "1");

  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("menuitemradio", { name: "A to Z" }),
  ).toBeFocused();
  await expect(button).toHaveCSS("opacity", "1");

  await page.keyboard.press("Escape");
  await expect(button).toBeFocused();
});

test("the button fills the header, level with the column's name", async ({
  page,
}) => {
  const misplaced = await page.evaluate(() =>
    [...document.querySelectorAll(".bx--table-header--menu")].flatMap(
      (cell) => {
        const button = cell.querySelector(".bx--overflow-menu");
        if (!button) return [];
        const name = cell.querySelector(".bx--table-header-label");
        const dots = button.querySelector("svg");
        if (!name || !dots) throw new Error("missing node");
        const range = document.createRange();
        range.selectNodeContents(name);
        const middle = (box: DOMRect) => (box.top + box.bottom) / 2;
        const [text, icon, box, room] = [range, dots, button, cell].map(
          (node) => node.getBoundingClientRect(),
        );
        const end = cell.classList.contains("bx--table-column--align-end");
        const level = Math.abs(middle(text) - middle(icon)) <= 1;
        const across = end
          ? Math.abs(box.left - room.left) <= 1 && box.right <= text.left
          : Math.abs(box.right - room.right) <= 1 && box.left >= text.right;
        return level && across ? [] : [cell.id];
      },
    ),
  );
  expect(misplaced).toEqual([]);
  await expect(
    page.getByTestId("tall").locator(".bx--overflow-menu"),
  ).toHaveCount(4);
});

test("every button shows where nothing can hover", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await page.goto("/data-table-header-menu.html");
  const buttons = page.getByTestId("main").locator("th .bx--overflow-menu");
  await expect(buttons).toHaveCount(5);
  for (const button of await buttons.all()) {
    await expect(button).toHaveCSS("opacity", "1");
  }
  await context.close();
});

test("pins, moves and fits a column from its menu", async ({ page }) => {
  await page.goto("/data-table-header-menu.html?arrange");
  const table = page.getByTestId("main");
  const button = table.getByRole("button", { name: "Region column" });
  const column = table.getByRole("columnheader", { name: /^Region/ });
  const pick = async (name: string) => {
    await button.focus();
    await page.keyboard.press("Enter");
    await page.getByRole("menuitem", { name }).click();
    await expect(button).toBeFocused();
  };
  const box = async () => {
    const rect = await column.boundingBox();
    if (!rect) throw new Error("missing column");
    return rect;
  };

  const before = await box();
  await pick("Move after Closed");
  expect((await box()).x).toBeGreaterThan(before.x);

  const wide = (await box()).width;
  await pick("Fit to content");
  await expect.poll(async () => (await box()).width).toBeLessThan(wide);

  await pick("Pin to end");
  await expect(column).toHaveCSS("position", "sticky");
  await parity(page).toHold("axe", { include: "#app" });
});
