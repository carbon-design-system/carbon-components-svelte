import { expect, test } from "./helpers/host";

/**
 * A skeleton stands in for a component while it loads, then swaps out for
 * it. If the two differ in height, everything below the swap moves.
 *
 * Each case renders a component and its skeleton at the same size; their
 * boxes must be the same height.
 */
const sizes = ["xs", "sm", "md", "xl"];
const cases = [
  ...[
    "text-input",
    "password-input",
    "number-input",
    "select",
    "copy-input",
    "date-picker",
  ].flatMap((id) => sizes.map((size) => `${id}-${size}`)),
  ...["dropdown", "combo-box", "multi-select"].flatMap((id) =>
    sizes.map((size) => `${id}-${size}`),
  ),
  "dropdown-lg",
  "combo-box-lg",
  "multi-select-lg",
  "dropdown-inline",
  "multi-select-inline",
  "dropdown-hidden-label",
  ...["xs", "sm", "lg", "xl"].map((size) => `search-${size}`),
  ...["default", "sm"].flatMap((size) => [
    `toggle-${size}`,
    `toggle-${size}-hidden-label`,
    `toggle-${size}-no-label`,
  ]),
  ...["xs", "md"].flatMap((size) => [`slider-${size}`, `range-slider-${size}`]),
  "slider-hidden-input",
  ...[1, 2, 4, 8].flatMap((rows) => [
    `text-area-${rows}`,
    `fluid-text-area-${rows}`,
  ]),
  "date-picker-range",
  ...sizes.map((size) => `time-picker-${size}`),
  "date-picker-simple",
  "date-picker-short",
  "fluid-date-picker-320",
  "fluid-date-picker-200",
  ...["xs", "sm", "default", "xl"].map((size) => `pin-code-input-${size}`),
  "fluid-pin-code-input-4",
  "fluid-pin-code-input-6",
  ...["xs", "sm", "md", "lg"].map((size) => `pagination-${size}`),
  ...["small", "field", "default"].map((size) => `file-uploader-${size}`),
  "breadcrumb-sm",
  "breadcrumb-md",
  // Horizontal, spaced equally and vertical.
  ...[0, 1, 2].map((layout) => `progress-indicator-${layout}`),
  // Default, condensed and flush.
  ...[0, 1, 2].map((variant) => `structured-list-${variant}`),
  // Line and container tabs, dismissible at three sizes.
  ...[0, 1, 2, 3, 4, 5].map((variant) => `tabs-${variant}`),
  ...["sm", "md", "xl"].map((size) => `content-switcher-${size}`),
  "tree-view-default",
  "tree-view-compact",
  "tree-view-hidden-label",
  ...["default", "lg", "xl"].map((size) => `big-number-${size}`),
  "page-header-default",
  "page-header-sm",
  "code-snippet-single",
  "code-snippet-multi",
  // In a line of text, so a skeleton that breaks or grows the line fails.
  "code-snippet-inline",
  ...[1, 4, 8, 15].flatMap((lines) => [
    `code-snippet-multi-${lines}`,
    `code-snippet-skeleton-prop-${lines}`,
  ]),
  "code-snippet-skeleton-prop-rows",
  "code-snippet-skeleton-prop-one-row",
  "radio-button",
];

// Every case only reads layout, so the fixture loads once for all of them.
test("skeletons are as tall as the components they stand in for", async ({
  page,
}) => {
  await page.goto("/skeleton-swap.html");

  // Some components settle a frame or more after they mount: a font comes
  // in, a code snippet measures its lines, tabs measure their overflow.
  // Read every pair at once, in one frame, once two frames in a row agree.
  const heights = await page.evaluate(async (ids) => {
    await document.fonts.ready;
    const read = () =>
      ids.map((id) => {
        const pair = document.querySelector(`[data-testid="${id}"]`);
        const box = (part: string) => {
          const el = pair?.querySelector(`[data-part=${part}]`);
          const rect = el?.getBoundingClientRect();
          return rect && (rect.width > 0 || rect.height > 0)
            ? rect.height
            : null;
        };
        return { id, real: box("real"), skeleton: box("skeleton") };
      });
    const frame = () => new Promise(requestAnimationFrame);
    let last = JSON.stringify(read());
    for (let still = 0, frames = 0; still < 2 && frames < 120; frames++) {
      // biome-ignore lint/performance/noAwaitInLoops: one frame at a time
      await frame();
      const now = JSON.stringify(read());
      still = now === last ? still + 1 : 0;
      last = now;
    }
    return read();
  }, cases);

  for (const { id, real, skeleton } of heights) {
    expect
      .soft(real !== null && skeleton !== null, `${id} rendered`)
      .toBe(true);
    if (real === null || skeleton === null) continue;
    expect.soft(skeleton, id).toBeCloseTo(real, 0);
  }
});

