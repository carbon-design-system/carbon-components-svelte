import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

const measure = (page: Page, name: string) =>
  page.getByTestId(name).evaluate((root) => {
    const box = (selector: string) => {
      const rect = root.querySelector(selector)?.getBoundingClientRect();
      if (!rect) return null;
      const { left, top, bottom, width } = rect;
      return { left, top, bottom, width };
    };
    return {
      field: box(".bx--list-box"),
      text: box(".bx--form__helper-text, .bx--form-requirement"),
      tags: box(".bx--tag-set"),
    };
  });

test("the tags of an inline field start under the field", async ({ page }) => {
  await page.goto("/multi-select-inline-tags.html");
  const { field: plain } = await measure(page, "none");
  for (const name of ["label", "no-label", "collapse"]) {
    const { field, tags } = await measure(page, name);
    expect.soft(tags?.left, name).toBe(field?.left);
    expect
      .soft(tags?.top ?? 0, name)
      .toBeGreaterThanOrEqual(field?.bottom ?? Number.NaN);
    expect.soft(field?.width, name).toBe(plain?.width);
  }
});

test("one row of tags beside an inline label follows the width", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await page.goto("/multi-select-inline-tags.html");
  const more = page.getByTestId("collapse").locator(".bx--tag-set-overflow");
  await expect(more).toContainText("+3");
  await page.setViewportSize({ width: 420, height: 600 });
  await expect(more).toContainText("+2");
});

test("an inline field stays in place as its tags grow", async ({ page }) => {
  await page.goto("/multi-select-inline-tags.html");
  for (const width of [320, 560]) {
    await page.setViewportSize({ width, height: 800 });
    const starts = await page
      .locator(".bx--stack-vertical > * > .bx--list-box")
      .evaluateAll((fields) =>
        fields.map((field) => field.getBoundingClientRect().left),
      );
    expect(starts).toHaveLength(4);
    expect(new Set(starts).size, `${width}px: ${starts}`).toBe(1);
  }
});

test("a text about the field stands between it and its tags", async ({
  page,
}) => {
  const check = async (name: string) => {
    const { field, text, tags } = await measure(page, name);
    expect.soft((text?.top ?? 0) - (field?.bottom ?? 0), name).toBe(4);
    expect.soft((tags?.top ?? 0) - (text?.bottom ?? 0), name).toBe(8);
  };
  await page.goto("/multi-select-inline-tags.html");
  await check("label");
  await page.goto("/tree-select-states.html");
  await check("multi-disabled");
  await check("multi-invalid");
});
