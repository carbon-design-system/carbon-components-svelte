import type { Page } from "statius/test";
import { testAxeInThemes } from "./helpers/axe-themes";
import { expect, test } from "./helpers/host";

/** Where the parts of each field in a row are. */
const partsOf = (page: Page, row: string) =>
  page.getByTestId(row).evaluate((node) =>
    [...(node.querySelector(".bx--form-row__fields")?.children ?? [])].map(
      (field) => {
        const box = (selector: string) => {
          const found = field.querySelector(selector);
          if (!found) return null;
          const { top, bottom } = found.getBoundingClientRect();
          return { top: Math.round(top), bottom: Math.round(bottom) };
        };
        return {
          label: box("label"),
          control: box("input, select"),
          message: box(".bx--form__helper-text, .bx--form-requirement"),
          saved: box(".bx--changed-field__saved"),
        };
      },
    ),
  );

const tops = (page: Page) =>
  page.evaluate(() =>
    [
      ...document.querySelectorAll(
        "label, legend, input, select, textarea, button:not([class*=changed])",
      ),
    ].map((node) =>
      Math.round(node.getBoundingClientRect().top + window.scrollY),
    ),
  );

test.describe("changed field", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/changed-field.html");
    await expect(page.getByTestId("grid")).toBeAttached();
  });

  testAxeInThemes();

  test("nothing moves when a field changes", async ({ page }) => {
    for (const [width, query] of [
      [800, "saved"],
      [390, "saved"],
      [800, "rows&saved"],
    ] as const) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/changed-field.html?${query}`);
      const change = page.getByRole("button", { name: "Change" });
      await expect(change).toBeVisible();
      await expect(page.getByText("Was 90 days")).toHaveCount(0);
      const before = await tops(page);
      await change.click();
      await expect(page.getByText("Was 90 days").first()).toBeVisible();
      expect(await tops(page), `${query} at ${width}`).toEqual(before);
    }
  });

  test("the saved value is 4px under its own field, also beside a higher one", async ({
    page,
  }) => {
    const gaps = await page
      .locator(".bx--changed-field__saved")
      .evaluateAll((nodes) =>
        nodes.map((node) => {
          const field = node.previousElementSibling as Element;
          return Math.round(
            node.getBoundingClientRect().top -
              field.getBoundingClientRect().bottom,
          );
        }),
      );
    expect(gaps).toHaveLength(13);
    // A checkbox and a radio group have a margin of their own below.
    expect(gaps.filter((gap) => gap < 4 || gap > 10)).toEqual([]);
  });

  for (const changed of ["1", "2", "1,2"]) {
    test(`a row keeps its lines when ${changed} changed`, async ({ page }) => {
      await page.setViewportSize({ width: 800, height: 900 });
      await page.goto(`/changed-field.html?rows&changed=${changed}`);
      for (const row of ["row", "mixed"]) {
        const fields = await partsOf(page, row);
        const lines = (part: "label" | "control") =>
          new Set(fields.map((field) => field[part]?.bottom));
        expect(lines("label").size, `${row} labels`).toBe(1);
        expect(lines("control").size, `${row} controls`).toBe(1);
        const saved = fields.filter((field) => field.saved);
        expect(saved).toHaveLength(changed.split(",").length);
        for (const field of saved)
          expect(field.saved?.top).toBe((field.control?.bottom ?? 0) + 4);
      }
    });
  }

  test("in a row, the saved value is under a helper text and a warning", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 800, height: 900 });
    await page.goto("/changed-field.html?rows");
    const [helper, warning, error] = await partsOf(page, "messages");
    expect(helper.message?.top).toBe(warning.message?.top);
    expect(helper.message?.top).toBe(error.message?.top);
    expect(helper.saved?.top).toBe((helper.message?.bottom ?? 0) + 4);
    expect(warning.saved?.top).toBe((warning.message?.bottom ?? 0) + 4);
    expect(error.saved).toBeNull();
  });

  test("on a phone, a group in a row leaves room for its saved value", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 1200 });
    await page.goto("/changed-field.html?rows");
    const row = page.getByTestId("groups");
    const saved = await row
      .locator(".bx--changed-field__saved")
      .first()
      .boundingBox();
    const next = await row.getByText("Weekly report").boundingBox();
    if (!saved || !next) throw new Error("no box");
    expect(next.y - saved.y - saved.height).toBeGreaterThanOrEqual(8);
  });

  test("a long saved value leaves room for Undo", async ({ page }) => {
    const undo = page.getByRole("button", { name: "Undo What it is for" });
    const field = page.getByRole("textbox", { name: "What it is for" });
    const [a, b] = [await undo.boundingBox(), await field.boundingBox()];
    if (!a || !b) throw new Error("no box");
    expect(a.x + a.width).toBeLessThanOrEqual(b.x + b.width + 1);
  });
});