/**
 * Fields whose width doesn't depend on their text: the skeleton's field
 * must be as wide as the component's.
 */
const fieldWidths: Record<string, string | [real: string, skeleton: string]> = {
  ...Object.fromEntries(
    sizes.map((size) => [`date-picker-${size}`, ".bx--date-picker__input"]),
  ),
  "date-picker-range": ".bx--date-picker__input",
  "date-picker-simple": ".bx--date-picker__input",
  "date-picker-short": ".bx--date-picker__input",
  ...Object.fromEntries(
    ["xs", "sm", "default", "xl"].map((size) => [
      `pin-code-input-${size}`,
      ".bx--pin-code-input__segments",
    ]),
  ),
  // The fluid field's segments are as wide as their content.
  "fluid-pin-code-input-4": [".bx--pin-code-input__segments", "> *"],
  "fluid-pin-code-input-6": [".bx--pin-code-input__segments", "> *"],
  // The whole fluid field: 288px, or its container's width when narrower.
  "fluid-date-picker-320": "> *",
  "fluid-date-picker-200": "> *",
};

test("skeleton fields are as wide as the fields they stand in for", async ({
  page,
}) => {
  await page.goto("/skeleton-swap.html");

  for (const [id, field] of Object.entries(fieldWidths)) {
    const pair = page.getByTestId(id);
    const [realField, skeletonField] =
      typeof field === "string" ? [field, field] : field;
    const widths = (part: string) =>
      pair
        .locator(
          `[data-part=${part}] ${part === "real" ? realField : skeletonField}`,
        )
        .evaluateAll((els) =>
          els.map((el) => el.getBoundingClientRect().width),
        );
    const real = await widths("real");
    const skeleton = await widths("skeleton");
    expect.soft(real.length, `${id} rendered`).toBeGreaterThan(0);
    expect.soft(skeleton.map(Math.round), id).toEqual(real.map(Math.round));
  }
});

test("a fluid date picker fits a container narrower than 288px", async ({
  page,
}) => {
  await page.goto("/skeleton-swap.html");
  const box = await page.getByTestId("fluid-date-picker-200").boundingBox();
  const field = await page
    .locator("[data-testid=fluid-date-picker-200] [data-part=real] > *")
    .boundingBox();
  expect(box && field).toBeTruthy();
  if (box && field) expect(field.width).toBeLessThanOrEqual(box.width);
});

test("TimePickerSkeleton's input and first select are as wide as an AM/PM picker's", async ({
  page,
}) => {
  await page.goto("/skeleton-swap.html");

  for (const size of sizes) {
    const pair = page.getByTestId(`time-picker-${size}`);
    const boxes = (selector: string) =>
      pair
        .locator(selector)
        .evaluateAll((els) =>
          els.map((el) => Math.round(el.getBoundingClientRect().width)),
        );
    // The time zone select sizes to its options, so only the input and
    // the AM/PM select are compared.
    const real = await boxes(
      "[data-part=real] :is(.bx--time-picker__input-field, .bx--time-picker__select)",
    );
    const skeleton = await boxes(
      "[data-part=skeleton] :is(.bx--time-picker__input .bx--text-input, .bx--time-picker__select .bx--select)",
    );
    expect.soft(skeleton[0], `${size} input`).toBe(real[0]);
    // The AM/PM select's width is its text's, which renders a pixel
    // apart across browsers and sizes.
    expect
      .soft(Math.abs(skeleton[1] - real[1]), `${size} AM/PM select`)
      .toBeLessThanOrEqual(2);
  }
});
