import type { Locator } from "statius/test";
import { expect, test } from "./helpers/host";

const FIELDS = 8;

/** How many corners of each button another element covers. */
const coveredCorners = (buttons: Locator) =>
  buttons.evaluateAll((nodes) =>
    nodes.map((node) => {
      node.scrollIntoView({ block: "center" });
      const { left, right, top, bottom } = node.getBoundingClientRect();
      return [
        [left + 1, top + 1],
        [right - 1, top + 1],
        [left + 1, bottom - 1],
        [right - 1, bottom - 1],
      ].filter(([x, y]) => !node.contains(document.elementFromPoint(x, y)))
        .length;
    }),
  );

test.beforeEach(async ({ page }) => {
  await page.goto("/ai-label-fluid.html");
  // Narrow, so the text of each field's label reaches the AI label.
  await page.addStyleTag({ content: "#app > div { inline-size: 13rem }" });
});

test("nothing covers the AI label of a fluid field", async ({ page }) => {
  const buttons = page
    .getByTestId("label")
    .locator(".bx--field-decorator button");
  await expect(buttons).toHaveCount(FIELDS);
  expect(await coveredCorners(buttons)).toEqual(Array(FIELDS).fill(0));
});

test("the revert button is centered on the AI label and covers no icon", async ({
  page,
}) => {
  const buttons = page
    .getByTestId("revert")
    .locator(".bx--field-decorator button");
  await expect(buttons).toHaveCount(FIELDS);
  expect(await coveredCorners(buttons)).toEqual(Array(FIELDS).fill(0));

  const [labels, reverts] = await Promise.all(
    ["label", "revert"].map((column) =>
      page
        .getByTestId(column)
        .locator(".bx--field-decorator button")
        .evaluateAll((nodes) =>
          nodes.map((node) => {
            const field = node.closest("[data-testid] > *");
            if (!field) throw new Error("no field");
            const { x, y } = field.getBoundingClientRect();
            const box = node.getBoundingClientRect();
            const overlaps = [...field.querySelectorAll("svg")].filter(
              (icon) => {
                const at = icon.getBoundingClientRect();
                return (
                  !node.contains(icon) &&
                  at.left < box.right &&
                  at.right > box.left &&
                  at.top < box.bottom &&
                  at.bottom > box.top
                );
              },
            );
            return {
              center: [
                Math.round(box.x + box.width / 2 - x),
                Math.round(box.y + box.height / 2 - y),
              ],
              overlaps: overlaps.length,
            };
          }),
        ),
    ),
  );
  expect(reverts).toEqual(labels);
  expect(reverts.map(({ overlaps }) => overlaps)).toEqual(
    Array(FIELDS).fill(0),
  );
});

test("a fluid date field has the gradient and line of a fluid text field", async ({
  page,
}) => {
  const looks = (testId: string, inputs: string) =>
    page
      .getByTestId(testId)
      .locator(inputs)
      .evaluateAll((nodes) =>
        nodes.map((node) => {
          const { backgroundImage, borderBottomColor, boxShadow } =
            getComputedStyle(node);
          return { backgroundImage, borderBottomColor, boxShadow };
        }),
      );
  const TEXT = ".bx--text-input";
  const DATE = ".bx--date-picker__input";

  const [text] = await looks("label", TEXT);
  expect(text.backgroundImage).toContain("gradient");
  expect(await looks("label", DATE)).toEqual([text]);

  const [edited] = await looks("revert", TEXT);
  expect(edited.backgroundImage).toBe("none");
  expect(await looks("revert", DATE)).toEqual([edited]);

  const [start, end] = await looks("range", DATE);
  expect(start.backgroundImage).toBe(text.backgroundImage);
  expect(start.boxShadow).toContain(text.borderBottomColor);
  expect(end).toMatchObject({ backgroundImage: "none", boxShadow: "none" });
});

test("the line between the cells of a fluid range stays gray beside an AI label", async ({
  page,
}) => {
  const [line, divider] = await page
    .getByTestId("range-warn-readonly")
    .evaluate((node) => {
      const cell = node.querySelector(".bx--date-picker-container");
      const input = node.querySelectorAll("input")[1];
      if (!cell) throw new Error("no cell");
      return [
        getComputedStyle(cell).borderBlockEndColor,
        getComputedStyle(input).borderInlineStartColor,
      ];
    });
  expect(divider).toBe(line);
});
