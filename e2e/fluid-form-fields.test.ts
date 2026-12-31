// @depends-on src/**/*.svelte
import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { expect, test } from "./helpers/host";

const SRC = join(import.meta.dir, "../src");

// A label alone, a part of TimePicker, and a menu in a table header.
const NOT_A_FIELD = ["FormLabel", "TimePickerSelect", "TableColumnFilter"];

test.beforeEach(async ({ page }) => {
  await page.goto("/fluid-form-fields.html");
});

test("the page shows every component with a label", async ({ page }) => {
  const labeled = readdirSync(SRC, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".svelte") && !file.includes("Skeleton"))
    .filter((file) =>
      readFileSync(join(SRC, file), "utf8").includes("class:bx--label={true}"),
    )
    .map((file) => basename(file, ".svelte"))
    .filter((name) => !NOT_A_FIELD.includes(name));
  const shown = await page
    .locator("[data-field]")
    .evaluateAll((fields: HTMLElement[]) => fields.map((f) => f.dataset.field));
  expect(labeled.filter((name) => !shown.includes(name))).toEqual([]);
});

test("a label stays inside its field", async ({ page }) => {
  const outside = await page
    .locator("[data-field]")
    .evaluateAll((fields: HTMLElement[]) =>
      fields
        .filter((field) => {
          const box = field.getBoundingClientRect();
          const labels = [
            ...field.querySelectorAll(".bx--label:not(.bx--visually-hidden)"),
          ].filter((label) => label.getClientRects().length > 0);
          return labels.some((label) => {
            const { top, bottom, left, right } = label.getBoundingClientRect();
            return (
              top < box.top ||
              bottom > box.bottom ||
              left < box.left ||
              right > box.right
            );
          });
        })
        .map((field) => field.dataset.field),
    );
  expect(outside).toEqual([]);
});

test("a field with no fluid look keeps its helper text and its height", async ({
  page,
}) => {
  const plain = page.locator("[data-plain]");
  const hidden = await plain.evaluateAll((fields: HTMLElement[]) =>
    fields
      .filter((field) => {
        const help = [...field.querySelectorAll("*")].find(
          (el) => el.childElementCount === 0 && el.textContent === "Help",
        );
        return !help?.getClientRects().length;
      })
      .map((field) => field.dataset.field),
  );
  expect(hidden).toEqual([]);
  const heights = await plain
    .locator("input.bx--text-input")
    .evaluateAll((inputs) =>
      inputs.map((input) => input.getBoundingClientRect().height),
    );
  // Slider has one, RangeSlider two and DurationInput three.
  expect(heights).toEqual([40, 40, 40, 40, 40, 40]);
});

for (const state of ["invalid", "warn"])
  test(`a field with no fluid look shows its ${state} text and icon as in a Form`, async ({
    page,
  }) => {
    await page.goto(`/fluid-form-fields.html?state=${state}`);
    const plain = page.locator("[data-plain]");
    // Without the class, the same fields stand in a plain form.
    const read = () =>
      plain.evaluateAll((fields: HTMLElement[]) =>
        fields.map((field) => {
          const { left, top } = field.getBoundingClientRect();
          return [
            field.dataset.field,
            ...[
              ...field.querySelectorAll(
                "input, textarea, svg, .bx--form-requirement",
              ),
            ]
              .filter((el) => el.checkVisibility())
              .map((el) => {
                const box = el.getBoundingClientRect();
                const { outlineStyle, outlineColor } = getComputedStyle(el);
                return [
                  el.classList[0] ?? el.tagName,
                  Math.round(box.left - left),
                  Math.round(box.top - top),
                  Math.round(box.width),
                  Math.round(box.height),
                  outlineStyle,
                  outlineColor,
                ].join(" ");
              }),
          ];
        }),
      );
    const inFluidForm = await read();
    await page
      .locator("form")
      .evaluate((form) => form.classList.remove("bx--form--fluid"));
    expect(inFluidForm).toEqual(await read());
    // `PromptInput` takes the look from the context, not from the class.
    await expect(
      page.locator(".bx--prompt-input .bx--text-area--fluid"),
    ).toHaveCount(0);
  });

for (const state of ["invalid", "warn"])
  test(`a fluid field keeps its place for the ${state} icon without a text`, async ({
    page,
  }) => {
    const read = () =>
      page
        // The icon of a date range stands beside its dates.
        .locator("[data-field]:not([data-plain], [data-field=DateRangePicker])")
        .evaluateAll((fields: HTMLElement[]) =>
          fields.map((field) => {
            const { top, right } = field.getBoundingClientRect();
            const boxes = [
              field.firstElementChild,
              ...field.querySelectorAll("svg"),
            ]
              .filter((el) => el?.checkVisibility())
              .map((el) => {
                const box = el?.getBoundingClientRect() ?? new DOMRect();
                return [
                  el?.classList[0],
                  Math.round(right - box.right),
                  Math.round(box.top - top),
                  Math.round(box.height),
                ].join(" ");
              });
            return [field.dataset.field, ...boxes];
          }),
        );
    await page.goto(`/fluid-form-fields.html?state=${state}`);
    const withText = await read();
    await page.goto(`/fluid-form-fields.html?state=${state}&text=none`);
    expect(await read()).toEqual(withText);
  });

test("the mark in a warning icon is black in every field", async ({ page }) => {
  await page.goto("/fluid-form-fields.html?state=warn");
  const marks = await page
    .locator("[data-field]")
    .evaluateAll((fields: HTMLElement[]) =>
      fields.flatMap((field) =>
        [
          ...field.querySelectorAll(
            'svg[class*="warn"] path[fill], .bx--code-editor__status-icon path[fill]',
          ),
        ].map(
          (mark) => `${field.dataset.field} ${getComputedStyle(mark).fill}`,
        ),
      ),
    );
  expect(marks.length).toBeGreaterThan(20);
  expect(marks.filter((mark) => !mark.endsWith("rgb(0, 0, 0)"))).toEqual([]);
});

for (const state of ["invalid", "warn"])
  test(`a fluid range shows its ${state} text and one icon in the field`, async ({
    page,
  }) => {
    await page.goto(`/fluid-form-fields.html?state=${state}`);
    const range = page.locator("[data-field=NumberRangeInput]");
    const single = page.locator("[data-field=NumberInput]");
    const [text, icon, field] = await range.evaluate((el) =>
      [".bx--form-requirement", "svg", "input"].map((selector) => {
        const all = [...el.querySelectorAll(selector)].filter((e) =>
          e.checkVisibility(),
        );
        const { left, right, top, bottom } = all[0].getBoundingClientRect();
        return { count: all.length, left, right, top, bottom };
      }),
    );
    expect(text.count).toBe(1);
    expect(icon.count).toBe(1);
    expect(icon.top).toBeLessThan(text.bottom);
    expect(icon.left).toBeGreaterThanOrEqual(text.right);
    expect(text.top).toBeGreaterThanOrEqual(field.bottom);
    // The same height as one field, without the label above.
    const [rangeHeight, singleHeight] = await Promise.all([
      range.locator(".bx--number-range-input__fields").boundingBox(),
      single.locator(".bx--number").boundingBox(),
    ]).then((boxes) => boxes.map((box) => Math.round(box?.height ?? 0)));
    expect(Math.abs(rangeHeight - singleHeight)).toBeLessThanOrEqual(1);
  });
