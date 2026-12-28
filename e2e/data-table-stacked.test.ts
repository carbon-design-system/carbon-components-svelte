import { getAXTree } from "./helpers/ax-tree";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

const EVERYTHING = "batch&expanded&reorder&groups&footer&edit";

test("stacks rows below 672 pixels, and not from there on", async ({
  page,
}) => {
  await page.setViewportSize({ width: 703, height: 800 });
  await page.goto("/data-table-stacked.html");
  const order = page.getByRole("cell", { name: "PO-1041", exact: true });
  const due = page.getByRole("cell", { name: "Jan 14" });
  const isBelow = async () => {
    const [a, b] = [await order.boundingBox(), await due.boundingBox()];
    return b.y >= a.y + a.height;
  };
  await expect.poll(isBelow).toBe(true);
  await expect(page.getByRole("columnheader")).toHaveCount(0);

  await page.setViewportSize({ width: 704, height: 800 });
  await expect.poll(isBelow).toBe(false);
  await expect(page.getByRole("columnheader")).toHaveCount(7);
});

test("fits a phone with every control, and doesn't scroll sideways", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(`/data-table-stacked.html?${EVERYTHING}&resizable&pins`);
  await expect(page.getByText("PO-1041").first()).toBeVisible();
  expect(
    await page.evaluate(() => {
      const box = document.querySelector(".bx--data-table-stacked");
      return box ? box.scrollWidth - box.clientWidth : -1;
    }),
  ).toBe(0);
});

test("stays a table with named cells for a screen reader", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/data-table-stacked.html?batch");
  await expect(page.getByText("PO-1041")).toBeVisible();
  const tree = await getAXTree(page);
  expect(await tree.query("table", "Purchase orders")).toHaveLength(1);
  expect(await tree.query("cell", "Warehouse Hamburg")).toHaveLength(1);
  await tree.dispose();
});

test("selects every row from the bar above the rows", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/data-table-stacked.html?batch&rowheader");
  const all = page.locator("thead").getByRole("checkbox");
  // One row is selected, so the first press clears.
  await all.click();
  await expect(page.locator("tbody input:checked")).toHaveCount(0);
  await all.click();
  await expect(page.locator("tbody input:checked")).toHaveCount(4);
});

test("keeps a field below the name of its column", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/data-table-stacked.html?edit");
  await page.getByText("Globex Tools").click();
  const field = page.getByRole("textbox", { name: /Supplier/ });
  await expect(field).toBeFocused();
  const [cell, input] = [
    await page.locator("td", { has: field }).boundingBox(),
    await field.boundingBox(),
  ];
  expect(input.y - cell.y).toBeGreaterThan(16);
});

for (const query of ["", EVERYTHING]) {
  test(`has no detectable violations (${query || "plain"})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto(`/data-table-stacked.html?${query}`);
    await expect(page.getByText("PO-1041").first()).toBeVisible();
    await parity(page).toHold("axe", { include: "body" });
  });
}
