import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

const row = (page: Page, id: string) => page.locator(`tr[data-row="${id}"]`);
const handle = (page: Page, id: string) =>
  row(page, id).locator(".bx--table-reorder__button");
const line = (page: Page) => page.locator(".bx--table-reorder__line");
const order = (page: Page) =>
  page
    .locator("tr[data-row]")
    .evaluateAll((rows) => rows.map((tr) => tr.getAttribute("data-row")));

async function boxOf(locator: ReturnType<typeof row>) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("no box");
  return box;
}

async function drag(page: Page, id: string) {
  const box = await boxOf(handle(page, id));
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 6);
  await expect(row(page, id)).toHaveAttribute("data-row-dragged", "");
}

/** `at` is how far down the row, from 0 to 1. */
async function over(page: Page, id: string, at: number) {
  const box = await boxOf(row(page, id));
  await page.mouse.move(box.x + 24, box.y + box.height * at);
}

for (const query of ["", "expandable", "size=compact&rtl"]) {
  test(`a dragged row lands where the line is (${query})`, async ({ page }) => {
    await page.goto(`/data-table-reorder.html?${query}`);
    await drag(page, "s2");
    // Next to itself, nothing would change.
    await over(page, "s3", 0.2);
    await expect(line(page)).toHaveCount(0);

    await over(page, "s5", 0.8);
    const table = await boxOf(page.locator("table"));
    const target = await boxOf(row(page, "s5"));
    const drawn = await boxOf(line(page));
    expect(Math.abs(drawn.y + 1 - (target.y + target.height))).toBeLessThan(2);
    expect(drawn.width).toBeCloseTo(table.width, 0);

    await page.mouse.up();
    await expect(line(page)).toHaveCount(0);
    expect((await order(page)).slice(0, 6)).toEqual([
      "s1",
      "s3",
      "s4",
      "s5",
      "s2",
      "s6",
    ]);
    // A drag isn't a click.
    await expect(page.getByRole("menu")).toHaveCount(0);
  });
}

test("Escape puts the row back", async ({ page }) => {
  await page.goto("/data-table-reorder.html");
  const before = await order(page);
  await drag(page, "s2");
  await over(page, "s5", 0.8);
  await page.keyboard.press("Escape");
  await expect(line(page)).toHaveCount(0);
  await page.mouse.up();
  expect(await order(page)).toEqual(before);
});

test("a row stays in its group", async ({ page }) => {
  await page.goto("/data-table-reorder.html?groups");
  await drag(page, "s1");
  await over(page, "s7", 0.8);
  await page.mouse.up();
  expect(await order(page)).toEqual([
    "s2",
    "s3",
    "s4",
    "s1",
    "s5",
    "s6",
    "s7",
    "s8",
  ]);
});

for (const query of ["", "&sticky"]) {
  test(`a virtualized table scrolls to the row that moved (${query})`, async ({
    page,
  }) => {
    await page.goto(`/data-table-reorder.html?virtual&many=500${query}`);
    await handle(page, "s2").click();
    await page.getByRole("menuitem", { name: "Move to the bottom" }).click();
    await expect(handle(page, "s2")).toBeFocused();
    await expect(handle(page, "s2")).toBeInViewport();
    await handle(page, "s2").click();
    await page.getByRole("menuitem", { name: "Move to the top" }).click();
    await expect(handle(page, "s2")).toBeFocused();
    // Not under the header.
    const head = await boxOf(page.locator("thead th").first());
    const { y } = await boxOf(row(page, "s2"));
    expect(y).toBeGreaterThan(head.y + head.height - 2);
  });
}

test("a drag at the edge scrolls a virtualized table", async ({ page }) => {
  await page.goto("/data-table-reorder.html?virtual&many=500");
  const scroller = page.locator(".bx--data-table-virtual");
  const box = await boxOf(scroller);
  await drag(page, "s2");
  await page.mouse.move(box.x + 24, box.y + box.height - 4);
  await expect
    .poll(() => scroller.evaluate((el) => el.scrollTop))
    .toBeGreaterThan(1200);
  await page.mouse.up();
  await expect(
    page.getByText(/page notice, part 2 moved to position \d+ of 500/),
  ).toHaveCount(1);
  expect((await order(page)).includes("s2")).toBe(true);
});

test.describe("DataTable reorder on touch", () => {
  test("a finger drags a row, also past the rows that are rendered", async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({
      baseURL,
      hasTouch: true,
      viewport: { width: 800, height: 600 },
    });
    const page = await context.newPage();
    await page.goto("/data-table-reorder.html?virtual&many=500");
    const client = await context.newCDPSession(page);
    const touch = (type: string, x: number, y: number) =>
      client.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x, y }],
      });
    await expect(
      page.locator(".bx--table-reorder__button").first(),
    ).toBeVisible();
    // The part that drags loads after the table shows.
    await handle(page, "s3").click();
    await expect(page.getByRole("menu")).toBeVisible();
    await page.keyboard.press("Escape");

    const scroller = page.locator(".bx--data-table-virtual");
    const box = await boxOf(scroller);
    const from = await boxOf(handle(page, "s2"));
    const x = from.x + 16;
    await touch("touchStart", x, from.y + 16);
    await touch("touchMove", x, from.y + 60);
    await touch("touchMove", x, box.y + box.height - 4);
    await expect
      .poll(() => scroller.evaluate((el) => el.scrollTop))
      .toBeGreaterThan(1200);
    // Still the same drag, so it can stop the scrolling.
    await touch("touchMove", x, box.y + 200);
    await expect(line(page)).toBeVisible();
    await touch("touchEnd", 0, 0);
    await expect(
      page.getByText(/part 2 moved to position \d+ of 500/),
    ).toHaveCount(1);
    await context.close();
  });
});
