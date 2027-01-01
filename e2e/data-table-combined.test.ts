import { expect, test } from "./helpers/host";

for (const [size, width] of [
  ["compact", 48],
  ["short", 64],
  ["medium", 80],
  ["", 96],
] as const) {
  test(`the edit buttons have room in a fixed layout (${size || "default"})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1000, height: 600 });
    await page.goto(`/data-table-combined.html?fixed&changes&size=${size}`);
    const cell = page.locator("tr[data-row='payments'] .bx--table-column-edit");
    await expect(cell).toBeVisible();
    expect((await cell.boundingBox())?.width).toBe(width);
  });
}
