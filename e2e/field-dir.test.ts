import type { Page } from "@playwright/test";
import { expect, test } from "./helpers/host";

const paddings = (page: Page) =>
  page.locator("#app :is(input, textarea)").evaluateAll((fields) =>
    fields.map((field) => {
      const { paddingLeft, paddingRight } = getComputedStyle(field);
      return [paddingLeft, paddingRight];
    }),
  );

// The icons and buttons sit on the page's side of the field.
for (const dir of ["ltr", "auto"]) {
  test(`a field with dir="${dir}" keeps its room for the icon in RTL`, async ({
    page,
  }) => {
    await page.goto("/field-dir.html");
    const expected = await paddings(page);
    expect(expected).toHaveLength(8);

    await page.goto(`/field-dir.html?dir=${dir}`);
    await expect(page.locator(`[dir="${dir}"]`)).toHaveCount(8);
    expect(await paddings(page)).toEqual(expected);
  });
}
