import type { Page } from "statius/test";
import { expect, test } from "./helpers/host";
import { parity } from "./helpers/parity";

/**
 * The edges of a field's parts. The value has no box of its own, so its
 * edges are the input's padding.
 */
function edges(page: Page, label: string, index = 0) {
  return page
    .getByLabel(label, { exact: true })
    .nth(index)
    .evaluate((input) => {
      const field = input.parentElement as HTMLElement;
      const box = input.getBoundingClientRect();
      const style = getComputedStyle(input);
      const rect = (selector: string) => {
        const part = field.querySelector(selector)?.getBoundingClientRect();
        return part ? { left: part.left, right: part.right } : undefined;
      };
      return {
        field: { left: box.left, right: box.right },
        value: {
          left: box.left + Number.parseFloat(style.paddingLeft),
          right: box.right - Number.parseFloat(style.paddingRight),
        },
        textAlign: style.textAlign,
        prefix: rect(".bx--field-affix--start"),
        suffix: rect(".bx--field-affix--end"),
        icon: rect("svg[class*=invalid]"),
        controls: rect(".bx--number__controls"),
      };
    });
}

const near = (a = Number.NaN, b = Number.NaN) =>
  expect(Math.abs(a - b)).toBeLessThanOrEqual(0.5);

test.describe("prefix and suffix", () => {
  test("sit 8px from the value, inside the frame", async ({ page }) => {
    await page.goto("/field-affix.html");

    const path = await edges(page, "Path");
    near(path.prefix?.left, path.field.left + 16);
    near(path.value.left, (path.prefix?.right ?? 0) + 8);

    const memory = await edges(page, "Memory");
    near(memory.value.right, (memory.suffix?.left ?? 0) - 8);
    near(memory.suffix?.right, (memory.controls?.left ?? 0) - 16);
    expect(memory.textAlign).toBe("right");
  });

  test("an error icon goes before the unit, which stays in place", async ({
    page,
  }) => {
    await page.goto("/field-affix.html");
    const valid = await edges(page, "Timeout");
    const invalid = await edges(page, "Limit");

    near(
      invalid.field.right - (invalid.suffix?.right ?? 0),
      valid.field.right - (valid.suffix?.right ?? 0),
    );
    near(invalid.icon?.right, (invalid.suffix?.left ?? 0) - 8);
    near(invalid.value.right, (invalid.icon?.left ?? 0) - 8);
  });

  test("the prefix is on the right of a right-to-left page", async ({
    page,
  }) => {
    await page.goto("/field-affix.html?rtl");
    const budget = await edges(page, "Budget");
    near(budget.prefix?.right, budget.field.right - 16);
    near(budget.value.right, (budget.prefix?.left ?? 0) - 8);

    const memory = await edges(page, "Memory");
    near(memory.value.left, (memory.suffix?.right ?? 0) + 8);
    expect(memory.textAlign).toBe("left");
  });

  test("a unit pasted into a native number field is left out", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/field-affix.html");
    const field = page.getByLabel("Timeout");
    const paste = async (text: string) => {
      await page.evaluate((text) => navigator.clipboard.writeText(text), text);
      await field.click();
      await page.keyboard.press("ControlOrMeta+A");
      await page.keyboard.press("ControlOrMeta+V");
    };

    await paste("45 seconds");
    await expect(field).toHaveValue("45");
    await page.keyboard.press("ControlOrMeta+z");
    await expect(field).toHaveValue("30");

    await paste("12 parsecs");
    await page.keyboard.press("Tab");
    await expect(field).toHaveAttribute("aria-invalid", "true");
  });

  for (const query of ["ltr", "rtl"]) {
    test(`an amount ends at the end of the field, ${query}`, async ({
      page,
    }) => {
      await page.goto(`/field-affix.html?${query}`);
      const isRtl = query === "rtl";
      const inset = (box: { left: number; right: number }, of: typeof box) =>
        isRtl ? box.left - of.left : of.right - box.right;

      const cap = await edges(page, "Cap");
      expect(cap.textAlign).toBe(isRtl ? "left" : "right");
      near(inset(cap.value, cap.field), 16);

      const payment = await edges(page, "Payment");
      if (!payment.icon) throw new Error("no icon");
      near(inset(payment.icon, payment.field), 16);
      near(inset(payment.value, payment.field), 48);
    });
  }

  test("a pasted amount is read, and undo takes it back", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/field-affix.html");
    const field = page.getByLabel("Payment");
    const paste = async (text: string) => {
      await page.evaluate((text) => navigator.clipboard.writeText(text), text);
      await page.keyboard.press("ControlOrMeta+V");
    };

    await field.click();
    await page.keyboard.press("ControlOrMeta+A");
    await paste("$9,000.00");
    await expect(field).toHaveValue("$9,000.00");
    await expect(field).toHaveAttribute("aria-invalid", "true");

    await page.keyboard.press("ControlOrMeta+z");
    await expect(field).toHaveValue("12,500.00");

    await page.keyboard.press("ControlOrMeta+A");
    await paste("9.000,50 €");
    await expect(field).not.toHaveAttribute("aria-invalid", "true");
    await page.keyboard.press("Tab");
    await expect(field).toHaveValue("9,000.50");

    // Digits pasted between others are an edit.
    await field.evaluate((input) =>
      (input as HTMLInputElement).setSelectionRange(1, 1),
    );
    await field.focus();
    await paste("12");
    await expect(field).toHaveValue("912,000.50");
    await page.keyboard.press("Tab");
    await expect(field).toHaveValue("912,000.50");
  });

  test("a press on the unit focuses the field", async ({ page }) => {
    await page.goto("/field-affix.html");
    const { suffix } = await edges(page, "Timeout");
    const box = await page.getByLabel("Timeout").boundingBox();
    if (!(suffix && box)) throw new Error("no unit");
    await page.mouse.click(
      (suffix.left + suffix.right) / 2,
      box.y + box.height / 2,
    );
    await expect(page.getByLabel("Timeout")).toBeFocused();
  });

  test("has no axe findings", async ({ page }) => {
    await page.goto("/field-affix.html");
    await parity(page).toHold("axe", {
      include: "#app",
      // Low contrast is allowed on a disabled field, but axe only knows its label.
      exclude: ".bx--field-affix--disabled",
    });
  });
});
