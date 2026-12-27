import { expect, test } from "./helpers/host";

test("Shift+click adds a column and selects no text", async ({ page }) => {
  await page.goto("/toolbar-sort-by.html?unsorted");
  await page.getByText("Müller Metall").first().click();
  await page.getByRole("columnheader", { name: "Warehouse" }).click();
  await page
    .getByRole("columnheader", { name: "Total" })
    .click({ modifiers: ["Shift"] });

  await expect(
    page.getByRole("button", { name: "Total" }),
  ).toHaveAccessibleDescription("Sorted ascending, 2 of 2");
  await expect(page.getByRole("button", { name: "Total" })).toBeFocused();
  expect(await page.evaluate(() => String(getSelection()))).toBe("");
});
