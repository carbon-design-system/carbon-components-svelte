import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

const row = (page: Page, id: string) => page.locator(`tr[data-row="${id}"]`);
const cell = (page: Page, id: string, key: string) =>
  row(page, id).locator(`[data-edit-key="${key}"]`);
const action = (page: Page, id: string, name: string) =>
  row(page, id).locator(`[data-edit-action="${name}"]`);

/** Where the cells, the rows and the text of a cell are. */
const layout = (page: Page) =>
  page.evaluate(() => {
    const cells = [...document.querySelectorAll("th, td")].map((el) => {
      const { x, y, width, height } = el.getBoundingClientRect();
      return [x, y, width, height].map(Math.round).join();
    });
    const range = document.createRange();
    const text = document.querySelector(
      "tr[data-row='training'] [data-edit-key='forecast'] bdi",
    );
    if (text) range.selectNodeContents(text);
    return { cells, right: range.getBoundingClientRect().right };
  });

for (const query of ["size=compact", "size=medium", "", "size=tall", "rtl"]) {
  test(`nothing moves when a row opens (${query})`, async ({ page }) => {
    await page.goto(`/data-table-edit.html?${query}`);
    await expect(action(page, "training", "open")).toBeVisible();
    const before = await layout(page);
    await action(page, "training", "open").click();
    const input = cell(page, "training", "forecast").locator("input");
    await expect(input).toBeFocused();

    const after = await layout(page);
    expect(after.cells).toEqual(before.cells);
    // The value starts at the right edge of the field in both directions.
    const edge = await input.evaluate((el) => {
      const { right } = el.getBoundingClientRect();
      return right - Number.parseFloat(getComputedStyle(el).paddingRight);
    });
    expect(Math.abs(edge - before.right)).toBeLessThan(1);
  });
}

test("goes through the fields and buttons with the keyboard", async ({
  page,
}) => {
  await page.goto("/data-table-edit.html?status");
  await cell(page, "compute", "forecast").click();
  await expect(
    cell(page, "compute", "forecast").locator("input"),
  ).toBeFocused();
  await page.keyboard.type("1410");

  // The field of the page: its menu takes Enter and Escape first.
  await page.keyboard.press("Tab");
  const status = cell(page, "compute", "status").locator("[role=combobox]");
  await expect(status).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(status).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(status).toHaveAttribute("aria-expanded", "false");
  await expect(status).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(status).toContainText("In review");

  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(action(page, "compute", "keep")).toBeFocused();
  await page.keyboard.press("Enter");
  const reason = cell(page, "compute", "reason").locator("input");
  await expect(reason).toBeFocused();
  await expect(page.locator(".bx--table-row-message")).toHaveText(
    "Say why the forecast is 17% over the plan",
  );

  await page.keyboard.type("More tests");
  await page.keyboard.press("Enter");
  await expect(action(page, "compute", "open")).toBeFocused();
  await expect(cell(page, "compute", "status")).toContainText("In review");
  await expect(
    row(page, "compute").locator(".bx--table-cell--changed"),
  ).toHaveCount(3);
});

test("a message stays in view next to pinned columns", async ({ page }) => {
  await page.setViewportSize({ width: 500, height: 480 });
  await page.goto("/data-table-edit.html?changes=invalid&pinned");
  const text = page.locator(".bx--table-row-message__text");
  await expect(text).toBeInViewport({ ratio: 1 });
  await page.locator(".bx--data-table-content").evaluate((el) => {
    el.scrollLeft = 200;
  });
  await expect(text).toBeInViewport({ ratio: 1 });
});

test("a press opens the next row when the open row gets a message", async ({
  page,
}) => {
  await page.goto("/data-table-edit.html");
  await action(page, "compute", "open").click();
  await page.keyboard.type("1500");
  await action(page, "support", "open").click();
  await expect(
    cell(page, "support", "forecast").locator("input"),
  ).toBeFocused();
  await expect(page.locator(".bx--table-row-message")).toHaveText(
    "Say why the forecast is 24% over the plan",
  );
});
