import type { Page } from "statius/test";
import { cssColor } from "./helpers/colors";
import { expect, test } from "./helpers/host";

const token = (page: Page, name: string) =>
  cssColor(page, `var(--cds-${name})`);

function bottomBorderColor(page: Page, id: string) {
  return page
    .getByTestId(id)
    .locator("input, textarea, select")
    .evaluate((el) => getComputedStyle(el).borderBottomColor);
}

test("read-only fields draw a subtle bottom border, like v11", async ({
  page,
}) => {
  await page.goto("/readonly-fields.html");
  await expect(page.getByTestId("fluid-number-input")).toBeVisible();
  const [subtle, strong] = await Promise.all([
    token(page, "border-subtle"),
    token(page, "border-strong"),
  ]);
  expect(subtle).not.toBe(strong);

  const cases = [
    ["text-input", subtle],
    ["password-input", subtle],
    ["number-input", subtle],
    ["number-input-no-steppers", subtle],
    ["fluid-text-input", subtle],
    ["fluid-number-input", subtle],
    ["text-area", subtle],
    ["select", subtle],
    ["text-input-editable", strong],
    ["number-input-editable", strong],
  ] as const;
  const colors = await Promise.all(
    cases.map(([id]) => bottomBorderColor(page, id)),
  );
  cases.forEach(([id, color], i) => {
    expect.soft(colors[i], id).toBe(color);
  });
});

test("read-only NumberInput keeps its steppers, inert, in place of the icon", async ({
  page,
}) => {
  await page.goto("/readonly-fields.html");
  await expect(page.getByTestId("fluid-number-input")).toBeVisible();
  const [iconDisabled, subtle] = await Promise.all([
    token(page, "icon-disabled"),
    token(page, "border-subtle"),
  ]);

  const ids = ["number-input", "fluid-number-input"];
  const fields = await Promise.all(
    ids.map((id) =>
      page.getByTestId(id).evaluate((field) => ({
        icons: field.querySelectorAll(".bx--text-input__readonly-icon").length,
        steppers: [...field.querySelectorAll(".bx--number__control-btn")].map(
          (el) => {
            const { color, pointerEvents } = getComputedStyle(el);
            const { width, height } = el.getBoundingClientRect();
            return { color, pointerEvents, laidOut: width > 0 && height > 0 };
          },
        ),
      })),
    ),
  );
  const inert = { color: iconDisabled, pointerEvents: "none", laidOut: true };
  ids.forEach((id, i) => {
    expect.soft(fields[i], id).toEqual({ icons: 0, steppers: [inert, inert] });
  });

  // The divider between the steppers stays visible in the subtle border color.
  expect(
    await page
      .getByTestId("number-input")
      .locator(".bx--number__rule-divider")
      .last()
      .evaluate((el) => getComputedStyle(el).backgroundColor),
  ).toBe(subtle);

  // Without steppers the icon marks the state, and the value stays clear of it.
  const noSteppers = page.getByTestId("number-input-no-steppers");
  const icon = noSteppers.locator(".bx--text-input__readonly-icon");
  await expect(icon).toBeVisible();
  const [iconBox, inputBox, paddingRight] = await Promise.all([
    icon.boundingBox(),
    noSteppers.locator("input").boundingBox(),
    noSteppers
      .locator("input")
      .evaluate((el) => Number.parseFloat(getComputedStyle(el).paddingRight)),
  ]);
  if (!iconBox || !inputBox) {
    throw new Error("expected the icon and the input to be laid out");
  }
  expect(inputBox.x + inputBox.width - paddingRight).toBeLessThanOrEqual(
    iconBox.x,
  );
});

test("a fluid read-only PasswordInput lines up its two icons", async ({
  page,
}) => {
  await page.goto("/readonly-fields.html");
  const field = page.getByTestId("fluid-password-input");
  const centers = await field.evaluate((node) =>
    [...node.querySelectorAll("svg")].map((svg) => {
      const { top, height } = svg.getBoundingClientRect();
      return top + height / 2;
    }),
  );
  expect(centers).toHaveLength(2);
  expect(centers[0]).toBe(centers[1]);

  // A long value ends before the first of them.
  const [icon, valueEnd] = await Promise.all([
    field.locator(".bx--text-input__readonly-icon").boundingBox(),
    field
      .locator("input")
      .evaluate(
        (el) =>
          el.getBoundingClientRect().right -
          Number.parseFloat(getComputedStyle(el).paddingRight),
      ),
  ]);
  expect(valueEnd).toBeLessThanOrEqual(icon?.x ?? 0);
});

test("a fluid read-only TextInput has its icon beside the value", async ({
  page,
}) => {
  await page.goto("/readonly-fields.html");
  const field = page.getByTestId("fluid-text-input-long");
  const [icon, label, input, padding] = await Promise.all([
    field.locator(".bx--text-input__readonly-icon").boundingBox(),
    field.locator(".bx--field-decorator button").boundingBox(),
    field.locator("input").boundingBox(),
    field.locator("input").evaluate((el) => {
      const { paddingTop, paddingBottom, paddingRight } = getComputedStyle(el);
      return [paddingTop, paddingBottom, paddingRight].map(Number.parseFloat);
    }),
  ]);
  if (!icon || !label || !input) throw new Error("expected a laid out field");
  const [top, bottom, end] = padding;
  const line = input.y + top + (input.height - top - bottom) / 2;
  expect(Math.abs(icon.y + icon.height / 2 - line)).toBeLessThanOrEqual(1);
  expect(icon.y).toBeGreaterThanOrEqual(label.y + label.height);
  expect(input.x + input.width - end).toBeLessThanOrEqual(icon.x);
});
