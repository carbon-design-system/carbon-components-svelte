import { expect, test } from "./helpers/host";

test.describe("--cds-size-* tokens", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/size-tokens.html");
  });

  test("set the height of buttons and fields", async ({ page }) => {
    const save = await page.getByRole("button", { name: "Save" }).boundingBox();
    const add = await page.getByRole("button", { name: "Add" }).boundingBox();
    const field = await page.getByLabel("Name").boundingBox();

    expect(save?.height).toBe(64);
    expect([add?.width, add?.height]).toEqual([64, 64]);
    expect(field?.height).toBe(56);
  });

  test("place the rows of a windowed menu and table", async ({ page }) => {
    await page.getByRole("combobox", { name: "Server" }).click();
    const menu = page.getByRole("listbox", { name: "Server" });
    await expect
      .poll(() => menu.evaluate((node) => node.scrollHeight))
      .toBe(200 * 56);
    await menu.evaluate((node) => {
      node.scrollTop = 100 * 56;
    });
    const option = page.getByRole("option", { name: "Server 101" });
    await expect(option).toBeInViewport();
    const [menuBox, optionBox] = await Promise.all([
      menu.boundingBox(),
      option.boundingBox(),
    ]);
    expect(optionBox?.y).toBeCloseTo(menuBox?.y ?? 0, 0);

    // The tail of the table is one spacer row, sized by the row height. Each
    // of the rows above it adds its border.
    const spacer = page.getByRole("table").locator("tbody > tr").last();
    await expect
      .poll(() => spacer.evaluate((node) => node.offsetHeight % 56))
      .toBe(0);
  });
});
