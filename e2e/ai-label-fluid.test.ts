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
