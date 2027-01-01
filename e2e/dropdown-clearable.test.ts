import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";

async function boxes(page: Page, testId: string) {
  const wrapper = page.getByTestId(testId);
  const icon = await wrapper
    .locator(".bx--list-box__invalid-icon")
    .boundingBox();
  const clear = await wrapper.locator(".bx--list-box__selection").boundingBox();
  const field = await wrapper.locator(".bx--list-box__field").boundingBox();
  if (!icon || !clear || !field) throw new Error("missing box");
  return { icon, clear, field };
}

test.describe("clearable status icon", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/dropdown-clearable.html");
  });

  for (const testId of [
    "dropdown-clearable-invalid",
    "dropdown-clearable-warning",
    "dropdown-clearable-inline-invalid",
    "dropdown-clearable-xs-invalid",
    "tree-select-clearable-invalid",
    "tree-select-clearable-inline-invalid",
  ]) {
    test(`${testId}: the icon sits left of the clear button`, async ({
      page,
    }) => {
      const { icon, clear, field } = await boxes(page, testId);

      expect(icon.x + icon.width).toBeLessThanOrEqual(clear.x);

      // The label stops short of the icon.
      const paddingRight = await page
        .getByTestId(testId)
        .locator(".bx--list-box__field")
        .evaluate((node) =>
          Number.parseFloat(getComputedStyle(node).paddingRight),
        );
      expect(field.x + field.width - paddingRight).toBeLessThanOrEqual(icon.x);
    });
  }

  // The fluid status icon sits beside the message, so only the button counts.
  for (const status of ["invalid", "warning"]) {
    test(`a fluid ${status} field ends its value at the clear button`, async ({
      page,
    }) => {
      const { clear, field } = await boxes(
        page,
        `dropdown-clearable-fluid-${status}`,
      );
      const paddingRight = await page
        .getByTestId(`dropdown-clearable-fluid-${status}`)
        .locator(".bx--list-box__field")
        .evaluate((node) =>
          Number.parseFloat(getComputedStyle(node).paddingRight),
        );
      const gap = clear.x - (field.x + field.width - paddingRight);
      expect(gap).toBeGreaterThanOrEqual(0);
      expect(gap).toBeLessThanOrEqual(8);
    });
  }

  for (const testId of [
    "dropdown-clearable-fluid-invalid",
    "tree-select-clearable-fluid",
  ]) {
    test(`${testId}: the clear button is level with the arrow`, async ({
      page,
    }) => {
      const wrapper = page.getByTestId(testId);
      const clear = await wrapper
        .locator(".bx--list-box__selection")
        .boundingBox();
      const arrow = await wrapper
        .locator(".bx--list-box__menu-icon")
        .boundingBox();
      if (!clear || !arrow) throw new Error("missing box");
      expect(clear.y + clear.height / 2).toBeCloseTo(
        arrow.y + arrow.height / 2,
        0,
      );
    });
  }
});
