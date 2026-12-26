import type { Locator } from "statius/test";
import { expect, test } from "./helpers/host";

/** The toggle's width, and what stands before the end edge of the field. */
function geometry(field: Locator) {
  return field.evaluate((wrapper) => {
    const input = wrapper.querySelector("input");
    const toggle = wrapper.querySelector("button");
    if (!input || !toggle) throw new Error("no PasswordInput");
    const edge = input.getBoundingClientRect().right;
    const gap = (selector: string) => {
      const icon = wrapper.querySelector(selector);
      return icon ? edge - icon.getBoundingClientRect().right : null;
    };
    return {
      toggle: toggle.getBoundingClientRect().width,
      eye: gap("button svg"),
      status: gap(".bx--text-input__field-wrapper > svg"),
      padding: Number.parseFloat(getComputedStyle(input).paddingRight),
    };
  });
}

test.describe("PasswordInput", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/password-input.html");
  });

  test("renders with label", async ({ page }) => {
    await expect(page.getByLabel("Password")).toBeVisible();
  });

  test("can be located by getByLabel when labelText is set", async ({
    page,
  }) => {
    const input = page.getByLabel("Password");
    await expect(input).toBeVisible();
    await input.fill("secret123");
    await expect(input).toHaveValue("secret123");
  });

  test("can be located and interacted with by data-testid", async ({
    page,
  }) => {
    const input = page.getByTestId("password-input");
    await expect(input).toBeVisible();
    await input.fill("mypassword");
    await expect(input).toHaveValue("mypassword");
  });

  test("visibility toggle button shows/hides password", async ({ page }) => {
    const input = page.getByTestId("password-input");
    await input.fill("secret");
    await expect(input).toHaveAttribute("type", "password");

    await page.getByRole("button", { name: "Show password" }).click();
    await expect(input).toHaveAttribute("type", "text");

    await page.getByRole("button", { name: "Hide password" }).click();
    await expect(input).toHaveAttribute("type", "password");
  });
});

test.describe("PasswordInput at narrow widths", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto("/password-input.html");
  });

  test("does not cause horizontal overflow", async ({ page }) => {
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth,
    );
    expect(overflow).toBeLessThanOrEqual(360);
  });

  test("shows the tooltip fully within the viewport on hover", async ({
    page,
  }) => {
    const toggle = page.getByRole("button", { name: "Show password" });
    await toggle.hover();

    const tooltip = page.getByText("Show password");
    await expect(tooltip).toBeVisible();

    const box = await tooltip.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(360);
    }
  });

  test("shows the tooltip fully within the viewport on focus", async ({
    page,
  }) => {
    const toggle = page.getByRole("button", { name: "Show password" });
    await toggle.focus();

    const tooltip = page.getByText("Show password");
    await expect(tooltip).toBeVisible();

    const box = await tooltip.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(360);
    }
  });
});

test.describe("PasswordInput sizes", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/password-input-sizes.html");
  });

  for (const [size, height, eye] of [
    ["xs", 24, 4],
    ["sm", 32, 8],
    ["md", 40, 12],
    ["xl", 48, 16],
  ] as const) {
    test(`the toggle is as wide as the ${size} field is high`, async ({
      page,
    }) => {
      const fields = page
        .getByTestId(size)
        .locator(".bx--password-input-wrapper");
      expect(await geometry(fields.nth(0))).toEqual({
        toggle: height,
        eye,
        status: null,
        padding: height,
      });
      // Invalid, warning and read-only: the icon stands beside the toggle.
      for (const n of [1, 2, 3])
        expect(await geometry(fields.nth(n))).toEqual({
          toggle: height,
          eye,
          status: height,
          padding: height + 24,
        });
    });
  }

  test("the toggle stays in the field without its tooltip", async ({
    page,
  }) => {
    const field = page
      .getByTestId("hide-tooltip")
      .locator(".bx--password-input-wrapper");
    expect(await geometry(field)).toMatchObject({ toggle: 40, eye: 12 });
  });

  for (const forcedColors of ["none", "active"] as const) {
    test(`grays out the eye of a disabled fluid field, forced colors ${forcedColors}`, async ({
      page,
    }) => {
      await page.emulateMedia({ forcedColors });
      await page.goto("/password-input.html?disabled");
      const fills = await page
        .locator("button:disabled svg")
        .evaluateAll((icons) =>
          icons.map((icon) => getComputedStyle(icon).fill),
        );
      expect(fills).toHaveLength(2);
      expect(fills[1]).toBe(fills[0]);
    });
  }
});
