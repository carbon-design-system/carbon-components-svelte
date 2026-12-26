import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

const widths = (page: Page) =>
  page.locator("thead th:not([scope=colgroup])").evaluateAll((cells) =>
    cells
      .map((th) => th.getBoundingClientRect())
      .sort((a, b) => a.left - b.left)
      .map(({ width }) => width),
  );

async function press(page: Page, name: string) {
  const handle = page.getByRole("separator", { name: `Resize column ${name}` });
  await expect(handle).toHaveAttribute("aria-valuenow", /\d/);
  const box = await handle.boundingBox();
  if (!box) throw new Error("no box");
  const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  return at;
}

for (const [query, column] of [
  ["", 1],
  ["batch", 3],
  ["sticky", 1],
  ["sticky=page", 1],
  ["virtual", 1],
  ["groups&batch", 3],
] as const) {
  test(`only the dragged column changes (${query})`, async ({ page }) => {
    await page.goto(`/data-table-resize.html?${query}`);
    const { x, y } = await press(page, "Supplier");
    const before = await widths(page);

    await page.mouse.move(x + 37, y);
    await expect
      .poll(async () => (await widths(page))[column])
      .toBeCloseTo(before[column] + 37, 0);
    // Over a sort button
    await page.mouse.move(x + 90, y);
    const moved = async () =>
      (await widths(page)).map((width, i) => Math.round(width - before[i]) + 0);
    const only = (by: number) => before.map((_, i) => (i === column ? by : 0));
    expect(await moved()).toEqual(only(90));
    // The others don't share the room of a narrower one.
    await page.mouse.move(x - 40, y);
    await page.mouse.up();
    expect(await moved()).toEqual(only(-40));
    await expect(page.locator("output")).toHaveText("0");
  });
}

test("the edge follows the pointer in right-to-left", async ({ page }) => {
  await page.goto("/data-table-resize.html?rtl");
  const { x, y } = await press(page, "Supplier");
  const before = await widths(page);

  await page.mouse.move(x - 60, y);
  await page.mouse.up();
  expect((await widths(page))[3]).toBeCloseTo(before[3] + 60, 0);
});

test("a column with a priority leaves when a wider one takes its room", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 600 });
  await page.goto("/data-table-resize.html?priority");
  const amount = page.getByRole("columnheader", { name: "Amount, USD" });
  const { x, y } = await press(page, "Supplier");
  await expect(amount).toBeVisible();

  await page.mouse.move(x + 400, y);
  await page.mouse.up();
  await expect(amount).toHaveCount(0);
});

test("a table wider than its container scrolls to a focused handle", async ({
  page,
}) => {
  await page.setViewportSize({ width: 400, height: 600 });
  await page.goto("/data-table-resize.html?saved");
  const last = page.getByRole("separator").last();
  await last.focus();

  const box = await last.boundingBox();
  expect(box?.x).toBeGreaterThan(0);
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(400);
});
