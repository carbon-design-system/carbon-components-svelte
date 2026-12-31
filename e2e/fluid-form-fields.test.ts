// @depends-on src/**/*.svelte
import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { pixels } from "plautus";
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

// Forced colors drop the fill, which alone shows where a fluid field is.
for (const state of ["rest", "invalid", "warn", "disabled"])
  test(`a fluid field has one edge and one line above its message in high contrast (${state})`, async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === "webkit", "WebKit does not force colors");
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto(`/fluid-form-fields.html?state=${state}`);
    const edge = state === "invalid" ? 2 : 1;
    const line = state === "invalid" || state === "warn" ? [1] : [];
    const seen: Record<string, number[][]> = {};
    const fields = [
      ["TextInput", ".bx--text-input-wrapper"],
      ["PasswordInput", ".bx--text-input-wrapper"],
      ["TextArea", ".bx--text-area__wrapper"],
      ["NumberInput", ".bx--number"],
      ["NumberRangeInput", ".bx--number-range-input__fields"],
      ["Select", ".bx--select-input__wrapper"],
      ["Dropdown", ".bx--list-box__wrapper--fluid"],
      ["ComboBox", ".bx--list-box__wrapper--fluid"],
      ["MultiSelect", ".bx--list-box__wrapper--fluid"],
      ["FilterableMultiSelect", ".bx--list-box__wrapper--fluid"],
      ["TreeSelect", ".bx--list-box__wrapper--fluid"],
      ["FilterableTreeSelect", ".bx--list-box__wrapper--fluid"],
      ["Search", ".bx--search"],
      ["PinCodeInput", ".bx--pin-code-input__fields"],
      ["TimePicker", ".bx--time-picker--fluid"],
      ["ParsedTimePicker", ".bx--time-picker--fluid"],
      ["DatePickerInput", ".bx--date-picker-container"],
    ];
    for (const [name, selector] of fields) {
      const field = page.locator(`[data-field=${name}] ${selector}`).first();
      const image = await pixels(await field.screenshot());
      // The widths of the lines that a row or a column of pixels crosses,
      // without the icon of a stepper.
      const cross = (length: number, at: (i: number) => string) =>
        Array.from({ length }, (_, i) =>
          at(i) === "rgb(255, 255, 255)" ? " " : "x",
        )
          .join("")
          .split(" ")
          .map((run) => run.length)
          .filter((width) => width === 1 || width === 2);
      seen[name] = [
        // Before the text.
        cross(image.height, (y) => image.at(8, y)),
        // Above the label.
        cross(image.width, (x) => image.at(x, 6)),
      ];
    }
    expect(seen).toEqual(
      Object.fromEntries(
        fields.map(([name]) => [
          name,
          [
            [edge, ...line, edge],
            // Each of the two inputs has an edge of its own.
            name === "NumberRangeInput" ? [edge, 1, 1, edge] : [edge, edge],
          ],
        ]),
      ),
    );
  });

for (const [name, state] of [
  ["TimePicker", "invalid"],
  ["TimePicker", "warn"],
  ["ParsedTimePicker", "invalid"],
  ["ParsedTimePicker", "warn"],
])
  test(`the focused part of a fluid ${name} has a thicker ring in high contrast (${state})`, async ({
    page,
    browserName,
  }) => {
    test.skip(browserName === "webkit", "WebKit does not force colors");
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto(`/fluid-form-fields.html?state=${state}`);
    const field = page.locator(`[data-field=${name}]`);
    await field.locator("input").focus();
    await expect(field.locator(".bx--text-input__field-wrapper")).toHaveCSS(
      "outline-width",
      "4px",
    );
  });

test("a warning icon shows its mark in high contrast", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/fluid-form-fields.html?state=warn");
  const blank = await page
    .locator("[data-field] svg[class*=warn]")
    .evaluateAll((icons) =>
      icons
        .filter((icon) => {
          const mark = icon.querySelector("path[fill]");
          return (
            mark && getComputedStyle(mark).fill === getComputedStyle(icon).fill
          );
        })
        .map(
          (icon) => icon.closest<HTMLElement>("[data-field]")?.dataset.field,
        ),
    );
  expect(blank).toEqual([]);
});
