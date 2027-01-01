import type { Locator } from "statius/test";
import { expect, test } from "./helpers/host";
import { splitWords } from "./helpers/split-words";

const measure = (fields: Locator) =>
  fields.evaluateAll((boxes) =>
    boxes.map((box) => {
      const text = box.querySelector(
        ".bx--list-box__label, .bx--multi-select__names-text--cut bdi, .bx--multi-select__names-text:not(.bx--multi-select__names-text--cut)",
      );
      return {
        right: box.getBoundingClientRect().right,
        cut: !!text && text.scrollWidth > text.clientWidth,
      };
    }),
  );

test("a long value of an inline field is cut where the page ends", async ({
  page,
}) => {
  await page.goto("/inline-long-values.html");
  const fields = page.getByTestId("stack").locator(".bx--list-box");
  for (const width of [1100, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const sizes = await measure(fields);
    expect(sizes).toHaveLength(7);
    for (const [index, { right, cut }] of sizes.entries()) {
      expect.soft(right, `field ${index}`).toBeLessThanOrEqual(width);
      expect.soft(cut, `field ${index} at ${width}px`).toBe(width === 320);
    }
  }
});

test("long text beside an inline field in a table doesn't cut its value", async ({
  page,
}) => {
  await page.setViewportSize({ width: 560, height: 900 });
  await page.goto("/inline-long-values.html");
  const sizes = await measure(page.locator(".scroll .bx--list-box"));
  expect(sizes.map(({ cut }) => cut)).toEqual([false, false, false]);
});

for (const dir of ["ltr", "rtl"])
  test(`a long label of an inline field leaves room for the value in ${dir}`, async ({
    page,
  }) => {
    await page.goto("/inline-long-values.html");
    const fields = await page.evaluate((direction) => {
      document.documentElement.dir = direction;
      const wrappers = document.querySelectorAll(
        "[data-testid='labels'] .bx--list-box__wrapper--inline",
      );
      return [...wrappers].map((wrapper) => {
        const box = wrapper.parentElement?.getBoundingClientRect();
        const label = wrapper.querySelector(".bx--label");
        const field = wrapper.querySelector(".bx--list-box");
        const text = wrapper.querySelector(
          ".bx--tag--filter, .bx--multi-select__names, .bx--list-box__label",
        );
        const arrow = wrapper.querySelector(".bx--list-box__menu-icon");
        if (!box || !label || !field || !text || !arrow) return null;
        const [l, f, t, a] = [label, field, text, arrow].map((node) =>
          node.getBoundingClientRect(),
        );
        const ltr = direction === "ltr";
        return {
          spills: f.right > box.right + 1 || f.left < box.left - 1,
          labelSpills: label.scrollWidth > label.clientWidth,
          labelMeetsField: ltr ? l.right > f.left : l.left < f.right,
          textMeetsArrow: ltr ? t.right > a.left + 1 : t.left < a.right - 1,
          text: Math.round(t.width),
        };
      });
    }, dir);
    expect(fields).toHaveLength(24);
    for (const [index, field] of fields.entries()) {
      expect.soft(field, `field ${index}`).toMatchObject({
        spills: false,
        labelSpills: false,
        labelMeetsField: false,
        textMeetsArrow: false,
      });
      expect.soft(field?.text, `field ${index}`).toBeGreaterThanOrEqual(12);
    }
  });

// Only a word wider than the label's share of the field breaks, not every
// word when the field has little room beside other content.
test("a short inline label keeps its words whole and the value its room", async ({
  page,
}) => {
  await page.goto("/inline-long-values.html");
  // Tags have a column of their own, and the label a margin.
  await page.addStyleTag({
    content:
      ".bx--list-box__wrapper--inline:has(> .bx--multi-select__tags) { inline-size: 160px }",
  });
  const labels = page.getByTestId("whole-words").locator(".bx--label");
  await expect(labels).toHaveCount(7);
  const split = await Promise.all(
    [0, 1, 2, 3, 4, 5, 6].map((index) =>
      labels.nth(index).evaluate(splitWords),
    ),
  );
  expect(split.flat()).toEqual([]);
  const values = await page
    .getByTestId("whole-words")
    .locator(".bx--dropdown .bx--list-box__label")
    .evaluateAll((nodes) => nodes.map((node) => node.clientWidth));
  expect(Math.min(...values)).toBeGreaterThanOrEqual(40);
});

test("the message of an inline field has the width of the row", async ({
  page,
}) => {
  await page.goto("/inline-long-values.html");
  const messages = page
    .getByTestId("messages")
    .locator(".bx--form__helper-text, .bx--form-requirement");
  await expect(messages).toHaveCount(3);
  const heights = () =>
    messages.evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect().height),
    );
  await page.setViewportSize({ width: 1100, height: 900 });
  expect((await heights()).map(Math.round)).toEqual([16, 16, 16]);

  await page.setViewportSize({ width: 320, height: 900 });
  const rights = await messages.evaluateAll((nodes) =>
    nodes.map((node) => node.getBoundingClientRect().right),
  );
  expect(Math.max(...rights)).toBeLessThanOrEqual(320);
});

test("the message of an inline field moves neither its label nor the field", async ({
  page,
}) => {
  await page.goto("/inline-long-values.html");
  const places = (selector: string) =>
    page
      .getByTestId("same-place")
      .locator(selector)
      .evaluateAll((nodes) =>
        nodes.map((node) => {
          const { left, width, height } = node.getBoundingClientRect();
          return [left, width, height].map(Math.round);
        }),
      );
  for (const width of [320, 1100]) {
    await page.setViewportSize({ width, height: 900 });
    for (const selector of [".bx--label", ".bx--list-box"]) {
      const fields = await places(selector);
      expect(fields).toHaveLength(10);
      expect
        .soft(fields.slice(5), `${selector} at ${width}px`)
        .toEqual(fields.slice(0, 5));
    }
  }
});

for (const dir of ["ltr", "rtl"])
  test(`an inline Select stands where an inline Dropdown does in ${dir}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1100, height: 900 });
    await page.goto("/inline-long-values.html");
    await page.evaluate((direction) => {
      document.documentElement.dir = direction;
    }, dir);
    const places = (selector: string) =>
      page
        .getByTestId("pairs")
        .locator(selector)
        .evaluateAll((nodes) =>
          nodes.map((node) => {
            const { left, width } = node.getBoundingClientRect();
            return [left, width];
          }),
        );
    for (const [dropdown, select] of [
      [
        ".bx--list-box__wrapper--inline > .bx--label",
        ".bx--select--inline > .bx--label",
      ],
      [".bx--list-box", ".bx--select-input"],
    ]) {
      const expected = await places(dropdown);
      const actual = await places(select);
      expect(actual).toHaveLength(56);
      expect(expected).toHaveLength(56);
      // A native select rounds the width of its text.
      const apart = actual.map((box, index) =>
        Math.max(...box.map((side, i) => Math.abs(side - expected[index][i]))),
      );
      expect.soft(Math.max(...apart), select).toBeLessThan(1.01);
    }
  });
