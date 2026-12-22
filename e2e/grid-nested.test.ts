import { expect, test } from "./helpers/host";

test.beforeEach(async ({ page }) => {
  await page.goto("/grid-nested.html");
  await expect(page.getByTestId("row-outer")).toBeVisible();
});

for (const parent of ["row", "grid"]) {
  test(`padding on a ${parent} stays off a nested row's columns`, async ({
    page,
  }) => {
    const padding = (column: string) =>
      page
        .getByTestId(`${parent}-${column}`)
        .evaluate((el) => getComputedStyle(el).paddingBlock);
    expect(await padding("outer")).toBe("16px");
    expect(await padding("inner")).toBe("0px");
  });
}
