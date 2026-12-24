import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

const columns = (page: Page) =>
  page
    .locator("thead th")
    .evaluateAll((cells) => cells.map((th) => th.textContent?.trim()));

const row = (page: Page, key: string) => page.locator(`li[data-key="${key}"]`);

async function open(page: Page, query = "") {
  await page.goto(`/toolbar-column-settings.html?${query}`);
  await page.getByRole("button", { name: "Columns", exact: true }).click();
  await expect(page.getByRole("dialog").locator("input").nth(1)).toBeVisible();
}

/** Press the handle of `key` and move it to a place in the row of `over`. */
async function drag(page: Page, key: string, over: string, at: number) {
  const from = await row(page, key).boundingBox();
  const to = await row(page, over).boundingBox();
  if (!from || !to) throw new Error("no row");
  await page.mouse.move(from.x + 16, from.y + 16);
  await page.mouse.down();
  await page.mouse.move(from.x + 16, from.y + 24);
  await page.mouse.move(to.x + 60, to.y + at);
  await expect(row(page, key)).toHaveClass(/row--dragged/);
}

test("a column lands where the line is, on release", async ({ page }) => {
  await open(page);
  const before = await columns(page);
  await drag(page, "site", "supplier", 4);
  await expect(row(page, "supplier")).toHaveClass(/row--before/);
  expect(await columns(page)).toEqual(before);

  await page.mouse.up();
  await expect
    .poll(async () => (await columns(page)).slice(0, 4).join())
    .toBe("Order,Site,Supplier,Project");
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("a drop in another group pins the column", async ({ page }) => {
  await open(page);
  await drag(page, "owner", "amount", 28);
  await expect(row(page, "amount")).toHaveClass(/row--after/);
  await page.mouse.up();
  await expect(
    page.getByRole("list", { name: "Pinned to end" }).getByRole("listitem"),
  ).toHaveCount(2);
  await expect(
    page.locator("thead th.bx--table-column--pinned-end").last(),
  ).toHaveText(/Owner/);
});

test("Escape cancels a drag, and then closes the panel", async ({ page }) => {
  await open(page);
  const before = await columns(page);
  await drag(page, "site", "supplier", 4);
  await page.keyboard.press("Escape");
  await expect(row(page, "supplier")).not.toHaveClass(/row--before/);
  await page.mouse.up();
  expect(await columns(page)).toEqual(before);
  await expect(page.getByRole("dialog")).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Columns", exact: true }),
  ).toBeFocused();
});

test("a drag at the edge scrolls the list", async ({ page }) => {
  await open(page, "unpinned&extra=20");
  const list = page.locator(".bx--column-settings__list");
  const box = await list.boundingBox();
  if (!box) throw new Error("no list");
  await drag(page, "site", "owner", 4);
  await page.mouse.move(box.x + 60, box.y + box.height - 2);
  await expect(row(page, "extra-19")).toBeInViewport({ ratio: 1 });
  await expect(row(page, "extra-19")).toHaveClass(/row--after/);
  await page.mouse.up();
  await expect
    .poll(async () => (await columns(page)).slice(-1).join())
    .toBe("Site");
});

test("the menu keeps the focus on the column it moved", async ({ page }) => {
  await open(page);
  const actions = page.getByRole("button", { name: "Move or pin Site" });
  await actions.press("Enter");
  await page.getByRole("menuitem", { name: "Pin to end" }).press("Enter");
  await expect(actions).toBeFocused();
  await expect(
    page.getByRole("list", { name: "Pinned to end" }).getByRole("listitem"),
  ).toHaveText([/Site/, /Amount/]);
  await expect(page.getByRole("dialog")).toBeVisible();
});

for (const [query, width, fills] of [
  ["", 1280, true],
  ["&batch&sticky", 1280, true],
  ["&rtl", 1280, true],
  ["", 700, false],
] as const) {
  test(`every column fits its content (${width}px${query})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 720 });
    await open(page, `resizable${query}`);
    await page.getByRole("button", { name: "Fit all columns" }).click();
    await page.keyboard.press("Escape");

    const table = page.locator("table");
    await expect(table).toHaveCSS("table-layout", "fixed");
    const { room, wide } = await table.evaluate((element) => ({
      room: element.parentElement?.clientWidth ?? 0,
      wide: element.getBoundingClientRect().width,
    }));
    if (fills) expect(Math.abs(wide - room)).toBeLessThan(1);
    else expect(wide).toBeGreaterThan(room);

    // One line for each value, and the short ones no longer as wide
    const heights = await page
      .locator("tbody tr")
      .evaluateAll((rows) => rows.map((row) => row.clientHeight));
    expect(new Set(heights).size).toBe(1);
    const box = (name: string) =>
      page.getByRole("columnheader", { name }).boundingBox();
    expect((await box("Order"))?.width).toBeLessThan(
      (await box("Supplier"))?.width ?? 0,
    );

    await page.getByRole("button", { name: "Columns", exact: true }).click();
    await page.getByRole("button", { name: "Reset columns" }).click();
    await expect(page.locator("col").last()).toHaveAttribute("style", /9rem/);
  });
}
